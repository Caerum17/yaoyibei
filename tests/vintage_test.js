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
const D=JSON.parse(fs.readFileSync(__dirname+'/../themes/vintage_press/theme.json')).flavors,ALL=D.flatMap(f=>f.drinks);
const drink=p=>p.getAttribute('.vpRc','data-drink');
const shReady=(p,f)=>p.waitForSelector(`#vpShBox img[data-ready="${f}"]`,{timeout:20000}).then(()=>p.waitForFunction(()=>!document.querySelector('#vpShGo').disabled));
// 1. 三语 × 屏宽：首页、四口味 12 款、材料详情、分享两种比例、主题面板、酒柜、酒谱、酒柜模式
const job=async(lang,w)=>{const [c,p]=await open({viewport:{width:w,height:844},deviceScaleFactor:w===390?2:1});const tag=lang+w,shot=(s,o)=>p.screenshot({path:`${OUT}${tag}-${s}.png`,...o});
 await p.goto(LAB);await ready(p);await p.selectOption('#langSel',lang);await fit(p,tag+' 首页');await shot('home');
 const hero=await p.evaluate(()=>{const r=document.querySelector('.vpHero').getBoundingClientRect();return r.width/r.height});ok(Math.abs(hero-5/3)<.03,tag+' hero 比例 '+hero);
 // 彩蛋贴纸：在主图里、不碰壶盖和标题；四句回复都放得下、不与英文图叠印、不跳转；离开首页再回来恢复贴纸
 const egg=()=>p.evaluate(()=>{const H=document.querySelector('.vpHero').getBoundingClientRect(),e=document.querySelector('#vpEgg'),s=e.querySelector('.in').getBoundingClientRect(),sl=e.querySelector('.slip'),b=e.getBoundingClientRect();
  return {l:(s.left-H.left)/H.width,t:(s.top-H.top)/H.height,r:(H.right-s.right),b:H.bottom-s.bottom,w:e.querySelector('.in').offsetWidth/H.width,img:!!e.querySelector('img'),slip:getComputedStyle(sl).display!=='none',txt:sl.textContent,over:sl.scrollWidth>sl.clientWidth+1,hit:Math.min(e.offsetWidth,e.offsetHeight),name:e.getAttribute('aria-label'),rat:[...document.querySelectorAll('.vpFl img,.vpDoor img')].every(i=>getComputedStyle(i).objectFit==='contain'||Math.abs(i.offsetWidth/i.offsetHeight-i.naturalWidth/i.naturalHeight)<.05)}});
 let g=await egg();ok(g.img&&!g.slip&&g.name&&g.w>.27&&g.w<.37&&g.l>.52&&g.t>.55&&g.r>=0&&g.b>=0&&g.hit>=44&&g.rat,tag+' 贴纸 '+JSON.stringify(g));ok(!await p.$('#vpJoke'),tag+' 旧彩蛋入口还在');
 {const said=new Set();for(let k=0;k<4;k++){await p.click('#vpEgg');g=await egg();said.add(g.txt);ok(!g.img&&g.slip&&!g.name&&!g.over&&g.l>.4&&g.t>.38&&g.r>=0&&g.b>=0,tag+' 回复纸片 '+JSON.stringify(g));await shot('egg'+k)}ok(said.size===4,tag+' 四句回复');await fit(p,tag+' 彩蛋');}
 for(const f of D){await p.click(`[data-fl=${f.id}]`);const got=[];for(let k=0;k<3;k++){const id=await drink(p);got.push(id);
   ok(await p.evaluate(()=>document.querySelector('.vpTx h2').textContent===rname(R.find(r=>r.id===document.querySelector('.vpRc').dataset.drink))),tag+' 酒名不对 '+id);await fit(p,tag+' '+id);
   const im=await p.evaluate(()=>{const i=document.querySelector('.vpPic img'),r=i.getBoundingClientRect();return [r.width,innerWidth,r.width/r.height,i.naturalWidth/i.naturalHeight]});ok(im[0]===im[1],tag+' 大图没有通栏 '+id);ok(Math.abs(im[2]-im[3])<.01,tag+' 图片变形 '+id);
   if(w===390&&(k===0||lang==='zh'))await shot('r-'+id,{fullPage:true});else if(id==='highball')await shot('r-highball');await p.click('#vpSwap')}
  ok(got.slice().sort().join()===f.drinks.slice().sort().join(),tag+' 同口味没有轮完三款 '+got);await p.click('.vpBack')}
 await p.evaluate(()=>VP.open('highball'));await p.click('[data-item=scotch]');await fit(p,tag+' 材料');await shot('item');await p.click('#vpItem .btn.ghost');
 await p.click('#vpShare');await shReady(p,'4:5');await fit(p,tag+' 分享45');await shot('share45');await p.click('[data-fmt="9:16"]');await shReady(p,'9:16');await fit(p,tag+' 分享916');await shot('share916');await p.mouse.click(5,5);
 await p.click('#themeBtn');await fit(p,tag+' 主题面板');await shot('theme');await p.mouse.click(5,5);
 await p.click('nav [data-t=cab]');await fit(p,tag+' 酒柜');await shot('cab');await p.click('nav [data-t=rec]');await fit(p,tag+' 酒谱');
 await p.click('nav [data-t=shake]');ok(await p.isVisible('#vpAny'),tag+' 点摇一摇没有回首页');await p.click('#vpCab');await p.waitForSelector('#result .result');await p.waitForTimeout(400);await fit(p,tag+' 酒柜模式');await shot('shake');
 ok(!p.errs.length,tag+' 报错 '+p.errs);ok(!p.ext.length,tag+' 预览页连了外网 '+p.ext);ok(!p.bad.length,tag+' 404 '+p.bad);await c.close()};
