# 艺术海报 V2（测试页）

- 地址：https://caerum17.github.io/yaoyibei/lab/poster/ （不链接到正式页）
- 流程：摇出酒品 → 完整海报模糊到清晰淡入 → 文案渐变浮现 → 停在完整作品。无实时撕纸。
- `art-poster.js`：引擎 `ArtPoster`，不含美术；`ArtPoster.load(dir)` 读 `dir/config.json`。
- `posters/<id>/config.json`：每款酒独立配置（海报图、字体文件、文字区 x/y/w/h、对齐、旋转、主句/副句的字体/字重/字号/最小字号/行高/字距/渐变/颜色/缩进、动画参数、`lang` 分语言覆盖）。
- Negroni 的 `poster.webp` 是从 final_reference 去掉固定文案得到的临时图，正式版请 GPT 提供无字海报。
- 没有海报的酒沿用原有结果展示。
- 旧的撕纸实验保留在 lab/tear/（V2 已取消实时撕纸）。

## 文字规范 V1.0（GPT）实现说明
- 字体：Noto Serif SC 500/400、Noto Serif Thai 500/400、Cormorant Garamond 600/500，本地 WOFF2 子集（fonts/，共约 200KB），OFL 许可文件同目录保留。子集字符见 fonts/subset-chars.json。
- 文案库更新后运行 `python3 lab/poster/tools/check_glyphs.py` 检查缺字；缺字时用 fonts.googleapis.com/css2?family=<字体>:wght@<字重>&text=<字符> 重新下载子集。
- 断行顺序：语义断行（\n）→ 短语边界 → 按词；每种都从默认字号缩到最小字号；都放不下则 `fits()` 为 false，调用方换更短文案，不用省略号。
- 规则：酒名（含「」）不拆、中文标点不在行首、开引号不在行尾、英文不截断单词、泰语按 Intl.Segmenter 分词、末行不留孤字。
- 渲染前加载字体并等待 document.fonts.ready，然后重新测量。
- 分享图：`exportImage()` 按 1080×1350 重绘海报和文字，输出 PNG。

## 新海报接入（2026-12-13 起）
- GPT 交付包放在 Google Drive；每款一个文件夹 `posters/<id>/`：`poster.webp`（无文案底图）、`config.json`（映射到本引擎 schema 的参数，原始文件放 `source/`）、`copy.json`（三语文案 + 推荐断行 `line_breaks`，可选 `sub`）。
- 每款海报的构图、字体、文字区、颜色都从自己的 config.json 读取，不做统一模板。
- 新增文案后运行 `python3 lab/poster/tools/check_glyphs.py`，缺字就按 `fonts/subset-chars.json` 重新下载子集。
- 增量同步：`python3 -I tools/asset_sync.py`（见 docs/asset-collaboration.md「增量同步与自动测试」）；自动测试：`node tools/test_posters.cjs`。新候选海报会自动出现在本页的酒品按钮里（标「候选」），也可用 `?drink=<目录名>` 直达。
