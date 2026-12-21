#!/usr/bin/env python3
"""GPT「社交版底图」接入：<id>_share_vN.zip → art/posters/<id>/share/

用法：python3 -I tools/share_sync.py <放 share zip 的目录>
  - zip 命名 <DriveID>__<酒谱ID>_share_vN.zip（或不带 DriveID 前缀）
  - 只接已经有正式海报的酒（art/posters/<id>/ 存在）；同一款取最高版本
  - 校验：config.json 可解析、底图 1080×1350、字体文件都在 art/fonts/
  - 写入 art/posters/<id>/share/{poster.webp,config.json,copy.json}
  - 更新 src/template.html 的 SHARE_EDITIONS 和 sw.js 预缓存（只缓存 config/copy，底图按需）
  - 记录 lab/share-index.json（来源 Drive ID、sha256、版本）
之后照常 python3 src/build.py。
"""
import hashlib, json, os, re, shutil, sys, tempfile, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
src = sys.argv[1] if len(sys.argv) > 1 else 'share-inbox'
reg_p = 'lab/share-index.json'
reg = json.load(open(reg_p, encoding='utf8')) if os.path.exists(reg_p) else {}

def sha(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()

best = {}
for f in sorted(os.listdir(src)):
    m = re.match(r'(?:(.+?)__)?([a-z0-9_]+)_share_v(\d+)\.zip$', f)
    if not m:
        continue
    did, rid, ver = m.group(1), m.group(2), int(m.group(3))
    if rid not in best or ver > best[rid][0]:
        best[rid] = (ver, os.path.join(src, f), did)

log, ok_ids = [], []
for rid, (ver, zp, did) in sorted(best.items()):
    if not os.path.isdir('art/posters/' + rid):
        log.append((rid, '跳过：还没有正式海报')); continue
    h = sha(zp)
    if reg.get(rid, {}).get('sha256') == h and os.path.exists('art/posters/%s/share/config.json' % rid):
        ok_ids.append(rid); log.append((rid, '已接入，未变')); continue
    tmp = tempfile.mkdtemp()
    with zipfile.ZipFile(zp) as z:
        for n in z.namelist():
            b = os.path.basename(n)
            if b in ('poster.webp', 'config.json', 'copy.json', 'README.md') and not n.endswith('/'):
                open(os.path.join(tmp, b), 'wb').write(z.read(n))
    probs = []
    try:
        cfg = json.load(open(os.path.join(tmp, 'config.json'), encoding='utf8'))
    except Exception as e:
        log.append((rid, '失败：config.json 无法解析 %s' % e)); shutil.rmtree(tmp); continue
    if not os.path.exists(os.path.join(tmp, 'poster.webp')):
        log.append((rid, '失败：缺 poster.webp')); shutil.rmtree(tmp); continue
    try:
        from PIL import Image
        size = Image.open(os.path.join(tmp, 'poster.webp')).size
        if size != (1080, 1350): probs.append('底图尺寸 %dx%d（应为 1080×1350）' % size)
    except Exception:
        pass
    for fo in cfg.get('fonts', []):
        p = os.path.normpath(os.path.join('art/posters', rid, 'share', fo.get('src', '')))
        if not os.path.exists(p): probs.append('字体不存在 ' + fo.get('src', ''))
    for lang, ty in (cfg.get('typography') or {}).items():
        if isinstance(ty, dict) and (ty.get('mainSize') or 99) < 44: probs.append('%s 主字 %s<44' % (lang, ty.get('mainSize')))
    fatal = [p for p in probs if p.startswith('字体不存在')]
    if fatal:
        log.append((rid, '失败：' + '；'.join(fatal))); shutil.rmtree(tmp); continue
    dst = 'art/posters/%s/share' % rid
    os.makedirs(dst, exist_ok=True)
    for b in ('poster.webp', 'config.json', 'copy.json'):
        if os.path.exists(os.path.join(tmp, b)):
            shutil.copy(os.path.join(tmp, b), os.path.join(dst, b))
    os.makedirs('lab/share-source/' + rid, exist_ok=True)
    for b in os.listdir(tmp):
        shutil.copy(os.path.join(tmp, b), os.path.join('lab/share-source', rid, b))
    shutil.rmtree(tmp)
    reg[rid] = {'version': ver, 'drive_id': did, 'zip': os.path.basename(zp), 'sha256': h}
    ok_ids.append(rid)
    log.append((rid, '接入 v%d' % ver + ('；注意：' + '；'.join(probs) if probs else '')))

json.dump(reg, open(reg_p, 'w', encoding='utf8'), ensure_ascii=False, indent=1)

t = open('src/template.html', encoding='utf8').read()
m = re.search(r'const SHARE_EDITIONS=\[(.*?)\];', t)
cur = re.findall(r'"([a-z0-9_]+)"', m.group(1))
ids = cur + [i for i in sorted(set(r for r in reg if os.path.exists('art/posters/%s/share/config.json' % r))) if i not in cur]
if ids != cur:
    t = t.replace(m.group(0), 'const SHARE_EDITIONS=[' + ','.join('"%s"' % i for i in ids) + '];')
    open('src/template.html', 'w', encoding='utf8').write(t)

sw = open('sw.js', encoding='utf8').read()
changed_sw = False
for i in ids:
    for f in ('config.json', 'copy.json'):
        p = '"art/posters/%s/share/%s"' % (i, f)
        if p not in sw and os.path.exists('art/posters/%s/share/%s' % (i, f)):
            sw = sw.replace('"bottles/index.json"', p + ',"bottles/index.json"', 1); changed_sw = True
if changed_sw:
    mv = re.search(r'const C="yaoyibei-v(\d+)"', sw)
    sw = sw.replace(mv.group(0), 'const C="yaoyibei-v%d"' % (int(mv.group(1)) + 1))
    open('sw.js', 'w', encoding='utf8').write(sw)

for rid, msg in log:
    print('%-18s %s' % (rid, msg))
print('SHARE_EDITIONS：' + '、'.join(ids))
