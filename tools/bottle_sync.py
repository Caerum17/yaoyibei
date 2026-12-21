#!/usr/bin/env python3
"""酒瓶美术资产增量同步。

用法:
  python3 tools/bottle_sync.py [zip ...]    # 导入新的 GPT 酒瓶包（可多个），然后重建索引并校验
  python3 tools/bottle_sync.py              # 只重建索引并校验已导入的包

Drive 下载由 Claude 用 Google Drive 连接器完成（下载到本地 zip），本脚本只处理本地文件。
做的事:
  1. 用 sha256 去重：同一个 zip 不会导入两次；包名里的版本号 (vN) 决定目录 bottles/vN/。
  2. 解压到 bottles/vN/（原样保留 GPT 的 manifest.json / README.md，preview.jpg 不进网页）。
  3. 校验：manifest JSON、画布尺寸、文件存在、WebP RGBA 透明背景、四角透明、瓶底贴基准线、类名能映射到真实 App 酒种 ID。
  4. 按版本顺序合并成 bottles/index.json（新版本覆盖同一酒种，bottles/type-map.json 的 locked 除外）。
  5. 报告写到 lab/cabinet/bottle-report.md 并打印。
"""
import hashlib, json, pathlib, re, sys, zipfile, datetime
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
B = ROOT / "bottles"
SRC = B / "sources.json"
CANVAS = (400, 640); BASELINE = 580; TOL = 3

def app_types():
    t = (ROOT / "src" / "template.html").read_text()
    body = t[t.index("const BOT={"):t.index("};", t.index("const BOT={"))]
    return re.findall(r"\n\s*(\w+):\[", body)

def fill_range(im):
    """估算瓶身（可装酒部分）的上下沿 y：从上往下找第一行宽度达到最大宽度 80% 的位置当作肩部。
    用于在静态图上按库存比例显示液面（GPT 给出分层素材前的过渡做法）。"""
    a = im.getchannel("A").point(lambda v: 255 if v > 24 else 0); w, h = im.size
    px = a.load(); widths = []
    for y in range(h):
        xs = [x for x in range(0, w, 2) if px[x, y]]
        widths.append(xs[-1] - xs[0] if xs else 0)
    mx = max(widths); bot = max(y for y in range(h) if widths[y])
    top = next(y for y in range(h) if widths[y] >= mx * 0.8)
    top = top + (bot - top) * 0.06; bot = bot - (bot - top) * 0.04  # 留出肩部弧线和瓶底厚度
    return [round(top), round(bot)]

def vnum(name):
    m = re.search(r"_v(\d+)", name); return int(m.group(1)) if m else None

