# 用法: python3 src/build.py  —— 把酒谱和品牌库嵌入 src/template.html，生成根目录 index.html
import json, pathlib, sys, re, hashlib
here = pathlib.Path(__file__).parent
sys.path.insert(0, str(here)); import brands, i18n
d = json.loads((here/"recipes.json").read_text())
i18n.P.update(i18n.in_context(d))
t = (here/"template.html").read_text()
t = t.replace("__DATA__", json.dumps(d, ensure_ascii=False)).replace("__I18N__", json.dumps({"P":{k:list(v) for k,v in i18n.P.items()},"ING":{k:list(v) for k,v in i18n.ING.items()},"NAME_TH":i18n.NAME_TH}, ensure_ascii=False)).replace("__BRANDS__", json.dumps(list(brands.rows()), ensure_ascii=False))
# 界面主题：themes/<id>/theme.json（GPT 交付的参数）原样嵌入，颜色只在那里改；name 是切换按钮上的名字
THEME_NAMES = {"vintage_press": "Vintage Press"}
t = t.replace("__THEMES__", json.dumps({k: {**json.loads((here.parent/"themes"/k/"theme.json").read_text()), "name": n} for k, n in THEME_NAMES.items()}, ensure_ascii=False))
(here.parent/"index.html").write_text(t)
root=here.parent
# 离线缓存 sw.js：由 src/sw.template.js 生成。海报清单只认 template.html 里的 ART_POSTERS（和 SHARE_EDITIONS），不用再手动同步 sw.js
def js_list(name):
    m=re.search(r"const %s=\[(.*?)\];"%name,t,re.S); assert m, name
    return re.findall(r'"([a-z0-9_]+)"', m.group(1))
ART=js_list("ART_POSTERS"); SHARE=js_list("SHARE_EDITIONS")
assert len(ART)==len(set(ART)), "ART_POSTERS 有重复"
shipped=sorted(d.name for d in (root/"art"/"posters").iterdir() if d.is_dir())
assert sorted(ART)==shipped, "ART_POSTERS 和 art/posters/ 目录对不上：少 %s，多 %s"%(sorted(set(shipped)-set(ART)),sorted(set(ART)-set(shipped)))
CORE=["./","index.html","manifest.json","icon.svg"]+["brand/logo-%s-%s.svg"%(l,c) for l in ("zh","en","th") for c in ("black","cream")]
CORE+=["art/art-poster.js","art/share-card.js","vendor/qrcode.js","art/copy-library.json"]
CORE+=sorted("art/fonts/"+f.name for f in (root/"art"/"fonts").glob("*.woff2"))
for i in ART:
    for f in ("poster.webp","config.json","copy.json"): assert (root/"art"/"posters"/i/f).exists(), "缺 art/posters/%s/%s"%(i,f)
    CORE+=["art/posters/%s/config.json"%i,"art/posters/%s/copy.json"%i]
for i in SHARE: CORE+=["art/posters/%s/share/config.json"%i,"art/posters/%s/share/copy.json"%i]
CORE+=["bottles/index.json","products/index.json","themes/vintage_press/theme.css","themes/vintage_press/theme.js"]
# 《今晚不在家》整套预存：聚会时常没信号，看过首页就能断网打开游戏（tests/tonight_test.js 会检查）
CORE+=["tonight/","tonight/style.css","tonight/cards.js","tonight/deck.js","tonight/game.js"]+sorted("tonight/%s/%s"%(d,f.name) for d in ("art","fonts") for f in (root/"tonight"/d).iterdir() if f.suffix in (".webp",".woff2"))
for u in CORE: assert u in ("./","tonight/") or (root/u).exists(), "离线清单里的文件不存在："+u
swt=(here/"sw.template.js").read_text()
h=hashlib.sha256(swt.encode())
for u in CORE: h.update(u.encode()); h.update((root/{"./":"index.html","tonight/":"tonight/index.html"}.get(u,u)).read_bytes())
(root/"sw.js").write_text(swt.replace("__VERSION__","yaoyibei-"+h.hexdigest()[:12]).replace("__CORE__",json.dumps(CORE,ensure_ascii=False,separators=(",",":"))))
# 酒柜皮肤测试页：lab/cabinet/index.html（同一份代码，资源路径指回根目录；皮肤选择单独存，不影响正式页）
lab = t.replace("<head>", '<head>\n<base href="../../">', 1).replace('"yaoyibei_skin"', '"yaoyibei_skin_lab"').replace('"yaoyibei_theme"', '"yaoyibei_theme_lab"').replace('DEFAULT_THEME="vintage_press"', 'DEFAULT_THEME="classic"').replace("<title>摇一杯 · 打工人宅家调酒</title>", "<title>摇一杯 · 酒柜皮肤测试</title>")
(here.parent/"lab"/"cabinet").mkdir(parents=True, exist_ok=True)
(here.parent/"lab"/"cabinet"/"index.html").write_text(lab)

