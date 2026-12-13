# 酒瓶美术皮肤 · 资产规范（实现说明）

依据：《摇一杯｜酒柜皮肤设计规范 V1.0》（Yip，2026-12-13）。

## 原则
- 皮肤只换酒瓶（造型、材质、酒标）。全站背景、配色、导航、字体、按钮、布局、酒柜卡片背景统一，不随皮肤变化。
- 切换皮肤不改动任何库存数据；皮肤选择只存在本机（localStorage `yaoyibei_skin`）。
- 动态液面、剩余 ml、进度条、用户自拍酒瓶照片照常工作（有照片的瓶子始终显示照片）。
- 酒瓶资产与鸡尾酒艺术海报（`art/`）是两套独立资产，互不引用。
- 默认皮肤：Collector（收藏家）。已经选过其他皮肤的用户保持原选择。

## 资产包结构
```
bottles/<皮肤id>/
  manifest.json
  <酒种>_full.webp    满瓶（透明背景）
  <酒种>_empty.webp   空瓶（可选，透明背景）
```
目前正式包：`bottles/collector/`。格式示例（用写实 SVG 自动生成，非正式美术）：`lab/bottles/demo-pack/`。

## 图片要求（给 GPT）
- 透明背景 PNG/WebP（正式站统一转 WebP），**同一皮肤内所有图片画布尺寸完全相同**，建议 400×600（2:3）或 800×1200。
- **统一底部基准线**：所有瓶底落在同一 y 像素（写入 manifest `baseline`），瓶子水平居中。
- 瓶子之间相对大小可以不同（矮瓶就是矮），但不要各自撑满画布。
- 液面：提供满瓶 + 空瓶两张，酒体区域位置完全一致；程序按剩余比例把满瓶从下往上裁出来叠在空瓶上。只给满瓶时，空的部分会自动压暗。
- 每张图标注液体可见区域的上沿、下沿 y 像素（写入 manifest `liquid.top / liquid.bottom`）。
- 不使用真实品牌商标；酒标写酒种名即可。

## manifest.json
```json
{
  "skin": "collector",
  "version": 1,
  "canvas": {"w": 400, "h": 600},
  "baseline": 568,
  "bottles": {
    "gin": {"full": "gin_full.webp", "empty": "gin_empty.webp", "liquid": {"top": 208, "bottom": 568}}
  }
}
```
- `liquid` 省略 = 这款瓶子不显示液面变化（只显示满瓶图）。
- 某酒种没有条目 = 自动回退显示写实 SVG，可以分批交付。

## 酒种 ID
gin, vodka, white_rum, dark_rum, tequila, bourbon, scotch, brandy, triple_sec, sweet_vermouth, dry_vermouth, campari, aperol, coffee_liqueur, amaretto, irish_cream, beer, sparkling_wine

## 测试
网址后加 `?bottlepack=lab/bottles/demo-pack/` 可让「收藏家」皮肤临时读取别的资产包（只影响这次打开，不改数据）。新包先放 `lab/bottles/<名字>/` 验收，通过后复制到 `bottles/collector/` 并在 `sw.js` 里加入离线缓存。
