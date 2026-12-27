#!/usr/bin/env python3
"""摇一杯 资产增量同步（V2.0 规范第五条）。在仓库根目录运行：

    python3 -I tools/asset_sync.py [--inbox assets-inbox] [--copy-doc lab/poster/copy-src/copy-library-export.txt] [--no-fonts]

分工：
  1. 下载（Claude 用 Google Drive 连接器完成，脚本不碰 Drive）：
       - 美术资产库里的每个 zip → assets-inbox/<Drive文件ID>__<文件名>
       - Drive 列表（id/title/modifiedTime/fileSize）→ assets-inbox/drive-listing.json
       - 文案库 Google Doc 纯文本导出 → --copy-doc 路径
  2. 本脚本：去重（Drive ID + 修改时间 + sha256）→ 解压到临时目录检查结构 → 校验图片尺寸/格式/透明、
     JSON、真实酒品 ID、三语文案和 segments/emphasis/visual_weight → 接入测试页（lab），不覆盖已验收资产
     → 导入文案库（按 ID 增量，补丁只改排版字段）→ 补字体子集 → 更新资产索引 → 输出报告。
Drive 只是开发交付渠道；正式网页只用仓库里的本地文件（PWA 离线）。
产出：lab/assets-index.json（资产索引）、lab/sync-report.md（本次报告）、lab/poster/posters/index.json（测试页海报列表）。
"""
import argparse, datetime, glob, hashlib, io, json, os, re, shutil, subprocess, sys, tempfile, zipfile

ROOT = os.getcwd()
P = lambda *a: os.path.join(ROOT, *a)
LAB = P('lab', 'poster', 'posters')
INDEX = P('lab', 'assets-index.json')
REPORT = P('lab', 'sync-report.md')
LANGS = ('zh', 'th', 'en')
norm = lambda t: re.sub(r'\s+', '', t or '')

