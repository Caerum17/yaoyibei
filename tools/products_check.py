# 用法: python3 tools/products_check.py  —— 检查 products/index.json，有问题会列出来并以非 0 退出
import json, pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent.parent
ING = json.loads((root/"src"/"recipes.json").read_text())["ingredients"]
d = json.loads((root/"products"/"index.json").read_text())
err = []
for k, m in (d.get("materials") or {}).items():
    if k not in ING: err.append(f"materials.{k}: 不是 recipes.json 里的材料")
seen = set()
for i, p in enumerate(d.get("products") or []):
    w = f"products[{i}] {p.get('id')}"
    if not re.fullmatch(r"[a-z0-9-]+", str(p.get("id", ""))): err.append(f"{w}: id 只能用小写字母、数字和 -")
    if p.get("id") in seen: err.append(f"{w}: id 重复")
    seen.add(p.get("id"))
    if p.get("material") not in ING: err.append(f"{w}: material 不是 recipes.json 里的材料")
    n = p.get("name") or {}
    if not any(str(n.get(l, "")).strip() for l in ("zh", "en", "th")): err.append(f"{w}: name 至少写一种语言")
    img = p.get("image")
    if img is not None and img != "":
        if not re.fullmatch(r"[\w\-./]+", img) or img.startswith("/") or ".." in img: err.append(f"{w}: image 要写站内相对路径")
        elif not (root/img).is_file(): err.append(f"{w}: 图片 {img} 不存在")
    for f in ("volumeMl", "rank"):
        if f in p and not (isinstance(p[f], (int, float)) and p[f] > 0): err.append(f"{w}: {f} 要写正数")
    for r, v in (p.get("price") or {}).items():
        if r not in ("CN", "TH"): err.append(f"{w}: price 只认 CN / TH")
        elif not (isinstance(v, (int, float)) and v > 0): err.append(f"{w}: price.{r} 要写正数")
    if p.get("url") and not re.fullmatch(r"https://[^\s\"'<>]+", p["url"]): err.append(f"{w}: url 只接受 https://")
    if "sponsored" in p and not isinstance(p["sponsored"], bool): err.append(f"{w}: sponsored 写 true 或 false")
print("\n".join(err) or f"✅ {len(seen)} 个商品，{len(d.get('materials') or {})} 条材料提示，没发现问题")
sys.exit(1 if err else 0)
