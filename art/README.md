# 正式网页的艺术海报资源（PWA 离线可用）
- 只放 Yip 验收通过的海报：`posters/<酒品 id>/poster.webp + config.json + copy.json`。来源与测试版在 `lab/poster/`。
- `art-poster.js` 与 `fonts/` 从 `lab/poster/` 同步；新增海报时同时更新 `src/template.html` 里的 `ART_POSTERS` 列表和 `sw.js` 的预缓存列表。
