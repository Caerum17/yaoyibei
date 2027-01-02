// 经典版首页与离线缓存测试：node tests/home_test.js [baseURL]   （先在仓库根目录 python3 -m http.server 8765）
// 检查：1) 手机竖屏全宽、底图保持 852:1846、导航固定及安全滚动、三语入口；宽屏内容居中；
//       2) 三张主图（尼格罗尼/莫吉托/威士忌酸）不在首屏下载，进到那一款才下载；
//       3) 离线缓存等页面加载完才安装，安装后断网还能打开首页。截图放 /tmp/home/
const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.argv[2]||'http://localhost:8765/',OUT='/tmp/home/';fs.mkdirSync(OUT,{recursive:true});
const fails=[];const ok=(c,m)=>{if(!c)fails.push(m)};
const SIZES=[[390,844],[390,664],[320,568],[430,932],[768,1024],[1280,800]];
(async()=>{const b=await chromium.launch();
 for(const [w,h] of SIZES){
  const c=await b.newContext({viewport:{width:w,height:h},locale:'zh-CN',serviceWorkers:'block'});const p=await c.newPage();
  const scenes=[];p.on('request',r=>{if(/themes\/classic\/art\/(negroni|mojito|whisky_sour)\.webp/.test(r.url()))scenes.push(r.url())});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(BASE,{waitUntil:'domcontentloaded'});
  await p.waitForSelector('#classicOpening');
  const early=scenes.length;
  const box=await p.evaluate(()=>{const e=document.querySelector('#classicOpening'),r=e.getBoundingClientRect(),m=e.querySelector('.tasteGrid').getBoundingClientRect(),n=document.querySelector('nav').getBoundingClientRect();
   return {w:r.width,h:r.height,left:r.left,right:innerWidth-r.right,grid:(m.top-r.top)/r.height,over:document.documentElement.scrollWidth-innerWidth,nav:{left:n.left,right:n.right,bottom:n.bottom},party:e.querySelector('.homeParty').getAttribute('href'),door:!!e.querySelector('.homeParty svg'),arrow:!!e.querySelector('.roll svg'),targets:e.querySelectorAll('button[data-taste]').length};});
  const ratio=box.w/box.h;
  ok(Math.abs(ratio-852/1846)<0.01,`${w}×${h} 首页原图比例 ${ratio.toFixed(3)}`);
  if(w<=500)ok(Math.abs(box.w-w)<1&&Math.abs(box.left)<1&&Math.abs(box.right)<1,`${w}×${h} 手机首页没有全宽：${JSON.stringify(box)}`);
  else ok(Math.abs(box.left-box.right)<2,`${w}×${h} 宽屏内容未居中`);
  ok(Math.abs(box.grid-.615)<.01,`${w}×${h} 口味按钮与底图没有对齐`);
  ok(box.over<=0,`${w}×${h} 页面横向溢出 ${box.over}px`);
  ok(Math.abs(box.nav.left)<1&&Math.abs(box.nav.right-w)<1&&Math.abs(box.nav.bottom-h)<2,`${w}×${h} 导航没有贴合屏幕底部`);
  ok(box.party==='tonight/'&&box.door&&!box.arrow&&box.targets===5,`${w}×${h} 首页互动入口结构错误`);
  for(const lang of ['en','th','zh']){
    await p.selectOption('#langSel',lang);
    const layout=await p.evaluate(()=>{const e=document.querySelector('#classicOpening'),header=document.querySelector('header'),row=header.querySelector('.row'),btns=header.querySelector('.hdBtns'),r=header.getBoundingClientRect(),d=btns.getBoundingClientRect(),logo=header.querySelector('h1');
      return {header:r.left>=-1&&r.right<=innerWidth+1&&d.right<=r.right+1&&logo.scrollWidth<=logo.clientWidth+1,flavors:[...e.querySelectorAll('.tasteGrid button')].every(el=>el.scrollWidth<=el.clientWidth+2),party:e.querySelector('.homeParty').scrollWidth<=e.querySelector('.homeParty').clientWidth+2,overflow:document.documentElement.scrollWidth>innerWidth+1};});
    ok(layout.header&&layout.flavors&&layout.party&&!layout.overflow,`${w}×${h} ${lang} 文字裁切：${JSON.stringify(layout)}`);
  }
  await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
  const reachable=await p.evaluate(()=>{const p=document.querySelector('.homeParty').getBoundingClientRect(),n=document.querySelector('nav').getBoundingClientRect();return p.top>=0&&p.bottom<=n.top+2});
  ok(reachable,`${w}×${h} 游戏入口被底部导航遮挡`);
  await p.evaluate(()=>scrollTo(0,0));
  ok(early===0,`${w}×${h} 首屏就下载了主图：${scenes.join(', ')}`);
  await p.screenshot({path:`${OUT}home-${w}x${h}.png`});
  ok(!errs.length,`${w}×${h} 脚本报错：${errs.join(' | ')}`);
  await c.close();
 }
 // 进到尼格罗尼时才下载那张主图
 {const c=await b.newContext({viewport:{width:390,height:844},locale:'zh-CN',serviceWorkers:'block'});const p=await c.newPage();
  await p.goto(BASE,{waitUntil:'domcontentloaded'});await p.waitForSelector('#classicOpening');
  await p.evaluate(()=>showRecipe('negroni'));
  await p.waitForFunction(()=>{const i=document.querySelector('#scene-negroni img');return i&&i.complete&&i.naturalWidth>0},null,{timeout:10000}).catch(()=>{});
  const s=await p.evaluate(()=>({src:document.querySelector('#scene-negroni img').src,active:document.querySelector('#scene-negroni').classList.contains('active'),wide:document.querySelector('#plate').classList.contains('wide')}));
  ok(/negroni\.webp$/.test(s.src)&&s.active&&s.wide,'进到尼格罗尼后主图没显示：'+JSON.stringify(s));
  await p.screenshot({path:`${OUT}negroni-390x844.png`});await c.close()}
 // 离线缓存：load 之后才注册；装好后断网重开首页
 {const c=await b.newContext({viewport:{width:390,height:844},locale:'zh-CN'});const p=await c.newPage();
  await p.addInitScript(()=>{const r=navigator.serviceWorker&&navigator.serviceWorker.register.bind(navigator.serviceWorker);if(r)navigator.serviceWorker.register=(...a)=>{window.__regAt=document.readyState;return r(...a)}});
  await p.goto(BASE,{waitUntil:'load'});
  await p.waitForFunction(()=>navigator.serviceWorker.controller||window.__regAt,null,{timeout:10000}).catch(()=>{});
  ok(await p.evaluate(()=>window.__regAt)==='complete','离线缓存在页面加载完之前就注册了：'+await p.evaluate(()=>window.__regAt));
  await p.evaluate(()=>navigator.serviceWorker.ready);
  await p.waitForFunction(async()=>(await caches.keys()).some(k=>/^yaoyibei-[0-9a-f]{12}$/.test(k)),null,{timeout:30000}).catch(()=>{});
  const keys=await p.evaluate(()=>caches.keys());
  ok(keys.some(k=>/^yaoyibei-[0-9a-f]{12}$/.test(k)),'没找到按内容指纹命名的核心缓存：'+keys.join(','));
  const wasm=await p.evaluate(async()=>!!(await caches.match('vendor/zxing_reader.wasm')));
  ok(!wasm,'扫码组件不该在安装时就下载');
  await c.setOffline(true);
  const r=await p.reload({waitUntil:'domcontentloaded'}).catch(e=>null);
  ok(r&&await p.$('#classicOpening'),'断网后首页打不开');
  await c.close()}
 await b.close();
 if(fails.length){console.log('❌ '+fails.length+' 项失败\n'+fails.join('\n'));process.exit(1)}
 console.log('✅ 经典版首页与离线缓存测试通过，截图在 '+OUT);
})().catch(e=>{console.error(e);process.exit(1)});
