#!/usr/bin/env python3
"""《今晚不在家》字体子集。改了 tonight/ 里的文字（cards.js、game.js、index.html）后运行：
    python3 tools/tonight_fonts.py            # 只检查有没有缺字，缺字时退出码 1
    python3 tools/tonight_fonts.py <字体目录>  # 重新生成子集
字体目录里要有 NotoSansSC_900Black.ttf、Kanit_800ExtraBold_Italic.ttf、Kanit_600SemiBold.ttf
（npm 包 @expo-google-fonts/noto-sans-sc、@expo-google-fonts/kanit，均为 SIL OFL 1.1）。需要 fonttools、brotli。"""
import pathlib, sys
from fontTools import subset
from fontTools.ttLib import TTFont
T = pathlib.Path(__file__).resolve().parent.parent / 'tonight'
text = ''.join((T / f).read_text(encoding='utf8') for f in ('cards.js', 'game.js', 'index.html'))
cjk = {c for c in text if '\u3000' <= c <= '\u9fff' or '\uff00' <= c <= '\uffef'}
latin = {chr(i) for i in range(0x20, 0x7f)} | {chr(i) for i in range(0xe01, 0xe5c)} - {chr(i) for i in range(0xe3b, 0xe3f)} | set('–—’‘“”…·')
FONTS = {'zine-sc.woff2': ('NotoSansSC_900Black.ttf', cjk), 'zine-bold.woff2': ('Kanit_800ExtraBold_Italic.ttf', latin), 'zine-text.woff2': ('Kanit_600SemiBold.ttf', latin)}
if len(sys.argv) > 1:
    for out, (src, chars) in FONTS.items():
        o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']
        f = subset.load_font(next(pathlib.Path(sys.argv[1]).rglob(src)), o)
        s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars]); s.subset(f)
        subset.save_font(f, T / 'fonts' / out, o); print(out, (T / 'fonts' / out).stat().st_size)
miss = {n: ''.join(sorted(c for c in ch if ord(c) not in TTFont(T / 'fonts' / n).getBestCmap())) for n, (_, ch) in FONTS.items()}
print('缺字', miss) if any(miss.values()) else print('没有缺字')
sys.exit(1 if any(miss.values()) else 0)