// 选酒规则：12 款不重复、难度 1、必需材料里只有一种酒、最多三样
{const rs=JSON.parse(fs.readFileSync(__dirname+'/../src/recipes.json'));ok(new Set(ALL).size===12&&D.every(f=>f.drinks.length===3&&f.drinks[0]===f.sample),'四口味各三款');
 for(const id of ALL){const r=rs.recipes.find(v=>v.id===id),q=r?r.ingredients.filter(g=>!g.optional&&!['ice','salt','sugar','hot_water'].includes(g.item)):[];ok(r&&r.difficulty===1&&q.length<=3&&q.filter(g=>rs.ingredients[g.item].type!=='mixer').length===1,'不够易做 '+id)}}
for(const w of [320,390,430])await Promise.all(['zh','en','th'].map(l=>job(l,w)));
// 2. 高球全流程：看详情不改数据 → 确认后才进酒柜 → 状态更新
{const [c,p]=await open({acceptDownloads:true});await p.goto(LAB);await ready(p);const S=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('yaoyibei')));const s0=JSON.stringify(await S());
 await p.click('[data-fl=fresh]');ok(await drink(p)==='highball','清爽第一杯不是高球');ok(!await p.$('#vpMade'),'缺材料时不该有“我做了”');
 await p.click('[data-item=scotch]');await p.click('#vpAdd');ok(await p.inputValue('#fType')==='scotch','没有预选苏格兰威士忌');await p.mouse.click(5,5);
 ok(JSON.stringify(await S())===s0,'没确认就改了酒柜');
 await p.click('[data-item=scotch]');await p.click('#vpAdd');await p.fill('#fBrand','Test Scotch');await p.click('#sheet .btn:has-text("保存")');
 let s=await S();ok(s.bottles.length===3&&s.bottles[2].type==='scotch'&&s.bottles[2].brand==='Test Scotch'&&s.bottles[2].left===700,'酒没有放进酒柜');ok(await p.isVisible('[data-item=scotch] small.ok'),'材料状态没更新');
 await p.click('[data-item=soda]');await p.click('#vpAdd');s=await S();ok(s.mixers.includes('soda'),'苏打水没有记到辅料');
 await p.click('[data-item=soda]');ok(!await p.$('#vpAdd'),'已有的辅料不该再出现加入按钮');await p.click('#vpItem .btn.ghost');await p.screenshot({path:OUT+'flow-ready.png',fullPage:true});
 // 收藏：记住、列表能找到、从列表点开是大图页、返回回到列表、能取消；不进酒柜数据
 const s1=JSON.stringify(await S());await p.click('#vpFav');ok(await p.getAttribute('#vpFav','aria-pressed')==='true','收藏没亮');ok(JSON.stringify(await S())===s1,'收藏写进了酒柜数据');
 await p.reload();await ready(p);await p.click('nav [data-t=rec]');await p.click('#filter .chip:has-text("收藏")');ok(await p.locator('#recList .rc').count()===1,'收藏列表');await p.screenshot({path:OUT+'flow-fav.png'});
 await p.click('#recList .rc');ok(await drink(p)==='highball'&&await p.getAttribute('#vpFav','aria-pressed')==='true','刷新后收藏丢了');await p.click('#vpFav');await p.click('.vpBack');ok(await p.isVisible('#recList')&&await p.locator('#recList .rc').count()===100&&!await p.$('#filter .chip:has-text("收藏")'),'取消收藏后回列表');
 // 分享：尺寸、不变形、换文案、隐藏、切比例保留选择、下载
 await p.click('nav [data-t=shake]');await p.evaluate(()=>VP.open('highball'));await p.click('#vpShare');await shReady(p,'4:5');
 const shInfo=()=>p.evaluate(async()=>{const i=document.querySelector('#vpShBox img');await i.decode();const l=VP._last;return {w:i.naturalWidth,h:i.naturalHeight,d:Math.abs(l.pic.w/l.pic.h-l.pic.ratio),url:l.url,src:i.src}});
 let a=await shInfo();ok(a.w===1080&&a.h===1350&&a.d<.01&&/[?]d=highball&l=zh&c=\w{5}$/.test(a.url),'4:5 '+JSON.stringify(a));
 const step=async(sel,f)=>{const old=await p.getAttribute('#vpShBox img','src');await p.click(sel);await p.waitForFunction(o=>{const i=document.querySelector('#vpShBox img');return i&&i.src!==o&&!document.querySelector('#vpShGo').disabled},old);return shInfo()};
 let u=await step('#vpShNext');ok(u.url!==a.url,'换一句没有换');u=await step('#vpShHide');ok(/&c=u$/.test(u.url)&&await p.isDisabled('#vpShNext'),'隐藏文案');
 await p.screenshot({path:OUT+'share-hidden.png'});u=await step('[data-fmt="9:16"]');ok(u.w===1080&&u.h===1920&&u.d<.01&&/&c=u$/.test(u.url),'9:16 或没保留隐藏');u=await step('#vpShHide');ok(!/&c=u$/.test(u.url),'显示文案');
 for(const [f,n] of [['9:16','9x16'],['4:5','4x5']]){if(f==='4:5')await step('[data-fmt="4:5"]');const [d]=await Promise.all([p.waitForEvent('download'),p.click('#vpShGo')]);ok(d.suggestedFilename()===`shake-one-highball-${n}.jpg`,'下载 '+d.suggestedFilename());await d.saveAs(OUT+d.suggestedFilename())}
 await p.click('#vpShareBox .lnk');await p.waitForSelector('.shImg',{timeout:20000});ok(await p.isVisible('#shPhotoRow'),'原来的加照片分享');await p.mouse.click(5,5);
 // 做一杯
 await p.click('[data-item=scotch]');await p.click('#vpItem .btn.ghost');await p.click('#vpMade');s=await S();ok(s.bottles[2].left===655&&s.made===1,'“我做了”没有扣酒量');await shReady(p,'4:5');await p.mouse.click(5,5);
 // 随机与换杯：不连续重复；彩蛋四句轮完不重复、不跳转
 await p.click('.vpBack');const seen=[];for(let i=0;i<150;i++)seen.push(await p.evaluate(()=>{VP.any();return document.querySelector('.vpRc').dataset.drink}));
 ok(new Set(seen).size===12,'随机没有覆盖 12 款 '+new Set(seen).size);ok(seen.every((v,i)=>!i||v!==seen[i-1]),'随机连续出了同一杯');
 const mix=await p.evaluate(()=>{const o=[];for(let i=0;i<300;i++){if(i%7===3)VP.any();else VP.flavor(['fresh','sweet','rich','sour'][i>>4&3]);o.push(document.querySelector('.vpRc').dataset.drink)}return o});ok(mix.every((v,i)=>!i||v!==mix[i-1]),'换杯连续出了同一杯');
 await p.click('.vpBack');const url=p.url(),js=[];for(let i=0;i<9;i++){await p.click('#vpEgg');js.push(await p.textContent('#vpEgg'))}ok(new Set(js.slice(0,4)).size===4&&js.every((v,i)=>!i||v!==js[i-1])&&p.url()===url&&await p.isVisible('#vpAny'),'彩蛋 '+js);
 await p.click('#vpDoor');await p.waitForURL('**/tonight/');ok(await p.isVisible('#pressure-value'),'游戏入口');
 ok(!p.errs.length,'流程报错 '+p.errs);ok(!p.ext.length,'流程连了外网 '+p.ext);await c.close()}
