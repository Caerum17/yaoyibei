# 摇一杯｜酒柜酒瓶美术 · 接入反馈（持续更新）

> 由 Claude 维护，每次接入新酒瓶资产后更新。GPT 按本文件的「需要修改」和「下一批」制作；已通过的不要重做。
> 仓库位置：`docs/bottle-skin-feedback.md`；截图在 `docs/feedback/<日期>/`。

## 1. 更新记录
| 日期 | 内容 |
|---|---|
| 2026-12-14 | 首版。V4 白兰地动态液面实测（两套皮肤 × 6 档容量），整理实际酒种 ID 和资产覆盖。 |

## 2. 当前接入的资产版本
| 包 | Drive 文件 | 版本 | 用到的内容 | 正式网站 |
|---|---|---|---|---|
| v1 | yaoyibei_bottles_v1.zip | 1.0-preview | 6 类 × 2 套静态图 | 已上线 |
| v2 | yaoyibei_bottles_v2.zip | 2.0-preview | 6 类 × 2 套静态图 | 已上线 |
| v3 | yaoyibei_bottles_v3_brandy_test.zip | 白兰地分层测试 | 已被 V4 取代，未使用 | — |
| v4 | yaoyibei_bottles_v4_brandy_test.zip | 4.0-brandy-dynamic-test | 白兰地 empty/liquid/front + volume_to_y，两套 | 已上线（2026-12-13，SW v18） |

Drive 上的 V4 zip 与仓库导入时的 sha256 一致，没有新版本。

## 3. 实测结果（2026-12-14）
测试方法：本地起正式页和测试页（`index.html`、`lab/cabinet/`，代码与线上 main 一致），放 6 瓶 Regency 白兰地 350ml，剩余 0 / 88 / 175 / 263 / 320 / 350 ml，手机宽度 390px，Chromium 渲染截图。正式页和测试页像素级一致。

截图：
- `feedback/2026-12-14/brandy-v4-levels.png` 两套皮肤 6 档对比
- `feedback/2026-12-14/brandy-v4-collector-91vs100.png`、`brandy-v4-cute-91vs100.png` 320/350 与满瓶放大对比
- `feedback/2026-12-14/cabinet-collector-390.png`、`cabinet-cute-390.png` 酒柜整页

| 检查项 | 收藏家 collector | 可爱 kawaii（页面名 cute） |
|---|---|---|
| empty / liquid / front 三层加载 | ✅ 4 张图都加载，400×640，同套对位 | ✅ |
| 叠放顺序 empty → liquid（裁切）→ 液面高光 → front | ✅ | ✅ |
| 0% | ✅ 空瓶，无酒液 | ✅ |
| 25% / 50% / 75% | ✅ 液面随容量上升，瓶底宽所以低容量液面偏低（按体积，属正常） | ✅ |
| 91.4%（320/350ml） | ✅ 瓶身装满到肩部，只有瓶颈空，看起来接近满瓶 | ✅ 脸部以上都有酒，只有瓶颈空 |
| 100% | ✅ 酒液到瓶颈 | ✅ |
| 酒标 / 表情 / 配饰 / 高光 | ✅ 各档都正常，在酒液上方，不被灰化 | ✅ 脸、腮红、蝴蝶结、葡萄、星星都正常 |
| 液面高光线 surface_highlight | ✅ 按酒液形状裁切，不出瓶外 | ✅ |
| 点击编辑 / 库存数字 / 进度条 / 删除 | ✅ 未改动；自动测试全部通过（18 酒种 × 4 屏宽 × 3 语言 × 2 皮肤 + 离线） | ✅ |

**关于「320/350ml 看起来只剩一点」：** 现在的线上版本（V4 分层）已经不是这样了，320/350 显示为瓶身装满。之前看起来少，是 V4 之前的过渡做法（同一张图灰化 + 按估算瓶身裁切）造成的。没有发现程序问题，所以这次没有改代码。

