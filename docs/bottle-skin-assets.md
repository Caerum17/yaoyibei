# 酒瓶美术皮肤 · 接入说明

依据：《摇一杯｜酒柜皮肤设计规范 V1.0》《持续开发与资产接入任务 V2.0》第四部分（Yip，2026-12-13）。

## 规则
- 只有两套皮肤：收藏家 collector（默认）和可爱 cute（资产套名 kawaii）。霓虹/扁平/复古/写实已删除（Yip 2026-12-13）。
- 皮肤只换酒瓶美术；全站背景、配色、字体、导航、卡片布局统一。不做眨眼、弹跳、表情等动画。
- 点酒瓶照常打开编辑/记录/删除；自拍照片优先显示；库存数字和进度条保留；切换皮肤不改库存数据。
- 静态素材里的液面不代表剩余量。收到 GPT 的空瓶/液体遮罩/前景层后再做动态液面合成。
- 资产规范：400×640 透明 WebP，baseline_y=580。没有图的酒种暂用原 SVG（收藏家→写实 SVG，可爱→可爱 SVG），不阻塞测试。
- 酒瓶资产（bottles/）与海报（art/）独立。Drive 只是交付渠道，网页只用仓库里的本地文件（PWA 离线）。
- 新资产先进测试页 lab/cabinet/；未经 Yip 确认不替换正式页。

## 液面（过渡做法，2026-12-13 Yip 反馈新图看不出剩多少）
同步脚本按透明通道估算每张图的瓶身上下沿（肩部 = 第一行宽度达到最大宽度 80%），写进 index.json 的 `fill`。
页面叠两层同一张图：底层灰化变淡 = 空的部分，上层原图按剩余比例从瓶底往上露出。满瓶时和原图一样。
这是 GPT 给出分层素材前的过渡方案；可爱皮肤的脸和装饰也会被一起变灰。
**需要 GPT 补的分层素材**（每张 400×640、baseline 580、与现图完全对位）：`<类>_empty.webp` 空瓶（玻璃+酒标+装饰，不含酒液）、`<类>_liquid.webp` 只有酒液（满瓶状态）、可选 `<类>_front.webp` 前景（酒标、高光、脸、装饰等要盖在酒液上面的部分）；manifest 里给出液体可见区域的 top/bottom y。有了这些就改成真正的动态液面。

### 分层动态液面（已支持，2026-12-13 V3 白兰地测试）
GPT 包 manifest 的 `dynamic.<套>.<类>` = {empty, liquid, front, volume_to_y[{fraction,y}]}。同步脚本校验图层和映射表（覆盖 0–1、单调），写进 index.json 的 `dynamic["<套>/<App 酒种>"]`。
页面按 empty → liquid（按剩余比例在各皮肤自己的映射表里线性插值得到 y，y 以上裁掉；0% 不显示酒液）→ 液面高光 surface_highlight（按酒液形状遮罩的细线，可选）→ front 叠加。V4 白兰地（收藏家+可爱）已替换 V3。有分层的酒不再用灰化过渡方案；其他酒暂时仍用过渡方案。

## 目录
```
bottles/
  v1/, v2/ ...        GPT 原包（manifest.json、README.md、<套>/<类>.webp），preview.jpg 不导入
  type-map.json       GPT 类名 → App 酒种 ID；locked = 已验收上线、不许新包覆盖的条目（"<套>/<酒种>": "vN"）
  sources.json        已导入包登记（zip 名、sha256、版本、时间）
  index.json          合并结果，页面只读这个：skins.<套>.<App 酒种 ID> = 路径
```

## 增量同步流程（每次有新包）
1. 在 Drive 资产库找 `yaoyibei_bottles_v*.zip`，用 Drive 连接器下载到本地。
2. `python3 tools/bottle_sync.py <zip...>`：sha256 去重 → 解压到 bottles/vN/ → 校验（manifest、尺寸、透明、四角、瓶底基准线、真实酒种 ID）→ 合并 index.json → 报告写到 lab/cabinet/bottle-report.md。有错误的图不接入。
3. 新类名没映射时报告会提醒，在 type-map.json 补上再跑一次。
4. `python3 src/build.py` 生成正式页和测试页；`python3 -m http.server 8765` 后 `node tests/cabinet_test.js` 自动测试（4 种屏宽 × 中英泰 × 两套皮肤、图片加载、出界、对齐、切换皮肤不改库存、编辑面板、断网重开）。
5. 只把 lab/cabinet/ 和 bottles/ 发布到 main 当测试页；正式 index.html 等 Yip 验收后再合并。

## 当前映射
gin→gin；vodka→vodka；whisky→bourbon, scotch；rum→dark_rum；white_rum→white_rum；tequila→tequila；brandy→brandy；vermouth→sweet_vermouth；campari→campari；liqueur→triple_sec, amaretto；beer→beer；sparkling_wine→sparkling_wine。
还没有图：aperol、coffee_liqueur、dry_vermouth（图是红色甜味美思，不适合）、irish_cream。

## 给 GPT 的美术问题记录
- v2/collector/liqueur.webp：实心瓶底在 y=575，比基准线高 5px（半透明阴影贴底）。屏幕上约 1px，已接入。
- v1 与 v2 收藏家瓶子大小不一致：v1 瓶身宽约 200–350px（如 brandy 350、gin 260），v2 只有 150–240px，同一酒柜里 v2 的瓶子明显偏小。建议 GPT 统一同类瓶型的比例。
- v2/collector/campari.webp、kawaii/campari.webp 写有 CAMPARI 字样（GPT 已注明），公开上线前需要换成通用红色苦味酒标。
