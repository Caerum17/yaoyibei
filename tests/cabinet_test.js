// 酒柜皮肤自动测试：node tests/cabinet_test.js [baseURL]   （先在仓库根目录 python3 -m http.server 8765）
// 检查：多屏宽 × 三语 × 两套皮肤、图片加载、瓶子不出界、底部对齐、切换皮肤不改库存、编辑面板、离线重载。
const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.argv[2]||'http://localhost:8765/';
const PAGE=BASE+'lab/cabinet/';
const T=fs.readFileSync(__dirname+'/../src/template.html','utf8');
const body=T.slice(T.indexOf('const BOT={'),T.indexOf('};',T.indexOf('const BOT={')));
const TYPES=[...body.matchAll(/\n\s*(\w+):\[/g)].map(m=>m[1]);
const bottles=TYPES.map((type,i)=>({type,size:700,left:Math.round(700*((i%7)+1)/7),brand:i%3?"":"Brand "+i,photo:"",added:i}));
const fails=[];const ok=(c,msg)=>{if(!c)fails.push(msg)};
(async()=>{const b=await chromium.launch();
for(const w of [320,360,390,430])for(const lang of ["zh","en","th"])for(const skin of ["collector","cute"]){
 const ctx=await b.newContext({viewport:{width:w,height:800}});const p=await ctx.newPage();const errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(([s,bt,l])=>{if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem("yaoyibei",JSON.stringify({bottles:bt,mixers:[],made:0,log:[]}));localStorage.setItem("yaoyibei_skin_lab",s);localStorage.setItem("yaoyibei_lang",l)}},[skin,bottles,lang]);
 await p.goto(PAGE);await p.click('nav button[data-t="cab"]');await p.waitForTimeout(700);
 const tag=`${w}px/${lang}/${skin}`;
 const r=await p.evaluate(async()=>{const imgs=[...document.querySelectorAll('#shelf .cb img')];
  await Promise.all(imgs.map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));
  const tiles=[...document.querySelectorAll('#shelf .bottle')];
  const bad=imgs.filter(i=>!i.naturalWidth).map(i=>i.src);
  const over=tiles.filter(t=>{const cb=t.querySelector('.cb');return cb&&cb.getBoundingClientRect().width>t.clientWidth+1}).length;
  const vis=tiles.map(t=>{const e=t.querySelector('.cbw,svg');return e.getBoundingClientRect().height});
  const textOver=tiles.filter(t=>[...t.querySelectorAll('.nm,.ml')].some(e=>e.getBoundingClientRect().right>t.getBoundingClientRect().right+1)).length;
  return {n:imgs.length,bad,over,heights:[...new Set(vis.map(Math.round))],textOver,docW:document.documentElement.scrollWidth}});
 ok(!errs.length,`${tag}: 页面报错 ${errs}`);ok(r.n>0,`${tag}: 没有显示任何酒瓶图`);ok(!r.bad.length,`${tag}: 图片加载失败 ${r.bad}`);
 ok(r.over===0,`${tag}: ${r.over} 个酒瓶比卡片宽`);ok(r.heights.length===1,`${tag}: 酒瓶区域高度不一致 ${r.heights}`);
 ok(r.docW<=w,`${tag}: 页面横向溢出 ${r.docW}`);
 if(w===390&&lang==="zh")await p.screenshot({path:`/tmp/cabinet-${skin}.png`,fullPage:true});
 // 切换皮肤不改库存
 const before=await p.evaluate(()=>localStorage.getItem("yaoyibei"));
 await p.evaluate(()=>{setSkin("cute");setSkin("collector");setSkin("cute")});
 ok(before===await p.evaluate(()=>localStorage.getItem("yaoyibei")),`${tag}: 切换皮肤改动了库存数据`);
 await p.click('#shelf .bottle');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>!!document.querySelector('[onclick^="delBottle"]')),`${tag}: 点酒瓶没有打开编辑/删除面板`);
 await ctx.close()}
// 离线：看过一次酒柜后断网重开，图片仍能显示
{const ctx=await b.newContext({viewport:{width:390,height:800}});const p=await ctx.newPage();
 await p.addInitScript(([bt])=>{localStorage.setItem("yaoyibei",JSON.stringify({bottles:bt,mixers:[],made:0,log:[]}));localStorage.setItem("yaoyibei_skin_lab","collector")},[bottles]);
 await p.goto(PAGE);await p.click('nav button[data-t="cab"]');await p.waitForTimeout(1500);
 await p.reload();await p.click('nav button[data-t="cab"]');await p.waitForTimeout(1500); // 第二次由 SW 接管并缓存
 await ctx.setOffline(true);await p.reload();await p.click('nav button[data-t="cab"]');await p.waitForTimeout(1500);
 const n=await p.evaluate(()=>[...document.querySelectorAll('#shelf .cb img')].filter(i=>i.naturalWidth).length);
 ok(n>0,`离线：断网后酒瓶图没有显示`);await ctx.close()}
await b.close();
console.log(fails.length?`失败 ${fails.length} 项:\n- `+fails.join('\n- '):`全部通过（${TYPES.length} 个酒种 × 4 种屏宽 × 3 种语言 × 2 套皮肤 + 离线）`);
process.exit(fails.length?1:0)})();
