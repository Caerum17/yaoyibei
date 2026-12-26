// 《今晚不在家》测试：node tests/tonight_test.js [baseURL]   （先在仓库根目录 python3 -m http.server 8765）
const {chromium}=require('playwright');
const BASE=process.argv[2]||'http://localhost:8765/';
const fails=[];const ok=(c,m)=>{if(!c)fails.push(m)};
(async()=>{const b=await chromium.launch();
const open=async(o={})=>{const c=await b.newContext({viewport:{width:390,height:844},...o});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));return [c,p]};
const card=p=>p.waitForSelector('.result-v03',{timeout:15000});
// 入口：三语 × 屏宽，点进去、返回，酒柜数据不变
for(const lang of ['zh','en','th'])for(const w of [320,390]){const [c,p]=await open({viewport:{width:w,height:800}});const tag=lang+w;
 await p.addInitScript(l=>{localStorage.setItem('yaoyibei_lang',l);if(!localStorage.yaoyibei)localStorage.setItem('yaoyibei',JSON.stringify({bottles:[{type:'gin',size:700,left:500,brand:'x',photo:'',added:1}],mixers:['tonic'],made:0,log:[]}))},lang);
 await p.goto(BASE);const before=await p.evaluate(()=>localStorage.yaoyibei);
 ok(await p.evaluate(()=>[...document.querySelectorAll('#partyEntry b,#partyEntry span')].every(e=>e.textContent.trim())),tag+' 入口文字缺失');
 ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tag+' 主页横向溢出');
 await p.click('#partyEntry');await p.waitForSelector('#pressure-value');
 ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tag+' 游戏横向溢出');
 await p.click('#back');await p.waitForSelector('#shakeBtn');ok(before===await p.evaluate(()=>localStorage.yaoyibei),tag+' 酒柜数据变了');
 ok(!p.errs.length,tag+' 报错 '+p.errs);await c.close()}
{const [c,p]=await open();await p.goto(BASE+'tonight/');
 const d=await p.evaluate(()=>Object.fromEntries(Object.entries(DECKS).map(([k,v])=>[k,{n:v.length,ids:new Set(v.map(x=>x.id)).size,full:v.every(x=>x.zh&&x.th&&x.en&&CARD_SCOPES[x.scope]&&CARD_KINDS[x.kind])}])));
 for(const k of ['ice','flirt','adult'])ok(d[k].n===20&&d[k].ids===20&&d[k].full,'题库 '+k+JSON.stringify(d[k]));
 // 语言切换，至少留一种
 await p.click('[data-lang=zh]');await p.click('[data-lang=en]');await p.click('[data-lang=th]');
 ok(await p.evaluate(()=>S.langs.join()==='th'&&document.documentElement.lang==='th'),'语言切换');
 await p.reload();ok(await p.evaluate(()=>S.langs.join()==='th'),'语言没有记住');await p.click('[data-lang=zh]');await p.click('[data-lang=en]');
 // 加压：短按松手换人，长按爆瓶
 const hold=async s=>{const x=await (await p.$(s)).boundingBox();await p.mouse.move(x.x+x.width/2,x.y+x.height/2);await p.mouse.down()};
 await hold('#action');await p.waitForTimeout(900);await p.mouse.up();ok(await p.evaluate(()=>S.round===2),'加压：没有换人');
 await hold('#action');await card(p);await p.mouse.up();
 // 换卡 20 次不重复
 await p.click('[data-mode=adult]');ok(await p.evaluate(()=>S.mode!=='adult'&&age.open),'成人场没有先问年龄');await p.click('#ageNo');await p.click('[data-mode=flirt]');ok(await p.evaluate(()=>S.mode==='ice'&&age.open),'暧昧场没有先问年龄');await p.screenshot({path:'/tmp/t-age.png'});await p.click('#ageNo');ok(await p.evaluate(()=>S.mode==='ice'),'点返回仍进了暧昧场');
 for(const m of ['ice','flirt','adult']){await p.click(`[data-mode=${m}]`);if(m==='flirt')await p.click('#ageYes');ok(await p.evaluate(m=>S.mode===m&&!age.open,m),'确认后没有进 '+m);const s=await p.evaluate(m=>{S.deck[m]=null;const a=[];for(let i=0;i<20;i++)a.push(draw(m).id);return new Set(a).size},m);ok(s===20,m+' 抽卡重复')}
 // 平衡：不控制会掉；停针：故意停偏 / 命中
 await p.click('[data-game=balance]');await p.evaluate(()=>{S.data.x=.95;S.data.v=1});await hold('#action');await card(p);await p.mouse.up();
 await p.click('[data-game=timing]');await p.click('#action');await p.evaluate(()=>{S.data.target=9});await p.click('#action');await card(p);
 await p.click('#swap');await card(p);ok(await p.isVisible('.result-rule'),'卡上没有“喝一口”');await p.click('#sip');ok(await p.evaluate(()=>S.screen==='game'),'喝一口后没有回到游戏');await p.click('#action');await p.waitForTimeout(100);await p.evaluate(()=>{S.data.width=5});await p.click('#action');await p.click('#action');ok(await p.evaluate(()=>S.round===2),'停针：命中后没有换人');
 // 对决：键盘 A/L，绿灯后右侧先松，左侧输
 await p.click('[data-game=duel]');await p.keyboard.down('a');await p.keyboard.down('l');await p.waitForFunction(()=>S.data.phase==='go');await p.waitForTimeout(150);await p.keyboard.up('l');await p.waitForTimeout(100);await p.keyboard.up('a');await card(p);
 ok(await p.evaluate(()=>S.resultLabel.en==='LEFT LOSES!'),'对决判定');
 // 转盘、选座位
 await p.click('[data-game=wheel]');await p.click('#action');await card(p);ok(await p.evaluate(()=>S.resultType==='draw'),'转盘');await p.screenshot({path:'/tmp/t-card.png'});
 await p.click('#next');await p.click('#picker-mode');await p.click('#plus');await p.click('#action');await p.waitForFunction(()=>document.querySelector('.seat.selected'),{timeout:8000});const seat=await p.evaluate(()=>S.selected+1);await p.click('#action');await card(p);ok((await p.textContent('.result-actor')).includes('第 '+seat+' 位'),'选中的人没有接上抽卡');await p.click('#next');
 await p.click('#help');ok(await p.isVisible('#helpPanel'),'玩法说明');ok(!p.errs.length,'游戏报错 '+p.errs);await c.close()}
