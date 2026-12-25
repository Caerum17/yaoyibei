# 协作规则（所有 AI 开工前先读）

适用于 GPT、Codex、Claude 等任何 AI。本仓库是公开的，不要写入密码、密钥或服务器信息。

## 这个仓库有两个网站

| 网站 | 上线分支 | 怎么上线 |
|---|---|---|
| drink.caerum.top（摇一杯、今晚不在家） | `main` | 合并到 `main` 后，GitHub Actions 自动部署 |
| www.caerum.top（Caerum 工作室介绍页） | `caerum-site` | 推送后几分钟内自动更新 |

两个分支是两个不同的网站，**不要互相合并**。
op.caerum.top 和 play.caerum.top 不在本流程内，动手前先问 Yip。

## 工作流程

1. 先确认要改哪个网站，再从它的上线分支新建工作分支：`feat/drink-主题` 或 `feat/www-主题`。
2. 在工作分支上修改，让 Yip 看效果。
3. Yip 同意后才合并到上线分支。**推送到上线分支就等于发布。**
4. 发布后打开网站确认。www 可以看 https://www.caerum.top/version.txt ，编号应与 `caerum-site` 最新提交一致。

如果你不能推送到 GitHub，就把改好的完整文件交给 Yip，并写明网站、分支和文件路径。

## 不要做的事

- 不要直接改服务器上的网站文件，下次更新会被覆盖。
- 不要运行 `caerum-site` 分支里的 `deploy/update.sh`，它已停用。
- 不要更改服务器的登录、端口或账号设置。

## 改 drink 时注意

- `index.html` 由 `python3 src/build.py` 生成，要改 `src/` 里的源文件，不要直接改它。
- 海报、酒瓶等素材的交接方式见 `docs/asset-collaboration.md`。

## 改 www 时注意

- 页面标题要以 `Caerum` 开头，`img/` 里至少保留 5 个文件，否则自动更新会拒绝上线。