def sha(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()

def load(path, default):
    try:
        with open(path, encoding='utf8') as f: return json.load(f)
    except FileNotFoundError: return default

def dump(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf8') as f: json.dump(obj, f, ensure_ascii=False, indent=1); f.write('\n')

RECIPES = {r['id']: r for r in load(P('src', 'recipes.json'), {'recipes': []})['recipes']}

# ---------- 校验 ----------
def check_image(path, canvas=None, need_alpha=False):
    """返回 (信息, 问题列表)。"""
    from PIL import Image
    probs = []
    try:
        im = Image.open(path); im.load()
    except Exception as e:
        return None, ['图片无法打开：%s' % e]
    info = {'format': im.format, 'w': im.width, 'h': im.height, 'mode': im.mode, 'bytes': os.path.getsize(path)}
    if im.format != 'WEBP': probs.append('不是 WebP（%s）' % im.format)
    if canvas and (abs(im.width / im.height - canvas[0] / canvas[1]) > 0.01):
        probs.append('比例 %dx%d 与 config.canvas %dx%d 不一致' % (im.width, im.height, canvas[0], canvas[1]))
    if need_alpha:
        if 'A' not in im.getbands(): probs.append('没有透明通道')
        else:
            a = im.getchannel('A'); w, h = im.size
            edge = [a.getpixel((x, 0)) for x in range(0, w, 8)] + [a.getpixel((0, y)) for y in range(0, h, 8)] + [a.getpixel((w - 1, y)) for y in range(0, h, 8)]
            if max(edge) > 8: probs.append('边缘不透明（四周应透明）')
    if info['bytes'] > 600 * 1024: probs.append('文件偏大 %d KB（建议 ≤ 600KB，离线缓存）' % (info['bytes'] // 1024))
    return info, probs

def check_copy(cp):
    probs = []
    if not isinstance(cp, dict): return ['copy.json 不是对象']
    if not cp.get('id'): probs.append('copy.json 缺 id')
    for l in LANGS:
        if not (cp.get(l) or '').strip(): probs.append('缺 %s 文案' % l)
    segs = cp.get('segments')
    if segs is None:
        probs.append('（提示）没有 segments / emphasis / visual_weight，按旧格式 line_breaks 排版')
    else:
        for l in LANGS:
            sg = (segs or {}).get(l)
            if not sg: probs.append('segments 缺 %s' % l); continue
            if norm(''.join(sg)) != norm(cp.get(l)): probs.append('segments/%s 拼接后与原文不一致（不得改写文案）' % l)
            em = cp.get('emphasis', {}).get(l) if isinstance(cp.get('emphasis'), dict) else None
            if em is None: probs.append('emphasis 缺 %s' % l)
            elif any((not isinstance(i, int)) or i < 0 or i >= len(sg) for i in em): probs.append('emphasis/%s 索引越界' % l)
            vw = cp.get('visual_weight', {}).get(l) if isinstance(cp.get('visual_weight'), dict) else None
            if vw is None: probs.append('visual_weight 缺 %s' % l)
            elif len(vw) != len(sg) or max(vw) != 1: probs.append('visual_weight/%s 数量与 segments 不符或最大值不是 1' % l)
        ems = {l: tuple((cp.get('emphasis') or {}).get(l) or ()) for l in LANGS} if isinstance(cp.get('emphasis'), dict) else {}
        if ems and len(set(ems.values())) > 1: probs.append('三语 emphasis 不一致：%s' % ems)
    return probs

# ---------- GPT 交付 config → 引擎 config ----------
FONTS = [
    {'family': 'Noto Serif SC', 'src': '../../fonts/noto-serif-sc-500.woff2', 'weight': 500},
    {'family': 'Noto Serif SC', 'src': '../../fonts/noto-serif-sc-400.woff2', 'weight': 400},
    {'family': 'Noto Serif Thai', 'src': '../../fonts/noto-serif-thai-500.woff2', 'weight': 500},
    {'family': 'Noto Serif Thai', 'src': '../../fonts/noto-serif-thai-400.woff2', 'weight': 400},
    {'family': 'Cormorant Garamond', 'src': '../../fonts/cormorant-garamond-600.woff2', 'weight': 600},
    {'family': 'Cormorant Garamond', 'src': '../../fonts/cormorant-garamond-500.woff2', 'weight': 500},
    {'family': 'Cormorant Garamond', 'src': '../../fonts/cormorant-garamond-600-italic.woff2', 'weight': 600, 'style': 'italic'},
    {'family': 'Cormorant Garamond', 'src': '../../fonts/cormorant-garamond-500-italic.woff2', 'weight': 500, 'style': 'italic'}]
MIN_MAIN, MIN_MIN = 44, 36
ENGINE_KEYS = ('fonts', 'inkPresets', 'ink', 'typography', 'textArea', 'color', 'layout', 'animation')

# GPT 有时用另一种写法（safe_area、font_family/font_size/line_height、颜色写在每种语言里）。先机械地转成统一写法。
AVAILABLE = {'Noto Serif SC': (400, 500), 'Noto Serif Thai': (400, 500), 'Cormorant Garamond': (500, 600)}
NOTES = []
def normalize_gpt(g):
    g = dict(g)
    sa = g.get('safe_area') or g.get('safe_zone')
    if sa and 'textArea' not in g: g['textArea'] = {k: sa[k] for k in ('x', 'y', 'w', 'h') if k in sa}
    ty = g.get('typography') or {}
    cols = []
    for l, t in list(ty.items()):
        if not any(k in t for k in ('font_size', 'font_size_px', 'font_family')): continue
        fs = t.get('font_size', t.get('font_size_px', 60))
        n = {'fontFamily': t.get('font_family'), 'mainWeight': t.get('font_weight', 500), 'mainSize': fs, 'minSize': round(fs * 0.8),
             'lineHeight': t.get('line_height', t.get('line_height_ratio', 1.3)), 'letterSpacing': t.get('letter_spacing', t.get('letter_spacing_em', 0))}
        st = t.get('font_style', 'normal'); n['mainStyle'] = st; n['subStyle'] = st
        if t.get('rotation_deg'): n['mainSkew'] = 0; g.setdefault('textArea', {})['rotate'] = t['rotation_deg']
        if t.get('align'): n['mainAlign'] = t['align']; n['subAlign'] = t['align']
        if t.get('color'): cols.append(t['color'])
        ty[l] = n
    # 只能用项目里已打包的字体（离线 + 各平台一致）；GPT 指定的字体/字重没有时取最接近的，并记入报告
    for l, n in ty.items():
        fam = n.get('fontFamily')
        if fam not in AVAILABLE:
            alt = {'zh': 'Noto Serif SC', 'th': 'Noto Serif Thai'}.get(l, 'Cormorant Garamond')
            NOTES.append('%s 字体 %s 未打包，暂用 %s' % (l, fam, alt)); n['fontFamily'] = fam = alt
            if alt == 'Cormorant Garamond': n.setdefault('mainStyle', 'normal'); n.setdefault('subStyle', 'normal')
        ws = AVAILABLE[fam]; w = n.get('mainWeight', 500)
        if w not in ws:
            nw = min(ws, key=lambda x: abs(x - w)); NOTES.append('%s 字重 %s 未打包，暂用 %s' % (l, w, nw)); n['mainWeight'] = nw
    if isinstance(g.get('ink'), str) and g['ink'].startswith('#'):   # 有的包把墨色写在 ink 里
        cols.insert(0, g.pop('ink'))
    if cols and 'color' not in g: g['color'] = {'main': cols[0], 'secondary': cols[0]}
    an = g.get('animation') or g.get('fade') or {}
    if 'duration_ms' in an and 'textDuration' not in an:
        g['animation'] = {'posterDuration': 600, 'textDelay': an.get('segment_delay_ms', an.get('stagger_ms', an.get('delay_ms', 250))), 'textDuration': an['duration_ms'], 'blurFrom': 4, 'translateYFrom': 6}
    if 'recipe_id' in g: g.setdefault('id', g['recipe_id'])
    return g

def is_light(h):
    return bool(re.match(r'^#[0-9a-fA-F]{6}$', h or '')) and int(h[1:3], 16) * .299 + int(h[3:5], 16) * .587 + int(h[5:7], 16) * .114 > 150

def map_config(g, pid, ver):
    """GPT 给的是“建议参数”。已经是引擎格式（含 fonts/inkPresets）的直接用；否则只做机械映射，
    不改构图：文字区、字号、字重、行高、字距、颜色全部照搬，只补引擎需要的默认项（字体文件、油墨材质 B、副句样式）。"""
    g = normalize_gpt(g)
    if 'fonts' in g and 'typography' in g and 'inkPresets' in g:
        c = dict(g)
    else:
        neg = load(os.path.join(LAB, 'negroni', 'config.json'), {})
        c = {'canvas': g.get('canvas') or {'width': 1080, 'height': 1350}, 'poster': g.get('poster', 'poster.webp'),
             'background': g.get('background', '#1a1612'), 'fonts': FONTS,
             'textArea': dict(g.get('textArea') or {'x': .1, 'y': .7, 'w': .8, 'h': .2})}
        ty = {}
        for l, t in (g.get('typography') or {}).items():
            t = dict(t)
            t.setdefault('subWeight', 400); t.setdefault('subSize', round(t.get('mainSize', 60) * 0.68))
            t.setdefault('subLineHeight', t.get('lineHeight', 1.3)); t.setdefault('subLetterSpacing', t.get('letterSpacing', 0))
            if l == 'en' and 'Cormorant' in t.get('fontFamily', ''): t.setdefault('mainStyle', 'italic'); t.setdefault('subStyle', t['mainStyle'])
            ws = AVAILABLE.get(t.get('fontFamily'))
            if ws and t['subWeight'] not in ws: t['subWeight'] = min(ws)
            ty[l] = t
        c['typography'] = ty
        col = dict(g.get('color') or {})
        gr = col.pop('gradient', None); ang = col.pop('gradientAngle', 135)
        if gr and len(gr) >= 2:
            col.setdefault('main', gr[0]); col.setdefault('secondary', gr[-1])
            col['inkGradient'] = {'colors': gr, 'angle': ang, 'applyTo': ['focus']}
        col.setdefault('main', '#22170F')
        # 引擎的副句颜色取 secondary。包里没写时：浅色主句用它自己的 sub（没有就同主句），深棕只留给深色主句，免得压在深底上看不见
        col.setdefault('secondary', (col.get('sub') or col['main']) if is_light(col['main']) else '#2E211A')
        c['color'] = col
        lay = dict(g.get('layout') or {}); lay.setdefault('align', (g.get('textArea') or {}).get('align', 'left')); lay.setdefault('paragraphGap', 24); lay.setdefault('maxSubLines', 2)
        c['layout'] = lay
        c['ink'] = 'B'; c['inkPresets'] = neg.get('inkPresets') or {}
        an = dict(g.get('animation') or {}); an.setdefault('easing', 'cubic-bezier(0.22,1,0.36,1)'); c['animation'] = an
        for k in ('ornaments', 'textAreaByLang'):
            if k in g: c[k] = g[k]
    # 可读性下限（手机 390 宽时焦点句约 16px）：GPT 字号是建议值，太小就抬到下限，放不下时引擎会自己缩到 minSize 或换文案
    for l, t in (c.get('typography') or {}).items():
        if t.get('mainSize', 99) < MIN_MAIN:
            r = MIN_MAIN / t['mainSize']; NOTES.append('%s 字号 %s 低于可读下限，抬到 %s' % (l, t['mainSize'], MIN_MAIN))
            t['mainSize'] = MIN_MAIN; t['subSize'] = round(t.get('subSize', MIN_MAIN * 0.68) * r)
        t['minSize'] = max(min(t.get('minSize', MIN_MIN), t['mainSize']), MIN_MIN)
    # 浅色墨压在深色/繁杂底图上：加一层很淡的局部渐变（GPT contrast_assist 建议的 subtle local gradient）
    mc = (c.get('color') or {}).get('main', '#000')
    if 'scrim' not in c and is_light(mc):
        c['scrim'] = {'color': '#000000', 'opacity': 0.4, 'spread': 1.2}; NOTES.append('浅色字，加了淡局部渐变衬底（contrast_assist）')
    c['id'] = pid; c['version'] = ver
    c['status'] = 'candidate（测试页，待 Yip 验收）'
    c['source'] = 'GPT 交付包原始文件见 source/'
    return c

# ---------- 酒谱 ID 匹配 ----------
def _key(x): return re.sub(r'[^a-z0-9\u4e00-\u9fff]+', '', str(x or '').lower().replace('&', 'and'))
NAMEMAP = {}
for _r in RECIPES.values():
    for _n in (_r['id'], _r.get('name'), _r.get('nameEn')): 
        if _n: NAMEMAP.setdefault(_key(_n), _r['id'])
def match_recipe(cands):
    for c in cands:
        if not c: continue
        if c in RECIPES: return c
        k = _key(c)
        if k in NAMEMAP: return NAMEMAP[k]
    return None

# ---------- 识别交付包 ----------
def classify(names):
    base = {os.path.basename(n) for n in names}
    if 'poster.webp' in base and 'config.json' in base: return 'poster'
    if any(n.lower().endswith('manifest.json') for n in names) and any(n.lower().endswith(('.webp', '.png')) for n in names): return 'bottles'
    return 'unknown'

def poster_version(zipname, cfg):
    m = re.search(r'_v(\d+)', zipname)
    return 'v%s' % m.group(1) if m else str(cfg.get('version') or 'v1')

def import_poster(zpath, zipname, entry, idx, log):
    tmp = tempfile.mkdtemp(prefix='poster_')
    with zipfile.ZipFile(zpath) as z:
        for n in z.namelist():
            if n.endswith('/') or '..' in n.split('/') or n.startswith('/'): continue
            dst = os.path.join(tmp, os.path.basename(n))
            with z.open(n) as s, open(dst, 'wb') as d: shutil.copyfileobj(s, d)
    probs = []
    for f in ('poster.webp', 'config.json', 'copy.json', 'README.md'):
        if not os.path.exists(os.path.join(tmp, f)): probs.append('缺 %s' % f)
    try: g = load(os.path.join(tmp, 'config.json'), {})
    except Exception as e: g = {}; probs.append('config.json 无法解析：%s' % e)
    try: cp = load(os.path.join(tmp, 'copy.json'), {})
    except Exception as e: cp = {}; probs.append('copy.json 无法解析：%s' % e)
    # 草稿包（<酒名>_draft_vN.zip）允许不带或带错 recipe_id：保存美术不需要真实 ID，接入网站前由这里统一匹配
    stem = re.sub(r'(_draft)?_v\d+.*$', '', os.path.splitext(zipname)[0])
    rid = match_recipe([g.get('recipe_id'), g.get('id'), cp.get('recipe_id'), g.get('drink'), g.get('name'), g.get('name_en'), stem])
    if not rid:
        entry.update({'kind': 'poster', 'result': 'pending_id', 'problems': probs})
        log.append(('待匹配', zipname, '找不到对应的真实酒谱 ID（recipe_id=%s），先登记，等 GPT 补 ID 或加新酒谱后再接入' % g.get('recipe_id')))
        shutil.rmtree(tmp); return
    cv = g.get('canvas') or {}
    info, ip = check_image(os.path.join(tmp, 'poster.webp'), (cv.get('width', 1080), cv.get('height', 1350))) if os.path.exists(os.path.join(tmp, 'poster.webp')) else (None, [])
    probs += ip
    cprobs = check_copy(cp)
    fatal = [p for p in probs if p.startswith('缺 ') or '无法' in p]
    entry.update({'kind': 'poster', 'drink': rid, 'image': info, 'problems': probs + cprobs})
    if fatal:
        entry['result'] = 'failed'; log.append(('失败', zipname, '；'.join(fatal))); shutil.rmtree(tmp); return
    ver = poster_version(zipname, g)
    acc = idx.setdefault('accepted', {})
    target_id = rid
    if os.path.isdir(os.path.join(LAB, rid)):
        # 同一款酒已在测试页（可能已验收）：新版本放进独立目录 <id>-<ver>，绝不覆盖
        old = load(os.path.join(LAB, rid, 'config.json'), {})
        same = os.path.exists(os.path.join(LAB, rid, 'poster.webp')) and sha(os.path.join(LAB, rid, 'poster.webp')) == sha(os.path.join(tmp, 'poster.webp'))
        # 底图相同但 config/copy 改了（GPT 只修文字区/字色）也算新版本
        def _same_file(f):
            a, b = os.path.join(LAB, rid, 'source', f), os.path.join(tmp, f)
            return os.path.exists(a) and os.path.exists(b) and sha(a) == sha(b)
        if same and not (_same_file('config.json') and _same_file('copy.json')):
            same = False
        if same:
            entry['result'] = 'duplicate'; log.append(('重复', zipname, '底图与 %s 已接入的一致，跳过' % rid)); shutil.rmtree(tmp); return
        target_id = '%s-%s' % (rid, ver)
        if os.path.isdir(os.path.join(LAB, target_id)):
            entry['result'] = 'duplicate'; log.append(('重复', zipname, '%s 已存在，跳过' % target_id)); shutil.rmtree(tmp); return
    d = os.path.join(LAB, target_id); os.makedirs(os.path.join(d, 'source'))
    for f in os.listdir(tmp): shutil.copy(os.path.join(tmp, f), os.path.join(d, 'source', f))
    shutil.copy(os.path.join(tmp, 'poster.webp'), os.path.join(d, 'poster.webp'))
    dump(os.path.join(d, 'config.json'), map_config(g, rid, ver))
    dump(os.path.join(d, 'copy.json'), cp)
    shutil.rmtree(tmp)
    entry.update({'result': 'imported', 'lab_dir': 'lab/poster/posters/%s/' % target_id, 'version': ver})
    probs += NOTES; NOTES.clear()
    log.append(('导入', zipname, '→ 测试页 %s（%s）' % (target_id, ver) + ('；注意：' + '；'.join(probs + cprobs) if probs + cprobs else '')))

# ---------- 海报列表（测试页读取） ----------
def write_poster_list(idx):
    acc = idx.get('accepted', {})
    prod = set(re.findall(r'"([a-z0-9_]+)"', (re.search(r'ART_POSTERS=\[(.*?)\]', open(P('src', 'template.html'), encoding='utf8').read()) or [None, ''])[1] if os.path.exists(P('src', 'template.html')) else ''))
    out = []
    for d in sorted(glob.glob(os.path.join(LAB, '*', 'config.json'))):
        pid = os.path.basename(os.path.dirname(d)); c = load(d, {})
        rid = c.get('id') or pid; r = RECIPES.get(rid, {})
        out.append({'dir': pid, 'drink': rid, 'version': c.get('version'), 'name': r.get('name', rid), 'nameEn': r.get('nameEn', rid),
                    'state': 'production' if pid in prod else ('accepted' if pid in acc else 'candidate')})
    dump(os.path.join(LAB, 'index.json'), {'posters': out})
    return out

# ---------- 文案补丁同步到海报 copy.json ----------
PROTECTED = {'id', 'zh', 'th', 'en', 'status', 'theme', 'tags', 'drinks'}
def sync_poster_copy(log):
    lib = {e['id']: e for e in load(P('lab', 'poster', 'copy-library.json'), {'entries': []})['entries']}
    for f in glob.glob(os.path.join(LAB, '*', 'copy.json')):
        cp = load(f, {}); e = lib.get(cp.get('id'))
        if not e: continue
        changed = {}
        for k in ('segments', 'emphasis', 'visual_weight'):
            if k in e and cp.get(k) != e[k]: changed[k] = e[k]
        if changed:
            if norm(''.join((changed.get('segments') or cp.get('segments') or {}).get('zh') or [])) not in ('', norm(cp.get('zh'))):
                log.append(('失败', f, 'segments 与海报 copy.json 原文不一致，未合并')); continue
            cp.update(changed); dump(f, cp)
            log.append(('补丁', os.path.relpath(f, ROOT), '合并文案库 %s 的 %s' % (cp['id'], '/'.join(changed))))
        for p in check_copy(cp):
            if not p.startswith('（提示）'): log.append(('注意', os.path.relpath(f, ROOT), p))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--inbox', default='assets-inbox')
    ap.add_argument('--copy-doc', default='lab/poster/copy-src/copy-library-export.txt')
    ap.add_argument('--no-fonts', action='store_true', help='缺字时不联网补字体子集')
    a = ap.parse_args()
    idx = load(INDEX, {'drive': {}, 'accepted': {}})
    idx.setdefault('drive', {}); idx.setdefault('accepted', {'negroni': '2026-12-13', 'mojito': '2026-12-13'})
    listing = load(os.path.join(a.inbox, 'drive-listing.json'), [])
    meta = {f['id']: f for f in listing}
    log = []
    for zp in sorted(glob.glob(os.path.join(a.inbox, '*.zip'))):
        base = os.path.basename(zp)
        hit = next((f for f in listing if base.startswith(f['id'] + '__')), None)
        if hit: fid, name = hit['id'], base[len(hit['id']) + 2:]
        else:
            fid, _, name = base.partition('__')
            if not name: fid, name = base, base
        m = meta.get(fid, {}); h = sha(zp)
        old = idx['drive'].get(fid)
        if old and old.get('sha256') == h and old.get('result') in ('imported', 'duplicate', 'routed'):
            log.append(('跳过', name, '已处理过（同一 Drive 文件、内容未变）')); continue
        dup = next((k for k, v in idx['drive'].items() if v.get('sha256') == h and k != fid), None)
        entry = {'title': m.get('title', name), 'modifiedTime': m.get('modifiedTime'), 'sha256': h, 'checked': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')}
        if dup:
            entry['result'] = 'duplicate'; log.append(('重复', name, '内容与 %s 相同' % idx['drive'][dup].get('title'))); idx['drive'][fid] = entry; continue
        try:
            with zipfile.ZipFile(zp) as z: names = z.namelist()
        except zipfile.BadZipFile:
            entry['result'] = 'failed'; log.append(('失败', name, '不是有效的 zip')); idx['drive'][fid] = entry; continue
        kind = classify(names)
        if kind == 'poster':
            import_poster(zp, name, entry, idx, log)
        elif kind == 'bottles':
            entry.update({'kind': 'bottles', 'result': 'routed'})
            log.append(('转交', name, '酒瓶美术包，由酒柜皮肤流程接入（bottles/），本脚本只登记'))
        else:
            entry.update({'kind': 'unknown', 'result': 'failed'}); log.append(('失败', name, '无法识别的交付包结构：%s' % ', '.join(names[:8])))
        idx['drive'][fid] = entry
    # 文案库
    if os.path.exists(a.copy_doc):
        r = subprocess.run([sys.executable, '-I', P('lab', 'poster', 'tools', 'import_copy.py'), a.copy_doc], capture_output=True, text=True, cwd=ROOT)
        first = (r.stdout.strip().splitlines() or [''])[0]
        log.append(('文案', '原创文案总库', first if r.returncode == 0 else '导入失败：' + r.stderr[-300:]))
        for ln in r.stdout.splitlines():
            if ln.strip().startswith('!'): log.append(('注意', '文案库', ln.strip()[1:].strip()))
    sync_poster_copy(log)
    # 字体缺字
    cmd = [sys.executable, P('lab', 'poster', 'tools', 'check_glyphs.py')]
    r = subprocess.run(cmd, capture_output=True, text=True, cwd=ROOT)
    if r.returncode != 0 and not a.no_fonts:
        r = subprocess.run(cmd + ['--fix'], capture_output=True, text=True, cwd=ROOT)
        log.append(('字体', '子集', '发现缺字，已补全' if r.returncode == 0 else '缺字且自动补字失败：' + (r.stdout + r.stderr)[-300:]))
    else:
        log.append(('字体', '子集', '无缺字' if r.returncode == 0 else '有缺字（未联网补）：' + r.stdout[-300:]))
    posters = write_poster_list(idx)
    idx['updated'] = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
    dump(INDEX, idx)
    now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=7))).strftime('%Y-%m-%d %H:%M')
    lines = ['# 资产同步报告 %s（曼谷时间）' % now, '', '| 结果 | 资产 | 说明 |', '|---|---|---|']
    lines += ['| %s | %s | %s |' % (k, n, d.replace('|', '/')) for k, n, d in log]
    lines += ['', '## 测试页海报', ''] + ['- %s（%s）%s · %s' % (p['dir'], p['name'], p['version'] or '', {'production': '已上线', 'accepted': '已验收', 'candidate': '候选，待验收'}[p['state']]) for p in posters]
    open(REPORT, 'w', encoding='utf8').write('\n'.join(lines) + '\n')
    print('\n'.join(lines))
    return 1 if any(k == '失败' for k, _, _ in log) else 0

if __name__ == '__main__':
    sys.exit(main())
