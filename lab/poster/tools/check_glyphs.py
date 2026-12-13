#!/usr/bin/env python3
"""文案库更新后检查字体子集覆盖（规范第 3 条）。
用法：python3 lab/poster/tools/check_glyphs.py   （在仓库根目录运行；需要 pip install fonttools brotli）
读取 src/template.html 里的 MOODS 和 src/recipes.json 的酒名，检查 lab/poster/fonts/ 下各子集是否包含全部字符。
缺字时重新生成子集：到 fonts.googleapis.com/css2?family=...&text=<字符> 下载 woff2（见 README）。"""
import json, re, sys, subprocess
from fontTools.ttLib import TTFont
src = open('src/template.html', encoding='utf8').read()
m = re.search(r'const MOODS=(\{.*?\});\n', src, re.S)
moods = json.loads(subprocess.run(['node', '-e', 'process.stdout.write(JSON.stringify(eval("(" + require("fs").readFileSync(0,"utf8") + ")")))'], input=m.group(1), capture_output=True, text=True).stdout)
recipes = json.load(open('src/recipes.json', encoding='utf8'))['recipes']
def chars(lang):
    M = moods[lang]; s = ''.join(M['any'] + M['fri'] + M['late'] + list(M['tag'].values()))
    return set(s)
need = {'zh': chars('zh') | set(''.join(r['name'] for r in recipes)) | set('「」'),
        'en': chars('en') | set(''.join(r.get('nameEn', '') for r in recipes)),
        'th': chars('th')}
import glob
for cf in glob.glob('lab/poster/posters/*/copy.json'):   # 每款海报 copy.json 里的固定文案（推荐断行 + 副句）
    cj = json.load(open(cf, encoding='utf8'))
    for lang in ('zh', 'en', 'th'):
        t = ''.join((cj.get('line_breaks') or {}).get(lang) or []) + (cj.get(lang) or '') + ((cj.get('sub') or {}).get(lang) or '')
        need.setdefault(lang, set()).update(set(t) - set('\n'))
fonts = {'zh': ['noto-serif-sc-500', 'noto-serif-sc-400'], 'th': ['noto-serif-thai-500', 'noto-serif-thai-400'], 'en': ['cormorant-garamond-600', 'cormorant-garamond-500', 'cormorant-garamond-600-italic', 'cormorant-garamond-500-italic']}
bad = 0
for lang, files in fonts.items():
    for f in files:
        cmap = TTFont(f'lab/poster/fonts/{f}.woff2').getBestCmap()
        miss = sorted(c for c in need[lang] if not c.isspace() and ord(c) not in cmap and c != '{' and c != '}' and c != '0')
        print(f'{f}: {len(miss)} missing', ''.join(miss)[:80])
        bad += len(miss)
sys.exit(1 if bad else 0)
