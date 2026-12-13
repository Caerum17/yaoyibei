#!/usr/bin/env python3
"""把《摇一杯｜原创文案总库》（Google Doc 导出的纯文本）增量导入为 lab/poster/copy-library.json。
用法（仓库根目录）：python3 lab/poster/tools/import_copy.py lab/poster/copy-src/copy-library-export.txt
规则（见 docs/asset-collaboration.md）：
  - 按文案 ID 增量导入、去重；已存在的 ID 只更新 GPT 给出的字段，不删除旧条目。
  - 文字原样保留，不改写；排版问题交给断行/字号/布局参数。
  - 文档里的“本批 JSON”是结构化依据；种子条目没有 JSON 时从 ID 段落解析。
  - 标签或“酒品”字段里出现的酒名 → drinks（酒品专属，优先匹配该酒）；否则为通用文案（随机候选池）。
  - status 原样记录（候选/candidate 仅用于测试；用户确认后才进入正式文案库）。"""
import json, re, sys, os
src = open(sys.argv[1], encoding='utf-8-sig').read()
root = os.path.dirname(os.path.abspath(__file__))
out_path = os.path.join(root, '..', 'copy-library.json')
recipes = json.load(open(os.path.join(root, '..', '..', '..', 'src', 'recipes.json'), encoding='utf8'))['recipes']
name2id = {}
ids = {r['id'] for r in recipes}
for r in recipes:
    for n in (r.get('nameEn'), r.get('name')):
        if n: name2id[n.lower()] = r['id']
STATUS = {'候选': 'candidate', '通过': 'approved', '已确认': 'approved'}

entries = {}
# 1) 段落：ID: x | 主题: y | 标签/酒品: z | 状态: s，随后 ZH/TH/EN/建议断行
for m in re.finditer(r'^ID:\s*(\S+)\s*\|(.*?)$\n(.*?)(?=^ID:|^本批 JSON|\Z)', src, re.M | re.S):
    eid, head, body = m.group(1), m.group(2), m.group(3)
    meta = dict((k.strip(), v.strip()) for k, v in (p.split(':', 1) for p in head.split('|') if ':' in p))
    e = {'id': eid, 'theme': meta.get('主题', ''), 'tags': [t.strip() for t in re.split('[、,，]', meta.get('标签', '') or meta.get('酒品', '')) if t.strip()],
         'status': STATUS.get(meta.get('状态', ''), meta.get('状态', ''))}
    for lang in ('ZH', 'TH', 'EN'):
        mm = re.search(r'^' + lang + r':\s*(.+)$', body, re.M)
        if mm: e[lang.lower()] = mm.group(1).strip()
    mm = re.search(r'^建议断行:\s*(.+)$', body, re.M)
    if mm: e['line_breaks'] = {'zh': [x.strip() for x in mm.group(1).split(' / ')]}
    entries[eid] = e
# 2) 本批 JSON（结构化依据，覆盖同 ID 的段落解析结果）
for jm in re.finditer(r'本批 JSON\s*\n(\[.*?\n\])', src, re.S):
    for j in json.loads(jm.group(1)):
        e = entries.get(j['id'], {}); e.update(j); entries[j['id']] = e
# 2b) ID 匹配的增量补丁（如“Mojito 配置补丁”）：文档里单独的 { "id": ... } 对象。
#     只合并排版/层级字段（segments / emphasis / visual_weight / line_breaks 等），不改文案正文与审核状态。
PROTECTED = {'zh', 'th', 'en', 'status', 'id'}
patches = {}
dec = json.JSONDecoder()
for pm in re.finditer(r'^\{', src, re.M):
    try: obj, _ = dec.raw_decode(src, pm.start())
    except ValueError: continue
    if isinstance(obj, dict) and obj.get('id'):
        patches.setdefault(obj['id'], {}).update({k: v for k, v in obj.items() if k not in PROTECTED})
# 3) 酒品匹配
for e in entries.values():
    ds = set()
    for t in e.get('tags', []):
        tl = t.lower()
        if tl in name2id: ds.add(name2id[tl]); continue
        if tl in ids: ds.add(tl); continue          # 标签正好是酒品 ID（如 martini）
        # 标签只写了酒名主词（如 Martini → Dry Martini）：只在唯一匹配时采用
        hit = {rid for n, rid in name2id.items() if re.search(r'\b' + re.escape(tl) + r'\b', n)} if re.match(r'^[a-z ]+$', tl) else set()
        if len(hit) == 1: ds |= hit
    e['drinks'] = sorted(ds)
    e.setdefault('status', 'candidate')
# 4) 增量合并
old = json.load(open(out_path, encoding='utf8')) if os.path.exists(out_path) else {'entries': []}
merged = {e['id']: e for e in old['entries']}
added = [k for k in entries if k not in merged]
for k, e in entries.items(): merged[k] = {**merged.get(k, {}), **e}
patched = []
for k, pt in patches.items():
    if k in merged: merged[k].update(pt); patched.append(k)
    else: print('  ! 补丁找不到文案 ID：', k)
# 5) 校验：segments 拼接必须等于原文（忽略空白）；emphasis 为零基索引；visual_weight 与 segments 一一对应、最大值 1
problems = []
norm = lambda t: re.sub(r'\s+', '', t or '')
for e in merged.values():
    for lang in ('zh', 'th', 'en'):
        if not e.get(lang): problems.append(f"{e['id']}: 缺 {lang} 文案")
    segs = e.get('segments')
    if not isinstance(segs, dict): continue
    for lang, sg in segs.items():
        if norm(''.join(sg)) != norm(e.get(lang)): problems.append(f"{e['id']}/{lang}: segments 拼接与原文不一致")
        em = (e.get('emphasis') or {}).get(lang) if isinstance(e.get('emphasis'), dict) else None
        if em is not None and any(not isinstance(i, int) or i < 0 or i >= len(sg) for i in em): problems.append(f"{e['id']}/{lang}: emphasis 索引越界")
        vw = (e.get('visual_weight') or {}).get(lang) if isinstance(e.get('visual_weight'), dict) else None
        if vw is not None and (len(vw) != len(sg) or max(vw) != 1): problems.append(f"{e['id']}/{lang}: visual_weight 数量或最大值不对")
json.dump({'source': '摇一杯｜原创文案总库 (Google Doc 1mCZtM7TUVw150BRXgYoAJU3tYYd3edV0JbwGV8pi-V0)', 'entries': list(merged.values())},
          open(out_path, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(f'{len(entries)} parsed, {len(added)} new, {len(patched)} patched {patched}, total {len(merged)}')
for p_ in problems: print('  ! ' + p_)
for e in merged.values(): print(' ', e['id'], e['status'], e['drinks'] or '通用', e.get('zh'))
