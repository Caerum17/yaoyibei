// Vintage Press 主题测试：node tests/vintage_test.js [baseURL]   [部分]（各部分互不影响，可以同时跑；先在仓库根目录 python3 -m http.server 8765）
// 截图放 /tmp/vintage/。预览页 lab/vintage/ 用假数据；正式页另开一份干净的浏览器环境
const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.argv[2]||'http://localhost:8765/',LAB=BASE+'lab/vintage/',OUT='/tmp/vintage/';fs.mkdirSync(OUT,{recursive:true});
const PART=process.argv[3],on=k=>!PART||PART===k; // 可只跑一部分：w320 w390 w430 data flow share-zh share-en share-th live
const fails=[];let n=0;const ok=(c,m)=>{n++;if(!c)fails.push(m)};
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const con=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
(async()=>{const b=await chromium.launch();
const open=async(o={},init)=>{const c=await b.newContext({viewport:{width:390,height:844},locale:'zh-CN',...o});c.setDefaultTimeout(10000);const p=await c.newPage();p.errs=[];p.ext=[];p.bad=[];p.press=[];p.on('pageerror',e=>p.errs.push(e.message));
 p.on('request',r=>{if(!r.url().startsWith(BASE)&&/^http/.test(r.url()))p.ext.push(r.url());if(/\/press\//.test(r.url()))p.press.push(r.url().split('/press/')[1])});p.on('response',r=>{if(r.status()>=400)p.bad.push(r.url())});if(init)await p.addInitScript(...init);return [c,p]};
const imgs=p=>p.evaluate(()=>Promise.all([...document.images].filter(i=>i.offsetParent).map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r}))));
const fit=async(p,tag)=>{await imgs(p);const r=await p.evaluate(()=>{const vis=e=>e.getClientRects().length,sel='#vp button,#vp a,#vp h2,.vpSheet button,.vpSheet a,nav button,header .row>*';
 return {w:document.documentElement.scrollWidth-innerWidth,broken:[...document.images].filter(i=>vis(i)&&!i.naturalWidth).length,
 out:[...document.querySelectorAll(sel)].filter(e=>vis(e)&&!e.closest('.vpDup')&&(e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1||e.scrollWidth>e.clientWidth+2&&e.clientWidth)).map(e=>e.id||e.className||e.textContent),
 small:[...document.querySelectorAll('#vp button,#vp a,.vpSheet button,.vpSheet a,nav button')].filter(e=>vis(e)&&e.getBoundingClientRect().height<43.5).map(e=>e.textContent.slice(0,20)),
 undef:/undefined|NaN/.test(document.body.innerText)}});
 ok(r.w<=0,tag+' 横向溢出 '+r.w);ok(!r.broken,tag+' 有坏图');ok(!r.out.length,tag+' 出界 '+r.out);ok(!r.small.length,tag+' 点按区太小 '+r.small);ok(!r.undef,tag+' 有 undefined')};
const ready=p=>p.waitForSelector('#vp .vpGo');
const D=JSON.parse(fs.readFileSync(__dirname+'/../themes/vintage_press/theme.json')).flavors,ALL=D.flatMap(f=>f.drinks),RS=JSON.parse(fs.readFileSync(__dirname+'/../src/recipes.json'));
const SAMPLE=D.flatMap(f=>[0,7,15].map(i=>f.drinks[i])); // 每个口味抽三款做细查；300 张图另外全部检查
const drink=p=>p.getAttribute('#vp .vpRc','data-drink');
const shReady=p=>p.waitForFunction(()=>document.querySelector('#shBox .shImg')&&!document.querySelector('#shGo').disabled,null,{timeout:20000});
// 默认分享：完整复古海报；自定义分享图：原来的面板
const prReady=p=>p.waitForFunction(()=>document.querySelector('#vpProof img')&&!document.querySelector('#shGo').disabled,null,{timeout:20000});
// 分享面板上方切「原版海报」：原来的面板（换文案、加照片、二维码）
const toCustom=async p=>{await prReady(p);await p.click('#sheet [data-format=original]');await shReady(p)};
const changed=async(p,act)=>{const o=await p.getAttribute('#shBox .shImg','src');await act();await p.waitForFunction(o=>{const i=document.querySelector('#shBox .shImg');return i&&i.src!==o&&!document.querySelector('#shGo').disabled},o,{timeout:20000})};
const jpg=(p,f)=>p.evaluate(async()=>{const v=new Uint8Array(await shareState.blob.arrayBuffer());let s='';for(const x of v)s+=String.fromCharCode(x);return btoa(s)}).then(b=>{b=Buffer.from(b,'base64');if(f)fs.writeFileSync(OUT+f,b);return b});
// 酒谱页：对应酒款、对应语言的复古海报，通栏、比例不变；图到了以后，下面不再重复显示酒名、用量、步骤（读屏仍能读到）
const posterOK=(p,at='#vp')=>p.waitForFunction(at=>{const i=document.querySelector((at==='#vp'?'#vp':'#artBox')+' .vpPic img'),e=document.querySelector(at+' .vpRc');return i&&i.naturalWidth&&e&&e.dataset.state==='ok'},at,{timeout:15000});
const poster=(p,at='#vp')=>p.evaluate(at=>{const i=document.querySelector((at==='#vp'?'#vp':'#artBox')+' .vpPic img'),r=i.getBoundingClientRect(),e=document.querySelector(at+' .vpRc');
 return {src:i.getAttribute('src').split('/press/')[1],w:r.width,W:innerWidth,rat:r.width/r.height,nat:i.naturalWidth/i.naturalHeight,dup:[...e.querySelectorAll('.vpDup')].filter(d=>d.offsetWidth>1&&d.offsetHeight>1).length,has:e.querySelector('ol.vpDup').children.length,lines:e.querySelectorAll('.vpLine').length}},at);
const artErr=(v,id,l)=>v.src!==`${id}-${l}.webp?v=2`||v.w!==v.W||Math.abs(v.rat-v.nat)>.01||v.dup||!v.has||v.lines!==RS.recipes.find(r=>r.id===id).ingredients.length;
// 1. 三语 × 屏宽：首页、四口味 12 款、材料详情、分享两种比例、主题面板、酒柜、酒谱、酒柜模式
const job=async(lang,w)=>{const [c,p]=await open({viewport:{width:w,height:844},deviceScaleFactor:w===390?2:1});const tag=lang+w,shot=(s,o)=>p.screenshot({path:`${OUT}${tag}-${s}.png`,...o});
 await p.goto(LAB);await ready(p);await p.selectOption('#langSel',lang);await fit(p,tag+' 首页');await shot('home');ok(!p.press.length,tag+' 首页就下载了酒谱海报 '+p.press);
 // 首页主图：对应语言、通栏、比例不变、原样下载一张；透明按钮都叠在图里、互不重叠、名字读得出、点按区够大
 const home=()=>p.evaluate(()=>{const im=document.querySelector('.vpPlate'),I=im.getBoundingClientRect(),bs=[...document.querySelectorAll('.vpCover button,.vpCover a')].map(e=>{const r=e.getBoundingClientRect(),h=e.offsetHeight,w=e.offsetWidth;return {id:e.id||e.dataset.fl,n:e.innerText.trim(),h,w,l:r.left,t:r.top,r:r.right,b:r.bottom}});
  return {src:im.getAttribute('src').split('/').pop(),ok:im.naturalWidth===1080,full:I.left===0&&I.width===innerWidth&&Math.abs(I.width/I.height-1080/1740)<.01,no:document.querySelector('.vpCover').classList.contains('noPlate'),bs,out:bs.filter(b=>b.l<I.left-1||b.r>I.right+1||b.t<I.top-1||b.b>I.bottom+1||b.h<44||b.w<44||!b.n).map(b=>b.id),lap:bs.flatMap((a,i)=>bs.slice(i+1).filter(b=>a.l<b.r-1&&b.l<a.r-1&&a.t<b.b-1&&b.t<a.b-1).map(b=>a.id+'×'+b.id))}});
 {const h=await home();ok(h.src===`home-${lang}.webp`&&h.ok&&h.full&&!h.no&&h.bs.length===7&&!h.out.length&&!h.lap.length,tag+' 首页主图 '+JSON.stringify(h));}
 // 彩蛋：贴纸印在图上；点了盖上本地化回复，四句都放得下、不出图、不跳转；离开首页再回来恢复
 {const said=new Set(),W=[];for(let k=0;k<4;k++){await p.click('#vpEgg');const g=await p.evaluate(()=>{const e=document.querySelector('#vpEgg'),s=e.querySelector('.slip'),b=s.getBoundingClientRect(),I=document.querySelector('.vpPlate').getBoundingClientRect(),q=(x,y)=>x*I.width>b.left&&x*I.width<b.right&&I.top+y*I.height>b.top&&I.top+y*I.height<b.bottom;return {txt:s.textContent,vis:getComputedStyle(e).color!=='rgba(0, 0, 0, 0)'&&getComputedStyle(s).display!=='none',over:s.scrollWidth>s.clientWidth+1||s.scrollHeight>s.clientHeight+1,cover:q(.68,.32)&&q(.92,.3),out:b.right>innerWidth}});said.add(g.txt);ok(g.vis&&!g.over&&g.cover&&!g.out,tag+' 回复纸片 '+JSON.stringify(g));await shot('egg'+k)}ok(said.size===4,tag+' 四句回复');await fit(p,tag+' 彩蛋');}
 for(const f of D){await p.click(`[data-fl=${f.id}]`);const got=[];for(let k=0;k<3;k++){const id=await drink(p);got.push(id);
   ok(await p.evaluate(()=>document.querySelector('#vp .vpTx h2').textContent===rname(R.find(r=>r.id===document.querySelector('#vp .vpRc').dataset.drink))),tag+' 酒名不对 '+id);await posterOK(p);await fit(p,tag+' '+id);
   const im=await poster(p);ok(!artErr(im,id,lang),tag+' 酒谱大图 '+id+JSON.stringify(im));
   if(w===390&&k===0)await shot('r-'+id,{fullPage:true});if(k===0)await shot('top-'+id);await p.click('#vpSwap')}
  ok(new Set(got).size===3&&got[0]===f.sample&&got.every(i=>f.drinks.includes(i)),tag+' 同口味换杯 '+got);await p.click('.vpBack')}ok(await p.evaluate(()=>!document.querySelector('#vpEgg.said')),tag+' 彩蛋没有恢复');ok(p.press.length===16,tag+' 看 16 杯应只下载 16 张 '+p.press.length);
 await p.evaluate(()=>VP.open('highball'));await p.click('[data-item=scotch]');await fit(p,tag+' 材料');await shot('item');await p.click('#vpItem .btn.ghost');
 await posterOK(p);await p.click('#vpShare');await prReady(p);await fit(p,tag+' 默认分享');await shot('share-poster');
 {const v=await p.evaluate(()=>{const g=document.querySelector('#shGo').getBoundingClientRect(),i=document.querySelector('#vpProof img');return {top:document.querySelector('#sheet').scrollTop,src:i.src.split('/press/')[1],b:g.bottom,H:innerHeight,rat:i.offsetWidth/i.offsetHeight}});ok(v.src===`highball-${lang}.webp?v=2`&&v.b<=v.H&&v.top===0&&Math.abs(v.rat-1080/1872)<.02,tag+' 默认分享 '+JSON.stringify(v))}
 await toCustom(p);const bx=async()=>{await fit(p,tag+' 分享');const b=await p.evaluate(()=>[...document.querySelectorAll('#sheet .btn,#sheet .shQr')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return [r.left,innerWidth-r.right,r.height,e.scrollWidth-e.clientWidth]}));ok(b.length>=4&&b.every(v=>v[0]>=0&&v[1]>=0&&v[2]>=43&&v[3]<=1),tag+' 分享面板按钮 '+JSON.stringify(b))};
 ok(await p.isChecked('#shQr'),tag+' 二维码不是默认有');await bx();await shot('share-qr');await p.evaluate(()=>document.querySelector('#shQr').scrollIntoView({block:'center'}));await shot('share-panel');await changed(p,()=>p.click('.shQr'));await bx();await shot('share-panel-noqr');await p.mouse.click(5,5);
 await p.click('#themeBtn');await fit(p,tag+' 主题面板');await shot('theme');await p.mouse.click(5,5);
 await p.click('nav [data-t=cab]');await fit(p,tag+' 酒柜');await shot('cab');await p.click('nav [data-t=rec]');await fit(p,tag+' 酒谱');
 await p.click('nav [data-t=shake]');ok(await p.isVisible('#vpAny'),tag+' 点摇一摇没有回首页');await p.click('#vpCab');await p.waitForSelector('#result .vpRc');await posterOK(p,'#result');{const id=await p.getAttribute('#result .vpRc','data-drink'),im=await poster(p,'#result');ok(!artErr(im,id,lang),tag+' 酒柜模式海报 '+JSON.stringify(im))}await fit(p,tag+' 酒柜模式');await shot('shake');
 ok(!p.errs.length,tag+' 报错 '+p.errs);ok(!p.ext.length,tag+' 预览页连了外网 '+p.ext);ok(!p.bad.length,tag+' 404 '+p.bad);await c.close()};
// 100 款全部归入四口味、不重不漏；300 张海报齐全、尺寸一致、不过大；每张都能在浏览器里解码
if(on('data')){ok(ALL.length===100&&new Set(ALL).size===100&&ALL.slice().sort().join()===RS.recipes.map(r=>r.id).sort().join()&&D.every(f=>f.drinks[0]===f.sample),'口味和酒谱对不上');
 const dir=__dirname+'/../themes/vintage_press/press/',fl=fs.readdirSync(dir).sort(),want=ALL.flatMap(i=>['zh','en','th'].map(l=>`${i}-${l}.webp`)).sort();ok(fl.join()===want.join(),'海报文件对不上');ok(fl.every(f=>fs.statSync(dir+f).size<300e3),'有海报超过 300 KB');
 const [c,p]=await open({serviceWorkers:'block'});await p.goto(LAB);await ready(p);const bad=await p.evaluate(async fs=>{const o=[];for(let k=0;k<fs.length;k+=10)await Promise.all(fs.slice(k,k+10).map(async f=>{const i=new Image();i.src='../../themes/vintage_press/press/'+f+'?v=2';await i.decode().catch(()=>o.push(f));if(i.naturalWidth!==1080||i.naturalHeight!==1872)o.push(f)}));return o},want);ok(!bad.length,'海报打不开或尺寸不对 '+bad);await c.close()}
for(const w of [320,390,430])if(on('w'+w))await Promise.all(['zh','en','th'].map(l=>job(l,w)));
// 2. 高球全流程：看详情不改数据 → 确认后才进酒柜 → 状态更新
if(on('flow')){const [c,p]=await open({acceptDownloads:true});await p.goto(LAB);await ready(p);const S=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('yaoyibei')));const s0=JSON.stringify(await S());
 await p.click('[data-fl=fresh]');ok(await drink(p)==='highball','清爽第一杯不是高球');ok(!await p.$('#vp .vpMade'),'缺材料时不该有“我做了”');
 await p.click('[data-item=scotch]');await p.click('#vpAdd');ok(await p.inputValue('#fType')==='scotch','没有预选苏格兰威士忌');await p.mouse.click(5,5);
 ok(JSON.stringify(await S())===s0,'没确认就改了酒柜');
 await p.click('[data-item=scotch]');await p.click('#vpAdd');await p.fill('#fBrand','Test Scotch');await p.click('#sheet .btn:has-text("保存")');
 let s=await S();ok(s.bottles.length===3&&s.bottles[2].type==='scotch'&&s.bottles[2].brand==='Test Scotch'&&s.bottles[2].left===700,'酒没有放进酒柜');ok(await p.isVisible('[data-item=scotch] small.ok'),'材料状态没更新');
 await p.click('[data-item=soda]');await p.click('#vpAdd');s=await S();ok(s.mixers.includes('soda'),'苏打水没有记到辅料');
 await p.click('[data-item=soda]');ok(!await p.$('#vpAdd'),'已有的辅料不该再出现加入按钮');await p.click('#vpItem .btn.ghost');await p.screenshot({path:OUT+'flow-ready.png',fullPage:true});
 // 收藏：记住、列表能找到、从列表点开是大图页、返回回到列表、能取消；不进酒柜数据
 const s1=JSON.stringify(await S());await p.click('#vp .vpFav');ok(await p.getAttribute('#vp .vpFav','aria-pressed')==='true','收藏没亮');ok(JSON.stringify(await S())===s1,'收藏写进了酒柜数据');
 await p.reload();await ready(p);await p.click('nav [data-t=rec]');await p.click('#filter .chip:has-text("收藏")');ok(await p.locator('#recList .rc').count()===1,'收藏列表');await p.screenshot({path:OUT+'flow-fav.png'});
 await p.click('#recList .rc');ok(await drink(p)==='highball'&&await p.getAttribute('#vp .vpFav','aria-pressed')==='true','刷新后收藏丢了');await p.click('#vp .vpFav');await p.click('.vpBack');ok(await p.isVisible('#recList')&&await p.locator('#recList .rc').count()===100&&!await p.$('#filter .chip:has-text("收藏")'),'取消收藏后回列表');
 // 分享：和屏幕上同一句文案；二维码开关、换一句、下载；连点只认最后一次；下次打开恢复有二维码
 await p.click('nav [data-t=shake]');await p.evaluate(()=>{const o=ShareCard.render;ShareCard.render=(a,q)=>{window.__q=q;return o(a,q)};VP.open('highball')});await posterOK(p);await p.click('#vpShare');await prReady(p);
 const pj=()=>p.evaluate(async()=>{const m=await createImageBitmap(shareState.blob);return [shareState.blob.type,m.width,m.height].join()});ok(await pj()==='image/jpeg,1080,1872','默认分享的图 '+await pj());await jpg(p,'poster-highball-zh.jpg');
 {const [d]=await Promise.all([p.waitForEvent('download'),p.click('#shGo')]);ok(d.suggestedFilename()==='yaoyibei-highball.jpg','默认分享下载 '+d.suggestedFilename())}
 await toCustom(p);
 const info=()=>p.evaluate(async()=>{const i=document.querySelector('#shBox .shImg');await i.decode();const T=shareState.ap.text;return {w:i.naturalWidth,h:i.naturalHeight,url:__q.url,txt:(T.main+T.sub).replace(/\s/g,''),qr:document.querySelector('#shQr').checked}});
 let a=await info();ok(a.w===1080&&a.h===1350&&a.qr&&/[?]d=highball&via=qr&l=zh&c=\w{5}$/.test(a.url),'分享图 '+JSON.stringify(a));ok(a.txt,'自定义分享没有文案');
 await changed(p,()=>p.click('.shQr'));let u=await info();ok(!u.url&&u.txt===a.txt&&!u.qr,'取消二维码 '+JSON.stringify(u));
 await changed(p,()=>p.click('#shTextRow button:first-child'));u=await info();ok(!u.url&&u.txt!==a.txt,'换一句后二维码又出来了或没换');
 {const [d]=await Promise.all([p.waitForEvent('download'),p.click('#shGo')]);ok(d.suggestedFilename()==='yaoyibei-highball.jpg','下载 '+d.suggestedFilename())}
 await p.evaluate(()=>{for(let i=0;i<5;i++)document.querySelector('#shQr').click()});await p.waitForTimeout(1500);await shReady(p);ok(await p.isChecked('#shQr')&&!!(await info()).url,'连点后状态');await jpg(p,'share-zh-highball-toggle-qr.jpg');
 await changed(p,()=>p.setInputFiles('#shFile',__dirname+'/../art/posters/mojito/poster.webp'));await changed(p,()=>p.click('.shQr'));ok(await p.evaluate(()=>!!shareState.photo&&!__q.url),'加照片后关二维码');await jpg(p,'share-zh-highball-photo-noqr.jpg');
 await p.mouse.click(5,5);await p.click('#vpShare');await toCustom(p);ok(await p.isChecked('#shQr')&&!!(await info()).url,'再次打开没有恢复二维码');await p.mouse.click(5,5);
 // 能用系统分享的手机：一点就分享当前这张
 await p.evaluate(()=>{navigator.canShare=()=>true;navigator.share=d=>{window.__s=d.files[0].size;return Promise.resolve()}});await p.click('#vpShare');await prReady(p);ok(/LINE/.test(await p.textContent('#shGo')),'能分享时按钮文字');await p.click('#shGo');ok(await p.evaluate(()=>window.__s===shareState.blob.size&&shareState.line==='press'),'一键分享');await p.evaluate(()=>{delete navigator.canShare;delete navigator.share});await p.mouse.click(5,5);
 // 酒柜变了重画页面时海报不重新下载；换语言换成那种语言的海报
 {await p.evaluate(()=>{document.querySelector('#vp .vpPic img').__same=1;renderAll()});ok(await p.evaluate(()=>document.querySelector('#vp .vpPic img').__same===1),'重画时海报重建了');for(const l of ['th','en','zh']){await p.selectOption('#langSel',l);await posterOK(p);ok(!artErr(await poster(p),'highball',l),'换语言 '+l)}}
 // 酒柜模式和酒谱页来回切，两边海报都在；酒柜模式下换语言也跟着换
 {await p.evaluate(()=>{VP.home();doShake()});await p.waitForSelector('#result .vpRc');await posterOK(p,'#result');const id=await p.getAttribute('#result .vpRc','data-drink');await p.evaluate(id=>VP.open(id),id);await posterOK(p);await p.click('.vpBack');ok(!artErr(await poster(p,'#result').catch(()=>({})),id,'zh'),'返回酒柜模式后海报没了');
  await p.selectOption('#langSel','en');await posterOK(p,'#result');ok(!artErr(await poster(p,'#result'),id,'en'),'酒柜模式换语言');await p.selectOption('#langSel','zh');await p.evaluate(()=>{VP.home();VP.open('highball')});await posterOK(p)}
 // 做一杯
 await p.click('[data-item=scotch]');await p.click('#vpItem .btn.ghost');await p.click('#vp .vpMade');s=await S();ok(s.bottles[2].left===655&&s.made===1,'“我做了”没有扣酒量');await prReady(p);await p.mouse.click(5,5);
 // 随机与换杯：不连续重复；彩蛋四句轮完不重复、不跳转
 await p.click('.vpBack');const seen=[];for(let i=0;i<1500;i++)seen.push(await p.evaluate(()=>{VP.any();return document.querySelector('#vp .vpRc').dataset.drink}));
 ok(new Set(seen).size===100,'随机没有覆盖 100 款 '+new Set(seen).size);ok(seen.every((v,i)=>!i||v!==seen[i-1]),'随机连续出了同一杯');
 const mix=await p.evaluate(()=>{const o=[];for(let i=0;i<300;i++){if(i%7===3)VP.any();else VP.flavor(['fresh','sweet','rich','sour'][i>>4&3]);o.push(document.querySelector('#vp .vpRc').dataset.drink)}return o});ok(mix.every((v,i)=>!i||v!==mix[i-1]),'换杯连续出了同一杯');
 await p.click('.vpBack');const url=p.url(),js=[];for(let i=0;i<9;i++){await p.click('#vpEgg');js.push(await p.textContent('#vpEgg'))}ok(new Set(js.slice(0,4)).size===4&&js.every((v,i)=>!i||v!==js[i-1])&&p.url()===url&&await p.isVisible('#vpAny'),'彩蛋 '+js);
 await p.click('#vpDoor');await p.waitForURL('**/tonight/');ok(await p.isVisible('#start'),'游戏入口');
 ok(!p.errs.length,'流程报错 '+p.errs);ok(!p.ext.length,'流程连了外网 '+p.ext);await c.close()}
