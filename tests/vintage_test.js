// Vintage Press 主题测试：node tests/vintage_test.js [baseURL]   （先在仓库根目录 python3 -m http.server 8765）
// 截图放 /tmp/vintage/。预览页 lab/vintage/ 用假数据；正式页另开一份干净的浏览器环境
const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.argv[2]||'http://localhost:8765/',LAB=BASE+'lab/vintage/',OUT='/tmp/vintage/';fs.mkdirSync(OUT,{recursive:true});
const fails=[];let n=0;const ok=(c,m)=>{n++;if(!c)fails.push(m)};
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const con=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
(async()=>{const b=await chromium.launch();
const open=async(o={},init)=>{const c=await b.newContext({viewport:{width:390,height:844},locale:'zh-CN',...o});c.setDefaultTimeout(10000);const p=await c.newPage();p.errs=[];p.ext=[];p.bad=[];p.on('pageerror',e=>p.errs.push(e.message));
 p.on('request',r=>{if(!r.url().startsWith(BASE)&&/^http/.test(r.url()))p.ext.push(r.url());const v=r.url().match(/vintage_press\/art\/(\w+)\.webp/);if(v&&ALL.includes(v[1]))ok(false,'下载了复古插画 '+v[1])});p.on('response',r=>{if(r.status()>=400)p.bad.push(r.url())});if(init)await p.addInitScript(...init);return [c,p]};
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
const shReady=p=>p.waitForFunction(()=>document.querySelector('#shBox .shImg')&&!document.querySelector('#shGo').disabled,null,{timeout:20000});
const changed=async(p,act)=>{const o=await p.getAttribute('#shBox .shImg','src');await act();await p.waitForFunction(o=>{const i=document.querySelector('#shBox .shImg');return i&&i.src!==o&&!document.querySelector('#shGo').disabled},o,{timeout:20000})};
const jpg=(p,f)=>p.evaluate(async()=>{const v=new Uint8Array(await shareState.blob.arrayBuffer());let s='';for(const x of v)s+=String.fromCharCode(x);return btoa(s)}).then(b=>{b=Buffer.from(b,'base64');if(f)fs.writeFileSync(OUT+f,b);return b});
// 大图：经典版的海报和引擎排版，文字已渐显
const posterOK=p=>p.waitForFunction(()=>{const a=document.querySelector('.vpArt.ap'),i=a&&a.querySelector('.ap-img');return i&&i.naturalWidth&&i.style.opacity==='1'&&a.querySelector('.ap-main').textContent&&getComputedStyle(a.querySelector('.ap-main')).opacity>.98},null,{timeout:15000});
const poster=p=>p.evaluate(()=>{const a=document.querySelector('.vpArt'),i=a.querySelector('.ap-img'),r=a.getBoundingClientRect(),T=a.querySelector('.ap-text'),ls=[...T.querySelectorAll('.ap-line')].map(e=>e.getBoundingClientRect());return {src:i.getAttribute('src'),w:r.width,W:innerWidth,rat:r.width/r.height,nat:i.naturalWidth/i.naturalHeight,txt:(T.querySelector('.ap-main').innerText+T.querySelector('.ap-sub').innerText).replace(/\s/g,''),lang:T.lang,out:ls.some(b=>b.left<r.left-2||b.right>r.right+2||b.top<r.top-2||b.bottom>r.bottom+2)}});
const artErr=(v,id,l)=>v.src!=='art/posters/'+id+'/poster.webp'||v.w!==v.W||Math.abs(v.rat-.8)>.01||Math.abs(v.rat-v.nat)>.02||v.lang!==l||!v.txt||v.out;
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
   ok(await p.evaluate(()=>document.querySelector('.vpTx h2').textContent===rname(R.find(r=>r.id===document.querySelector('.vpRc').dataset.drink))),tag+' 酒名不对 '+id);await posterOK(p);await fit(p,tag+' '+id);
   const im=await poster(p);ok(!artErr(im,id,lang),tag+' 酒谱大图 '+id+JSON.stringify(im));
   if(w===390&&(k===0||lang==='zh'))await shot('r-'+id,{fullPage:true});else if(id==='highball')await shot('r-highball');await p.click('#vpSwap')}
  ok(got.slice().sort().join()===f.drinks.slice().sort().join(),tag+' 同口味没有轮完三款 '+got);await p.click('.vpBack')}
 await p.evaluate(()=>VP.open('highball'));await p.click('[data-item=scotch]');await fit(p,tag+' 材料');await shot('item');await p.click('#vpItem .btn.ghost');
 await posterOK(p);await p.click('#vpShare');await shReady(p);const bx=async()=>{await fit(p,tag+' 分享');const b=await p.evaluate(()=>[...document.querySelectorAll('#sheet .btn,#sheet .shQr')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return [r.left,innerWidth-r.right,r.height,e.scrollWidth-e.clientWidth]}));ok(b.length>=4&&b.every(v=>v[0]>=0&&v[1]>=0&&v[2]>=43&&v[3]<=1),tag+' 分享面板按钮 '+JSON.stringify(b))};
 ok(await p.isChecked('#shQr'),tag+' 二维码不是默认有');await bx();await shot('share-qr');await p.evaluate(()=>document.querySelector('#shQr').scrollIntoView({block:'center'}));await shot('share-panel');await changed(p,()=>p.click('.shQr'));await bx();await shot('share-panel-noqr');await p.mouse.click(5,5);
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
 // 分享：和屏幕上同一句文案；二维码开关、换一句、下载；连点只认最后一次；下次打开恢复有二维码
 await p.click('nav [data-t=shake]');await p.evaluate(()=>{const o=ShareCard.render;ShareCard.render=(a,q)=>{window.__q=q;return o(a,q)};VP.open('highball')});await posterOK(p);const on=(await poster(p)).txt;await p.click('#vpShare');await shReady(p);
 const info=()=>p.evaluate(async()=>{const i=document.querySelector('#shBox .shImg');await i.decode();const T=shareState.ap.text;return {w:i.naturalWidth,h:i.naturalHeight,url:__q.url,txt:(T.main+T.sub).replace(/\s/g,''),qr:document.querySelector('#shQr').checked}});
 let a=await info();ok(a.w===1080&&a.h===1350&&a.qr&&/[?]d=highball&via=qr&l=zh&c=\w{5}$/.test(a.url),'分享图 '+JSON.stringify(a));ok(a.txt===on,'分享文案和屏幕上不同 '+on+' / '+a.txt);
 await changed(p,()=>p.click('.shQr'));let u=await info();ok(!u.url&&u.txt===a.txt&&!u.qr,'取消二维码 '+JSON.stringify(u));
 await changed(p,()=>p.click('#shTextRow button:first-child'));u=await info();ok(!u.url&&u.txt!==a.txt,'换一句后二维码又出来了或没换');
 {const [d]=await Promise.all([p.waitForEvent('download'),p.click('#shGo')]);ok(d.suggestedFilename()==='yaoyibei-highball.jpg','下载 '+d.suggestedFilename())}
 await p.evaluate(()=>{for(let i=0;i<5;i++)document.querySelector('#shQr').click()});await p.waitForTimeout(1500);await shReady(p);ok(await p.isChecked('#shQr')&&!!(await info()).url,'连点后状态');await jpg(p,'share-zh-highball-toggle-qr.jpg');
 await changed(p,()=>p.setInputFiles('#shFile',__dirname+'/../art/posters/mojito/poster.webp'));await changed(p,()=>p.click('.shQr'));ok(await p.evaluate(()=>!!shareState.photo&&!__q.url),'加照片后关二维码');await jpg(p,'share-zh-highball-photo-noqr.jpg');
 await p.mouse.click(5,5);await p.click('#vpShare');await shReady(p);ok(await p.isChecked('#shQr')&&!!(await info()).url,'再次打开没有恢复二维码');await p.mouse.click(5,5);
 // 能用系统分享的手机：一点就分享当前这张
 await p.evaluate(()=>{navigator.canShare=()=>true;navigator.share=d=>{window.__s=d.files[0].size;return Promise.resolve()}});await p.click('#vpShare');await shReady(p);await p.click('#shGo');ok(await p.evaluate(()=>window.__s===shareState.blob.size),'一键分享');await p.evaluate(()=>{delete navigator.canShare;delete navigator.share});await p.mouse.click(5,5);
 // 酒柜变了重画页面时画和话不变；换语言换成新语言的同一句
 {const c0=await p.evaluate(()=>liveArt('highball')._cid),v0=(await poster(p)).txt;await p.evaluate(()=>renderAll());ok((await poster(p)).txt===v0,'重画后文案变了');await p.selectOption('#langSel','th');await posterOK(p);ok((await poster(p)).lang==='th'&&await p.evaluate(async c0=>{const a=liveArt('highball');if(a._cid===c0)return true;/* 原来那句没有泰文或放不下，才允许换别句 */const e=(await loadLib()).find(e=>e.id===c0),x=e&&e.th&&artText(R.find(r=>r.id==='highball'),e);return !!e&&!(x&&a.fits(x))},c0),'换语言');await p.selectOption('#langSel','zh');await posterOK(p)}
 // 做一杯
 await p.click('[data-item=scotch]');await p.click('#vpItem .btn.ghost');await p.click('#vpMade');s=await S();ok(s.bottles[2].left===655&&s.made===1,'“我做了”没有扣酒量');await shReady(p);await p.mouse.click(5,5);
 // 随机与换杯：不连续重复；彩蛋四句轮完不重复、不跳转
 await p.click('.vpBack');const seen=[];for(let i=0;i<150;i++)seen.push(await p.evaluate(()=>{VP.any();return document.querySelector('.vpRc').dataset.drink}));
 ok(new Set(seen).size===12,'随机没有覆盖 12 款 '+new Set(seen).size);ok(seen.every((v,i)=>!i||v!==seen[i-1]),'随机连续出了同一杯');
 const mix=await p.evaluate(()=>{const o=[];for(let i=0;i<300;i++){if(i%7===3)VP.any();else VP.flavor(['fresh','sweet','rich','sour'][i>>4&3]);o.push(document.querySelector('.vpRc').dataset.drink)}return o});ok(mix.every((v,i)=>!i||v!==mix[i-1]),'换杯连续出了同一杯');
 await p.click('.vpBack');const url=p.url(),js=[];for(let i=0;i<9;i++){await p.click('#vpEgg');js.push(await p.textContent('#vpEgg'))}ok(new Set(js.slice(0,4)).size===4&&js.every((v,i)=>!i||v!==js[i-1])&&p.url()===url&&await p.isVisible('#vpAny'),'彩蛋 '+js);
 await p.click('#vpDoor');await p.waitForURL('**/tonight/');ok(await p.isVisible('#start'),'游戏入口');
 ok(!p.errs.length,'流程报错 '+p.errs);ok(!p.ext.length,'流程连了外网 '+p.ext);await c.close()}
