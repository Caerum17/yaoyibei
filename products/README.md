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
| `volumeMl` | 否 | 容量，数字，单位 ml。酒类商品填了的话，「预填入库信息」会带上容量 |
| `price.CN` / `price.TH` | 否 | 中国参考价（人民币）/ 泰国参考价（泰铢），数字 |
| `reason` | 否 | 推荐理由，按语言写 |
| `rank` | 否 | 推荐排序，1 最靠前 |
| `url` | 否 | 购买链接，只接受 `https://` |
| `sponsored` | 否 | 商业合作标识，`true` 才显示 |

酒类材料（不是辅料）的商品会有「预填入库信息 →」，点了打开「添加一瓶酒」，品牌填成「中文名 英文名」（和品牌库一致），有容量就带上容量。

## 现有资料从哪来

2026-12-30 第一版：商品是品牌库 `src/brands.py` 里每种酒的前三个（名字和常见容量都来自品牌库，泰文名来自品牌库的泰文别名），
`tip` 原样来自修改包里的文字提示。价格、图片、推荐理由、购买链接都还没有，所以页面上不显示。
