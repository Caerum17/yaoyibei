#!/usr/bin/env python3
"""分享图重做方案：按基酒分组 + 构图模板分配 → lab/share-time/plan.json（审核页/小样页读）
python3 -I tools/share_plan.py"""
import json, os, collections
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(R, 'src/recipes.json'))); ING = d['ingredients']
BASE = {'gin': 'gin', 'vodka': 'vodka', 'white_rum': 'rum', 'dark_rum': 'rum', 'tequila': 'tequila', 'bourbon': 'whisky', 'scotch': 'whisky',
        'brandy': 'brandy', 'beer': 'beer', 'campari': 'bitter', 'aperol': 'bitter', 'sweet_vermouth': 'bitter', 'dry_vermouth': 'bitter',
        'sparkling_wine': 'bitter', 'coffee_liqueur': 'cream', 'irish_cream': 'cream', 'amaretto': 'nut', 'triple_sec': 'nut'}
GROUPS = {
 'gin':     ('金酒', ['杜松子', '松枝与迷迭香', '玻璃温室', '压花植物标本', '冷光切面玻璃', '柑橘皮卷']),
 'vodka':   ('伏特加', ['冰块与冰裂纹', '窗上霜花', '白桦树皮', '雪地', '水晶切面', '冷雾']),
 'rum':     ('朗姆', ['甘蔗', '浪花', '棕榈叶影', '椰壳', '橡木桶', '鸡蛋花']),
 'tequila': ('龙舌兰', ['龙舌兰叶', '盐粒与盐田', '赤陶', '仙人掌剪影', '沙丘', '小辣椒']),
 'whisky':  ('威士忌', ['橡木桶与木纹', '大麦穗', '烟', '泥煤与苔原', '琥珀色光斑', '皮革与旧书']),
 'brandy':  ('白兰地', ['葡萄藤', '葡萄串', '天鹅绒褶皱', '铜器', '烛光', '古典织锦']),
 'beer':    ('啤酒', ['啤酒花', '麦芽', '泡沫', '上升的气泡柱', '街边灯串（不画招牌）', '冰桶']),
 'bitter':  ('苦味开胃与起泡', ['苦橙', '柑橘切片', '遮阳篷条纹', '苦艾与草本', '起泡丝带', '阳台花砖']),
 'cream':   ('咖啡与奶油', ['咖啡豆', '奶油漩涡', '可可碎', '牛奶滴', '烘焙的烟', '陶杯']),
 'nut':     ('杏仁与橙酒', ['杏仁与杏核', '杏花', '橙皮卷', '焦糖', '坚果壳', '橙花']),
}
ACCENT = {'tonic': '汤力气泡', 'soda': '苏打气泡', 'sprite': '透明气泡', 'cola': '深色气泡', 'ginger_beer': '姜片', 'ginger_ale': '姜片',
 'lime': '青柠', 'lemon': '柠檬', 'orange_juice': '橙', 'cranberry_juice': '蔓越莓', 'pineapple_juice': '菠萝', 'grapefruit_juice': '西柚',
 'tomato_juice': '番茄与芹菜', 'coconut_cream': '椰浆', 'coconut_water': '椰子', 'cream': '奶油', 'milk': '牛奶', 'espresso': '咖啡液',
 'honey': '蜂蜜', 'green_tea': '绿茶叶', 'oolong_tea': '乌龙茶叶', 'lemon_tea': '茶与柠檬', 'apple_juice': '苹果', 'lychee_juice': '荔枝',
 'energy_drink': '一道闪光', 'yogurt_drink': '乳白小瓶（不画品牌）', 'mint': '薄荷', 'egg_white': '细腻泡沫', 'grenadine': '石榴',
 'hot_water': '热气', 'simple_syrup': '糖晶', 'bitters': '苦精滴', 'salt': '盐边', 'sugar': '方糖'}