// 换皮肤不换画：12 款 × 三语 × 有无二维码，经典版和 Vintage Press 导出的分享图逐字节相同。存成 share-*.jpg，二维码用 tests/qr_check.py 解
await Promise.all(['zh','en','th'].map(async l=>{const ps=[];for(const th of ['classic','vintage_press']){const [c,p]=await open({serviceWorkers:'block'},[([l,th])=>{Math.random=()=>.3;localStorage.setItem('yaoyibei_lang',l);localStorage.setItem('yaoyibei_theme',th)},[l,th]]);await p.route('**supabase.co/**',r=>r.abort());await p.goto(BASE);await p.waitForSelector(th==='classic'?'#shakeBtn':'#vpAny');ps.push([c,p])}
 for(const id of ALL){const out=await Promise.all(ps.map(async([,p],i)=>{await p.evaluate(id=>openShare(id),id);await shReady(p);const a=await jpg(p,i?`share-${l}-${id}-4x5-qr.jpg`:null);await changed(p,()=>p.click('.shQr'));const b=await jpg(p,i?`share-${l}-${id}-4x5-noqr.jpg`:null);await p.evaluate(()=>closeSheet());return [a,b]}));
  ok(out[0][0].equals(out[1][0])&&out[0][1].equals(out[1][1]),'两个皮肤分享图不同 '+l+id);ok(!out[0][0].equals(out[0][1]),'二维码开关没有变化 '+l+id)}
 for(const [c,p] of ps){ok(!p.errs.length,'分享报错 '+p.errs);await c.close()}}));
