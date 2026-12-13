# 艺术海报 V2（测试页）

- 地址：https://caerum17.github.io/yaoyibei/lab/poster/ （不链接到正式页）
- 流程：摇出酒品 → 完整海报模糊到清晰淡入 → 文案渐变浮现 → 停在完整作品。无实时撕纸。
- `art-poster.js`：引擎 `ArtPoster`，不含美术；`ArtPoster.load(dir)` 读 `dir/config.json`。
- `posters/<id>/config.json`：每款酒独立配置（海报图、字体文件、文字区 x/y/w/h、对齐、旋转、主句/副句的字体/字重/字号/最小字号/行高/字距/渐变/颜色/缩进、动画参数、`lang` 分语言覆盖）。
- Negroni 的 `poster.webp` 是从 final_reference 去掉固定文案得到的临时图，正式版请 GPT 提供无字海报。
- 没有海报的酒沿用原有结果展示。
- 旧的撕纸实验保留在 lab/tear/（V2 已取消实时撕纸）。
