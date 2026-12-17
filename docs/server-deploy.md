# 把「摇一杯」放到自己的服务器：drink.caerum.top

GitHub Pages（https://caerum17.github.io/yaoyibei/）保持不变。配好之后，每次 main 更新，
GitHub 会自动把同一份网站同步到服务器，两边内容一样。

- 服务器：阿里云泰国「轻量应用服务器」Ubuntu-oweo，Ubuntu 26.04，公网 IP `47.87.82.130`
- 网站目录：`/var/www/drink`
- 网页服务器：服务器上已经在跑 **Caddy**（op.caerum.top 用的），脚本在它的 Caddyfile 末尾加一段
  `drink.caerum.top`（前后有 `# >>> yaoyibei` 标记，原文件自动备份成 `Caddyfile.bak-日期`），
  HTTPS 由 Caddy 自动申请和续期。若 80/443 空着，脚本改用 nginx + Let's Encrypt。
- 同步方式：GitHub Actions（`.github/workflows/deploy-server.yml`）用 rsync over SSH，
  登录用户 `deploy`，它的钥匙被限制成只能往 `/var/www/drink` 写文件（rrsync），不能登录 shell。

## 一次性配置（按顺序，一步一步来）

### 第 1 步：域名解析
在管理 `caerum.top` 的地方（阿里云「云解析 DNS」或你买域名的网站）加一条记录：

| 记录类型 | 主机记录 | 记录值 |
|---|---|---|
| A | `drink` | `47.87.82.130` |

TTL 默认即可。生效一般几分钟，最长可能要 1 小时。

### 第 2 步：防火墙放行 80 和 443
阿里云控制台 → 轻量应用服务器 → `Ubuntu-oweo` → 「防火墙」标签 → 添加规则，加两条：

- 应用类型 HTTP，端口 `80`，协议 TCP，来源 `0.0.0.0/0`
- 应用类型 HTTPS，端口 `443`，协议 TCP，来源 `0.0.0.0/0`

（已经有的就不用重复加。）

### 第 3 步：合并 GitHub 上的 PR
打开 PR 页面，点绿色的 **Merge pull request** → **Confirm merge**。

### 第 4 步：在服务器上运行一键配置
阿里云控制台 → 轻量应用服务器 → `Ubuntu-oweo` → 右上角蓝色「远程连接」→ 立即登录（Workbench）。
用「远程连接」而不是「命令助手」，因为最后要从窗口里复制一段钥匙。在黑色窗口里粘贴这一行，回车：

```
curl -fsSL https://raw.githubusercontent.com/Caerum17/yaoyibei/main/deploy/setup-server.sh | sudo bash
```

大约 1–2 分钟。最后会打印一大段：

```
-----BEGIN OPENSSH PRIVATE KEY-----
……很多行……
-----END OPENSSH PRIVATE KEY-----
```

把这一整段（包括 BEGIN 和 END 两行）复制下来，下一步要用。**不要发到聊天里。**

如果它提示「80/443 端口被……占用」或「什么都没改」，脚本会自动停下、不动任何东西，把截图发给 Claude 就行。

最后一行如果写「HTTPS：已开启 ✅」就成功了；如果是 ❌，多半是第 1 步还没生效，
等 10 分钟后把它提示的那一行命令再运行一次即可。

（可以重复运行；
每运行一次会换一把新钥匙，记得把新的再贴进 GitHub。）

### 第 5 步：把钥匙放进 GitHub
打开 https://github.com/Caerum17/yaoyibei/settings/secrets/actions
→ **New repository secret**
→ Name 填 `DEPLOY_SSH_KEY`，Secret 粘贴第 4 步复制的整段 → **Add secret**。

### 第 6 步：第一次同步
打开 https://github.com/Caerum17/yaoyibei/actions/workflows/deploy-server.yml
→ 右边 **Run workflow** → 绿色 **Run workflow**。等一分钟，变成绿色对勾就好了。

### 第 7 步：打开看看
https://drink.caerum.top

## 之后
- 什么都不用做：每次 main 有更新（包括每日资产接入），都会自动同步到服务器。
- 想看同步记录：GitHub 仓库 → Actions → 「部署到 drink.caerum.top」。
- 酒柜数据存在浏览器里，按网址分开：新网址第一次打开是空酒柜。用「家庭共享」的邀请码加入同一个家，
  就能把云端的酒柜同步过来。
- 分享图上的二维码会指向你当前打开的网址（在 drink.caerum.top 分享就指向 drink.caerum.top）。
- 换服务器 IP：仓库 Settings → Secrets and variables → Actions → Variables 加 `DEPLOY_HOST`。
