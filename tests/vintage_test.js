// Vintage Press 主题测试：node tests/vintage_test.js [baseURL]   （先在仓库根目录 python3 -m http.server 8765）
// 截图放 /tmp/vintage/。预览页 lab/vintage/ 用假数据；正式页另开一份干净的浏览器环境
const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.argv[2]||'http://localhost:8765/',LAB=BASE+'lab/vintage/',OUT='/tmp/vintage/';fs.mkdirSync(OUT,{recursive:true});
const fails=[];let n=0;const ok=(c,m)=>{n++;if(!c)fails.push(m)};
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const con=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
(async()=>{const b=await chromium.launch();
const open=async(o={},init)=>{const c=await b.newContext({viewport:{width:390,height:844},locale:'zh-CN',...o});c.setDefaultTimeout(10000);const p=await c.newPage();p.errs=[];p.ext=[];p.bad=[];p.on('pageerror',e=>p.errs.push(e.message));
 p.on('request',r=>{if(!r.url().startsWith(BASE)&&/^http/.test(r.url()))p.ext.push(r.url())});p.on('response',r=>{if(r.status()>=400)p.bad.push(r.url())});if(init)await p.addInitScript(...init);return [c,p]};
const imgs=p=>p.evaluate(()=>Promise.all([...document.images].filter(i=>i.offsetParent).map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r}))));
const fit=async(p,tag)=>{await imgs(p);const r=await p.evaluate(()=>{const vis=e=>e.getClientRects().length,sel='#vp button,#vp a,#vp h2,.vpSheet button,.vpSheet a,nav button,header .row>*';
 return {w:document.documentElement.scrollWidth-innerWidth,broken:[...document.images].filter(i=>vis(i)&&!i.naturalWidth).length,
 out:[...document.querySelectorAll(sel)].filter(e=>vis(e)&&(e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1||e.scrollWidth>e.clientWidth+2&&e.clientWidth)).map(e=>e.id||e.className||e.textContent),
 small:[...document.querySelectorAll('#vp button,#vp a,.vpSheet button,.vpSheet a,nav button')].filter(e=>vis(e)&&e.getBoundingClientRect().height<43.5).map(e=>e.textContent.slice(0,20)),
 undef:/undefined|NaN/.test(document.body.innerText)}});
 ok(r.w<=0,tag+' 横向溢出 '+r.w);ok(!r.broken,tag+' 有坏图');ok(!r.out.length,tag+' 出界 '+r.out);ok(!r.small.length,tag+' 点按区太小 '+r.small);ok(!r.undef,tag+' 有 undefined')};
const ready=p=>p.waitForSelector('#vp .vpGo');
// 1. 三语 × 屏宽：首页、四口味、材料详情、分享预览、酒柜、酒谱、酒柜模式
const job=async(lang,w)=>{const [c,p]=await open({viewport:{width:w,height:844},deviceScaleFactor:w===390?2:1});const tag=lang+w,shot=async s=>{if(w===390||w===320&&lang==='th')await p.screenshot({path:`${OUT}${tag}-${s}.png`})};
 await p.goto(LAB);await ready(p);await p.selectOption('#langSel',lang);await fit(p,tag+' 首页');await shot('home');
 for(const [f,d] of [['fresh','highball'],['sweet','screwdriver'],['rich','whisky_cola'],['sour','gimlet']]){await p.click(`[data-fl=${f}]`);
  ok(await p.evaluate(d=>document.querySelector('.vpArt h2').textContent===rname(R.find(r=>r.id===d)),d),tag+' 口味对不上 '+f);await fit(p,tag+' '+d);if(f==='fresh')await shot('highball');else if(lang==='zh')await shot(d);await p.click('.vpBack')}
 await p.click('[data-fl=fresh]');await p.click('[data-item=scotch]');await fit(p,tag+' 材料');await shot('item');await p.click('#vpItem .btn.ghost');
 await p.click('#vpShare');await fit(p,tag+' 分享');await shot('share');await p.mouse.click(5,5);
 await p.click('nav [data-t=cab]');await fit(p,tag+' 酒柜');await shot('cab');await p.click('nav [data-t=rec]');await fit(p,tag+' 酒谱');await shot('rec');
 await p.click('nav [data-t=shake]');ok(await p.isVisible('#vpAny'),tag+' 点摇一摇没有回首页');await p.click('#vpCab');await p.waitForSelector('#result .result');await p.waitForTimeout(400);await fit(p,tag+' 酒柜模式');await shot('shake');
 ok(!p.errs.length,tag+' 报错 '+p.errs);ok(!p.ext.length,tag+' 预览页连了外网 '+p.ext);ok(!p.bad.length,tag+' 404 '+p.bad);await c.close()};