// 自定义分享图和经典版一致：抽 12 款 × 三语 × 有无二维码，经典版和 Vintage Press 导出的分享图逐字节相同。存成 share-*.jpg，二维码用 tests/qr_check.py 解
await Promise.all(['zh','en','th'].filter(l=>on('share-'+l)).map(async l=>{const ps=[];for(const th of ['classic','vintage_press']){const [c,p]=await open({serviceWorkers:'block'},[([l,th])=>{Math.random=()=>.3;localStorage.setItem('yaoyibei_lang',l);localStorage.setItem('yaoyibei_theme',th);localStorage.setItem('yaoyibei_theme_mig','1');localStorage.setItem('yaoyibei_theme_mig2','1')},[l,th]]);await p.route('**supabase.co/**',r=>r.abort());await p.goto(BASE);await p.waitForSelector(th==='classic'?'#classicOpening':'#vpAny');ps.push([c,p])}
 for(const id of SAMPLE){const out=await Promise.all(ps.map(async([,p],i)=>{await p.evaluate(id=>openShare(id),id);await (i?toCustom(p):shReady(p));const a=await jpg(p,i?`share-${l}-${id}-4x5-qr.jpg`:null);await changed(p,()=>p.click('.shQr'));const b=await jpg(p,i?`share-${l}-${id}-4x5-noqr.jpg`:null);await p.evaluate(()=>closeSheet());return [a,b]}));
  ok(out[0][0].equals(out[1][0])&&out[0][1].equals(out[1][1]),'两个皮肤分享图不同 '+l+id);ok(!out[0][0].equals(out[0][1]),'二维码开关没有变化 '+l+id)}
 for(const [c,p] of ps){ok(!p.errs.length,'分享报错 '+p.errs);await c.close()}}));