// 3. 预览页不碰真实数据
{const [c,p]=await open();await p.route('**/seed',r=>r.fulfill({contentType:'text/html',body:'x'}));await p.goto(BASE+'seed');const real='{"bottles":[{"type":"gin","size":700,"left":123,"brand":"REAL","photo":"","added":1}],"mixers":[],"made":7,"log":[]}';
 await p.evaluate(v=>{localStorage.setItem('yaoyibei',v)},real);const keys=()=>p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));const k0=await keys();
 await p.goto(LAB);await ready(p);ok(!(await p.content()).includes('REAL'),'预览页读到了真实酒柜');await p.click('nav [data-t=cab]');await p.click('#mixers .chip');await p.click('[data-t=shake]');await p.click('[data-fl=fresh]');await p.click('[data-item=soda]');await p.click('#vpAdd');await p.waitForTimeout(500);
 ok(await p.evaluate(async()=>!(await navigator.serviceWorker.getRegistrations()).length),'预览页注册了离线缓存');await p.goto(BASE+'seed');ok(await keys()===k0,'预览页改了真实数据');await c.close()}
// 4. 正式页：老用户迁移到 Vintage Press；选经典后记住且不下载主题文件；切换、记住、断网可用、换回；不认识的主题按默认显示不改记录；加载失败本次退回经典、不改记录
const seed=[()=>{if(!localStorage.getItem('yaoyibei')){localStorage.setItem('yaoyibei_lang','zh');localStorage.setItem('yaoyibei',JSON.stringify({bottles:[{type:'scotch',size:700,left:500,brand:'x',photo:'',added:1}],mixers:['soda'],made:0,log:[]}))}}];
const noCloud=p=>p.route('**supabase.co/**',r=>r.abort());
{const [c,p]=await open({},seed);const th=[];p.on('request',r=>{if(/themes\//.test(r.url())&&r.serviceWorker()===null)th.push(r.url())});await noCloud(p);await p.goto(BASE);await ready(p);
 ok(await p.evaluate(()=>localStorage.yaoyibei_theme==='vintage_press'&&localStorage.yaoyibei_theme_mig==='1'&&document.documentElement.dataset.theme==='vintage_press'),'老用户没有迁移到 Vintage Press');
 await p.reload();await ready(p);await p.evaluate(()=>navigator.serviceWorker.ready);
 await p.click('#themeBtn');await p.click('[data-theme-id=classic]');await p.waitForSelector('#shakeBtn',{state:'visible'});th.length=0;await p.reload();await p.waitForTimeout(600);
 ok(await p.isVisible('#shakeBtn')&&!await p.$('#vp')&&!await p.evaluate(()=>document.documentElement.dataset.theme),'老用户选的经典版没记住');ok(!th.length,'经典版页面下载了主题文件 '+th);const data=await p.evaluate(()=>localStorage.yaoyibei),skin=await p.evaluate(()=>localStorage.yaoyibei_skin);
 for(const w of [320,430]){await p.setViewportSize({width:w,height:844});for(const l of ['zh','en','th']){await p.selectOption('#langSel',l);ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('.hdBtns').getBoundingClientRect().right<=innerWidth),'经典版顶栏溢出 '+l+w);if(w===320)await p.screenshot({path:OUT+'classic-'+l+'320.png'})}}await p.setViewportSize({width:390,height:844});await p.selectOption('#langSel','zh');
 const toVP=async()=>{await p.click('#themeBtn');await p.click('[data-theme-id=vintage_press]');await ready(p)};
 await toVP();await imgs(p);ok(await p.evaluate(()=>document.querySelector('meta[name=theme-color]').content==='#f7e7cf'),'状态栏颜色');
 await p.reload();await ready(p);await p.click('[data-fl=fresh]');await imgs(p);await p.click('#vpShare');await shReady(p);await p.mouse.click(5,5);await p.waitForTimeout(500);
 await c.setOffline(true);await p.reload();await ready(p);await imgs(p);ok(await p.evaluate(()=>document.querySelector('.vpHero img')?.naturalWidth>0&&getComputedStyle(document.querySelector('.vpGo')).backgroundColor==='rgb(187, 40, 21)'),'断网后主题不完整');
 await p.click('[data-fl=fresh]');ok(await p.isVisible('.vpTx h2'),'断网打不开高球');await p.click('#vpShare');await shReady(p).catch(()=>ok(false,'断网不能生成分享图'));await p.mouse.click(5,5);await c.setOffline(false);await p.click('.vpBack');
 // 看过的海报断网后还在：12 款大图和分享图
 for(const id of ALL){await p.evaluate(id=>VP.open(id),id);await posterOK(p)}await p.waitForTimeout(800);await c.setOffline(true);await p.reload();await ready(p);
 for(const id of ALL){await p.evaluate(id=>VP.open(id),id);await posterOK(p).catch(()=>ok(false,'断网看不到海报 '+id));await p.click('#vpShare');await shReady(p).catch(()=>ok(false,'断网分享失败 '+id));await p.evaluate(()=>closeSheet())}
 await c.setOffline(false);await p.evaluate(()=>VP.home());
 await p.click('#themeBtn');await p.click('[data-theme-id=classic]');await p.waitForSelector('#shakeBtn',{state:'visible'});ok(!await p.$('#vp'),'没有换回经典版');ok(data===await p.evaluate(()=>localStorage.yaoyibei)&&skin===await p.evaluate(()=>localStorage.yaoyibei_skin),'切换主题改了酒柜或酒瓶皮肤');ok(!p.errs.length,'正式页报错 '+p.errs);await c.close()}
// 第一次来：默认 Vintage Press，刷新和第二次来还是；换成经典后记住。以前来过（哪怕没加过酒、旧记录是经典）：迁移一次到 Vintage Press，之后自选的经典永久保留
{const [c,p]=await open();await noCloud(p);await p.goto(BASE);await ready(p);ok(await p.evaluate(()=>localStorage.yaoyibei_theme==='vintage_press'&&localStorage.yaoyibei_theme_mig==='1'),'新用户没有默认新主题');await p.reload();await ready(p);await p.goto(BASE+'?d=highball&l=th');await p.waitForSelector('#land');ok(await p.$('#vp'),'新用户第二次来变了主题');
 await p.goto(BASE);await ready(p);await p.click('#themeBtn');await p.click('[data-theme-id=classic]');await p.waitForSelector('#shakeBtn',{state:'visible'});await p.reload();ok(await p.isVisible('#shakeBtn')&&!await p.$('#vp'),'新用户换经典后没记住');ok(!p.errs.length,'新用户报错 '+p.errs);await c.close()}
for(const k of ['yaoyibei_vid','yaoyibei_lang','yaoyibei_starter']){const [c,p]=await open({},[k=>{if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem(k,k==='yaoyibei_lang'?'zh':'1')}},k]);await noCloud(p);await p.goto(BASE);await ready(p);ok(await p.evaluate(()=>localStorage.yaoyibei_theme==='vintage_press'),'老用户没有默认 Vintage Press '+k);await c.close()}
// 旧版自动记下的经典 / 旧版自选的 Vintage Press：一次性迁移到 Vintage Press；之后自选经典，多次刷新都保留
for(const old of ['classic','vintage_press']){const [c,p]=await open({},[o=>{if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('yaoyibei','{"bottles":[],"mixers":[],"made":0,"log":[]}');localStorage.setItem('yaoyibei_theme',o)}},old]);await noCloud(p);await p.goto(BASE);await ready(p);
 ok(await p.evaluate(()=>localStorage.yaoyibei_theme==='vintage_press'&&localStorage.yaoyibei_theme_mig==='1'),'旧记录没迁移 '+old);
 await p.click('#themeBtn');await p.click('[data-theme-id=classic]');await p.waitForSelector('#shakeBtn',{state:'visible'});for(let i=0;i<2;i++){await p.reload();await p.waitForTimeout(300);ok(await p.isVisible('#shakeBtn')&&!await p.$('#vp'),'迁移后自选经典被重置 '+old)}
 ok(await p.evaluate(()=>localStorage.yaoyibei==='{"bottles":[],"mixers":[],"made":0,"log":[]}'),'迁移改了酒柜 '+old);ok(!p.errs.length,'迁移报错 '+p.errs);await c.close()}
