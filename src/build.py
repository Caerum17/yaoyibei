# 用法: python3 src/build.py  —— 把酒谱和品牌库嵌入 src/template.html，生成根目录 index.html
import json, pathlib, sys
here = pathlib.Path(__file__).parent
sys.path.insert(0, str(here)); import brands, i18n
d = json.loads((here/"recipes.json").read_text())
t = (here/"template.html").read_text()
t = t.replace("__DATA__", json.dumps(d, ensure_ascii=False)).replace("__I18N__", json.dumps({"P":{k:list(v) for k,v in i18n.P.items()},"ING":{k:list(v) for k,v in i18n.ING.items()},"NAME_TH":i18n.NAME_TH}, ensure_ascii=False)).replace("__BRANDS__", json.dumps(list(brands.rows()), ensure_ascii=False))
(here.parent/"index.html").write_text(t)
