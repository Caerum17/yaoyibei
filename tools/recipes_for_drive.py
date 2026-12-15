#!/usr/bin/env python3
"""生成给 GPT 美术任务用的酒谱数据（Drive「00_recipes 酒谱数据」），仓库根目录运行：
    python3 tools/recipes_for_drive.py <输出目录>
输出 recipes.json（src/recipes.json 原样）和 recipe-index.json（id、中英泰酒名、材料、是否已有正式海报）。
打印 src/recipes.json 的 sha256 前 16 位；和 Drive 上 recipe-index.json 的 source_sha256 不同就说明需要重新上传。"""
import hashlib, json, os, re, shutil, sys
sys.path.insert(0, 'src'); import i18n
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
d = json.load(open('src/recipes.json', encoding='utf8'))
t = open('src/template.html', encoding='utf8').read()
posters = re.findall(r'"([a-z0-9_]+)"', re.search(r'const ART_POSTERS=\[(.*?)\]', t).group(1))
sha = hashlib.sha256(open('src/recipes.json', 'rb').read()).hexdigest()[:16]
idx = {'说明': '摇一杯网站当前全部酒谱 ID，由 Claude 从仓库 src/recipes.json 自动同步，网站酒谱或海报变化时更新。海报包 config.json 的 recipe_id 用这里的 id；has_poster=true 表示正式网站已有这款酒的海报。',
       'source_sha256': sha, 'posters_live': posters,
       'recipes': [{'id': r['id'], 'zh': r['name'], 'en': r.get('nameEn'), 'th': i18n.NAME_TH.get(r['id']),
                    'ingredients': [i['item'] for i in r['ingredients']], 'tags': r.get('tags', []), 'has_poster': r['id'] in posters} for r in d['recipes']]}
json.dump(idx, open(os.path.join(out, 'recipe-index.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
shutil.copy('src/recipes.json', os.path.join(out, 'recipes.json'))
print(sha + '+' + ','.join(posters))
