# 摇一杯｜GPT 与 Claude 长期资产协作规范

> Yip 于 2026-12-13 确认。新对话开始做美术或文案相关开发前，先读这份文档。

## 固定资产来源
- **美术资产库（Google Drive 文件夹）**：https://drive.google.com/drive/folders/1nDyu6RMFQQ_Zh8iIhDuOpMPfDghnob0J
  每款酒一个交付包（如 `mojito_v1.zip`）：`poster.webp`（无情绪文案的艺术底图）、`config.json`（文字区与排版参数）、`copy.json`（三语文案与推荐断行）、`README.md`（接入说明）。
- **原创文案总库（Google Doc）**：https://docs.google.com/document/d/1mCZtM7TUVw150BRXgYoAJU3tYYd3edV0JbwGV8pi-V0/edit
  按曼谷日期和批次追加，ID 稳定；每批附“本批 JSON”。

## 分工
- **GPT**：酒品艺术海报创作；美术方向与审美判断；字体、材质及排版规范；中泰英三语原创文案；持续更新 Drive 资产库。
- **Claude**：读取新增美术及文案资产；网页接入与程序实现；三语文字自适应排版；动画、图片导出及性能优化；测试和正式部署。

## 资产更新规则
1. 每次进行美术或文案相关开发时，先检查上述两个固定地址是否有新增内容。
2. 按酒品 ID 和文案 ID 增量导入、去重。
3. 酒品专属文案优先匹配对应酒品，通用文案进入随机候选池。
4. 文案库内的 JSON 数据作为结构化导入依据。
5. 保留文案原意，不擅自改写 GPT 创作的文字；排版问题通过断行、字号及布局参数解决。
6. 候选文案可用于测试，经过用户确认后再进入正式文案库。
7. 不同酒品保留各自独立的艺术构图、字体和材质配置。
8. 新增资产先接入测试页面，经过用户验收后再正式上线。
9. Google Drive 仅作为开发阶段的资产交付渠道，正式网页使用项目内的本地资源，保证 PWA 离线可用。
10. 两个固定资产地址及上述规则写入项目长期开发文档（本文件），避免新对话丢失协作信息。

## 实现约定（Claude）
- 测试页：`lab/poster/`（https://caerum17.github.io/yaoyibei/lab/poster/），引擎 `lab/poster/art-poster.js`。
- 每款海报：`lab/poster/posters/<酒品 id>/`
  - `poster.webp`、`copy.json`（GPT 原样；Negroni 额外有 `sub` 副句）
  - `config.json`：把 GPT 的建议参数映射到引擎 schema（字号以 1080×1350 为基准，文字区为归一化坐标）。沿用已验收的 Negroni 渲染：油墨材质 `ink`（预设 B）、墨色渐变 `color.inkGradient`、渐显动画；可按海报设置 `textAreaByLang`、`textArea.exclude`（避让区）。
  - `source/`：GPT 交付的原始文件，不改。
- 文案总库导入：把 Google Doc 导出为纯文本放到 `lab/poster/copy-src/copy-library-export.txt`，运行
  `python3 lab/poster/tools/import_copy.py lab/poster/copy-src/copy-library-export.txt` → `lab/poster/copy-library.json`（按 ID 增量合并；标签里的酒名映射到 `drinks`，空则为通用）。
- 字体：本地 WOFF2 子集在 `lab/poster/fonts/`。新增文案后运行 `python3 lab/poster/tools/check_glyphs.py`；缺字时加 `--fix` 自动补字并重新下载子集。
- 只有用户验收通过的海报和 `status` 为已确认的文案才进入正式网页；正式网页不从 Drive 或 Google Docs 读取任何内容。

## 文案视觉层级字段（Yip 2026-12-13）
不再默认“第一句 = 主句、第二句 = 副句”。文案条目（copy.json / 文案总库 JSON）可带：
- `emphasis`：`"first"`（第一句为焦点，默认）、`"second"`（第二句为焦点）、或 `{"keyword": {"zh": "自由", "en": "freedom", "th": "อิสรภาพ"}}`（指定关键词墨色加深，字号不变）。
- `visual_weight`：非焦点句相对焦点句的字号比例（如 `0.68`）。不写时用海报 config 里各语言的 `typography.<lang>.leadRatio`，让中英泰按各自字形调整，而不是机械统一字号。
- 句子的拆分用 `line_breaks.<lang>` 的两行（或 copy.json 的 `sub`）表示；引擎只换样式，不改位置：第一句在上，第二句使用 `subX/subW/subAlign`。
- 海报 config：`typography` 的 `main*` 一组是焦点样式，`sub*` 一组是铺垫样式；`color.main` / `color.inkGradient`（`applyTo: ["focus"]`）给焦点，`color.secondary` 给铺垫，`color.emphasis` 可指定关键词墨色。
- 装饰：`ornaments`（目前支持 `line`），与文字共用油墨材质；与文字重叠时自动下移（`avoidGap`）。
- 装饰细节（斜线等）按每张海报的构图单独设计：类型、位置、角度、颜色写在各自 config 的 `ornaments` 里，可以没有，也不要默认放在右下角（Yip 2026-12-13）。