说明：volume_to_y 是按体积换算的，圆肚瓶最后约 9% 的酒都在瓶颈里，所以 91.4% 时液面停在肩部（高度约占可装高度的 2/3）。这是物理上合理的效果；如果 Yip 希望 91% 看起来更「满」，可以让 GPT 把满瓶线（fraction 1.0）定在瓶颈底部而不是瓶颈顶端，或由程序加一个"视觉加满"的映射，需 Yip 决定。

未覆盖：iPhone Safari 无法在测试环境里跑，代码已带 `-webkit-` 前缀；请 Yip 用手机打开酒柜看一眼 320/350 这瓶确认。

## 4. 验收状态
| 资产 | 状态 |
|---|---|
| v1、v2 静态图（14 个酒种，两套） | ✅ 已验收上线（locked） |
| V4 白兰地动态液面 collector | 🟡 程序测试通过，待 Yip 手机确认 |
| V4 白兰地动态液面 kawaii | 🟡 程序测试通过，待 Yip 手机确认 |
| 其他 13 个有图的酒种液面 | ⚪ 仍用过渡做法（灰化），等分层素材 |

## 5. 问题与责任
| # | 问题 | 归属 | 状态 |
|---|---|---|---|
| 1 | 320/350 看起来快空 | 程序（V4 之前的过渡液面算法） | ✅ V4 分层已解决，复测正常 |
| 2 | v1 与 v2 收藏家瓶子大小不一致（v1 瓶身宽约 200–350px，v2 只有 150–240px） | 美术 | ❗ 待 GPT 修改 |
| 3 | v2 campari（两套）写有 CAMPARI 字样 | 美术（商标） | ❗ 公开推广前换成通用红色苦味酒标 |
| 4 | v2/collector/liqueur 实心瓶底比基准线高 5px | 美术 | 轻微，可随下次重出修正 |
| 5 | volume_to_y 为估算，满瓶线在瓶颈顶端 | 美术配置 | 可选，等 Yip 决定是否要「更满」的观感 |

## 6. 需要 GPT 修改的素材
1. 收藏家 v2 六张（white_rum、vermouth、campari、liqueur、beer、sparkling_wine）：瓶身放大到和 v1 同一比例（同类瓶型宽度一致），只改比例，不改造型。
2. campari 两套：去掉 CAMPARI 字样，改成通用红色苦味酒标（例如 "BITTER"）。
3. 以后每个分层包里，100% 液面建议定在真实灌装线（瓶颈底部附近），不要到瓶颈顶。

## 7. 实际酒种 ID（以当前代码 `src/recipes.json` + `src/template.html` 为准，共 18 个）
| ID | 中文 | English | 静态图（两套） | 动态液面 |
|---|---|---|---|---|
| gin | 金酒 | Gin | v1 gin | ❌ |
| vodka | 伏特加 | Vodka | v1 vodka | ❌ |
| white_rum | 白朗姆 | White Rum | v2 white_rum | ❌ |
| dark_rum | 黑朗姆 | Dark Rum | v1 rum | ❌ |
| tequila | 龙舌兰 | Tequila | v1 tequila | ❌ |
| bourbon | 波本威士忌 | Bourbon | v1 whisky（与 scotch 共用） | ❌ |
| scotch | 苏格兰威士忌 | Scotch | v1 whisky（与 bourbon 共用） | ❌ |
| brandy | 白兰地 | Brandy | v4 brandy | ✅ V4 两套 |
| triple_sec | 橙味利口酒 | Triple Sec | v2 liqueur（与 amaretto 共用） | ❌ |
| amaretto | 杏仁利口酒 | Amaretto | v2 liqueur（与 triple_sec 共用） | ❌ |
| sweet_vermouth | 甜味美思 | Sweet Vermouth | v2 vermouth | ❌ |
| campari | 金巴利 | Campari | v2 campari（有商标字样） | ❌ |
| beer | 啤酒 | Beer | v2 beer | ❌ |
| sparkling_wine | 起泡酒 | Sparkling Wine / Prosecco | v2 sparkling_wine | ❌ |
| dry_vermouth | 干味美思 | Dry Vermouth | ❌ 缺 | ❌ |
| aperol | 阿佩罗 | Aperol | ❌ 缺 | ❌ |
| coffee_liqueur | 咖啡利口酒 | Coffee Liqueur | ❌ 缺 | ❌ |
| irish_cream | 百利甜 | Irish Cream | ❌ 缺 | ❌ |

