# 摇一杯｜酒品艺术海报 — 目录说明（Claude 维护，2026-12-15）

## 分区
- 00_recipes 酒谱数据：网站当前真实酒谱。recipes.json 是仓库 src/recipes.json 原样；recipe-index.json 是精简索引（id、中英泰酒名、材料、has_poster 是否已有正式海报）。网站酒谱或海报变化时由 Claude 更新。不需要再访问 GitHub。
- 01_待接入资产：GPT 新完成的海报包和酒瓶包都放这里，包括草稿。命名：<酒名英文小写下划线>_v<N>.zip 或 <酒名>_draft_v<N>.zip。
- 02_正式接入资产：Claude 接入正式网站后的归档（Claude 维护）。
- 03_历史版本：被新版本替换的旧包（Claude 不再读取）。
- 根目录里 2026-12-15 之前的包保持原位，Claude 照常识别，不用搬。

## 规则
- 真实酒谱 ID 只是接入网站的条件，不是保存美术的条件。config.json 的 recipe_id 尽量用 recipe-index.json 里的 id；不确定可以留空或写酒名，Claude 会按 id、英文名、中文名、文件名统一匹配。匹配不上的包会登记为“待匹配”，不会丢。
- 每个海报包：poster.webp（无字底图，1080×1350）、config.json、copy.json（三语 + segments / emphasis / visual_weight）、README.md。
- 字体请用项目已打包的：Noto Serif SC 400/500、Noto Serif Thai 400/500、Cormorant Garamond 500/600（含斜体）。其他字体会被替换为最接近的。