for(const w of [320,360,375,390,430])await Promise.all(['zh','en','th'].map(l=>job(l,w)));
// 2. 高球全流程：看详情不改数据 → 确认后才进酒柜 → 状态更新 → 分享
{const [c,p]=await open({acceptDownloads:true});await p.goto(LAB);await ready(p);const S=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('yaoyibei')));const s0=JSON.stringify(await S());
 await p.click('[data-fl=fresh]');ok(!await p.$('#vpMade'),'缺材料时不该有“我做了”');
 await p.click('[data-item=scotch]');await p.click('#vpAdd');ok(await p.inputValue('#fType')==='scotch','没有预选苏格兰威士忌');await p.mouse.click(5,5);
 ok(JSON.stringify(await S())===s0,'没确认就改了酒柜');
 await p.click('[data-item=scotch]');await p.click('#vpAdd');await p.fill('#fBrand','Test Scotch');await p.click('#sheet .btn:has-text("保存")');
 let s=await S();ok(s.bottles.length===3&&s.bottles[2].type==='scotch'&&s.bottles[2].brand==='Test Scotch'&&s.bottles[2].left===700,'酒没有放进酒柜');ok(await p.isVisible('[data-item=scotch] small.ok'),'材料状态没更新');
 await p.click('[data-item=soda]');await p.click('#vpAdd');s=await S();ok(s.mixers.includes('soda'),'苏打水没有记到辅料');
 await p.click('[data-item=soda]');ok(!await p.$('#vpAdd'),'已有的辅料不该再出现加入按钮');await p.click('#vpItem .btn.ghost');
 await p.screenshot({path:OUT+'flow-ready.png'});
 await p.reload();await ready(p);ok((await S()).bottles.length===3,'刷新后假酒柜丢了');await p.click('[data-fl=fresh]');
 await p.click('#vpShare');const [d]=await Promise.all([p.waitForEvent('download'),p.click('#vpShareBox .vpGo')]);ok(d.suggestedFilename()==='highball-preview.webp','保存预览图');
 await p.click('#vpShareBox .btn.ghost');await p.waitForSelector('.shImg',{timeout:20000});await p.screenshot({path:OUT+'flow-share-real.png'});await p.mouse.click(5,5);
 await p.click('#vpMade');s=await S();ok(s.bottles[2].left===655&&s.made===1,'“我做了”没有扣酒量');await p.waitForSelector('.shImg',{timeout:20000});await p.mouse.click(5,5);
 // 随机：只出四款样例，不连续重复；彩蛋：四句轮完不重复、不跳转
 await p.click('.vpBack');const seen=[];for(let i=0;i<30;i++){await p.click('#vpAny');seen.push(await p.textContent('.vpArt h2'));await p.click('.vpBack')}
 ok(new Set(seen).size===4,'随机没有覆盖四款 '+new Set(seen).size);ok(seen.every((v,i)=>!i||v!==seen[i-1]),'随机连续出了同一杯');
 const url=p.url(),js=[];for(let i=0;i<9;i++){await p.click('#vpJoke');js.push(await p.textContent('#vpJoke'))}ok(new Set(js.slice(0,4)).size===4&&js.every((v,i)=>!i||v!==js[i-1])&&p.url()===url&&await p.isVisible('#vpAny'),'彩蛋 '+js);
 await p.click('#vpDoor');await p.waitForURL('**/tonight/');ok(await p.isVisible('#pressure-value'),'游戏入口');
 ok(!p.errs.length,'流程报错 '+p.errs);ok(!p.ext.length,'流程连了外网 '+p.ext);await c.close()}
// 3. 预览页不碰真实数据
{const [c,p]=await open();await p.route('**/seed',r=>r.fulfill({contentType:'text/html',body:'x'}));await p.goto(BASE+'seed');const real='{"bottles":[{"type":"gin","size":700,"left":123,"brand":"REAL","photo":"","added":1}],"mixers":[],"made":7,"log":[]}';
 await p.evaluate(v=>{localStorage.setItem('yaoyibei',v)},real);const keys=()=>p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));const k0=await keys();
 await p.goto(LAB);await ready(p);ok(!(await p.content()).includes('REAL'),'预览页读到了真实酒柜');await p.click('nav [data-t=cab]');await p.click('#mixers .chip');await p.click('[data-t=shake]');await p.click('[data-fl=fresh]');await p.click('[data-item=soda]');await p.click('#vpAdd');await p.waitForTimeout(500);
 ok(await p.evaluate(async()=>!(await navigator.serviceWorker.getRegistrations()).length),'预览页注册了离线缓存');await p.goto(BASE+'seed');ok(await keys()===k0,'预览页改了真实数据');await c.close()}