# 构图模板：元素区 / 文案区 / 二维码 / 拍立得（比例坐标，1080×1350）
TPL = {
 'T1': {'name': '角落出血', 'desc': '主元素从右上角伸进画面并被裁出画外，左下大片留白放文案。', 'el': [0.35, 0, 0.65, 0.6],
        'text': [0.08, 0.68, 0.5, 0.2], 'qr': [0.825, 0.84, 0.12], 'photo': [0.66, 0.5, 0.26, -4]},
 'T2': {'name': '地平线', 'desc': '画面 60% 高处一条横向分界（液面、桌面、海平线、田野），元素落在线上；上方是天空般的留白放文案。', 'el': [0, 0.55, 1, 0.45],
        'text': [0.08, 0.1, 0.55, 0.2], 'qr': [0.825, 0.84, 0.12], 'photo': [0.64, 0.12, 0.26, 4]},
 'T3': {'name': '中心微距', 'desc': '一个元素在画面正中，近距离特写，四周干净；文案在下方。', 'el': [0.18, 0.14, 0.64, 0.5],
        'text': [0.12, 0.7, 0.62, 0.18], 'qr': [0.825, 0.84, 0.12], 'photo': [0.06, 0.06, 0.24, -5]},
 'T4': {'name': '竖条分栏', 'desc': '主元素占左侧约 38% 的竖条（从上到下），右侧是一栏留白放文案。', 'el': [0, 0, 0.38, 1],
        'text': [0.46, 0.28, 0.46, 0.24], 'qr': [0.825, 0.84, 0.12], 'photo': [0.5, 0.56, 0.26, 3]},
 'T5': {'name': '俯拍散落', 'desc': '从正上方往下拍，几个小元素沿上边和右边散落，左中部是干净的平面放文案。', 'el': [0.4, 0, 0.6, 0.45],
        'text': [0.08, 0.44, 0.52, 0.2], 'qr': [0.825, 0.84, 0.12], 'photo': [0.08, 0.66, 0.26, -3]},
 'T6': {'name': '留白剪影', 'desc': '一个大的剪影形状从底部升起，占下半幅；上半幅是大片留白，文案放顶部。', 'el': [0, 0.45, 1, 0.55],
        'text': [0.08, 0.08, 0.55, 0.2], 'qr': [0.06, 0.84, 0.12], 'photo': [0.68, 0.2, 0.26, 4]},
 'T7': {'name': '框中框', 'desc': '画面里有一个窗、拱门或镜面的框，元素在框里被看到；文案在框外下方。适合表现光从窗外照进来。', 'el': [0.12, 0.06, 0.76, 0.56],
        'text': [0.12, 0.68, 0.5, 0.18], 'qr': [0.825, 0.84, 0.12], 'photo': [0.66, 0.36, 0.26, 5]},
 'T8': {'name': '斜切对角', 'desc': '一条斜线从左下到右上把画面分成两种质感（如液体和冰、叶片和石面）；文案在左上三角，二维码在右下三角。', 'el': [0, 0, 1, 1], 'shape': 'diag',
        'text': [0.08, 0.08, 0.5, 0.2], 'qr': [0.825, 0.84, 0.12], 'photo': [0.6, 0.5, 0.26, -4]},
}
ORDER = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T1']
CAM = ['近景特写', '中景', '远一点、带环境']
by = collections.OrderedDict((g, []) for g in GROUPS)
for r in d['recipes']:
    sp = [(i['ml'], i['item']) for i in r['ingredients'] if ING[i['item']]['type'] == 'spirit']
    lq = [(i['ml'], i['item']) for i in r['ingredients'] if ING[i['item']]['type'] == 'liqueur']
    base = max(sp)[1] if sp else max(lq)[1]
    if r['id'] == 'aperol_spritz': base = 'aperol'   # 以阿佩罗为主角
    mx = sorted(((i.get('ml', 0), i['item']) for i in r['ingredients'] if i['item'] in ACCENT), reverse=True)
    by[BASE[base]].append({'id': r['id'], 'name': r['name'], 'en': r.get('nameEn', ''), 'accent': ACCENT[mx[0][1]] if mx else ''})
plan = []
for gi, (g, items) in enumerate(by.items()):
    els = GROUPS[g][1]
    for j, it in enumerate(items):
        t = ORDER[(j + gi * 3) % len(ORDER)]
        plan.append(dict(it, group=g, groupName=GROUPS[g][0], template=t, element=els[j % len(els)], camera=CAM[j % 3]))
out = {'groups': {g: {'name': v[0], 'elements': v[1]} for g, v in GROUPS.items()}, 'templates': TPL, 'plan': plan}
json.dump(out, open(os.path.join(R, 'lab/share-time/plan.json'), 'w'), ensure_ascii=False, indent=1)
cnt = collections.Counter(p['template'] for p in plan)
print(len(plan), dict(sorted(cnt.items())))
for g in GROUPS:
    tl = [p['template'] for p in plan if p['group'] == g]; print(g, len(tl), collections.Counter(tl).most_common(1))
