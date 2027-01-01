// 《今晚不在家》测试：node tests/tonight_test.js [baseURL]   （先在仓库根目录 python3 -m http.server 8765）
const {chromium}=require('playwright');
const BASE=process.argv[2]||'http://localhost:8765/';
const fails=[];const ok=(c,m)=>{if(!c)fails.push(m)};
(async()=>{const b=await chromium.launch();
const open=async(o={})=>{const c=await b.newContext({viewport:{width:390,height:844},locale:'zh-CN',...o});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));return [c,p]};
const card=p=>p.waitForSelector('.reveal',{timeout:15000});
// 进游戏：首页「开始」→ 选游戏；已经在游戏里就先退回选游戏
const play=async(p,g)=>{if(await p.isVisible('#start'))await p.click('#start');else if(await p.isVisible('#stage'))await p.click('#back');await p.click(`[data-game=${g}]`)};
const home=async p=>{for(let i=0;i<3&&!await p.isVisible('#start');i++){await p.click('#back');await p.waitForTimeout(60)}};
const noX=p=>p.evaluate(()=>{const w=document.documentElement;return w.scrollWidth<=innerWidth&&[...document.querySelectorAll('button,.back,.reveal-text div,.instructions div,.who')].filter(b=>b.offsetParent).every(b=>{const r=b.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&[...b.querySelectorAll('.head,.alt')].every(x=>{const g=document.createRange();g.selectNodeContents(x);const q=g.getBoundingClientRect();return q.left>=r.left-1&&q.right<=r.right+1})})});
// 入口：三语 × 屏宽，点进去、返回，酒柜数据不变
for(const lang of ['zh','en','th'])for(const w of [320,390]){const [c,p]=await open({viewport:{width:w,height:800}});const tag=lang+w;
 await p.addInitScript(l=>{localStorage.setItem('yaoyibei_lang',l);localStorage.setItem('yaoyibei_theme','classic');localStorage.setItem('yaoyibei_theme_mig','1');localStorage.setItem('yaoyibei_theme_mig2','1');if(!localStorage.yaoyibei)localStorage.setItem('yaoyibei',JSON.stringify({bottles:[{type:'gin',size:700,left:500,brand:'x',photo:'',added:1}],mixers:['tonic'],made:0,log:[]}))},lang);
 await p.goto(BASE);const before=await p.evaluate(()=>localStorage.yaoyibei);
 ok(await p.evaluate(()=>!!document.querySelector('#classicOpening a[href="tonight/"]')?.textContent.trim()),tag+' 入口文字缺失');
 ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tag+' 主页横向溢出');
 await p.click('#classicOpening a[href="tonight/"]');await p.waitForSelector('#start');ok(!await p.evaluate(()=>sessionStorage.getItem('nht-rip')),tag+' 转场标记没清掉');
 ok(await noX(p),tag+' 游戏首页溢出');
 if(w===320){await p.goBack();await p.waitForSelector('#classicOpening');ok(await p.isVisible('#classicOpening')&&!await p.$('.rip'),tag+' 返回后纸还盖着');await p.click('#classicOpening a[href="tonight/"]');await p.waitForSelector('#start')}
 await p.click('#back');await p.waitForSelector('#classicOpening');ok(before===await p.evaluate(()=>localStorage.yaoyibei),tag+' 酒柜数据变了');
 ok(!p.errs.length,tag+' 报错 '+p.errs);await c.close()}
{const [c,p]=await open();await p.goto(BASE+'tonight/');
 ok(await p.evaluate(()=>S.view==='home'&&S.mode==='ice'&&document.body.dataset.view==='home')&&await p.isVisible('#start'),'直接打开没有停在首页');
 const d=await p.evaluate(()=>Object.fromEntries(Object.entries(DECKS).map(([k,v])=>[k,{n:v.length,ids:new Set(v.map(x=>x.id)).size,full:v.every(x=>x.zh&&x.th&&x.en&&x.icon&&(k==='ice'?['drink','safe','play'].includes(x.type):CARD_SCOPES[x.scope]&&CARD_KINDS[x.kind]))}])));
 for(const k of ['ice','flirt','adult'])ok(d[k].n===(k==='ice'?22:20)&&d[k].ids===d[k].n&&d[k].full,'题库 '+k+JSON.stringify(d[k]));
 // 语言切换，至少留一种
 await p.click('[data-lang=zh]');await p.click('[data-lang=en]');await p.click('[data-lang=th]');
 ok(await p.evaluate(()=>S.langs.join()==='th'&&document.documentElement.lang==='th'),'语言切换');
 await p.reload();ok(await p.evaluate(()=>S.langs.join()==='th'),'语言没有记住');await p.click('[data-lang=zh]');await p.click('[data-lang=en]');
 // 主语言：地球菜单选泰文 → 排第一、大字；重新打开的语言排最后；刷新后顺序不变
 ok(await p.evaluate(()=>S.langs.join()==='th,zh,en'),'新打开的语言没有排在后面 '+await p.evaluate(()=>S.langs.join()));
 await p.click('#mainLang');ok(await p.isVisible('#langMenu'),'主语言菜单没打开');await p.click('[data-main=en]');
 ok(await p.evaluate(()=>S.langs.join()==='en,th,zh'&&document.querySelector('#start .head').lang==='en'&&document.querySelector('[data-lang=en]').classList.contains('main')),'选主语言没生效');
 await p.reload();ok(await p.evaluate(()=>S.langs.join()==='en,th,zh'),'刷新后主语言顺序没记住');
 await p.click('#mainLang');await p.click('[data-main=zh]');ok(await p.evaluate(()=>S.langs.join()==='zh,en,th')&&!await p.isVisible('#langMenu'),'切回中文主语言');
 // 加压：短按松手换人，长按爆瓶
 await play(p,'pressure');
 const hold=async s=>{const x=await (await p.$(s)).boundingBox();await p.mouse.move(x.x+x.width/2,x.y+x.height/2);await p.mouse.down()};
 ok(await p.evaluate(()=>!!document.querySelector('.poster .meter #hold-bar')&&!!document.querySelector('.poster .meter #needle')&&document.querySelectorAll('.bubbles i').length>=10),'加压：压力表、进度条或气泡缺失');
 await hold('#action');await p.waitForTimeout(200);{const w=await p.evaluate(()=>parseFloat(document.getElementById('hold-bar').style.width));ok(w>5&&w<100,'加压：进度条没有走 '+w)}await p.mouse.up();ok(await p.evaluate(()=>S.round===1&&document.getElementById('hold-bar').style.width==='0%')&&(await p.textContent('.instructions')).includes('别松手'),'加压：按太短也换了人，或没有提示');
 {const y=()=>p.evaluate(()=>[...document.querySelectorAll('.bubbles i')].map(e=>e.style.transform).join());const a=await y();await p.waitForTimeout(150);ok(await y()!==a,'加压：气泡不动')}
 await p.evaluate(()=>{S.data.limit=95});await hold('#action');await p.waitForTimeout(900);await p.mouse.up();ok(await p.evaluate(()=>S.round===2),'加压：没有换人');
 await hold('#action');await card(p);await p.mouse.up();
 // 破冰卡：只有下一轮、换一张；换一张也消耗牌；没有重复说明；饮酒年龄提示还在
 ok(await p.evaluate(()=>S.mode==='ice'&&[...document.querySelectorAll('.stage button')].map(b=>b.id).join()==='swap,next'&&drinkNote.textContent.includes('20')),'破冰卡按钮或说明不对');
 {const n=await p.evaluate(()=>S.decks.state.ice.cards.length);await p.click('#swap');await card(p);ok(await p.evaluate(()=>S.decks.state.ice.cards.length)===n-1,'换一张没有消耗牌')}
 for(const [l,w] of [['zh','下一轮'],['th','รอบต่อไป'],['en','Next round']]){ok((await p.textContent(`#next [lang=${l}]`))===w&&!!(await p.textContent(`#swap [lang=${l}]`)),'按钮缺 '+l)}
 await p.screenshot({path:'/tmp/t-ice.png'});
 // 切语言、切游戏不动牌堆；人数在 2–12、有记忆，真变了才重建
 {const st=()=>p.evaluate(()=>S.decks.state.ice.n+':'+S.decks.state.ice.cards.join());const a=await st(),id=await p.evaluate(()=>S.card.id);await p.click('[data-lang=en]');ok(await p.evaluate(()=>S.card.id)===id&&!(await p.$('#next [lang=en]')),'切语言换了牌或没跟随语言');await p.click('[data-lang=en]');
  await p.click('#next');ok(await p.evaluate(()=>S.screen==='game'),'下一轮没有回到游戏');for(const g of ['balance','timing','duel','wheel','pressure']){await play(p,g);ok(await p.isVisible('.g-'+g),'没有进 '+g)}await home(p);await p.click('#plus');await p.click('#minus');ok(await st()===a,'切游戏或人数没真变却重置了牌堆');
  for(let i=0;i<6;i++)await p.click('#plus');ok(await p.isDisabled('#plus')&&await p.textContent('#players-count')==='12','上限不是 12');await p.reload();ok(await p.textContent('#players-count')==='12','人数没有记住');
  for(let i=0;i<10;i++)await p.click('#minus');ok(await p.isDisabled('#minus')&&await p.textContent('#players-count')==='2','下限不是 2');
  ok(await p.evaluate(()=>{for(let i=0;i<80;i++){const c=S.decks.draw('ice',S.seats);if(['i05','i19','i20'].includes(c.id)||/左边|右边/.test(c.zh))return false}return true}),'两人时出现不适用的牌');
  for(let i=0;i<4;i++)await p.click('#plus');}
 // 换场、年龄门槛
 await p.click('[data-mode=adult]');ok(await p.evaluate(()=>S.mode!=='adult'&&age.open),'成人场没有先问年龄');await p.click('#ageNo');await p.click('[data-mode=flirt]');ok(await p.evaluate(()=>S.mode==='ice'&&age.open),'暧昧场没有先问年龄');await p.screenshot({path:'/tmp/t-age.png'});await p.click('#ageNo');ok(await p.evaluate(()=>S.mode==='ice'),'点返回仍进了暧昧场');
 for(const m of ['ice','flirt','adult']){await p.click(`[data-mode=${m}]`);if(m==='flirt')await p.click('#ageYes');ok(await p.evaluate(m=>S.mode===m&&!age.open,m),'确认后没有进 '+m);ok(await p.textContent('#players-count')==='6',m+' 人数不一致')}
 // 平衡：不控制会掉；停针：故意停偏 / 命中
 await play(p,'balance');await p.evaluate(()=>{S.data.x=.95;S.data.v=1});await hold('#action');await card(p);await p.mouse.up();
 await play(p,'timing');await p.click('#action');await p.evaluate(()=>{S.data.target=9});await p.click('#action');await card(p);
 await p.click('#swap');await card(p);ok(await p.evaluate(()=>S.mode==='adult'&&[...document.querySelectorAll('.stage button')].map(b=>b.id).join()==='swap,next'),'成人场按钮不对');await p.click('#next');ok(await p.evaluate(()=>S.screen==='game'),'下一轮没有回到游戏');await p.click('#action');await p.waitForTimeout(100);await p.evaluate(()=>{S.data.width=5});await p.click('#action');await p.click('#action');ok(await p.evaluate(()=>S.round===2),'停针：命中后没有换人');
 // 对决：键盘 A/L，绿灯后右侧先松，左侧输
 await play(p,'duel');await p.keyboard.down('a');await p.keyboard.down('l');await p.waitForFunction(()=>S.data.phase==='go');await p.waitForTimeout(150);await p.keyboard.up('l');await p.waitForTimeout(100);await p.keyboard.up('a');await card(p);
 ok(await p.evaluate(()=>S.resultLabel.en==='LEFT LOSES!'),'对决判定');
 // 对决按松手事件的时间戳判：差 1ms 也分胜负，后到但更早的一方赢，完全相同才平局
 {const duel=(a,b)=>p.evaluate(async([a,b])=>{S.screen='game';fresh('duel');const P=(t,id,ts)=>{const e=new PointerEvent(t,{bubbles:true,pointerId:id,pointerType:'touch',isPrimary:id===1});Object.defineProperty(e,'timeStamp',{value:ts});return e};
   pad0.dispatchEvent(P('pointerdown',1,performance.now()));pad1.dispatchEvent(P('pointerdown',2,performance.now()));S.data.phase='go';S.data.greenAt=performance.now()-300;const g=S.data.greenAt;
   pad0.dispatchEvent(P('pointerup',1,g+a));pad1.dispatchEvent(P('pointerup',2,g+b));await new Promise(r=>setTimeout(r,60));return S.data.phase+':'+(document.getElementById('message')?.textContent||'')},[a,b]);
  ok((await duel(200,201)).includes('RIGHT LOSES'),'对决：差 1ms 没分胜负');ok((await duel(200,190)).includes('LEFT LOSES'),'对决：乱序到达判错');ok(/^idle:.*TIE/.test(await duel(200,200)),'对决：时间戳相同没有平局重来');}
 // 转盘、选座位
 await play(p,'wheel');await p.click('#action');await card(p);await p.screenshot({path:'/tmp/t-card.png'});
 await p.click('#next');await p.click('#picker-mode');await p.click('.seat-picker [data-step="1"]');ok(await p.evaluate(()=>document.querySelectorAll('.seat').length===7&&[...document.querySelectorAll('.players-count')].every(e=>e.textContent==='7')),'选人和人数步进器没有同步');await p.click('#action');await p.waitForFunction(()=>document.querySelector('.seat.selected'),{timeout:8000});const seat=await p.evaluate(()=>S.selected+1);await p.click('#action');await card(p);ok((await p.textContent('.who')).includes('第 '+seat+' 位'),'选中的人没有接上抽卡');await p.click('#next');
 await p.click('#help');ok(await p.isVisible('#helpPanel'),'玩法说明');
 // 手机返回手势：游戏 → 选游戏 → 首页 → 摇一杯
 await p.goBack();ok(await p.isVisible('#tools'),'返回没有到选游戏');await p.goBack();ok(await p.isVisible('#start'),'返回没有到首页');ok(!p.errs.length,'游戏报错 '+p.errs);await c.close()}