// 3. 预览页不碰真实数据
if(on('live')){
{const [c,p]=await open();await p.route('**/seed',r=>r.fulfill({contentType:'text/html',body:'x'}));await p.goto(BASE+'seed');const real='{"bottles":[{"type":"gin","size":700,"left":123,"brand":"REAL","photo":"","added":1}],"mixers":[],"made":7,"log":[]}';
 await p.evaluate(v=>{localStorage.setItem('yaoyibei',v)},real);const keys=()=>p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));const k0=await keys();
 await p.goto(LAB);await ready(p);ok(!(await p.content()).includes('REAL'),'预览页读到了真实酒柜');await p.click('nav [data-t=cab]');await p.click('#mixers .chip');await p.click('[data-t=shake]');await p.click('[data-fl=fresh]');await p.click('[data-item=soda]');await p.click('#vpAdd');await p.waitForTimeout(500);
 ok(await p.evaluate(async()=>!(await navigator.serviceWorker.getRegistrations()).length),'预览页注册了离线缓存');await p.goto(BASE+'seed');ok(await keys()===k0,'预览页改了真实数据');await c.close()}
// 4. 正式页：老用户迁移到经典版（默认）且不下载 Vintage Press 主题文件；切换、记住、断网可用、换回；不认识的主题按默认显示不改记录；加载失败本次退回经典、不改记录
const seed=[()=>{if(!localStorage.getItem('yaoyibei')){localStorage.setItem('yaoyibei_lang','zh');localStorage.setItem('yaoyibei',JSON.stringify({bottles:[{type:'scotch',size:700,left:500,brand:'x',photo:'',added:1}],mixers:['soda'],made:0,log:[]}))}}];
const noCloud=p=>p.route('**supabase.co/**',r=>r.abort());
{const [c,p]=await open({},seed);const th=[];p.on('request',r=>{if(/themes\/vintage_press\//.test(r.url())&&r.serviceWorker()===null)th.push(r.url())});await noCloud(p);await p.goto(BASE);await ready(p);
 await p.waitForSelector('#classicOpening',{state:'visible'});
 ok(await p.evaluate(()=>localStorage.yaoyibei_theme==='classic'&&localStorage.yaoyibei_theme_mig==='1'&&localStorage.yaoyibei_theme_mig2==='1'&&!document.documentElement.dataset.theme),'老用户没有迁移到经典版');
 await p.evaluate(()=>navigator.serviceWorker.ready);th.length=0;await p.reload();await p.waitForTimeout(600);
 ok(await p.isVisible('#classicOpening')&&!await p.$('#vp')&&!await p.evaluate(()=>document.documentElement.dataset.theme),'老用户选的经典版没记住');ok(!th.length,'经典版页面下载了主题文件 '+th);const data=await p.evaluate(()=>localStorage.yaoyibei),skin=await p.evaluate(()=>localStorage.yaoyibei_skin);
 for(const w of [320,430]){await p.setViewportSize({width:w,height:844});for(const l of ['zh','en','th']){await p.selectOption('#langSel',l);ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('.hdBtns').getBoundingClientRect().right<=innerWidth),'经典版顶栏溢出 '+l+w);if(w===320)await p.screenshot({path:OUT+'classic-'+l+'320.png'})}}await p.setViewportSize({width:390,height:844});await p.selectOption('#langSel','zh');
 const toVP=async()=>{await p.click('#themeBtn');await p.click('[data-theme-id=vintage_press]');await ready(p)};
 await toVP();await imgs(p);ok(await p.evaluate(()=>document.querySelector('meta[name=theme-color]').content==='#f7e7cf'),'状态栏颜色');
 await p.reload();await ready(p);await p.click('[data-fl=fresh]');await imgs(p);await p.click('#vpShare');await toCustom(p);await p.mouse.click(5,5);await p.waitForTimeout(500);
 await c.setOffline(true);await p.reload();await ready(p);await imgs(p);ok(await p.evaluate(()=>document.querySelector('.vpPlate')?.naturalWidth>0&&getComputedStyle(document.querySelector('.vpFl')).position==='absolute'),'断网后主题不完整');
 for(const l of ['th','en','zh']){await p.selectOption('#langSel',l);await imgs(p);ok(await p.evaluate(l=>{const i=document.querySelector('.vpPlate');return i.naturalWidth===1080&&i.src.includes('home-'+l)},l),'断网换语言没有首页主图 '+l)}
 await p.click('[data-fl=fresh]');await posterOK(p).catch(()=>ok(false,'断网打不开高球'));await p.click('#vpShare');await toCustom(p).catch(()=>ok(false,'断网不能生成分享图'));await p.mouse.click(5,5);await c.setOffline(false);await p.click('.vpBack');
 // 看过的海报断网后还在：12 款大图和分享图
 for(const id of SAMPLE){await p.evaluate(id=>VP.open(id),id);await posterOK(p)}await p.waitForTimeout(800);await c.setOffline(true);await p.reload();await ready(p);
 for(const id of SAMPLE){await p.evaluate(id=>VP.open(id),id);await posterOK(p).catch(()=>ok(false,'断网看不到海报 '+id));await p.click('#vpShare');await prReady(p).catch(()=>ok(false,'断网分享失败 '+id));await p.evaluate(()=>closeSheet())}
 // 没看过的：文字版补上，能照着做
 await p.evaluate(()=>VP.open('mai_tai'));await p.waitForSelector('#vp .vpRc[data-state=bad]');ok(await p.isVisible('#vp .vpTx h2')&&await p.isVisible('#vp ol.vpDup li')&&await p.isVisible('#vp .vpLine .vpDup'),'断网没看过的酒没有文字版');await p.screenshot({path:OUT+'offline-unseen.png',fullPage:true});
 // 换了版本号：存新的、删旧的
 await c.setOffline(false);{const ks=await p.evaluate(async()=>{const u=v=>new URL('themes/vintage_press/press/highball-zh.webp?v='+v,location).href;await fetch(u(3)).then(r=>r.blob());await new Promise(r=>setTimeout(r,500));return (await (await caches.open('yaoyibei-theme')).keys()).map(k=>k.url).filter(k=>/highball-zh/.test(k)).map(k=>k.split('?')[1])});ok(ks.join()==='v=3','海报旧版没有清掉 '+ks)}
 await p.evaluate(()=>VP.home());
 await p.click('#themeBtn');await p.click('[data-theme-id=classic]');await p.waitForSelector('#classicOpening',{state:'visible'});ok(!await p.$('#vp'),'没有换回经典版');ok(data===await p.evaluate(()=>localStorage.yaoyibei)&&skin===await p.evaluate(()=>localStorage.yaoyibei_skin),'切换主题改了酒柜或酒瓶皮肤');ok(!p.errs.length,'正式页报错 '+p.errs);await c.close()}
// 第一次来：默认经典版，刷新和第二次来还是；换成 Vintage Press 后记住。以前来过（哪怕没加过酒、旧记录是 Vintage Press）：迁移一次到经典版，之后自选的 Vintage Press 永久保留
const classicHome=p=>p.waitForSelector('#classicOpening',{state:'visible'});
{const [c,p]=await open();await noCloud(p);await p.goto(BASE);await classicHome(p);ok(await p.evaluate(()=>localStorage.yaoyibei_theme==='classic'&&localStorage.yaoyibei_theme_mig==='1'&&localStorage.yaoyibei_theme_mig2==='1'),'新用户没有默认经典版');await p.reload();await classicHome(p);await p.goto(BASE+'?d=highball&l=th');await p.waitForSelector('#land');ok(!await p.$('#vp'),'新用户第二次来变了主题');
 await p.goto(BASE);await classicHome(p);await p.click('#themeBtn');await p.click('[data-theme-id=vintage_press]');await ready(p);await p.reload();await ready(p);ok(!!await p.$('#vp'),'新用户换 Vintage Press 后没记住');ok(!p.errs.length,'新用户报错 '+p.errs);await c.close()}
for(const k of ['yaoyibei_vid','yaoyibei_lang','yaoyibei_starter']){const [c,p]=await open({},[k=>{if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem(k,k==='yaoyibei_lang'?'zh':'1')}},k]);await noCloud(p);await p.goto(BASE);await classicHome(p);ok(await p.evaluate(()=>localStorage.yaoyibei_theme==='classic'),'老用户没有默认经典版 '+k);await c.close()}
// 各种旧记录：没有 mig2 记号的 Vintage Press（包括 12/30 迁移过的）一次性切到经典版；经典版不变；之后自选 Vintage Press，多次刷新都保留
for(const [old,mig] of [['classic',null],['vintage_press',null],['vintage_press','1'],['classic','1']]){const [c,p]=await open({},[([o,m])=>{if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('yaoyibei','{"bottles":[],"mixers":[],"made":0,"log":[]}');localStorage.setItem('yaoyibei_theme',o);if(m)localStorage.setItem('yaoyibei_theme_mig',m)}},[old,mig]]);await noCloud(p);await p.goto(BASE);await classicHome(p);
 ok(await p.evaluate(()=>localStorage.yaoyibei_theme==='classic'&&localStorage.yaoyibei_theme_mig==='1'&&localStorage.yaoyibei_theme_mig2==='1'),'旧记录没迁移 '+old+mig);
 await p.click('#themeBtn');await p.click('[data-theme-id=vintage_press]');await ready(p);for(let i=0;i<2;i++){await p.reload();await ready(p);ok(!!await p.$('#vp'),'迁移后自选 Vintage Press 被重置 '+old+mig)}
 ok(await p.evaluate(()=>localStorage.yaoyibei==='{"bottles":[],"mixers":[],"made":0,"log":[]}'),'迁移改了酒柜 '+old+mig);ok(!p.errs.length,'迁移报错 '+p.errs);await c.close()}
