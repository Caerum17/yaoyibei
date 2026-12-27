"""解分享图上的二维码：先跑 node tests/vintage_test.js，再 python3 tests/qr_check.py（需要 opencv-python-headless）"""
import glob, re, sys
import cv2

files, bad = sorted(glob.glob((sys.argv[1] if len(sys.argv) > 1 else "/tmp/vintage") + "/share-*-*x*-*.jpg")), []
for f in files:
    lang, drink, _, mode = re.search(r"share-(\w\w)-(\w+)-(\w+)-(\w+)\.jpg", f).groups()
    im = cv2.imread(f)
    half = im[im.shape[0] * 7 // 10:, im.shape[1] * 7 // 10:]  # OpenCV 在整张画里偶尔找不到码，再试右下角
    url = next(filter(None, (cv2.QRCodeDetector().detectAndDecode(v)[0] for v in (im, half, cv2.resize(half, None, fx=2, fy=2)))), "")
    if f"?d={drink}&l={lang}&c=" not in url or url.endswith("&c=u") != (mode == "bare"):
        bad.append((f, url))
print(f"{len(files)} 张，{len(bad)} 张读不出或链接不对", *bad, sep="\n")
sys.exit(bool(bad) or not files)
