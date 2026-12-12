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

## Negroni art-v1（GPT 试制资产）
- 素材：`assets/posters/negroni/`（front / under / final_reference / config.json / README.md 原样保存）。
- config.json → 引擎配置的映射（见 compositions.js 的 `negroni`）：
  - `final` 两点 → `finalFold`（最终折线），`flapTip` → `flapTip`，`finalLift` 原样；
  - `width`（原值按海报高度量）→ 换算为海报宽度比例 `[0.48, 0.3]`，方向微调为 168°，加 `endRound` 让撕口末端收圆以贴合 revealPolygon；
  - `textArea` → `reveal`（分语言字体/行高、h 限高自动缩字、minSize）。
- 调试开关会画出：美术给的参考揭露区（绿虚线）、最终折线和翘片尖端（黄）。
- 「叠加 final_reference 对照」只是对照用；动画结束时画面由引擎实时绘制，不替换成效果图。
