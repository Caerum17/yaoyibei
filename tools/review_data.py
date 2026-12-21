#!/usr/bin/env python3
"""生成审核页数据 lab/review/data.js：python3 -I tools/review_data.py（海报/分享图有更新后重跑）"""
import json, os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rec = json.load(open(os.path.join(R, 'src/recipes.json')))['recipes']
t = open(os.path.join(R, 'src/template.html')).read()
live = re.findall(r'"([a-z0-9_]+)"', re.search(r'const ART_POSTERS=\[(.*?)\]', t).group(1))
def ver(p):
    try: return json.load(open(p)).get('version', '')
    except Exception: return ''
out = []
for r in rec:
    i = r['id']; d = os.path.join(R, 'art/posters', i)
    out.append({'id': i, 'name': r['name'], 'en': r.get('nameEn', ''),
                'poster': os.path.exists(os.path.join(d, 'poster.webp')) and i in live,
                'pv': ver(os.path.join(d, 'config.json')),
                'share': os.path.exists(os.path.join(d, 'share/poster.webp')),
                'sv': ver(os.path.join(d, 'share/config.json'))})
open(os.path.join(R, 'lab/review/data.js'), 'w').write('window.REVIEW_DATA=' + json.dumps(out, ensure_ascii=False) + ';\n')
print(len(out), 'drinks;', sum(o['poster'] for o in out), 'posters;', sum(o['share'] for o in out), 'share')
