"""复古酒谱海报入库：python3 -I tools/press_sync.py [GPT 交付目录]
把 <酒谱 id>-<zh|en|th>.(jpg|png|webp)（1080×1872）压成 WebP 放进 themes/vintage_press/press/，再检查 300 张是否齐全。
可以只交几张，替换同名的。换过图以后把 themes/vintage_press/theme.js 的 PRESS_V 加一，看过旧图的手机才会换新图。
不带参数时只检查。需要 Pillow。"""
import json, pathlib, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "themes/vintage_press/press"
SIZE, QUALITY = (1080, 1872), 82  # 82：约为原 JPEG 的七成，手机上看不出文字差别
want = {f"{r['id']}-{l}" for r in json.loads((ROOT / "src/recipes.json").read_text())["recipes"] for l in ("zh", "en", "th")}


def convert(f):
    im = Image.open(f)
    if im.size != SIZE:
        return f"{f.name} 尺寸是 {im.size}，应为 {SIZE}"
    im.convert("RGB").save(OUT / f"{f.stem}.webp", "WEBP", quality=QUALITY, method=6, use_sharp_yuv=True)


bad = []
if len(sys.argv) > 1:
    src = [f for f in sorted(pathlib.Path(sys.argv[1]).iterdir()) if f.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp")]
    bad += [f"{f.name} 不是现有酒谱" for f in src if f.stem not in want]
    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor() as ex:
        bad += filter(None, ex.map(convert, [f for f in src if f.stem in want]))
have = {f.stem: f for f in OUT.glob("*.webp")}
bad += [f"缺 {n}" for n in sorted(want - set(have))] + [f"多余 {n}" for n in sorted(set(have) - want)]
bad += [f"{n} 尺寸不对" for n, f in have.items() if Image.open(f).size != SIZE]
print(f"{len(have)} 张，共 {sum(f.stat().st_size for f in have.values()) / 1e6:.1f} MB，{len(bad)} 个问题", *bad, sep="\n")
sys.exit(bool(bad))