// 两个记号都有：Vintage Press 保留
{const [c,p]=await open({},[()=>{localStorage.setItem('yaoyibei_theme','vintage_press');localStorage.setItem('yaoyibei_theme_mig','1');localStorage.setItem('yaoyibei_theme_mig2','1')}]);await noCloud(p);await p.goto(BASE);await ready(p);ok(await p.evaluate(()=>localStorage.yaoyibei_theme==='vintage_press'),'已迁移后自选的 Vintage Press 又被切走');await c.close()}
for(const v of ['no_such_theme','constructor','']){const [c,p]=await open({},[v=>{localStorage.setItem('yaoyibei_theme',v);localStorage.setItem('yaoyibei_theme_mig','1');localStorage.setItem('yaoyibei_theme_mig2','1')},v]);await noCloud(p);await p.goto(BASE);await classicHome(p);ok(!p.errs.length&&await p.evaluate(v=>localStorage.yaoyibei_theme===v,v),'未知主题没有按默认显示或改了记录 '+v);await c.close()}
for(const f of ['theme.css','theme.js']){const [c,p]=await open({serviceWorkers:'block'},[()=>{localStorage.setItem('yaoyibei_theme','vintage_press');localStorage.setItem('yaoyibei_theme_mig','1');localStorage.setItem('yaoyibei_theme_mig2','1')}]);await noCloud(p);await p.route('**/'+f,r=>r.abort());await p.goto(BASE);await p.waitForSelector('#classicOpening',{state:'visible',timeout:5000}).catch(()=>{});
 ok(await p.isVisible('#classicOpening')&&await p.evaluate(()=>!document.documentElement.dataset.theme&&localStorage.yaoyibei_theme==='vintage_press'),f+' 加载失败没有退回经典版，或改了记录');await c.close()}