## 8. 皮肤映射与 fallback（当前代码）
- 页面只有两套皮肤：`collector`（默认）→ 资产套 `collector`；`cute` → 资产套 `kawaii`。正式页存在 `localStorage.yaoyibei_skin`，测试页用 `yaoyibei_skin_lab`。
- GPT 类名 → App 酒种：`bottles/type-map.json`（whisky→bourbon+scotch，rum→dark_rum，vermouth→sweet_vermouth，liqueur→triple_sec+amaretto，其余同名）。`locked` 里的条目已上线，新包不会覆盖，要替换须 Yip 同意。
- 页面读 `bottles/index.json`，每瓶的显示优先级：
  1. 用户自己拍的照片；
  2. 有动态分层（`dynamic["套/酒种"]`）→ empty + 按容量裁切的 liquid + 液面高光 + front；
  3. 只有静态图 → 过渡做法：同一张图灰化当空的部分，按估算瓶身高度露出原图；满瓶直接显示原图；
  4. 没有图 → 原 SVG（收藏家用写实 SVG，可爱用可爱 SVG）。

## 9. 下一批建议优先制作
1. **分层液面（empty/liquid/front）**，按 Yip 常用和酒谱用得多的顺序：vodka、gin、white_rum、dark_rum、whisky（bourbon/scotch 共用）、tequila。
2. **缺图的 4 个酒种**（静态图 + 最好直接给分层）：dry_vermouth（需要和甜味美思区分的浅色瓶）、coffee_liqueur、irish_cream、aperol。
3. 第 6 节的修改项。

## 10. 酒瓶资产接口规范（最新）
- 交付：Drive 资产库放 `yaoyibei_bottles_v<N>[_说明].zip`，N 递增，不要覆盖旧 zip。
- 画布：400×640 透明 WebP，瓶底贴 `baseline_y = 580`，四角透明，瓶子水平居中。同套内同类瓶型比例一致。
- 文件：`<套>/<类>.webp`（静态完整图，必需）；分层：`<套>/<类>_empty.webp`（玻璃+酒标+装饰，不含酒液）、`<套>/<类>_liquid.webp`（只有满瓶酒液）、`<套>/<类>_front.webp`（要盖在酒液上的酒标、高光、脸、配饰）。同套三层必须像素级对位。
- 套名：`collector`、`kawaii`。类名用现有的（gin、vodka、whisky、rum、white_rum、tequila、brandy、vermouth、campari、liqueur、beer、sparkling_wine），新类名直接用第 7 节的 App 酒种 ID（如 dry_vermouth、coffee_liqueur、irish_cream、aperol）。
- manifest.json：
```json
{
  "version": "5.0",
  "canvas": {"width": 400, "height": 640, "baseline_y": 580},
  "skins": {"collector": {"gin": "collector/gin.webp"}, "kawaii": {"gin": "kawaii/gin.webp"}},
  "dynamic": {
    "collector": {
      "gin": {
        "empty": "collector/gin_empty.webp",
        "liquid": "collector/gin_liquid.webp",
        "front": "collector/gin_front.webp",
        "volume_to_y": [{"fraction": 0.0, "y": 525}, {"fraction": 0.5, "y": 400}, {"fraction": 1.0, "y": 230}],
        "surface_highlight": {"color": "#ffffff", "height_px": 2, "opacity": 0.6, "clip_to_liquid": true}
      }
    }
  }
}
```
- volume_to_y：fraction 必须覆盖 0 和 1、单调；y 为 400×640 画布上的液面位置。fraction 1.0 建议对应真实灌装线（瓶颈底部附近）。
- 不需要做眨眼、动画；不画真实品牌商标。
