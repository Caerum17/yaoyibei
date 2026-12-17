#!/usr/bin/env bash
# 摇一杯 · 服务器一键配置（Ubuntu，root 运行）
#   sudo bash setup-server.sh
# 做的事：装 nginx + certbot + rsync → 建部署用户 deploy（只能往 /var/www/drink 同步文件）
#       → 配 nginx 托管 drink.caerum.top → 申请 HTTPS 证书 → 打印给 GitHub 用的部署私钥
# 可以重复运行：每次运行都会换一把新的部署钥匙（旧的作废），记得把新的贴进 GitHub。
set -euo pipefail

DOMAIN="${DOMAIN:-drink.caerum.top}"
SITE_DIR="${SITE_DIR:-/var/www/drink}"
DEPLOY_USER="${DEPLOY_USER:-deploy}"
KEY_TAG="github-actions-deploy"

if [ "$(id -u)" != 0 ]; then echo "请用 root 运行：sudo bash $0"; exit 1; fi

# 服务器上如果已经有别的网站程序（不是 nginx）占着 80/443 端口，先停下来，免得把它弄坏
BUSY="$(ss -ltnpH '( sport = :80 or sport = :443 )' 2>/dev/null | grep -v '"nginx"' || true)"
if [ -n "$BUSY" ]; then
  echo "⚠️  80/443 端口已经被别的程序占用了（不是 nginx），为了不影响它，这次先不继续："
  echo "$BUSY"
  echo "请把上面几行截图发给 Claude，我来改成和它共存的方案。"
  exit 1
fi

echo "==> 1/5 安装 nginx、certbot、rsync"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq nginx rsync certbot python3-certbot-nginx >/dev/null
RRSYNC="$(command -v rrsync || true)"
[ -n "$RRSYNC" ] || { echo "找不到 rrsync（rsync 包应自带），请把这行截图发给 Claude"; exit 1; }

echo "==> 2/5 建部署用户 $DEPLOY_USER 和网站目录 $SITE_DIR"
id "$DEPLOY_USER" >/dev/null 2>&1 || useradd --create-home --shell /bin/bash "$DEPLOY_USER"
mkdir -p "$SITE_DIR"
chown "$DEPLOY_USER:$DEPLOY_USER" "$SITE_DIR"
chmod 755 "$SITE_DIR"
if [ ! -e "$SITE_DIR/index.html" ]; then
  echo '<!doctype html><meta charset="utf-8"><title>摇一杯</title><p>服务器已就绪，等待 GitHub 自动部署……</p>' > "$SITE_DIR/index.html"
  chown "$DEPLOY_USER:$DEPLOY_USER" "$SITE_DIR/index.html"
fi

echo "==> 3/5 配置 nginx"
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

echo "==> 4/5 申请 HTTPS 证书（Let's Encrypt，免费，自动续期）"
CERT_OK=0
if [ -d "/etc/letsencrypt/live/$DOMAIN" ]; then
  certbot --nginx -d "$DOMAIN" --non-interactive --reinstall --redirect >/dev/null 2>&1 && CERT_OK=1 || true
fi
if [ "$CERT_OK" = 0 ]; then
  if certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email --redirect; then
    CERT_OK=1
  fi
fi

echo "==> 5/5 生成 GitHub 部署钥匙"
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
else
  echo "HTTPS：没申请成功 ❌ 多半是域名解析还没生效（或安全组没放行 80 端口）。"
  echo "       等 10 分钟后只需运行这一行：  sudo certbot --nginx -d $DOMAIN --agree-tos --register-unsafely-without-email --redirect"
fi