// theme.js 启动出错：这次会话退回经典版（不循环刷新），记录不变；新开一次又是 Vintage Press
{const [c,p]=await open({serviceWorkers:'block'},[()=>{if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('yaoyibei_theme','vintage_press');localStorage.setItem('yaoyibei_theme_mig','1');localStorage.setItem('yaoyibei_theme_mig2','1')}}]);await noCloud(p);await p.route('**/themes/vintage_press/theme.js',r=>r.fulfill({contentType:'text/javascript',body:'window.THEME_START=()=>{throw new Error("boom")}'}));await p.goto(BASE);await p.waitForSelector('#classicOpening',{state:'visible',timeout:8000}).catch(()=>{});
 ok(await p.isVisible('#classicOpening')&&await p.evaluate(()=>localStorage.yaoyibei_theme==='vintage_press'&&sessionStorage.yaoyibei_theme_off==='vintage_press'),'主题启动出错没有只在本次退回经典版');
 await p.unroute('**/themes/vintage_press/theme.js');const q=await c.newPage();await q.goto(BASE);await ready(q);await c.close()}
// 图片全缺：文字和按钮照样能用
{const [c,p]=await open();await p.route(/\.webp/,r=>r.abort());await p.goto(LAB);await ready(p);await p.waitForTimeout(300);ok(await p.evaluate(()=>{const c=e=>getComputedStyle(e).color;return document.querySelector('.vpCover').classList.contains('noPlate')&&[...document.querySelectorAll('.vpCover button,.vpCover a,.vpQ')].every(e=>e.offsetHeight>20&&c(e)!=='rgba(0, 0, 0, 0)')}),'缺主图没有文字替代');await p.screenshot({path:OUT+'noimg-home.png'});await p.click('[data-fl=fresh]');await p.waitForTimeout(200);await p.waitForSelector('#vp .vpRc[data-state=bad]');ok(await p.isVisible('.vpPic b')&&await p.isVisible('#vp ol.vpDup li'),'缺酒图没有文字替代');await c.close()}
// 首页主图下载慢：原位先显示按钮文字、能点；图到了文字收起
{const [c,p]=await open({serviceWorkers:'block'});let go;const hold=new Promise(r=>go=r);await p.route(/home-\w+\.webp/,async r=>{await hold;await r.continue()});await p.goto(LAB,{waitUntil:'commit'});await ready(p);await p.waitForSelector('.vpCover.wait');
 const vis=()=>p.evaluate(()=>[...document.querySelectorAll('.vpFl button,.vpQ,#vpAny,#vpDoor')].filter(e=>getComputedStyle(e).color!=='rgba(0, 0, 0, 0)').length);ok(await vis()===7,'主图没到时按钮文字看不见');await p.screenshot({path:OUT+'home-wait.png'});go();await p.waitForSelector('.vpCover:not(.wait)');ok(await vis()===0,'主图到了文字没有收起');await p.click('#vpAny');ok(await p.isVisible('#vp .vpRc'),'首页按钮');await c.close()}