// 12 款 × 三语 × 两种比例 × 有字无字：插画完整不变形，主字 ≥44、副字 ≥36（1080 宽），泰文行高 1.5，文案不压到酒名或出框，英文名不重复；导出图存成 share-*.jpg，二维码用 tests/qr_check.py 解
await Promise.all(['zh','en','th'].map(async l=>{const [c,p]=await open();await p.goto(LAB);await ready(p);await p.selectOption('#langSel',l);const TITLE=await p.evaluate(()=>Object.fromEntries(R.map(r=>[r.id,r.nameEn])));
 for(const id of ALL){await p.evaluate(id=>VP.share(id),id);await shReady(p,'4:5').catch(()=>ok(false,'分享图失败 '+l+id));
  for(const f of ['4:5','9:16']){if(f!=='4:5'){await p.click(`[data-fmt="${f}"]`);await shReady(p,f)}
   for(const show of [1,0]){if(!show){const o=await p.getAttribute('#vpShBox img','src');await p.click('#vpShHide');await p.waitForFunction(o=>{const i=document.querySelector('#vpShBox img');return i&&i.src!==o&&!document.querySelector('#vpShGo').disabled},o)}
    const [v,b]=await p.evaluate(async()=>{const v=await (await fetch(document.querySelector('#vpShBox img').src)).arrayBuffer();let s='';new Uint8Array(v).forEach(x=>s+=String.fromCharCode(x));return [VP._last,btoa(s)]}),tag=`分享 ${l} ${id} ${f} ${show?'有字':'无字'} `+JSON.stringify(v);
    fs.writeFileSync(`${OUT}share-${l}-${id}-${f.replace(':','x')}-${show?'text':'bare'}.jpg`,Buffer.from(b,'base64'));
    ok(Math.abs(v.pic.w/v.pic.h-v.pic.ratio)<.01&&v.pic.full&&Math.abs(v.pic.ratio-.8)<.001,'插画变形或被裁 '+tag);ok(!!v.line===!!show&&/c=u$/.test(v.url)===!show,'文案显示不对 '+tag);
    if(show)ok(v.line.main>=44&&v.line.min>=36&&v.line.lh===(l==='th'?1.5:1.35)&&v.line.bottom<=v.line.limit,'文案字号或位置 '+tag);ok(v.name!==TITLE[id],'英文名重复 '+tag);
    if(!show)await p.click('#vpShHide').then(()=>p.waitForFunction(()=>!/c=u$/.test(VP._last.url)&&!document.querySelector('#vpShGo').disabled))}}
  await p.evaluate(()=>closeSheet())}ok(!p.errs.length,'分享报错 '+p.errs);await c.close()}));