def main(zips):
    report, errs, warns = [], [], []
    sources = json.loads(SRC.read_text()) if SRC.exists() else []
    known = {s["sha256"] for s in sources}
    for z in map(pathlib.Path, zips):
        sha = hashlib.sha256(z.read_bytes()).hexdigest()
        name = z.name if z.suffix == ".zip" else z.name + ".zip"
        if sha in known:
            report.append(f"- 跳过 {name}：已导入过（内容相同）"); continue
        with zipfile.ZipFile(z) as zf:
            names = zf.namelist()
            if any(n.startswith("/") or ".." in n for n in names):
                errs.append(f"{name}: 压缩包里有不安全的路径，拒绝导入"); continue
            man = json.loads(zf.read("manifest.json"))
            v = vnum(name) or int(str(man.get("version", "0")).split(".")[0] or 0)
            if not v: errs.append(f"{name}: 看不出版本号"); continue
            dest = B / f"v{v}"
            if dest.exists() and any(s["dir"] == f"v{v}" for s in sources):
                warns.append(f"{name}: v{v} 已存在但内容不同，按修订版覆盖 bottles/v{v}/")
            dest.mkdir(parents=True, exist_ok=True)
            for n in names:
                if n.endswith("/") or n.endswith("preview.jpg"): continue
                out = dest / n; out.parent.mkdir(parents=True, exist_ok=True); out.write_bytes(zf.read(n))
        sources = [s for s in sources if s["dir"] != f"v{v}"]
        sources.append({"zip": name, "sha256": sha, "dir": f"v{v}", "version": man.get("version"), "status": man.get("status"),
                        "imported": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")})
        report.append(f"- 导入 {name} → bottles/v{v}/")
    sources.sort(key=lambda s: int(s["dir"][1:]))
    SRC.write_text(json.dumps(sources, ensure_ascii=False, indent=1))

    tm = json.loads((B / "type-map.json").read_text()); ids = set(app_types())
    for cat, apps in tm["map"].items():
        for a in apps:
            if a not in ids: errs.append(f"type-map: {cat} → {a} 不是 App 里的酒种 ID")
    index = {"canvas": {"width": CANVAS[0], "height": CANVAS[1], "baseline_y": BASELINE}, "skins": {k: {} for k in tm["skins"]}, "from": {}, "fill": {}, "dynamic": {}}
    for s in sources:
        d = B / s["dir"]; man = json.loads((d / "manifest.json").read_text())
        c = man.get("canvas", {})
        if (c.get("width"), c.get("height"), c.get("baseline_y")) != (*CANVAS, BASELINE):
            errs.append(f"{s['dir']}: manifest 画布 {c} 与规范 400×640 / baseline 580 不符")
        for skin, files in man.get("skins", {}).items():
            if skin not in index["skins"]: warns.append(f"{s['dir']}: 皮肤 {skin} 不在首发范围，未接入"); continue
            for cat, f in files.items():
                p = d / f
                if not p.exists(): errs.append(f"{s['dir']}/{f}: 文件不存在"); continue
                try:
                    im = Image.open(p); fmt = im.format
                except Exception as e:
                    errs.append(f"{s['dir']}/{f}: 打不开 ({e})"); continue
                bad = []
                if fmt != "WEBP": bad.append(f"格式 {fmt}")
                if im.size != CANVAS: bad.append(f"尺寸 {im.size}")
                if im.mode != "RGBA": bad.append("没有透明通道")
                else:
                    a = im.getchannel("A"); w, h = im.size
                    if any(a.getpixel(xy) > 8 for xy in [(0, 0), (w-1, 0), (0, h-1), (w-1, h-1)]): bad.append("四角不透明（背景没去干净）")
                    bb = a.getbbox(); solid = a.point(lambda v: 255 if v > 24 else 0).getbbox()
                    if not bb or not solid: bad.append("图是全透明的")
                    elif abs(solid[3] - BASELINE) > 8: bad.append(f"瓶底在 y={solid[3]}，不在基准线 {BASELINE}")
                    elif abs(solid[3] - BASELINE) > TOL: warns.append(f"{s['dir']}/{f}: 实心瓶底在 y={solid[3]}，离基准线 {BASELINE} 差 {abs(BASELINE-solid[3])}px，屏幕上约 1px，先照常接入")
                if bad: errs.append(f"{s['dir']}/{f}: " + "；".join(bad)); continue
                apps = tm["map"].get(cat)
                if not apps: warns.append(f"{s['dir']}/{f}: 类名 {cat} 还没有对应的 App 酒种，请在 bottles/type-map.json 加映射"); continue
                for app in apps:
                    lock = tm.get("locked", {}).get(f"{skin}/{app}")
                    if lock and lock != s["dir"]: continue
                    index["skins"][skin][app] = f"{s['dir']}/{f}"; index["from"][f"{skin}/{app}"] = s["dir"]
                index["fill"][f"{s['dir']}/{f}"] = fill_range(im)
        for skin, cats in man.get("dynamic", {}).items():
            if skin not in index["skins"]: continue
            for cat, dy in cats.items():
                probs = []
                for layer in ("empty", "liquid", "front"):
                    lp = d / dy.get(layer, "")
                    if not dy.get(layer) or not lp.exists(): probs.append(f"缺 {layer} 图层"); continue
                    li = Image.open(lp)
                    if li.size != CANVAS or li.mode != "RGBA": probs.append(f"{layer} 尺寸/透明不对 {li.size} {li.mode}")
                lut = sorted((float(r["fraction"]), float(r["y"])) for r in dy.get("volume_to_y", []))
                if len(lut) < 2 or lut[0][0] > 0 or lut[-1][0] < 1: probs.append("volume_to_y 映射表不完整（要覆盖 0 到 1）")
                elif any(b[1] > a[1] for a, b in zip(lut, lut[1:])): probs.append("volume_to_y 不是单调的（容量越多 y 应越小）")
                if probs: errs.append(f"{s['dir']} 动态液面 {skin}/{cat}: " + "；".join(probs)); continue
                for app in tm["map"].get(cat, []):
                    # 动态液面单独上锁（dynamic_locked）：静态原图锁住时，后来的“只补液面”包仍可接入
                    lock = tm.get("dynamic_locked", {}).get(f"{skin}/{app}")
                    if lock and lock != s["dir"]: continue
                    index["dynamic"][f"{skin}/{app}"] = {k: f"{s['dir']}/{dy[k]}" for k in ("empty", "liquid", "front")} | {"lut": [[f, y] for f, y in lut]} | ({"hl": dy["surface_highlight"]} if isinstance(dy.get("surface_highlight"), dict) else {})
                    report.append(f"- 动态液面：{skin}/{app} ← {s['dir']}（empty → liquid → front）")
    (B / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1))
    for skin, m in index["skins"].items():
        report.append(f"- {skin}：{len(m)}/{len(ids)} 个酒种有图；缺 {', '.join(sorted(ids - set(m))) or '无'}")
    out = ["# 酒瓶资产同步报告", f"时间：{datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')}", "", "## 结果", *report,
           "", "## 错误（未接入）", *(f"- {e}" for e in errs or ["无"]), "", "## 提醒", *(f"- {w}" for w in warns or ["无"])]
    (ROOT / "lab" / "cabinet").mkdir(parents=True, exist_ok=True)
    (ROOT / "lab" / "cabinet" / "bottle-report.md").write_text("\n".join(out) + "\n")
    print("\n".join(out)); return 1 if errs else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