// 上次停在暧昧或成人场：重新打开要从破冰开始，不能跳过年龄确认
for(const mode of ['flirt','adult']){const [c,p]=await open();await p.addInitScript(mode=>localStorage.setItem('nht-prefs-v02',JSON.stringify({langs:['zh','th'],mode})),mode);await p.goto(BASE+'tonight/');ok(await p.evaluate(()=>S.mode==='ice'&&S.langs.length===2),'重开跳过了年龄确认');await c.close()}
// 62 张牌（含两人说法）× 三种宽度 × 三语同时或单语：不横向溢出，字不压住按钮，按钮固定在屏内，四类样式都对
await Promise.all([320,390,430].map(async width=>{const [c,p]=await open({viewport:{width,height:width===320?568:844}});await p.goto(BASE+'tonight/');await p.evaluate(()=>document.fonts.ready);
 for(const ls of [['th','zh','en'],['en','zh','th']]){await p.evaluate(ls=>{S.langs=ls;renderNav();renderStage()},ls);await home(p);ok(await noX(p),width+' 主语言 '+ls[0]+' 首页溢出');await p.click('#mainLang');ok(await noX(p),width+' 主语言菜单溢出');await p.keyboard.press('Escape');await p.click('#start');ok(await noX(p),width+' 主语言 '+ls[0]+' 选游戏溢出');for(const g of ['pressure','duel']){await play(p,g);ok(await noX(p),width+' 主语言 '+ls[0]+' '+g+' 溢出')}}
 await p.evaluate(()=>{S.langs=['zh','th','en'];renderNav()});await home(p);
 for(const g of ['pressure','balance','timing','duel','wheel']){await play(p,g);ok(await noX(p),width+' '+g+' 溢出');const a=await p.$('#action,#pad0');const r=await a.boundingBox();ok(r.y+r.height<=(width===320?700:844),width+' '+g+' 操作区太靠下 '+Math.round(r.y+r.height))}
 await p.click('#picker-mode');ok(await noX(p),width+' 选座溢出');
 const bad=await p.evaluate(()=>{const o=[],kinds={};S.view='game';for(const ls of [['zh','th','en'],['th','zh','en'],['en','th','zh'],['zh'],['th'],['en']])for(const m of ['ice','flirt','adult'])for(const x of m==='ice'?DECKS.ice.flatMap(x=>x.two?[x,{...x,...x.two}]:[x]):DECKS[m]){S.langs=ls;S.mode=m;S.card=x;S.screen='result';S.resultLabel=LOSS;renderNav();renderStage();
   const el=document.querySelector('.card-frame>.reveal'),k=revealKind(x),slot=el.querySelector('.card-copy').getBoundingClientRect(),btn=document.querySelector('.stage>.actions').getBoundingClientRect();(kinds[k]??=new Set).add(m);const tx=el.querySelector('.reveal-text'),t=tx.getBoundingClientRect(),w=el.querySelector('.who').getBoundingClientRect(),end=el.getBoundingClientRect().bottom;
   if(document.documentElement.scrollWidth>innerWidth||[...tx.children].some(d=>d.scrollWidth>d.clientWidth+1||d.getBoundingClientRect().right>innerWidth)||t.bottom>end+1||t.top<slot.top-1||t.bottom>slot.bottom+1||btn.top<end-1||btn.bottom>innerHeight+1||[...tx.querySelectorAll('[lang]')].some(d=>parseFloat(getComputedStyle(d).fontSize)<11)||t.top<w.bottom-1||tx.querySelectorAll('[lang]').length!==ls.length||tx.firstChild.textContent.trim()!==x[ls[0]])o.push(ls.length+x.id);
   if(k==='self'&&!el.querySelector('.solo-mark')||k==='aim'&&!el.querySelector('.aim')||k==='all'&&!el.querySelector('.everyone')||k==='safe'&&!(el.querySelector('.angel')?.getBoundingClientRect().height>40&&parseFloat(el.querySelector('.card-art').style.getPropertyValue('--angel-height'))>40&&el.querySelector('.lucky').getBoundingClientRect().bottom<=t.top+1))o.push('样式 '+x.id)}
   return {o,kinds:Object.keys(kinds).sort().join()}});ok(!bad.o.length&&bad.kinds==='aim,all,safe,self',width+' 揭晓有问题 '+JSON.stringify(bad));ok(!p.errs.length,width+' 报错 '+p.errs);await c.close()}));
