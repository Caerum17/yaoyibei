# 协作规则（所有 AI 开工前先读）

适用于 GPT、Codex、Claude 等任何 AI。本仓库是公开的，不要写入密码、密钥或服务器信息。

**本仓库只负责一个网站：drink.caerum.top（摇一杯，以及 `/tonight` 的《今晚不在家》）。**

## Yip 的其他项目在别处

| 网站 | 仓库 |
|---|---|
| www.caerum.top（工作室介绍页） | Caerum17/caerum-site |
| play.caerum.top（异闻馆） | Caerum17/caerum-play |
| drink.caerum.top（摇一杯、今晚不在家） | Caerum17/yaoyibei |

op.caerum.top 是公司业务，不在这些公开仓库里，动手前先问 Yip。每个仓库的上线分支都是 `main`。

## 工作流程

1. 从 `main` 新建工作分支：`feat/主题`。
2. 在工作分支上修改，让 Yip 看效果。
3. Yip 同意后才合并到 `main`。**推送到 `main` 就等于发布**，GitHub Actions 会自动部署。
4. 发布后在 GitHub 的 Actions 页面确认部署成功，再打开 https://drink.caerum.top 检查。

如果你不能推送到 GitHub，就把改好的完整文件交给 Yip，并写明仓库和文件路径。

## 注意

- 不要直接改服务器上的网站文件，下次更新会被覆盖。
- 不要更改服务器的登录、端口或账号设置。
- `index.html` 由 `python3 src/build.py` 生成，要改 `src/` 里的源文件，不要直接改它。
- 海报、酒瓶等素材的交接方式见 `docs/asset-collaboration.md`。