for(const v of ['no_such_theme','constructor','']){const [c,p]=await open({},[v=>{localStorage.setItem('yaoyibei_theme',v);localStorage.setItem('yaoyibei_theme_mig','1')},v]);await noCloud(p);await p.goto(BASE);await ready(p);ok(!p.errs.length&&await p.evaluate(v=>localStorage.yaoyibei_theme===v,v),'未知主题没有按默认显示或改了记录 '+v);await c.close()}
for(const f of ['theme.css','theme.js']){const [c,p]=await open({serviceWorkers:'block'},[()=>localStorage.setItem('yaoyibei_theme','vintage_press')]);await noCloud(p);await p.route('**/'+f,r=>r.abort());await p.goto(BASE);await p.waitForSelector('#shakeBtn',{state:'visible',timeout:5000}).catch(()=>{});
 ok(await p.isVisible('#shakeBtn')&&await p.evaluate(()=>getComputedStyle(document.body).backgroundColor==='rgb(27, 20, 38)'&&localStorage.yaoyibei_theme==='vintage_press'),f+' 加载失败没有退回经典版，或改了记录');await c.close()}
// theme.js 启动出错：这次会话退回经典版（不循环刷新），记录不变；新开一次又是 Vintage Press
{const [c,p]=await open({serviceWorkers:'block'});await noCloud(p);await p.route('**/themes/vintage_press/theme.js',r=>r.fulfill({contentType:'text/javascript',body:'window.THEME_START=()=>{throw new Error("boom")}'}));await p.goto(BASE);await p.waitForSelector('#shakeBtn',{state:'visible',timeout:8000}).catch(()=>{});
 ok(await p.isVisible('#shakeBtn')&&await p.evaluate(()=>localStorage.yaoyibei_theme==='vintage_press'&&sessionStorage.yaoyibei_theme_off==='vintage_press'),'主题启动出错没有只在本次退回经典版');
 await p.unroute('**/themes/vintage_press/theme.js');const q=await c.newPage();await q.goto(BASE);await ready(q);await c.close()}
