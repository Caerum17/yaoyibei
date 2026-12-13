# 酒瓶美术皮肤 · 接入说明

依据：《摇一杯｜酒柜皮肤设计规范 V1.0》（Yip，2026-12-13）+ GPT 交付包 `yaoyibei_bottles_v1.zip`。

## 原则
- 皮肤只换酒瓶美术。全站背景、配色、导航、卡片、文字、进度条统一，不随皮肤变化。
- 切换皮肤不改库存数据；用户自拍照片优先显示；点击酒瓶照常打开编辑/记录/删除面板；无角色动画。
- 酒瓶资产（`bottles/`）与鸡尾酒海报（`art/`）是两套独立资产。

## 资产包
`bottles/v1/` = GPT 原包（manifest.json、README.md、collector/*.webp、kawaii/*.webp），400×640 透明 WebP，底部基准线 y=580。
页面直接读取 GPT 的 manifest 格式（`canvas.width/height/baseline_y` + `skins.<套>.<类>`）。

| 页面皮肤 | 资产套 | 缺图时回退 |
|---|---|---|
| 收藏家 collector（默认） | collector | 写实 SVG |
| 可爱 cute | kawaii | 原可爱 SVG |

酒种映射（App ID → GPT 类）：gin→gin, vodka→vodka, bourbon→whisky, scotch→whisky, dark_rum→rum, tequila→tequila, brandy→brandy。
白朗姆（图里是深色朗姆）、利口酒、味美思、金巴利、啤酒、起泡酒等暂用原 SVG。

Yip 2026-12-13 决定只保留这两套皮肤，霓虹/扁平/复古/写实已删除（写实 SVG 只作收藏家缺图时的回退）。

## 液面
本批是静态插画，瓶里的液面不代表库存，库存以数字和进度条为准。正式动态液面需要 GPT 另出空瓶 + 液体遮罩 + 前景层，到时再扩展 manifest。

## 显示
瓶底对齐 SVG 皮肤的基准线（150 高画布的 y=142），各瓶保持原图相对大小。

## 测试页
`lab/cabinet/`（由 `python3 src/build.py` 同时生成）：和正式页同一份代码，读你手机上真实的酒柜数据，但皮肤选择单独保存，不影响正式页。
