// 使用统计 + 自己写的一句存云端（假 Supabase）：node tests/stats_test.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const ROOT=path.join(__dirname,'..'),SB='https://ctbzixfcdxqmldoalztd.supabase.co',SITE='https://drink.caerum.top/';
const MIME={html:'text/html',js:'application/javascript',json:'application/json',webp:'image/webp',png:'image/png',svg:'image/svg+xml',woff2:'font/woff2',wasm:'application/wasm',jpg:'image/jpeg'};
const fails=[];const ok=(c,m)=>{if(!c)fails.push(m)};
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');const jwt=sub=>b64({alg:'HS256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated',email:'yip@example.com'})+'.x';
const G={id:'g-1',is_anonymous:false,email:'yip@example.com',aud:'authenticated',role:'authenticated',identities:[{provider:'google'}]};
const sess={access_token:jwt('g-1'),refresh_token:'rt',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer',user:G};
(async()=>{const b=await chromium.launch();const events=[],lines={},party=[];let report=null;
 async function ctxNew(init){const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await ctx.route(/^https:\/\/drink\.caerum\.top\//,r=>{let f=new URL(r.request().url()).pathname.slice(1)||'index.html';if(f.endsWith('/'))f+='index.html';const fp=path.join(ROOT,f);
   if(!fs.existsSync(fp))return r.fulfill({status:404,body:''});r.fulfill({status:200,contentType:MIME[f.split('.').pop()]||'application/octet-stream',body:fs.readFileSync(fp)})});
  await ctx.route(SB+'/**',async r=>{const u=new URL(r.request().url()),j=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});const body=JSON.parse(r.request().postData()||'{}');
   if(u.pathname==='/rest/v1/rpc/log_events'){events.push(...body.p);return r.fulfill({status:204,body:''})}
   if(u.pathname==='/rest/v1/rpc/party_event'){party.push(body.p);return r.fulfill({status:204,body:''})}
   if(u.pathname==='/rest/v1/rpc/usage_report')return report?j(report):r.fulfill({status:404,contentType:'application/json',body:JSON.stringify({code:'PGRST202',message:'Could not find the function'})});
   if(u.pathname==='/rest/v1/rpc/save_line'){const k='a1b2c3';lines[k]=body.p_body;return j(k)}
   if(u.pathname==='/rest/v1/rpc/get_line')return j(lines[body.p_id]||null);
   if(u.pathname==='/rest/v1/rpc/get_stats')return j({totals:{visitors:12,shakes:40,makes:9,shares:5,share_opens:7,from_share:4,land_shakes:3,bottles_added:6,logins:1},returning:3,daily:[{day:'2026-12-22',visitors:5,shakes:15,makes:3,shares:2},{day:'2026-12-23',visitors:7,shakes:25,makes:6,shares:3}],langs:{zh:6,th:5,en:1},top_shaken:[['mojito',8],['paloma',5]],top_made:[['gin_tonic',3]],top_shared:[['paloma',2]],share_how:{'preset':3,'own+photo':2}});
   if(u.pathname.startsWith('/auth/v1/'))return j(u.pathname==='/auth/v1/user'?G:sess);
   if(u.pathname.startsWith('/realtime'))return r.abort();return j({})});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));if(init)await p.addInitScript(init);return {ctx,p,errs}}
 // 用户 A：打开、摇、做、分享、自己写一句
 const A=await ctxNew(()=>{localStorage.setItem('yaoyibei_lang','zh');localStorage.setItem('yaoyibei_theme','classic');localStorage.setItem('yaoyibei_theme_mig','1');localStorage.setItem('yaoyibei_theme_mig2','1')});
 await A.p.goto(SITE);await A.p.waitForTimeout(800);
 await A.p.evaluate(()=>{S.bottles=[{type:'gin',brand:'',size:700,left:700}];S.mixers=['ice','tonic'];save();renderAll()});
 await A.p.click('#classicOpening .roll');await A.p.waitForTimeout(3500);
 await A.p.evaluate(()=>{const o=ShareCard.render;ShareCard.render=(ap,opt)=>{window.__url=opt.url;return o(ap,opt)}});
 await A.p.evaluate(()=>makeIt(last));await A.p.waitForFunction(()=>window.__url,null,{timeout:15000});
 await A.p.evaluate(()=>{window.__url=null});await A.p.click('#shTextRow button:first-child');await A.p.waitForFunction(()=>window.__url,null,{timeout:15000});
 await A.p.click('#shTextRow button:last-child');await A.p.fill('#shWriteIn','这一杯敬你，下次一起喝');
 await A.p.evaluate(()=>{window.__url=null});await A.p.click('#shWriteBox .btn:not(.ghost)');await A.p.waitForFunction(()=>window.__url,null,{timeout:15000});
 const url=await A.p.evaluate(()=>window.__url);ok(/[?&]c=~a1b2c3/.test(url),'自己写的那句没换成云端短码：'+url);
 ok(/[?&]via=qr(&|$)/.test(url),'二维码网址没带来源：'+url);
 // 系统分享：成功、取消、报错；不支持时算下载
 for(const how of ['ok','AbortError','DataError','none']){await A.p.evaluate(how=>{navigator.canShare=()=>how!=='none';navigator.share=()=>how==='ok'?Promise.resolve():Promise.reject(new DOMException('x',how));shareGo()},how);await A.p.waitForTimeout(50)}
 await A.p.evaluate(()=>flushEv());await A.p.waitForTimeout(500);
 const evs=events.map(e=>e.ev);console.log('A events:',evs.join(','));
 for(const e of ['open','shake','make','share_open','line_next','line_own','share_done','send_try','send_ok','send_cancel','send_error','download_try'])ok(evs.includes(e),'少了事件 '+e);
 const sd=events.find(e=>e.ev==='share_done');ok(sd&&sd.props.line==='own','share_done 没记文案来源');
 ok(events.every(e=>/^[a-z0-9]{8,24}$/.test(e.vid)),'设备编号格式不对：'+events[0].vid);ok(!JSON.stringify(events).includes('@'),'事件里出现了邮箱');
 // 朋友 B：扫码进来看到同一句，点摇一杯
 const B=await ctxNew();await B.p.goto(url.replace(/^https?:\/\/[^/]+\//,SITE));await B.p.waitForTimeout(3500);
 const land=await B.p.evaluate(()=>(document.querySelector('#landPo')||{}).innerText||'');ok(land.replace(/\s/g,'')==='这一杯敬你，下次一起喝'.replace(/\s/g,''),'朋友落地页没显示自己写的那句：'+JSON.stringify(land));
 await B.p.evaluate(()=>landShake());await B.p.waitForTimeout(1500);await B.p.evaluate(()=>flushEv());await B.p.waitForTimeout(300);
 const bo=events.find(e=>e.ev==='open'&&e.props.src==='share');ok(bo,'扫码进来没记 open src=share');ok(events.some(e=>e.ev==='land_shake'),'没记 land_shake');ok(events.some(e=>e.ev==='qr_open'&&e.drink===bo.drink),'没记 qr_open');
 // 取不到云端句子时：只显示海报
 const C=await ctxNew();await C.p.goto(SITE+'?d=paloma&l=zh&c=~ffffff');await C.p.waitForTimeout(3000);
 ok(((await C.p.evaluate(()=>(document.querySelector('#landPo')||{}).innerText||'')).trim())==='','取不到的句子没有回退成只显示海报');
 // 统计页
 const S2=await ctxNew(()=>{localStorage.setItem('yaoyibei-auth',JSON.stringify({access_token:'x',refresh_token:'rt',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user:{id:'g-1',is_anonymous:false,email:'yip@example.com'}}))});
 await S2.p.goto(SITE+'stats.html');await S2.p.waitForTimeout(2500);const st=await S2.p.evaluate(()=>document.querySelector('#out').innerText);
 ok(st.includes('访客')&&st.includes('莫吉托')&&st.includes('新版统计暂不可用'),'数据库还没升级时，统计页没有照常显示旧汇总：'+st.slice(0,120));
 ok(await S2.p.evaluate(()=>localStorage.getItem('caerum-internal')==='1'),'管理员浏览器没有排除后续统计');
 for(const [name,rep] of [['空',{starts:0,rounds:0,ten:0,multi:0,groups:null,cards:null,actions:null}],['有数据',{starts:4,rounds:30,ten:1,multi:3,actions:{send_try:5,send_ok:3,qr_open:2},groups:[{dimension:'game',label:'duel',n:3},{dimension:'seats',label:'6',n:4},{dimension:'langs',label:'zh-th',n:3},{dimension:'pick',label:'sour',n:2}],cards:[{card:'i03',shown:9,swaps:3,seconds:7},{card:'f05',shown:2,swaps:0,seconds:null}]}]]){report=rep;
  await S2.p.reload();await S2.p.waitForTimeout(1500);const x=await S2.p.evaluate(()=>document.querySelector('#out').innerText);
  ok(x.includes('今晚不在家')&&x.includes('历史兼容统计')&&x.includes('莫吉托')&&!x.includes('暂不可用')&&!/undefined|NaN|null/.test(x),'新版统计（'+name+'）不对：'+x.slice(0,200));
  if(rep.cards)ok(['反应对决','6 人','中 · 泰','33%','7s','—'].every(k=>x.includes(k)),'新版统计内容缺失');
  for(const width of [320,390]){await S2.p.setViewportSize({width,height:844});ok(await S2.p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'统计页 '+width+' 横向溢出（'+name+'）')}}await S2.p.screenshot({path:path.join(require('os').tmpdir(),'stats-page.png'),fullPage:true});
 // 《今晚不在家》：开局、揭晓、换牌、下一轮；不带设备编号和题目文字；排除的浏览器不上报
 const play=async p=>{await p.goto(SITE+'tonight/');await p.click('#start');await p.click('[data-game=wheel]');await p.click('#action');await p.waitForSelector('.reveal');await p.waitForTimeout(1100);await p.click('#swap');await p.click('#next');await p.waitForTimeout(200)};
 const D=await ctxNew();await play(D.p);
 ok(party.map(e=>e.event).join()==='start,round,show,swap,show,next','游戏事件顺序不对：'+party.map(e=>e.event));
 ok(party.every(e=>e.sid===party[0].sid&&/^[0-9a-f-]{36}$/.test(e.sid)&&e.game==='wheel'&&e.mode==='ice'&&e.seats===6&&e.langs==='zh-th-en'&&Object.keys(e).every(k=>['event','sid','game','mode','seats','langs','card','seconds'].includes(k))),'游戏事件内容不对：'+JSON.stringify(party));
 ok(party[2].card===party[3].card&&party[3].seconds>=1&&party[4].card===party[5].card,'题目或停留时间不对：'+JSON.stringify(party));
 const n0=party.length,e0=events.length;const outs=[D];
 for(const init of [()=>localStorage.setItem('caerum-internal','1'),()=>Object.defineProperty(navigator,'globalPrivacyControl',{value:true})]){const X=await ctxNew(init);outs.push(X);await play(X.p);await X.p.goto(SITE);await X.p.waitForTimeout(800);await X.p.evaluate(()=>{track('open');flushEv()});await X.p.waitForTimeout(200)}
 ok(party.length===n0&&events.length===e0,'已排除的浏览器仍在上报');
 const H=await ctxNew();await H.p.goto(SITE+'tonight/#internal');ok(await H.p.evaluate(()=>localStorage.getItem('caerum-internal')==='1'),'#internal 没生效');await H.p.goto(SITE+'#count-me');ok(await H.p.evaluate(()=>localStorage.getItem('caerum-internal')===null),'#count-me 没恢复');outs.push(H);
 for(const x of [A,B,C,S2,...outs])ok(!x.errs.length,'页面报错：'+x.errs.join(' | '));
 await b.close();if(fails.length){console.log('FAIL\n- '+fails.join('\n- '));process.exit(1)}console.log('PASS 统计与自写句子全部通过');
})();