// 图片全缺：文字和按钮照样能用
{const [c,p]=await open();await p.route('**/*.webp',r=>r.abort());await p.goto(LAB);await ready(p);await p.waitForTimeout(300);ok(await p.isVisible('.vpHero b'),'缺主图没有文字替代');await p.screenshot({path:OUT+'noimg-home.png'});await p.click('[data-fl=fresh]');await p.waitForTimeout(200);await p.waitForSelector('.vpPic.noimg');ok(await p.isVisible('.vpPic b'),'缺酒图没有文字替代');await c.close()}
// 扫分享二维码进来 → 摇一杯
{const [c,p]=await open();await p.goto(LAB+'?d=highball&l=zh');await p.waitForSelector('#land');await p.waitForTimeout(800);await p.click('#land .btn');await p.waitForSelector('#result .result',{state:'visible',timeout:5000}).catch(()=>ok(false,'落地页摇一杯'));ok(!p.errs.length,'落地页报错 '+p.errs);await c.close()}
// 减少动态
{const [c,p]=await open({reducedMotion:'reduce'});await p.goto(LAB);await ready(p);await p.click('#vpCab');ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#shaker')).animationName==='none'),'减少动态没生效');await c.close()}
// 5. 对比度（正文 4.5:1）
const T=JSON.parse(fs.readFileSync(__dirname+'/../themes/vintage_press/theme.json'));
for(const k of ['text','secondary','accent','success','danger'])for(const g of ['background','panel'])ok(con(T[k],T[g])>=4.5,`对比度 ${k}/${g} ${con(T[k],T[g]).toFixed(2)}`);
for(const f of T.flavors)ok(con(f.ink,T.background)>=4.5,'对比度 '+f.id);ok(con('#fff6de',T.accent)>=4.5,'按钮对比度');
await b.close();console.log(`${n} 项检查，${fails.length} 项失败`+(fails.length?'\n- '+fails.join('\n- '):''));process.exit(fails.length?1:0)})().catch(e=>{console.error(e,fails);process.exit(1)});
