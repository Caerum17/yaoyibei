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
lib = json.load(open('lab/poster/copy-library.json', encoding='utf8'))['entries']   # 原创文案总库
for e in lib:
    for lang in ('zh', 'en', 'th'): need.setdefault(lang, set()).update(set(e.get(lang) or '') | set(''.join((e.get('line_breaks') or {}).get(lang) or [])))
for cf in glob.glob('lab/poster/posters/*/copy.json'):   # 每款海报 copy.json 里的固定文案（推荐断行 + 副句）
    cj = json.load(open(cf, encoding='utf8'))
    for lang in ('zh', 'en', 'th'):
        t = ''.join((cj.get('line_breaks') or {}).get(lang) or []) + (cj.get(lang) or '') + ((cj.get('sub') or {}).get(lang) or '')
        need.setdefault(lang, set()).update(set(t) - set('\n'))
fonts = {'zh': ['noto-serif-sc-500', 'noto-serif-sc-400'], 'th': ['noto-serif-thai-500', 'noto-serif-thai-400'], 'en': ['cormorant-garamond-600', 'cormorant-garamond-500', 'cormorant-garamond-600-italic', 'cormorant-garamond-500-italic']}
if '--fix' in sys.argv:   # 缺字时：把需要的字并入 subset-chars.json，并从 Google Fonts 重新下载子集（需要网络）
    import urllib.parse, urllib.request
    cj = json.load(open('lab/poster/fonts/subset-chars.json', encoding='utf8'))
    for lang in ('zh', 'en', 'th'): cj[lang] = ''.join(sorted((set(cj.get(lang, '')) | need[lang]) - set(' \n\t')))
    json.dump(cj, open('lab/poster/fonts/subset-chars.json', 'w', encoding='utf8'), ensure_ascii=False)
    UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'}
    spec = {'noto-serif-sc-500': ('Noto Serif SC', 'wght@500', 'zh'), 'noto-serif-sc-400': ('Noto Serif SC', 'wght@400', 'zh'),
            'noto-serif-thai-500': ('Noto Serif Thai', 'wght@500', 'th'), 'noto-serif-thai-400': ('Noto Serif Thai', 'wght@400', 'th'),
            'cormorant-garamond-600': ('Cormorant Garamond', 'wght@600', 'en'), 'cormorant-garamond-500': ('Cormorant Garamond', 'wght@500', 'en'),
            'cormorant-garamond-600-italic': ('Cormorant Garamond', 'ital,wght@1,600', 'en'), 'cormorant-garamond-500-italic': ('Cormorant Garamond', 'ital,wght@1,500', 'en')}
    for out, (fam, axis, lang) in spec.items():
        url = 'https://fonts.googleapis.com/css2?family=' + urllib.parse.quote(fam) + ':' + axis + '&text=' + urllib.parse.quote(cj[lang])
        css = urllib.request.urlopen(urllib.request.Request(url, headers=UA)).read().decode()
        us = re.findall(r'url\((https://[^)]+)\)', css); assert len(us) == 1, (out, len(us))
        open(f'lab/poster/fonts/{out}.woff2', 'wb').write(urllib.request.urlopen(us[0]).read()); print('downloaded', out)
bad = 0
for lang, files in fonts.items():
    for f in files:
        cmap = TTFont(f'lab/poster/fonts/{f}.woff2').getBestCmap()
        miss = sorted(c for c in need[lang] if not c.isspace() and ord(c) not in cmap and c != '{' and c != '}' and c != '0')
        print(f'{f}: {len(miss)} missing', ''.join(miss)[:80])
        bad += len(miss)
sys.exit(1 if bad else 0)
