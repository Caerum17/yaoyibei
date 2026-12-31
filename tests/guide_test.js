// 材料选购与酒柜测试：node tests/guide_test.js [baseURL]   （先在仓库根目录 python3 -m http.server 8765）
// 两种主题：加入酒柜、喝完/重新加入、做一杯不扣量、53 种材料三语不溢出、100 款酒谱都能备齐。截图放 /tmp/guide/
const {chromium}=require('playwright'),fs=require('fs');
const BASE=process.argv[2]||'http://localhost:8765/',OUT='/tmp/guide/';fs.mkdirSync(OUT,{recursive:true});
const fails=[];let n=0;const ok=(c,m)=>{n++;if(!c)fails.push(m)};
(async()=>{const b=await chromium.launch();
for(const th of ['vintage_press','classic']){const vp=th==='vintage_press';
 const c=await b.newContext({viewport:{width:375,height:710},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'zh-CN',serviceWorkers:'block'});c.setDefaultTimeout(5000);
 const p=await c.newPage(),errs=[],bad=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400)bad.push(r.url())});
 await p.route(u=>!u.href.startsWith(BASE),r=>r.abort());
 await p.addInitScript(t=>{localStorage.setItem('yaoyibei_theme',t);localStorage.setItem('yaoyibei_theme_mig','1');localStorage.setItem('caerum-internal','1')},th);
 await p.goto(BASE);await p.waitForFunction(v=>PRODUCTS&&(v?!!window.VP:THEME==='classic'),vp);
 const E=(f,a)=>p.evaluate(f,a),shot=async s=>{await p.waitForTimeout(350);await p.screenshot({path:`${OUT}${th}-${s}.png`})};
 // 每条酒谱依次：点材料 → 看大图 → 加入酒柜 → 材料齐
 for(const id of ['gin_tonic','gin_fizz','whisky_apple']){
  await E(()=>{S.bottles=[];S.mixers=ALWAYS.slice();save();closeSheet();renderAll()});await E(i=>showRecipe(i),id);await shot(id);
  const need=await E(i=>check(R.find(r=>r.id===i)),id);ok(need.length>0,id+' 本来就齐了');
  for(const k of need){const nth=await E(([i,k])=>R.find(r=>r.id===i).ingredients.findIndex(g=>g.item===k),[id,k]);
   await p.locator(vp?'.vpLine':'#sheet .guideLink').nth(nth).click();await shot(id+'-'+k);
   if(await p.isVisible('.packZoom')){await p.click('.packZoom');await p.click('dialog button');ok(await p.waitForSelector('dialog',{state:'detached',timeout:1500}).then(()=>1,()=>0),k+' 大图没关掉')}
   const sel='.buyGuide .btn';await p.click(sel);
   if(await p.isVisible('#fSize'))await p.click('#sheet .btn:last-of-type');}
  ok(await E(i=>!check(R.find(r=>r.id===i)).length,id),th+' 备齐后仍显示缺材料 '+id);await shot(id+'-ready')}
 // 做一杯只记历史；喝完后变缺；重新加入不重复
 await E(()=>{closeSheet();S.bottles=[{type:'gin',brand:'x',size:700,left:1,photo:'',added:1}];S.mixers=ALWAYS.concat('tonic','lime');const m=S.made;makeIt('gin_tonic');if(S.made!==m+1)throw Error('made')});
 ok(await E(()=>S.bottles[0].left===1),'做一杯扣了酒量');
 await E(()=>{closeSheet();toggleBottle(0)});ok(await E(()=>check(R.find(r=>r.id==='gin_tonic')).join()==='gin'),'喝完后没变成缺金酒');
 await E(()=>{editBottle(0)});await shot('bottle-finished');await E(()=>toggleBottle(0));ok(await E(()=>S.bottles[0].left===700&&S.bottles.length===1),'重新加入');
 await E(()=>{editBottle(-1);setSize(750);saveBottle(-1)});ok(await E(()=>S.bottles[1].size===750&&S.bottles[1].left===750),'手动加酒');await E(()=>delBottle(1));
 // 53 种材料 × 三语：图片能打开、不溢出、没有 undefined
 ok(!(await E(async()=>{const bad=[];for(const l of ['zh','th','en']){LANG=l;for(const k of Object.keys(I)){ingredientInfo(k);const im=document.querySelector('#sheet img');if(im)await im.decode().catch(()=>bad.push([l,k,'img']));
  const el=document.querySelector('#sheet');if(el.scrollWidth>el.clientWidth+1||/undefined|NaN/.test(el.innerText))bad.push([l,k]);closeSheet()}}LANG='zh';return bad})).length,'材料页溢出、坏图或 undefined');
 // 从空酒柜把所有材料加一遍，连点不重复；全部酒谱能做；刷新后还在
 const all=await E(()=>{S.bottles=[];S.mixers=ALWAYS.slice();for(const k of Object.keys(I)){if(stocked(k))continue;ingredientInfo(k);const x=document.querySelector('.buyGuide .btn');x.click();x.click();if(!stocked(k))return k}closeSheet();return R.every(r=>!check(r).length)&&new Set(S.bottles.map(b=>b.type)).size===S.bottles.length});ok(all===true,'逐一加入 '+all);
 await p.reload();await p.waitForFunction(()=>PRODUCTS);ok(await E(()=>R.every(r=>!check(r).length)),'刷新后酒柜丢了');
 await p.click('nav [data-t=cab]');await shot('cabinet');
 // 差一样：从分组进材料页再返回
 await E(()=>{S.bottles=[{type:'gin',brand:'',size:700,left:700,photo:'',added:1}];S.mixers=ALWAYS.slice();renderAll();openNear()});await shot('near');ok(await E(()=>{const x=[...document.querySelectorAll('#sheet .card')].map(e=>Math.round(e.getBoundingClientRect().left));return x.length>1&&x.every(v=>v===x[0])}),'「差一样」卡片没对齐');await p.click('#sheet .btn.small');await p.click('.buyGuide .btn');ok(await p.isVisible('#sheet .btn.small'),'没回到「差一样」');
 ok(!errs.length,th+' 报错 '+errs);ok(!bad.length,th+' 404 '+bad);await c.close()}
await b.close();console.log(fails.length?'❌ '+fails.join('\n❌ '):'✅ 全部通过',n+' 项');process.exit(fails.length?1:0)})();
