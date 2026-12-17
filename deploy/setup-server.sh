#!/usr/bin/env bash
# 摇一杯 · 服务器一键配置（Ubuntu，root 运行）
#   curl -fsSL https://raw.githubusercontent.com/Caerum17/yaoyibei/main/deploy/setup-server.sh | sudo bash
# 做的事：建部署用户 deploy（只能往 /var/www/drink 同步文件）→ 让网页服务器托管 drink.caerum.top（带 HTTPS）
#       → 打印给 GitHub 用的部署私钥
# 网页服务器：
#   - 服务器上已经在跑 Caddy（占着 80/443）：在它的 Caddyfile 末尾加一段 drink.caerum.top，Caddy 自动申请 HTTPS。
#     改之前会备份、改完先检查格式，检查不通过就恢复原样，不影响已有的网站。
#   - 80/443 空着：装 nginx + certbot。
#   - 被别的程序占着：什么都不改，停下来。
# 可以重复运行：每次运行都会换一把新的部署钥匙（旧的作废），记得把新的贴进 GitHub。
set -euo pipefail

DOMAIN="${DOMAIN:-drink.caerum.top}"
SITE_DIR="${SITE_DIR:-/var/www/drink}"
DEPLOY_USER="${DEPLOY_USER:-deploy}"
KEY_TAG="github-actions-deploy"
MARK_BEGIN="# >>> yaoyibei $DOMAIN >>>"
MARK_END="# <<< yaoyibei $DOMAIN <<<"

if [ "$(id -u)" != 0 ]; then echo "请用 root 运行：sudo bash $0"; exit 1; fi
export DEBIAN_FRONTEND=noninteractive

stop() { echo "⚠️  $*"; echo "什么都没改。请把上面的内容截图发给 Claude。"; exit 1; }

# ---------- 看看谁占着 80/443 ----------
LISTEN="$(ss -ltnpH '( sport = :80 or sport = :443 )' 2>/dev/null || true)"
OWNERS="$(printf '%s\n' "$LISTEN" | grep -o 'users:(("[^"]*"' | sed 's/.*"\(.*\)"/\1/' | sort -u | xargs)"
case " $OWNERS " in
  "  "|" ") WEB=nginx ;;
  " nginx ") WEB=nginx ;;
  " caddy ") WEB=caddy ;;
  *) printf '%s\n' "$LISTEN"; stop "80/443 端口被 ${OWNERS} 占用，不是 Caddy 也不是 nginx。" ;;
esac

# ---------- Caddy：找到它正在用的 Caddyfile ----------
if [ "$WEB" = caddy ]; then
  PID="$(printf '%s\n' "$LISTEN" | grep -o '"caddy",pid=[0-9]*' | head -1 | grep -o '[0-9]*$')"
  [ "$(readlink "/proc/$PID/root")" = "/" ] || stop "Caddy 跑在 Docker 容器里，需要换一种接法。（pid $PID）"
  CMD="$(tr '\0' ' ' < "/proc/$PID/cmdline")"
  CADDYFILE="$(printf '%s\n' "$CMD" | sed -n 's/.*--config[ =]\([^ ]*\).*/\1/p')"
  if [ -z "$CADDYFILE" ]; then
    CWD="$(readlink "/proc/$PID/cwd")"
    [ -f "$CWD/Caddyfile" ] && CADDYFILE="$CWD/Caddyfile"
  fi
  echo "Caddy 启动命令：$CMD"
  [ -n "$CADDYFILE" ] && [ -f "$CADDYFILE" ] || stop "找不到 Caddy 用的配置文件。"
  case "$CADDYFILE" in *.json) stop "Caddy 用的是 JSON 配置（$CADDYFILE），需要换一种接法。" ;; esac
  CADDY_BIN="$(readlink "/proc/$PID/exe")"
  echo "Caddy 配置文件：$CADDYFILE"
fi

echo "==> 1/4 安装需要的软件"
apt-get update -qq
if [ "$WEB" = nginx ]; then
  apt-get install -y -qq nginx rsync certbot python3-certbot-nginx >/dev/null
else
  apt-get install -y -qq rsync >/dev/null
fi
RRSYNC="$(command -v rrsync || true)"
[ -n "$RRSYNC" ] || stop "找不到 rrsync（rsync 包应自带）。"

echo "==> 2/4 建部署用户 $DEPLOY_USER 和网站目录 $SITE_DIR"
id "$DEPLOY_USER" >/dev/null 2>&1 || useradd --create-home --shell /bin/bash "$DEPLOY_USER"
mkdir -p "$SITE_DIR"
chown "$DEPLOY_USER:$DEPLOY_USER" "$SITE_DIR"
chmod 755 "$SITE_DIR" "$(dirname "$SITE_DIR")"
if [ ! -e "$SITE_DIR/index.html" ]; then
  echo '<!doctype html><meta charset="utf-8"><title>摇一杯</title><p>服务器已就绪，等待 GitHub 自动部署……</p>' > "$SITE_DIR/index.html"
  chown "$DEPLOY_USER:$DEPLOY_USER" "$SITE_DIR/index.html"
  chmod 644 "$SITE_DIR/index.html"
fi