// 3. 预览页不碰真实数据
{const [c,p]=await open();await p.route('**/seed',r=>r.fulfill({contentType:'text/html',body:'x'}));await p.goto(BASE+'seed');const real='{"bottles":[{"type":"gin","size":700,"left":123,"brand":"REAL","photo":"","added":1}],"mixers":[],"made":7,"log":[]}';
 await p.evaluate(v=>{localStorage.setItem('yaoyibei',v)},real);const keys=()=>p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));const k0=await keys();
 await p.goto(LAB);await ready(p);ok(!(await p.content()).includes('REAL'),'预览页读到了真实酒柜');await p.click('nav [data-t=cab]');await p.click('#mixers .chip');await p.click('[data-t=shake]');await p.click('[data-fl=fresh]');await p.click('[data-item=soda]');await p.click('#vpAdd');await p.waitForTimeout(500);
 ok(await p.evaluate(async()=>!(await navigator.serviceWorker.getRegistrations()).length),'预览页注册了离线缓存');await p.goto(BASE+'seed');ok(await keys()===k0,'预览页改了真实数据');await c.close()}
// 4. 正式页：老用户保持经典且不下载主题文件；切换、记住、断网可用、换回；不认识的主题和加载失败都退回经典
const seed=[()=>{if(!localStorage.getItem('yaoyibei')){localStorage.setItem('yaoyibei_lang','zh');localStorage.setItem('yaoyibei',JSON.stringify({bottles:[{type:'scotch',size:700,left:500,brand:'x',photo:'',added:1}],mixers:['soda'],made:0,log:[]}))}}];
const noCloud=p=>p.route('**supabase.co/**',r=>r.abort());
{const [c,p]=await open({},seed);const th=[];p.on('request',r=>{if(/themes\//.test(r.url())&&r.serviceWorker()===null)th.push(r.url())});await noCloud(p);await p.goto(BASE);await p.waitForTimeout(600);
 ok(await p.isVisible('#shakeBtn')&&!await p.$('#vp')&&!await p.evaluate(()=>document.documentElement.dataset.theme),'老用户不是经典版');ok(!th.length,'经典版页面下载了主题文件 '+th);
 await p.reload();ok(await p.isVisible('#shakeBtn'),'老用户刷新后变了主题');await p.evaluate(()=>navigator.serviceWorker.ready);const data=await p.evaluate(()=>localStorage.yaoyibei),skin=await p.evaluate(()=>localStorage.yaoyibei_skin);
 for(const w of [320,430]){await p.setViewportSize({width:w,height:844});for(const l of ['zh','en','th']){await p.selectOption('#langSel',l);ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('.hdBtns').getBoundingClientRect().right<=innerWidth),'经典版顶栏溢出 '+l+w);if(w===320)await p.screenshot({path:OUT+'classic-'+l+'320.png'})}}await p.setViewportSize({width:390,height:844});await p.selectOption('#langSel','zh');
 const toVP=async()=>{await p.click('#themeBtn');await p.click('[data-theme-id=vintage_press]');await ready(p)};
 await toVP();await imgs(p);ok(await p.evaluate(()=>document.querySelector('meta[name=theme-color]').content==='#f7e7cf'),'状态栏颜色');
 await p.reload();await ready(p);await p.click('[data-fl=fresh]');await imgs(p);await p.click('#vpShare');await shReady(p,'4:5');await p.mouse.click(5,5);await p.waitForTimeout(500);
 await c.setOffline(true);await p.reload();await ready(p);await imgs(p);ok(await p.evaluate(()=>document.querySelector('.vpHero img')?.naturalWidth>0&&getComputedStyle(document.querySelector('.vpGo')).backgroundColor==='rgb(187, 40, 21)'),'断网后主题不完整');
 await p.click('[data-fl=fresh]');ok(await p.isVisible('.vpTx h2'),'断网打不开高球');await p.click('#vpShare');await shReady(p,'4:5').catch(()=>ok(false,'断网不能生成分享图'));await p.mouse.click(5,5);await c.setOffline(false);await p.click('.vpBack');
 // 看过的海报断网后还在：12 款大图和分享图
 for(const id of ALL){await p.evaluate(id=>VP.open(id),id);await imgs(p)}await p.waitForTimeout(800);await c.setOffline(true);await p.reload();await ready(p);
 for(const id of ALL){await p.evaluate(id=>VP.open(id),id);await imgs(p);ok(await p.evaluate(()=>{const i=document.querySelector('.vpPic img');return !!i&&/themes\/vintage_press\/art\//.test(i.src)&&i.naturalWidth===1080}),'断网看不到海报 '+id);await p.evaluate(id=>VP.share(id),id);await shReady(p,'4:5').catch(()=>ok(false,'断网分享失败 '+id));ok(await p.evaluate(()=>VP._last.pic.full&&!!VP._last.line),'断网分享不完整 '+id);await p.evaluate(()=>closeSheet())}
 await c.setOffline(false);await p.evaluate(()=>VP.home());
 await p.click('#themeBtn');await p.click('[data-theme-id=classic]');await p.waitForSelector('#shakeBtn',{state:'visible'});ok(!await p.$('#vp'),'没有换回经典版');ok(data===await p.evaluate(()=>localStorage.yaoyibei)&&skin===await p.evaluate(()=>localStorage.yaoyibei_skin),'切换主题改了酒柜或酒瓶皮肤');ok(!p.errs.length,'正式页报错 '+p.errs);await c.close()}
// 第一次来：默认 Vintage Press，刷新和第二次来还是；换成经典后记住。以前来过（哪怕没加过酒）：经典
{const [c,p]=await open();await noCloud(p);await p.goto(BASE);await ready(p);ok(await p.evaluate(()=>localStorage.yaoyibei_theme==='vintage_press'),'新用户没有默认新主题');await p.reload();await ready(p);await p.goto(BASE+'?d=highball&l=th');await p.waitForSelector('#land');ok(await p.$('#vp'),'新用户第二次来变了主题');
 await p.goto(BASE);await ready(p);await p.click('#themeBtn');await p.click('[data-theme-id=classic]');await p.waitForSelector('#shakeBtn',{state:'visible'});await p.reload();ok(await p.isVisible('#shakeBtn')&&!await p.$('#vp'),'新用户换经典后没记住');ok(!p.errs.length,'新用户报错 '+p.errs);await c.close()}
for(const k of ['yaoyibei_vid','yaoyibei_lang','yaoyibei_starter']){const [c,p]=await open({},[k=>{if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem(k,k==='yaoyibei_lang'?'zh':'1')}},k]);await noCloud(p);await p.goto(BASE);await p.waitForTimeout(200);ok(await p.isVisible('#shakeBtn')&&!await p.$('#vp'),'老用户被换了主题 '+k);await c.close()}
for(const v of ['no_such_theme','constructor','']){const [c,p]=await open({},[v=>localStorage.setItem('yaoyibei_theme',v),v]);await noCloud(p);await p.goto(BASE);ok(await p.isVisible('#shakeBtn')&&!p.errs.length,'未知主题没有退回经典版 '+v);await c.close()}
for(const f of ['theme.css','theme.js']){const [c,p]=await open({serviceWorkers:'block'},[()=>localStorage.setItem('yaoyibei_theme','vintage_press')]);await noCloud(p);await p.route('**/'+f,r=>r.abort());await p.goto(BASE);await p.waitForSelector('#shakeBtn',{state:'visible',timeout:5000}).catch(()=>{});
 ok(await p.isVisible('#shakeBtn')&&await p.evaluate(()=>getComputedStyle(document.body).backgroundColor==='rgb(27, 20, 38)'),f+' 加载失败没有退回经典版');await c.close()}
// 图片全缺：文字和按钮照样能用
{const [c,p]=await open();await p.route('**/themes/**/*.webp',r=>r.abort());await p.goto(LAB);await ready(p);await p.waitForTimeout(300);ok(await p.isVisible('.vpHero b'),'缺主图没有文字替代');await p.screenshot({path:OUT+'noimg-home.png'});await p.click('[data-fl=fresh]');await p.waitForTimeout(200);ok(await p.isVisible('.vpPic b'),'缺酒图没有文字替代');await c.close()}
// 扫分享二维码进来 → 摇一杯
{const [c,p]=await open();await p.goto(LAB+'?d=highball&l=zh');await p.waitForSelector('#land');await p.waitForTimeout(800);await p.click('#land .btn');await p.waitForSelector('#result .result',{state:'visible',timeout:5000}).catch(()=>ok(false,'落地页摇一杯'));ok(!p.errs.length,'落地页报错 '+p.errs);await c.close()}
// 减少动态
{const [c,p]=await open({reducedMotion:'reduce'});await p.goto(LAB);await ready(p);await p.click('#vpCab');ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#shaker')).animationName==='none'),'减少动态没生效');await c.close()}
// 5. 对比度（正文 4.5:1）
const T=JSON.parse(fs.readFileSync(__dirname+'/../themes/vintage_press/theme.json'));
for(const k of ['text','secondary','accent','success','danger'])for(const g of ['background','panel'])ok(con(T[k],T[g])>=4.5,`对比度 ${k}/${g} ${con(T[k],T[g]).toFixed(2)}`);
for(const f of T.flavors)ok(con(f.ink,T.background)>=4.5,'对比度 '+f.id);ok(con('#fff6de',T.accent)>=4.5,'按钮对比度');
await b.close();console.log(`${n} 项检查，${fails.length} 项失败`+(fails.length?'\n- '+fails.join('\n- '):''));process.exit(fails.length?1:0)})().catch(e=>{console.error(e,fails);process.exit(1)});
