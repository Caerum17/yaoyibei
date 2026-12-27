#!/usr/bin/env python3
"""海报副句对比度初筛。仓库根目录运行（需要 Pillow）：
    python3 -I tools/contrast_check.py                     # 全部正式海报 art/posters/
    python3 -I tools/contrast_check.py lab/poster/posters  # 测试页海报
    python3 -I tools/contrast_check.py art/posters/shandy  # 单张
把文字区切成小格，逐格算副句颜色和底图（含 config.scrim 淡衬底）的 WCAG 对比度，取中位数。低于 3:1 列为「需复核」，退出码 1。
只是初筛：不看文字实际落在哪一格、油墨材质和字号，列出来的要打开中英泰预览看过再决定；没列出来也不代表一定好看。
只读不改文件。颜色和引擎一致：副句取 color.secondary，没有才取 color.sub，再没有是 #555。"""
import glob, json, os, statistics, sys
from PIL import Image

LIMIT, CELL = 3.0, 12  # CELL：每格约 12 px（按 1080 宽）


def rgb(h):
    h = h.lstrip('#')
    h = ''.join(c * 2 for c in h) if len(h) == 3 else h
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def lum(c):
    v = [x / 255 for x in c]
    v = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v]
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]


def contrast(a, b):
    a, b = sorted((lum(a), lum(b)), reverse=True)
    return (a + .05) / (b + .05)


def check(d):
    """返回 (副句颜色, 三语里最低的对比度中位数, 是哪种语言)。"""
    with open(os.path.join(d, 'config.json'), encoding='utf8') as f:
        cfg = json.load(f)
    col, scrim = cfg.get('color') or {}, cfg.get('scrim')
    fg = col.get('secondary') or col.get('sub') or '#555'
    im = Image.open(os.path.join(d, cfg.get('poster', 'poster.webp'))).convert('RGB')
    res = {}
    for lang in ('zh', 'en', 'th'):
        a = {**(cfg.get('textArea') or {}), **((cfg.get('textAreaByLang') or {}).get(lang) or {})}
        x, y, w, h = (a.get(k, v) for k, v in (('x', 0), ('y', 0), ('w', .4), ('h', .3)))
        box = [round(v) for v in (x * im.width, y * im.height, min(1, x + w) * im.width, min(1, y + h) * im.height)]
        part = im.crop(box)
        cells = part.resize((max(1, part.width * 1080 // im.width // CELL), max(1, part.height * 1080 // im.width // CELL)), Image.BOX)
        if scrim:
            cells = Image.blend(cells, Image.new('RGB', cells.size, rgb(scrim.get('color', '#000'))), scrim.get('opacity', .35))
        px = cells.tobytes()
        res[lang] = statistics.median(contrast(rgb(fg), px[i:i + 3]) for i in range(0, len(px), 3))
    lang = min(res, key=res.get)
    return fg, res[lang], lang


def main(args):
    dirs = []
    for p in args or ['art/posters']:
        dirs += [p] if os.path.exists(os.path.join(p, 'config.json')) else sorted(map(os.path.dirname, glob.glob(os.path.join(p, '*', 'config.json'))))
    if not dirs:
        sys.exit('没有找到 config.json')
    rows = sorted((check(d) + (os.path.basename(os.path.normpath(d)),) for d in dirs), key=lambda r: r[1])
    low = [r for r in rows if r[1] < LIMIT]
    for fg, c, lang, name in low:
        print('需复核  %-22s 副句 %s  %.2f:1（%s）' % (name, fg, c, lang))
    print('共 %d 张，%d 张低于 %g:1；其余最低 %s' % (len(rows), len(low), LIMIT, '%.2f:1（%s）' % (rows[len(low)][1], rows[len(low)][3]) if len(low) < len(rows) else '无'))
    return 1 if low else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
