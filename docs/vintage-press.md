# 界面主题：Vintage Press（调酒）

状态（2026-12-27）：在 `feat/vintage-press`，等 Yip 验收，未合并。12 张海报是 GPT 定稿（`vintage_press_highball_v1.zip` 和 VP-fresh / sweet / rich / sour），首页小图见下，主图仍是概念图裁片。

## 文件
- `themes/vintage_press/theme.json`：GPT 交付的颜色和「口味 → 三款酒」（`drinks`，第一款每次打开先出）。`python3 src/build.py` 把它嵌进页面，改颜色只改这里。
- `themes/vintage_press/theme.css`、`theme.js`、`art/`：只在选用主题时下载。换图直接替换 `art/` 里的同名文件。
- `src/template.html`：`THEMES`（选择、退回经典版）、`loadTheme()`、右上角「主题」按钮（经典版也有）、收藏（`yaoyibei_fav`）。
- `lab/vintage/index.html`：由 build.py 生成的预览页，用只在当前标签页有效的假酒柜，不连云端、不计统计、不注册离线缓存。

## 规则
- 第一次来的人默认 Vintage Press（`DEFAULT_THEME`）。以前来过的（有任何 `yaoyibei` 开头的记录，或从旧网址带着登录过来）没选过就是经典版。第一次打开时把结果写进 `yaoyibei_theme`，之后不再改。
- 主题和收藏只存在这台手机，不进酒柜数据、不同步，和酒瓶皮肤互不影响。
- 不认识的主题、样式或脚本加载失败（5 秒）、浏览器不能存东西，都用经典版。要下线主题，从 build.py 的 `THEME_NAMES` 删掉它再升 `sw.js` 版本号；只想让新用户也默认经典，把 `DEFAULT_THEME` 改成 `"classic"`。
- 主题图片存在单独的缓存 `yaoyibei-theme`，不进安装清单；缺图时显示文字。换图后联网打开就会更新。
- 材料只有用户点确认（酒要再点保存）才写进酒柜，用的是原来的添加表单。没有新做购物清单。
- 选酒：难度 1、必需材料里只有一种酒、最多三样。同口味三款洗牌轮着出，不连续重复；「随便」在 12 款里随机。
- 原来的摇一摇、统计数字、新手入门都在「只用我酒柜里的酒摇一杯」那一屏。

## 素材尺寸
- 首页 `hero.webp`：5:3，1440×864，四边至少留 6% 安全区，图上不叠任何按钮。
- 首页小图（`vintage_press_home_v2.zip`，2026-12-26）：口味版画 384×384、`door.webp` 640×320，正片叠底；CSS 把纸底提亮，免得露出方框。
- 彩蛋贴纸 `egg.webp`：透明底 600×222，压在主图右下角手腕上，逆时针 7 度，不用正片叠底。点了换成三语回复纸片（`theme.js` 的 `eggHTML` / `joke`），回到首页恢复贴纸。
- 酒谱大图：4:5，1080×1350，通栏完整显示（390 宽屏上是 390×488），收藏和返回在图的上方，不压图。四口味 12 款都有自己的插画 `art/<id>.webp`；从酒谱列表打开的其他酒用正式海报 `art/posters/<id>/poster.webp`。
- 图上印了英文酒名，所以有主题插画的酒，酒谱页和分享图都不再另写英文名（中文、泰文写本地名）。图里不要印文案。

## 分享图
`theme.js` 的 `drawShare`：4:5 是 1080×1350，9:16 是 1080×1920（上下留出快拍界面会盖住的地方）。用和酒谱页同一张插画，整张等比放进框里，不裁；文案、酒名、二维码在下面的纸上。文案来自正式文案库，按 `segments` / `visual_weight` 排，主字不小于 44、副字不小于 36（1080 宽画布），泰文行高 1.5，放不下的不用，不改字。隐藏文案时二维码链接带 `c=u`。

## 测试
仓库根目录 `python3 -m http.server 8765`，然后 `node tests/vintage_test.js`，截图在 `/tmp/vintage/`。 接着跑 `python3 tests/qr_check.py`，解每张分享图上的二维码。