# Vintage Press 预览页：lab/vintage/index.html。同一份代码，但数据完全隔离：
# localStorage 换成只在当前标签页有效的假酒柜，云端地址改成不存在的，不注册离线缓存，不计统计
iso = """<head>
<base href="../../"><meta name="robots" content="noindex">
<script>
(()=>{const P=new URLSearchParams(location.search).get("bar")==="1"?"press_bar:":"vp_preview:",s=sessionStorage,ls={getItem:k=>s.getItem(P+k),setItem:(k,v)=>s.setItem(P+k,v),removeItem:k=>s.removeItem(P+k)};
Object.defineProperty(window,"localStorage",{value:ls,configurable:true});
if(P==="press_bar:" && ls.getItem("yaoyibei")===null){
 const bottles=["gin","scotch","vodka","dark_rum","brandy","tequila","aperol","white_rum","bourbon","amaretto","coffee_liqueur","sweet_vermouth"]
  .map((type,i)=>({type,brand:"",size:700,left:[500,450,560,420,350,560,455,180,290,680,340,270][i],photo:"",added:i+1}));
 ls.setItem("yaoyibei",JSON.stringify({bottles,mixers:["ice","hot_water","salt","sugar","soda","lime","cola","orange_juice","lemon"],made:0,log:[]}));
 ls.setItem("yaoyibei_theme","vintage_press");ls.setItem("yaoyibei_theme_mig","1");ls.setItem("yaoyibei_theme_mig2","1")
}
if(ls.getItem("yaoyibei")===null){ls.setItem("yaoyibei",JSON.stringify({bottles:[{type:"gin",brand:"",size:700,left:420,photo:"",added:1},{type:"vodka",brand:"",size:700,left:560,photo:"",added:2}],mixers:["ice","hot_water","salt","sugar","orange_juice"],made:0,log:[]}));ls.setItem("yaoyibei_theme","vintage_press");ls.setItem("yaoyibei_theme_mig","1");ls.setItem("yaoyibei_theme_mig2","1")}})();
</script>"""
def sub(s, a, b_):
    assert s.count(a) == 1, a
    return s.replace(a, b_)
vp = sub(t, "<head>", iso)
vp = sub(vp, "window.THEME_START(dir);", """window.THEME_START(dir);
if(QS.get("bar")==="1"){
 document.querySelector('nav button[data-t="cab"]').click();
 updatePager(3);restoreLayer();requestAnimationFrame(restoreLayer)
}
""")
vp = sub(vp, "https://ctbzixfcdxqmldoalztd.supabase.co", "https://preview.invalid")
vp = sub(vp, "const TRACK=/^(drink", "const TRACK=false&&/^(drink")
vp = sub(vp, 'if("serviceWorker" in navigator&&', 'if(false&&"serviceWorker" in navigator&&')
vp = sub(vp, "<title>摇一杯 · 打工人宅家调酒</title>", "<title>预览 · Vintage Press（假数据）</title>")
(here.parent/"lab"/"vintage").mkdir(parents=True, exist_ok=True)
(here.parent/"lab"/"vintage"/"index.html").write_text(vp)