// 扫分享二维码进来 → 摇一杯
{const [c,p]=await open();await p.goto(LAB+'?d=highball&l=zh');await p.waitForSelector('#land');await p.waitForTimeout(800);await p.click('#land .btn');await p.waitForSelector('#result .vpRc',{state:'visible',timeout:5000}).catch(()=>ok(false,'落地页摇一杯'));ok(!p.errs.length,'落地页报错 '+p.errs);await c.close()}
// 三语文字和海报口径一致：泰文步骤写出实际软饮；苏打水少许是 A splash，盐还是 A pinch
{const [c,p]=await open({serviceWorkers:'block'});await p.goto(LAB);await ready(p);const T=async(l,id)=>{await p.selectOption('#langSel',l);await p.evaluate(id=>VP.open(id),id);return p.evaluate(()=>document.querySelector('#vp .vpRc').textContent)};
 for(const [l,id,a,no] of [['en','old_fashioned','A splash','A pinch'],['en','bloody_mary','A pinch','A splash'],['th','gin_apple','แล้วเติมน้ำแอปเปิ้ลและโทนิกให้เต็มแก้ว','น้ำผสม'],['th','thai_rum_energy','เทรัมและโคล่า','น้ำผสม'],['th','hot_toddy','น้ำเชื่อมน้ำผึ้ง','undefined'],['th','whisky_sour','1 ฟอง','undefined'],['zh','gin_apple','先倒酒，再补满软饮','@']]){const s=await T(l,id);ok(s.includes(a)&&!s.includes(no),'译文 '+l+' '+id)}await c.close()}
// 减少动态
{const [c,p]=await open({reducedMotion:'reduce'});await p.goto(LAB);await ready(p);await p.click('#vpCab');ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#shaker')).animationName==='none'),'减少动态没生效');await c.close()}
}
// 5. 对比度（正文 4.5:1）
const T=JSON.parse(fs.readFileSync(__dirname+'/../themes/vintage_press/theme.json'));
for(const k of ['text','secondary','accent','success','danger'])for(const g of ['background','panel'])ok(con(T[k],T[g])>=4.5,`对比度 ${k}/${g} ${con(T[k],T[g]).toFixed(2)}`);
for(const f of T.flavors)ok(con(f.ink,T.background)>=4.5,'对比度 '+f.id);ok(con('#fff6de',T.accent)>=4.5,'按钮对比度');
await b.close();console.log(`${n} 项检查，${fails.length} 项失败`+(fails.length?'\n- '+fails.join('\n- '):''));process.exit(fails.length?1:0)})().catch(e=>{console.error(e,fails);process.exit(1)});