CERT_OK=0
if [ "$WEB" = caddy ]; then
  echo "==> 3/4 在 Caddy 里加上 $DOMAIN（HTTPS 由 Caddy 自动申请）"
  BACKUP="$CADDYFILE.bak-$(date +%Y%m%d-%H%M%S)"
  cp -p "$CADDYFILE" "$BACKUP"
  NEW="$(mktemp)"
  # 去掉以前加过的那一段（重复运行时），再加上最新的
  awk -v b="$MARK_BEGIN" -v e="$MARK_END" '$0==b{skip=1;next} $0==e{skip=0;next} !skip' "$CADDYFILE" > "$NEW"
  if grep -qE "^[[:space:]]*(https?://)?$DOMAIN([:,[:space:]{]|$)" "$NEW"; then
    rm -f "$NEW"; stop "Caddyfile 里已经有别人写的 $DOMAIN 配置，为了不冲突先不动。"
  fi
  cat >> "$NEW" <<CADDY

$MARK_BEGIN
# 摇一杯网站（GitHub 自动同步到 $SITE_DIR）
$DOMAIN {
	root * $SITE_DIR
	encode zstd gzip
	# 网站文件会随时更新（海报、酒谱、sw.js），让浏览器每次都先问有没有新版本（没变化只回 304）
	header Cache-Control "no-cache"
	@hidden path /.*
	respond @hidden 403
	file_server
}
$MARK_END
CADDY
  if ! "$CADDY_BIN" validate --adapter caddyfile --config "$NEW" >/tmp/caddy-validate.log 2>&1; then
    tail -5 /tmp/caddy-validate.log; rm -f "$NEW"; stop "新的 Caddy 配置检查没通过，原配置没动。"
  fi
  cat "$NEW" > "$CADDYFILE"; rm -f "$NEW"
  RELOADED=0
  if systemctl is-active --quiet caddy 2>/dev/null; then
    systemctl reload caddy && RELOADED=1
  fi
  [ "$RELOADED" = 1 ] || "$CADDY_BIN" reload --adapter caddyfile --config "$CADDYFILE" && RELOADED=1
  if [ "$RELOADED" != 1 ]; then
    cp -p "$BACKUP" "$CADDYFILE"
    stop "Caddy 重新加载失败，已恢复原来的配置（备份：$BACKUP）。"
  fi
  echo "已更新 Caddy（原配置备份在 $BACKUP）"
  for i in $(seq 1 12); do
    if curl -fsS -o /dev/null --max-time 10 --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/"; then CERT_OK=1; break; fi
    sleep 5
  done
else
  echo "==> 3/4 配置 nginx 并申请 HTTPS 证书（Let's Encrypt，免费，自动续期）"
  cat > /etc/nginx/sites-available/drink <<NGINX
server {
    listen 80;
    server_name $DOMAIN;
    root $SITE_DIR;
    index index.html;

    # 网站文件会随时更新（海报、酒谱、sw.js），让浏览器每次都先问服务器有没有新版本（没变化只回 304，很省流量）
    add_header Cache-Control "no-cache" always;

    gzip on;
    gzip_types text/css application/javascript application/json application/manifest+json image/svg+xml application/wasm;

    location ~ /\. { deny all; }
    location / { try_files \$uri \$uri/ =404; }
}
NGINX
  grep -q "application/wasm" /etc/nginx/mime.types || sed -i 's#^}#    application/wasm wasm;\n}#' /etc/nginx/mime.types
  ln -sf /etc/nginx/sites-available/drink /etc/nginx/sites-enabled/drink
  nginx -t
  systemctl enable --now nginx >/dev/null 2>&1 || true
  systemctl reload nginx
  if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then ufw allow 'Nginx Full' >/dev/null; ufw allow OpenSSH >/dev/null; fi
  if [ -d "/etc/letsencrypt/live/$DOMAIN" ]; then
    certbot --nginx -d "$DOMAIN" --non-interactive --reinstall --redirect >/dev/null 2>&1 && CERT_OK=1 || true
  fi
  if [ "$CERT_OK" = 0 ] && certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email --redirect; then
    CERT_OK=1
  fi
fi

echo "==> 4/4 生成 GitHub 部署钥匙"
HOME_DIR="$(getent passwd "$DEPLOY_USER" | cut -d: -f6)"
install -d -m 700 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "$HOME_DIR/.ssh"
AK="$HOME_DIR/.ssh/authorized_keys"
touch "$AK"
TMP="$(mktemp -d)"
ssh-keygen -q -t ed25519 -N "" -C "$KEY_TAG" -f "$TMP/key"
# 这把钥匙只能用 rsync 往网站目录写文件，不能登录、不能做别的
grep -v " $KEY_TAG\$" "$AK" > "$TMP/ak" || true
echo "command=\"$RRSYNC $SITE_DIR\",restrict $(cat "$TMP/key.pub")" >> "$TMP/ak"
install -m 600 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "$TMP/ak" "$AK"

echo
echo "================================================================"
echo " 完成！下面这一整段（从 -----BEGIN 到 END-----，两行都要）"
echo " 复制到 GitHub 仓库 Secrets，名字填 DEPLOY_SSH_KEY。"
echo " 不要发到聊天里。"
echo "================================================================"
cat "$TMP/key"
echo "================================================================"
rm -rf "$TMP"
if [ "$CERT_OK" = 1 ]; then
  echo "HTTPS：已开启 ✅  https://$DOMAIN"
elif [ "$WEB" = caddy ]; then
  echo "HTTPS：还没就绪 ⏳ Caddy 正在申请证书，通常 1 分钟内好。过一会儿打开 https://$DOMAIN 看看。"
else
  echo "HTTPS：没申请成功 ❌ 多半是域名解析还没生效（或防火墙没放行 80 端口）。"
  echo "       等 10 分钟后只需运行这一行：  sudo certbot --nginx -d $DOMAIN --agree-tos --register-unsafely-without-email --redirect"
fi
