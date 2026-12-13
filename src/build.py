# 用法: python3 src/build.py  —— 把酒谱和品牌库嵌入 src/template.html，生成根目录 index.html
import json, pathlib, sys
here = pathlib.Path(__file__).parent
sys.path.insert(0, str(here)); import brands, i18n
d = json.loads((here/"recipes.json").read_text())
t = (here/"template.html").read_text()
t = t.replace("__DATA__", json.dumps(d, ensure_ascii=False)).replace("__I18N__", json.dumps({"P":{k:list(v) for k,v in i18n.P.items()},"ING":{k:list(v) for k,v in i18n.ING.items()},"NAME_TH":i18n.NAME_TH}, ensure_ascii=False)).replace("__BRANDS__", json.dumps(list(brands.rows()), ensure_ascii=False))
(here.parent/"index.html").write_text(t)
# 酒柜皮肤测试页：lab/cabinet/index.html（同一份代码，资源路径指回根目录；皮肤选择单独存，不影响正式页）
lab = t.replace("<head>", '<head>\n<base href="../../">', 1).replace('"yaoyibei_skin"', '"yaoyibei_skin_lab"').replace("<title>摇一杯 · 打工人宅家调酒</title>", "<title>摇一杯 · 酒柜皮肤测试</title>")
(here.parent/"lab"/"cabinet").mkdir(parents=True, exist_ok=True)
(here.parent/"lab"/"cabinet"/"index.html").write_text(lab)
