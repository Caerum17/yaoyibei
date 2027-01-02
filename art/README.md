# 正式网页的艺术海报资源（PWA 离线可用）
- 只放 Yip 验收通过的海报：`posters/<酒品 id>/poster.webp + config.json + copy.json`。来源与测试版在 `lab/poster/`。
- `art-poster.js` 与 `fonts/` 从 `lab/poster/` 同步；新增海报时只更新 `src/template.html` 里的 `ART_POSTERS` 列表，`python3 src/build.py` 会自动生成 `sw.js` 的离线清单和缓存版本（清单和目录对不上时构建会报错）。