// 减少动态效果：入口直接跳转，不盖纸，游戏能用
{const [c,p]=await open({reducedMotion:'reduce'});await p.addInitScript(()=>{localStorage.setItem('yaoyibei_theme','classic');localStorage.setItem('yaoyibei_theme_mig','1');localStorage.setItem('yaoyibei_theme_mig2','1')});await p.goto(BASE);await p.click('#classicOpening a[href="tonight/"]');await p.waitForSelector('#start');ok(await p.evaluate(()=>!document.documentElement.classList.contains('rip-in')&&getComputedStyle(document.body,'::before').content==='none'),'减少动态效果时仍有转场');await play(p,'pressure');ok(await p.evaluate(async()=>{const f=()=>[...document.querySelectorAll('.bubbles i')].map(e=>e.style.transform+getComputedStyle(e).animationName).join(),a=f();await new Promise(r=>setTimeout(r,250));return f()===a&&!/fizzUp|rise/.test(a)}),'减少动态效果时气泡还在动');await c.close()}
// 离线：只开过主页，断网后也能进游戏
for(const [theme,door] of [['classic','#classicOpening a[href="tonight/"]'],['vintage_press','#vpDoor']]){const [c,p]=await open();await p.addInitScript(v=>{localStorage.setItem('yaoyibei_theme',v);localStorage.setItem('yaoyibei_theme_mig','1');localStorage.setItem('yaoyibei_theme_mig2','1')},theme);await p.goto(BASE);await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(800);await c.setOffline(true);
 await p.reload();await p.click(door);await p.waitForSelector('#start',{timeout:5000}).catch(()=>ok(false,'离线打不开游戏'));
 ok(await p.evaluate(()=>typeof DECKS==='object'&&S.decks.draw('ice',6)),'离线题库缺失');
 ok(await p.evaluate(async()=>{await document.fonts.ready;const css=[...document.styleSheets].flatMap(s=>[...s.cssRules]).map(r=>r.cssText).join(''),u=[...new Set(css.match(/(art|fonts)\/[\w-]+\.(webp|woff2)/g))];return u.length>=16&&(await Promise.all(u.map(x=>fetch(x).then(r=>r.ok,()=>false)))).every(Boolean)&&[...document.fonts].filter(f=>f.status==='loaded').length>=2}),'离线图片或字体缺失');await p.click('#back');await p.waitForSelector(door);await c.close()}
await b.close();console.log(fails.length?'失败:\n- '+fails.join('\n- '):'全部通过');process.exit(fails.length?1:0)})().catch(e=>{console.error(e);process.exit(1)});
