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

## V2 语义层级字段（GPT 永久设计规范 2026-12-13，取代上面的旧写法，旧写法仍兼容）
先判断语义重点，再定字号、字重、墨色、字距、材质。铺垫＋升华前小后大；观点＋补充前大后小；转折突出核心；并列可等权。不得默认首句大、末句小。
新文案和 copy.json 必须带：
- `segments.<lang>`：语义分段数组，拼起来必须等于原文（空白除外）。引擎只用它决定分块，不改字。
- `emphasis.<lang>`：焦点段的零基索引数组，如 `[1]`。三语应一致。
- `visual_weight.<lang>`：与 segments 一一对应，最大值 1，如 `[0.68, 1]`。非焦点段字号 = 自身权重 / 焦点权重 × 焦点字号；焦点段用 config 的 `main*` 样式和 `color.main`/墨色渐变（墨色更深），铺垫段用 `sub*` 样式和 `color.secondary`。
- 断行：每段在自己的块里独立断行；`line_breaks.<lang>` 能拼回某一段时作为该段的推荐断行。
- 三段以上：焦点段单独成块（焦点在首段 → [焦点][其余]；否则 [焦点前的铺垫][焦点及其后]）。
- 旧条目的修订用 ID 匹配的增量补丁（文档里单独的 `{ "id": ... }` 对象），只合并排版字段，不改文案和审核状态。
- 引擎入口：`ArtPoster.textFromCopy(copy, lang, names)`。

## 增量同步与自动测试（V2.0 第五、六条）
1. 下载（Claude 用 Google Drive 连接器）：美术资产库里每个 zip 存为 `assets-inbox/<Drive文件ID>__<文件名>`，列表存 `assets-inbox/drive-listing.json`；文案库 Doc 导出纯文本覆盖 `lab/poster/copy-src/copy-library-export.txt`。`assets-inbox/` 不进仓库。
2. `python3 -I tools/asset_sync.py`：
   - 去重：同一 Drive 文件且 sha256 未变 → 跳过；内容与其他包相同 → 记为重复。
   - 海报包（含 poster.webp + config.json）：解压到临时目录，校验四个文件齐全、JSON 可解析、`recipe_id` 是真实酒品 ID、底图是 WebP 且比例与 canvas 一致、体积、三语文案、segments/emphasis/visual_weight。
   - 接入：新酒 → `lab/poster/posters/<id>/`；已有同款（含已验收）→ 新版本放 `<id>-v<N>/`，从不覆盖已验收版本。GPT 原始文件放 `source/`，config 只做机械映射（字体文件、油墨 B、副句默认样式），不改构图。
   - 酒瓶包（含 manifest.json）：只登记，由酒柜流程 `tools/bottle_sync.py` 接入 `lab/cabinet/`。
   - 文案库按 ID 增量导入 + 补丁合并，并把补丁同步到同 ID 的海报 copy.json；缺字自动补字体子集。
   - 输出：`lab/assets-index.json`（资产索引）、`lab/poster/posters/index.json`（测试页列表，候选海报自动出现）、`lab/sync-report.md`（成功/失败报告，失败时退出码 1）。
3. `node tools/test_posters.cjs <截图目录>`（先在仓库根目录 `python3 -m http.server 8766`）：每张海报 × 中英泰 × 320/375/390/430 宽度，检查放得下、字体真正加载无缺字、层级比例等于 visual_weight、分享图导出、控制台错误；再回归正式页（酒谱加载、已上线海报显示、sw.js 离线清单）。
4. 美术本身的问题（构图、颜色、文字区被画面挡住等）记录资产名、版本、截图交给 GPT 修订，不自行改艺术方向。

### 副句颜色和对比度初筛（2026-12-27）

- 引擎的副句（铺垫段）颜色取 `color.secondary`，没有才取 `color.sub`。GPT 新包请直接写 `color.secondary`；只写 `sub` 时，导入脚本对浅色主句沿用 `sub`，对深色主句仍用默认深棕 `#2E211A`。包里写明的 `secondary` 和 `gradient` 一律照用。
- 正式海报 `art/posters/<id>/config.json` 会被 `tools/ship_posters.py` 用 `lab/poster/posters/<id>`（有多个版本时取最高版本）覆盖，所以改正式配置时要同时改 lab 里对应的那份；`source/` 是 GPT 原包，不改。
- 导入后、发布前跑一次初筛（只读，不改文件）：`python3 -I tools/contrast_check.py lab/poster/posters`；不带参数时检查全部正式海报，也可以指定单张目录。
- 它把文字区切成小格，算副句颜色和底图（含 `scrim` 衬底）的 WCAG 对比度，取三语里最低的中位数，**低于 3:1 列为「需复核」**。这只是初筛，不考虑文字具体落点、字号和油墨材质：列出的要打开中英泰预览看过再决定，不自动改色；没列出的也不等于已通过审美验收。

## 直接上线（Yip 2026-12-14，取代“先测试页、验收后上线”）
同步 → 自动测试通过 → `python3 -I tools/ship_posters.py` 发布到 art/ 并更新 ART_POSTERS 与 sw.js → 推送。同一款酒的新版本也直接替换正式版（旧版本留在 lab/ 和 git 历史里）。

## Drive 分区与草稿（Yip 2026-12-15）
- Drive 美术资产目录分区：`00_recipes 酒谱数据`（folder 1vnJVa4IPPh8gH6V_hI51W1tek-oDi7Bl：recipes.json、recipe-index.json）、`01_待接入资产`（1sC55DycQZgWG-BXlRnMa5UHjQUBxTR0-）、`02_正式接入资产`（1tNbsmlJMZTkR_m6Vphusd_IDWCMINRg3）、`03_历史版本`（1W7KI6pUTXY111lujW98F7RNU4kryA4-W，不读取）。说明见 docs/drive-asset-folders.md（Drive 根目录同名 README）。
- 酒谱同步：`python3 tools/recipes_for_drive.py <目录>` 生成 recipes.json + recipe-index.json，打印「sha+上线海报列表」；与 Drive 上 recipe-index.json 的 source_sha256 / posters_live 不同时，删掉旧文件重新上传（Drive 连接器不能改文件内容，只能删旧传新）。
- 草稿包 `<酒名>_draft_vN.zip`：真实酒谱 ID 不是保存条件。asset_sync 按 recipe_id → id → 酒名 → 文件名匹配真实 ID；匹配不上记为「待匹配」（pending_id），每次运行重试，不会丢。
- GPT 上传的文件 Drive 连接器不能移动，根目录旧包原地保留；接入后的归档由 Claude 只对自己创建的文件操作。
