# 界面主题：Vintage Press（调酒）

状态（2026-12-26）：样例在 `feat/vintage-press`，等 Yip 验收，未合并。素材是 GPT 的 `vintage_press_drink_draft_v1.zip`（概念图裁片，成片后补）。

## 文件
- `themes/vintage_press/theme.json`：GPT 交付的颜色和「口味 → 样例酒」。`python3 src/build.py` 把它嵌进页面，改颜色只改这里。
- `themes/vintage_press/theme.css`、`theme.js`、`art/`：只在选用主题时下载。换图直接替换 `art/` 里的同名文件。
- `src/template.html`：`THEMES`（选择、退回经典版）、`loadTheme()`、酒柜页的「界面主题」按钮。
- `lab/vintage/index.html`：由 build.py 生成的预览页，用只在当前标签页有效的假酒柜，不连云端、不计统计、不注册离线缓存。

## 规则
- 默认经典版。选择存在 `localStorage` 的 `yaoyibei_theme`，不进酒柜数据、不同步，和酒瓶皮肤互不影响。
- 不认识的主题、样式或脚本加载失败，都退回经典版。要下线主题，从 build.py 的 `THEME_NAMES` 删掉它再升 `sw.js` 版本号。
- 主题图片存在单独的缓存 `yaoyibei-theme`，不进安装清单；缺图时显示文字。换图后联网打开就会更新。
- 材料只有用户点确认（酒要再点保存）才写进酒柜，用的是原来的添加表单。
- 原来的摇一摇、统计数字、新手入门都在「只用我酒柜里的酒摇一杯」那一屏。

## 测试
仓库根目录 `python3 -m http.server 8765`，然后 `node tests/vintage_test.js`，截图在 `/tmp/vintage/`。
