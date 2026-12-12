# 撕纸实验室（独立测试页）

- 地址：https://caerum17.github.io/yaoyibei/lab/tear/ （不链接到正式页，不进 service worker 缓存清单）
- `tear-engine.js`：撕纸引擎 `TearPoster`，不含任何美术。
- `compositions.js`：每款酒的构图配置（字段说明在文件顶部）。正式资产到位后按同样字段填写。
- `assets/`：临时测试图，**不是正式美术**。

## 接入正式站的计划（待 GPT 资产到位后）
1. `doShake()` 选出酒谱 r 后，如果 `COMPOSITIONS[r.id]` 存在 → 用 `new TearPoster(el, comp)` + `setText(moodLine 的两句)`；
   不存在 → 继续用现在的 `showMood(r)`。
2. 酒谱 `#result` 照常渲染在下方，随时可看，不依赖撕纸是否完成。
3. 引擎和资产加入 sw.js 缓存，保持离线可用。
