# 材料选购参考（商品推荐资料）

酒谱里点材料名、Vintage Press 里点材料，会看到「选购参考」。里面的商品全部来自 `products/index.json`，
图片放在 `products/img/`。**更新商品只需要改这两处，不用运行 `src/build.py`**，推到 main 后几分钟上线。

改完先跑一下检查：`python3 tools/products_check.py`（会指出材料 ID 写错、ID 重复、图片不存在、链接不是 https 等问题）。

## 规则

- **没填的字段一律不显示**，不会出现空白占位。没有价格就不显示价格，没有图片就不显示图片。
- 不要凭记忆填价格、容量或推荐理由，只填核实过的资料。
- 名字按「当前语言 → 英文 → 中文」取第一个有的。文字提示 `tip` 和推荐理由 `reason` 只显示当前语言写了的。
- 同一种材料下按 `rank` 从小到大排；没有 `rank` 的排在最后，按文件里的先后。
- `sponsored: true` 会在商品旁显示「合作推荐 / Sponsored」，购买链接会带 `rel="sponsored"`。有商业合作的商品必须标上。

## 结构

```json
{
  "schema": 1,
  "materials": {
    "gin": { "tip": { "zh": "蓝色方瓶 · Bombay Sapphire", "en": "Bombay Sapphire", "th": "" } }
  },
  "products": [
    {
      "id": "bombay-sapphire-700",
      "material": "gin",
      "brand": "Bombay Sapphire",
      "name": { "zh": "孟买蓝宝石", "en": "Bombay Sapphire", "th": "" },
      "image": "products/img/bombay-sapphire-700.webp",
      "volumeMl": 700,
      "price": { "CN": 158, "TH": 690 },
      "reason": { "zh": "…", "en": "…", "th": "…" },
      "rank": 1,
      "url": "https://…",
      "sponsored": false
    }
  ]
}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `materials.<材料ID>.tip` | 否 | 这种材料的通用选购提示，按语言写 |
| `id` | 是 | 商品 ID，只用小写字母、数字和 `-`，不能重复 |
| `material` | 是 | 材料 ID，必须是 `src/recipes.json` 里 `ingredients` 的键（如 `gin`、`tonic`） |
| `brand` | 否 | 品牌。和名字重复时不显示 |
| `name` | 是 | `zh` / `en` / `th`，至少写一种 |
| `image` | 否 | 站内相对路径，建议 `products/img/<id>.webp`，正方形，约 300×300 |
| `volumeMl` | 否 | 容量，数字，单位 ml。酒类商品填了的话，加入酒柜时会带上容量 |
| `price.CN` / `price.TH` | 否 | 中国参考价（人民币）/ 泰国参考价（泰铢），数字 |
| `reason` | 否 | 推荐理由，按语言写 |
| `rank` | 否 | 推荐排序，1 最靠前 |
| `url` | 否 | 购买链接，只接受 `https://` |
| `sponsored` | 否 | 商业合作标识，`true` 才显示 |
| `shelf` | 否 | 货架上的泰文名，中文和英文界面会一起显示，方便对照包装 |
| `channel` | 否 | 购买链接上的店名（如 `Big C`），不填显示「购买链接」 |
| `extra` | 否 | 第二个渠道，写成 `["店名", "https://…"]` |
| `brandNote` | 否 | `true` 时提示「部分 7-Eleven 有这个品牌，规格以门店为准」 |

同一种材料只大图展示 `rank` 最小的一个，其余收在「看看其他选择」里。酒类材料下有「我有这瓶，加入酒柜」，点了直接按商品的英文名和容量放进酒柜；辅料是「我有这个」。

## 现有资料从哪来

2026-12-30 第一版：商品是品牌库 `src/brands.py` 里每种酒的前三个。
2026-12-31 泰国版：加入泰国超市常见的辅料、货架泰文名、选购提示和商品目录链接。链接只表示有目录记录，不代表现货。
**商品图是第三方图片，只供内部预览；正式发布前要换成自己拍的或有许可的图，并核对当地包装。**
