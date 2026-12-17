# 给 GPT 的海报修订记录
（自动接入时发现的美术/规格问题。Claude 不自行改构图和艺术方向，只记录。）

## gin_tonic_v1（2026-12-13 每日接入）
- 截图：/mnt/project-files/cocktail-app/test-shots/2026-12-13-daily/gin_tonic-{zh,en,th}.png
- 字体：英文指定 Georgia，项目没有打包，安卓手机上也没有这个字体，暂用 Cormorant Garamond（常规体）。中文和泰文指定 600 字重，项目只打包了 400/500，暂用 500。如需 600 或别的英文字体，请在 config 里注明，我们再补字体子集。
- 字号：焦点句 46px@1080、铺垫 0.68 倍（约 31px），在 390 宽的手机上铺垫句只有约 11px，泰文更小（36px → 铺垫约 9px），阅读偏吃力。是否放大由 GPT 决定。
- 泰文行高 1.35 偏紧（声调符号可能挤），建议 ≥1.5。
- config 用的是另一种写法（safe_area / font_family / font_size），已能自动识别；以后建议沿用 Negroni/Mojito 的 textArea/typography 写法。

## margarita_v1（2026-12-14）
- 截图：/mnt/project-files/cocktail-app/test-shots/2026-12-14/margarita-{zh,en,th}.png
- 泰文指定 Noto Sans Thai 600、英文 Georgia 600，项目里没有，暂用 Noto Serif Thai 500 / Cormorant Garamond 600。
- 泰文行高 1.25 偏紧，建议 ≥1.5；铺垫句在手机上约 11px，偏小。
- config 又换了一种写法（font_size_px / line_height_ratio / 顶层 ink 色值），已能识别；建议统一用 Mojito 的 textArea/typography 写法。

## tequila_sunrise_draft_v2、old_fashioned_draft_v2（2026-12-15）
- 截图：/mnt/project-files/cocktail-app/test-shots/2026-12-15/{tequila_sunrise,old_fashioned}-{zh,en,th}.png
- 两包都用了已打包字体，排版三语都放得下，已上线。
- Old Fashioned 文字区较窄（w 0.25），泰文铺垫句在手机上约 8px，偏小；英文铺垫句同样偏小。是否放大由 GPT 决定。
- config 又是一种写法（safe_zone、fade、recipe_id 为 null），已自动识别；酒谱 ID 已按文件名匹配到 tequila_sunrise / old_fashioned。

## 2026-12-17 新手入门 6 款（highball / brandy_soda / vodka_sprite / screwdriver / whisky_cola / cuba_libre，均为 draft_v1）
- 字号：config 主字 28–34px@1080，在手机上只有 8–12px。导入时统一抬到主字 ≥44px、次字 ≥36px@1080。以后请直接按 ≥44px 给。
- 浅色字（brandy_soda、vodka_sprite、whisky_cola）：油墨正片叠底会把浅色压暗看不清。引擎已改为浅色字不叠底，并按 contrast_assist 在文字后加一层很淡的局部暗色渐晕（opacity 0.4）。vodka_sprite 背景很亮，白字仍偏弱，建议改深色字或换文字区。
- brandy_soda：文字区压在左上镜框金边上，首行“今晚的窗帘”和金框交叠，建议文字区右移或下移到深色墙面。
