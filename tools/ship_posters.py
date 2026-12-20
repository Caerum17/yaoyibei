#!/usr/bin/env python3
"""把测试页里的海报发布到正式网页（Yip 2026-12-14：新资产不再等验收，直接上线）。仓库根目录运行：
    python3 -I tools/ship_posters.py
- 每款酒取测试页里最新的版本（<id>-vN 中 N 最大，否则 <id>），复制 poster.webp/config.json/copy.json 到 art/posters/<id>/。
- 字体子集 lab/poster/fonts → art/fonts（子集只增不减）；引擎 art-poster.js 同步。
- 更新 src/template.html 的 ART_POSTERS、sw.js 预缓存清单并升级缓存版本，然后 build。
- 没有变化就什么都不改。打印上线清单。"""
import filecmp, glob, json, os, re, shutil, subprocess, sys
LAB = 'lab/poster/posters'
best = {}
for cf in glob.glob(LAB + '/*/config.json'):
    d = os.path.basename(os.path.dirname(cf)); c = json.load(open(cf, encoding='utf8'))
    rid = c.get('id') or d
    m = re.match(re.escape(rid) + r'-v(\d+)$', d); n = int(m.group(1)) if m else 0
    if d != rid and not m: continue
    if rid not in best or n > best[rid][0]: best[rid] = (n, d)
changed = []
for rid, (n, d) in sorted(best.items()):
    dst = 'art/posters/' + rid; os.makedirs(dst, exist_ok=True)
    for f in ('poster.webp', 'config.json', 'copy.json'):
        s = os.path.join(LAB, d, f)
        if not os.path.exists(s): continue
        if not os.path.exists(os.path.join(dst, f)) or not filecmp.cmp(s, os.path.join(dst, f), shallow=False):
            shutil.copy(s, os.path.join(dst, f)); changed.append(rid + '/' + f)
for f in glob.glob('lab/poster/fonts/*.woff2') + ['lab/poster/art-poster.js']:
    dst = 'art/fonts/' + os.path.basename(f) if f.endswith('.woff2') else 'art/art-poster.js'
    if not filecmp.cmp(f, dst, shallow=False): shutil.copy(f, dst); changed.append(dst)
# 原创文案总库（Yip 2026-12-14：直接上线）：只保留运行需要的字段
lib = json.load(open('lab/poster/copy-library.json', encoding='utf8'))['entries']
keep = ('id', 'zh', 'en', 'th', 'drinks', 'segments', 'emphasis', 'visual_weight', 'line_breaks', 'sub')
slim = json.dumps({'entries': [{k: e[k] for k in keep if k in e} for e in lib]}, ensure_ascii=False, separators=(',', ':'))
if not os.path.exists('art/copy-library.json') or open('art/copy-library.json', encoding='utf8').read() != slim:
    open('art/copy-library.json', 'w', encoding='utf8').write(slim); changed.append('copy-library.json（%d 条）' % len(lib))
t = open('src/template.html', encoding='utf8').read()
cur = re.findall(r'"([a-z0-9_]+)"', re.search(r'const ART_POSTERS=\[(.*?)\];', t).group(1))
ids = cur + [r for r in sorted(best) if r not in cur]
if ids != cur:
    t = re.sub(r'const ART_POSTERS=\[.*?\];', 'const ART_POSTERS=[' + ','.join('"%s"' % i for i in ids) + '];', t)
    open('src/template.html', 'w', encoding='utf8').write(t); changed.append('ART_POSTERS')
if not changed:
    print('正式网页已是最新，没有要上线的海报'); sys.exit(0)
sw = open('sw.js', encoding='utf8').read()
if '"art/copy-library.json"' not in sw: sw = sw.replace('"art/art-poster.js"', '"art/art-poster.js","art/copy-library.json"', 1)
for i in ids:
    for f in ('config.json', 'copy.json'):  # poster.webp 按需缓存（sw.js 的 yaoyibei-art），不进安装预缓存
        p = '"art/posters/%s/%s"' % (i, f)
        if p not in sw: sw = sw.replace('"bottles/index.json"', p + ',"bottles/index.json"', 1) if '"bottles/index.json"' in sw else sw.replace('"art/art-poster.js"', '"art/art-poster.js",' + p, 1)
m = re.search(r'const C="yaoyibei-v(\d+)"', sw)
sw = sw.replace(m.group(0), 'const C="yaoyibei-v%d"' % (int(m.group(1)) + 1))
open('sw.js', 'w', encoding='utf8').write(sw)
subprocess.run([sys.executable, 'src/build.py'], check=True)
print('上线海报：' + '、'.join(ids)); print('改动：' + '，'.join(changed)); print('缓存版本 v%d' % (int(m.group(1)) + 1))