// 4. 正式页：默认经典且不下载主题文件；切换、记住、断网可用、换回；不认识的主题和加载失败都退回经典
const seed=[()=>{if(!localStorage.getItem('yaoyibei')){localStorage.setItem('yaoyibei_lang','zh');localStorage.setItem('yaoyibei',JSON.stringify({bottles:[{type:'scotch',size:700,left:500,brand:'x',photo:'',added:1}],mixers:['soda'],made:0,log:[]}))}}];
const noCloud=p=>p.route('**supabase.co/**',r=>r.abort());
{const [c,p]=await open({},seed);const th=[];p.on('request',r=>{if(/themes\//.test(r.url())&&r.serviceWorker()===null)th.push(r.url())});await noCloud(p);await p.goto(BASE);await p.waitForTimeout(600);
 ok(await p.isVisible('#shakeBtn')&&!await p.$('#vp')&&!await p.evaluate(()=>document.documentElement.dataset.theme),'默认不是经典版');ok(!th.length,'经典版页面下载了主题文件 '+th);
 await p.evaluate(()=>navigator.serviceWorker.ready);const data=await p.evaluate(()=>localStorage.yaoyibei),skin=await p.evaluate(()=>localStorage.yaoyibei_skin);
 await p.click('nav [data-t=cab]');await p.click('#themes .chip:nth-of-type(2)');await ready(p);await imgs(p);ok(await p.evaluate(()=>document.querySelector('meta[name=theme-color]').content==='#f7e7cf'),'状态栏颜色');
 await p.reload();await ready(p);await p.click('[data-fl=fresh]');await imgs(p);await p.waitForTimeout(500);
 await c.setOffline(true);await p.reload();await ready(p);await imgs(p);ok(await p.evaluate(()=>document.querySelector('.vpHero img')?.naturalWidth>0&&getComputedStyle(document.querySelector('.vpGo')).backgroundColor==='rgb(187, 40, 21)'),'断网后主题不完整');
 await p.click('[data-fl=fresh]');ok(await p.isVisible('.vpArt h2'),'断网打不开高球');await c.setOffline(false);await p.click('.vpBack');
 await p.click('.vpSmall button');await p.waitForSelector('#shakeBtn',{state:'visible'});ok(!await p.$('#vp'),'没有换回经典版');ok(data===await p.evaluate(()=>localStorage.yaoyibei)&&skin===await p.evaluate(()=>localStorage.yaoyibei_skin),'切换主题改了酒柜或酒瓶皮肤');ok(!p.errs.length,'正式页报错 '+p.errs);await c.close()}
for(const v of ['no_such_theme','constructor','']){const [c,p]=await open({},[v=>localStorage.setItem('yaoyibei_theme',v),v]);await noCloud(p);await p.goto(BASE);ok(await p.isVisible('#shakeBtn')&&!p.errs.length,'未知主题没有退回经典版 '+v);await c.close()}
for(const f of ['theme.css','theme.js']){const [c,p]=await open({serviceWorkers:'block'},[()=>localStorage.setItem('yaoyibei_theme','vintage_press')]);await noCloud(p);await p.route('**/'+f,r=>r.abort());await p.goto(BASE);await p.waitForSelector('#shakeBtn',{state:'visible',timeout:5000}).catch(()=>{});
 ok(await p.isVisible('#shakeBtn')&&await p.evaluate(()=>getComputedStyle(document.body).backgroundColor==='rgb(27, 20, 38)'),f+' 加载失败没有退回经典版');await c.close()}
// 图片全缺：文字和按钮照样能用
{const [c,p]=await open();await p.route('**/themes/**/*.webp',r=>r.abort());await p.goto(LAB);await ready(p);await p.waitForTimeout(300);ok(await p.isVisible('.vpHero b'),'缺主图没有文字替代');await p.screenshot({path:OUT+'noimg-home.png'});await p.click('[data-fl=fresh]');await p.waitForTimeout(200);ok(await p.isVisible('.pic b'),'缺酒图没有文字替代');await c.close()}
// 扫分享二维码进来 → 摇一杯
{const [c,p]=await open();await p.goto(LAB+'?d=highball&l=zh');await p.waitForSelector('#land');await p.waitForTimeout(800);await p.click('#land .btn');await p.waitForSelector('#result .result',{state:'visible',timeout:5000}).catch(()=>ok(false,'落地页摇一杯'));ok(!p.errs.length,'落地页报错 '+p.errs);await c.close()}
// 减少动态
{const [c,p]=await open({reducedMotion:'reduce'});await p.goto(LAB);await ready(p);await p.click('#vpCab');ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#shaker')).animationName==='none'),'减少动态没生效');await c.close()}
// 5. 对比度（正文 4.5:1）
const T=JSON.parse(fs.readFileSync(__dirname+'/../themes/vintage_press/theme.json'));
for(const k of ['text','secondary','accent','success','danger'])for(const g of ['background','panel'])ok(con(T[k],T[g])>=4.5,`对比度 ${k}/${g} ${con(T[k],T[g]).toFixed(2)}`);
for(const f of T.flavors)ok(con(f.ink,T.background)>=4.5,'对比度 '+f.id);ok(con('#fff6de',T.accent)>=4.5,'按钮对比度');
await b.close();console.log(`${n} 项检查，${fails.length} 项失败`+(fails.length?'\n- '+fails.join('\n- '):''));process.exit(fails.length?1:0)})().catch(e=>{console.error(e,fails);process.exit(1)});
