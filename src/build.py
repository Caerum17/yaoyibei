# 用法: python3 src/build.py  —— 把 src/recipes.json 嵌入 src/template.html，生成根目录 index.html
import json, pathlib
here = pathlib.Path(__file__).parent
d = json.loads((here/"recipes.json").read_text())
(here.parent/"index.html").write_text((here/"template.html").read_text().replace("__DATA__", json.dumps(d, ensure_ascii=False)))