// 上次停在暧昧或成人场：重新打开要从破冰开始，不能跳过年龄确认
for(const mode of ['flirt','adult']){const [c,p]=await open();await p.addInitScript(mode=>localStorage.setItem('nht-prefs-v02',JSON.stringify({langs:['zh','th'],mode})),mode);await p.goto(BASE+'tonight/');ok(await p.evaluate(()=>S.mode==='ice'&&S.langs.length===2),'重开跳过了年龄确认');await c.close()}
// 60 张卡在窄屏三语下都不横向溢出
{const [c,p]=await open({viewport:{width:320,height:700}});await p.goto(BASE+'tonight/');const bad=await p.evaluate(()=>{const o=[];for(const m of ['ice','flirt','adult'])for(const x of DECKS[m]){S.mode=m;S.card=x;S.screen='result';S.resultType='loss';renderNav();renderStage();if(document.documentElement.scrollWidth>innerWidth)o.push(x.id)}return o});ok(!bad.length,'窄屏溢出 '+bad);await c.close()}
// 离线：只开过主页，断网后也能进游戏
for(const [theme,door] of [['classic','#partyEntry'],['vintage_press','#vpDoor']]){const [c,p]=await open();await p.addInitScript(v=>localStorage.setItem('yaoyibei_theme',v),theme);await p.goto(BASE);await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(800);await c.setOffline(true);
 await p.reload();await p.click(door);await p.waitForSelector('#pressure-value',{timeout:5000}).catch(()=>ok(false,'离线打不开游戏'));
 ok(await p.evaluate(()=>typeof DECKS==='object'&&getComputedStyle(document.querySelector('.stage')).borderRadius==='23px'),'离线样式或题库缺失');await p.click('#back');await p.waitForSelector(door);await c.close()}
await b.close();console.log(fails.length?'失败:\n- '+fails.join('\n- '):'全部通过');process.exit(fails.length?1:0)})().catch(e=>{console.error(e);process.exit(1)});
