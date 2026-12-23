// 使用统计 + 自己写的一句存云端（假 Supabase）：node tests/stats_test.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const ROOT=path.join(__dirname,'..'),SB='https://ctbzixfcdxqmldoalztd.supabase.co',SITE='https://drink.caerum.top/';
const MIME={html:'text/html',js:'application/javascript',json:'application/json',webp:'image/webp',png:'image/png',svg:'image/svg+xml',woff2:'font/woff2',wasm:'application/wasm',jpg:'image/jpeg'};
const fails=[];const ok=(c,m)=>{if(!c)fails.push(m)};
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');const jwt=sub=>b64({alg:'HS256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated',email:'yip@example.com'})+'.x';
const G={id:'g-1',is_anonymous:false,email:'yip@example.com',aud:'authenticated',role:'authenticated',identities:[{provider:'google'}]};
const sess={access_token:jwt('g-1'),refresh_token:'rt',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer',user:G};
(async()=>{const b=await chromium.launch();const events=[],lines={};
 async function ctxNew(init){const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await ctx.route(/^https:\/\/drink\.caerum\.top\//,r=>{let f=new URL(r.request().url()).pathname.slice(1)||'index.html';const fp=path.join(ROOT,f);
   if(!fs.existsSync(fp))return r.fulfill({status:404,body:''});r.fulfill({status:200,contentType:MIME[f.split('.').pop()]||'application/octet-stream',body:fs.readFileSync(fp)})});
  await ctx.route(SB+'/**',async r=>{const u=new URL(r.request().url()),j=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});const body=JSON.parse(r.request().postData()||'{}');
   if(u.pathname==='/rest/v1/rpc/log_events'){events.push(...body.p);return r.fulfill({status:204,body:''})}
   if(u.pathname==='/rest/v1/rpc/save_line'){const k='a1b2c3';lines[k]=body.p_body;return j(k)}
   if(u.pathname==='/rest/v1/rpc/get_line')return j(lines[body.p_id]||null);
   if(u.pathname==='/rest/v1/rpc/get_stats')return j({totals:{visitors:12,shakes:40,makes:9,shares:5,share_opens:7,from_share:4,land_shakes:3,bottles_added:6,logins:1},returning:3,daily:[{day:'2026-12-22',visitors:5,shakes:15,makes:3,shares:2},{day:'2026-12-23',visitors:7,shakes:25,makes:6,shares:3}],langs:{zh:6,th:5,en:1},top_shaken:[['mojito',8],['paloma',5]],top_made:[['gin_tonic',3]],top_shared:[['paloma',2]],share_how:{'preset':3,'own+photo':2}});
   if(u.pathname.startsWith('/auth/v1/'))return j(u.pathname==='/auth/v1/user'?G:sess);
   if(u.pathname.startsWith('/realtime'))return r.abort();return j({})});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));if(init)await p.addInitScript(init);return {ctx,p,errs}}
 // 用户 A：打开、摇、做、分享、自己写一句
 const A=await ctxNew(()=>{localStorage.setItem('yaoyibei_lang','zh')});
 await A.p.goto(SITE);await A.p.waitForTimeout(800);
 await A.p.evaluate(()=>{S.bottles=[{type:'gin',brand:'',size:700,left:700}];S.mixers=['ice','tonic'];save();renderAll()});
 await A.p.click('#shakeBtn');await A.p.waitForTimeout(3500);
 await A.p.evaluate(()=>{const o=ShareCard.render;ShareCard.render=(ap,opt)=>{window.__url=opt.url;return o(ap,opt)}});
 await A.p.evaluate(()=>makeIt(last));await A.p.waitForFunction(()=>window.__url,null,{timeout:15000});
 await A.p.evaluate(()=>{window.__url=null});await A.p.click('#shTextRow button:first-child');await A.p.waitForFunction(()=>window.__url,null,{timeout:15000});
 await A.p.click('#shTextRow button:last-child');await A.p.fill('#shWriteIn','这一杯敬你，下次一起喝');
 await A.p.evaluate(()=>{window.__url=null});await A.p.click('#shWriteBox .btn:not(.ghost)');await A.p.waitForFunction(()=>window.__url,null,{timeout:15000});
 const url=await A.p.evaluate(()=>window.__url);ok(/[?&]c=~a1b2c3/.test(url),'自己写的那句没换成云端短码：'+url);
 await A.p.evaluate(()=>shareGo());await A.p.evaluate(()=>flushEv());await A.p.waitForTimeout(500);
 const evs=events.map(e=>e.ev);console.log('A events:',evs.join(','));
 for(const e of ['open','shake','make','share_open','line_next','line_own','share_done'])ok(evs.includes(e),'少了事件 '+e);
 const sd=events.find(e=>e.ev==='share_done');ok(sd&&sd.props.line==='own','share_done 没记文案来源');
 ok(events.every(e=>/^[a-z0-9]{8,24}$/.test(e.vid)),'设备编号格式不对：'+events[0].vid);ok(!JSON.stringify(events).includes('@'),'事件里出现了邮箱');
 // 朋友 B：扫码进来看到同一句，点摇一杯
 const B=await ctxNew();await B.p.goto(url.replace(/^https?:\/\/[^/]+\//,SITE));await B.p.waitForTimeout(3500);
 const land=await B.p.evaluate(()=>(document.querySelector('#landPo')||{}).innerText||'');ok(land.replace(/\s/g,'')==='这一杯敬你，下次一起喝'.replace(/\s/g,''),'朋友落地页没显示自己写的那句：'+JSON.stringify(land));
 await B.p.evaluate(()=>landShake());await B.p.waitForTimeout(1500);await B.p.evaluate(()=>flushEv());await B.p.waitForTimeout(300);
 const bo=events.find(e=>e.ev==='open'&&e.props.src==='share');ok(bo,'扫码进来没记 open src=share');ok(events.some(e=>e.ev==='land_shake'),'没记 land_shake');
 // 取不到云端句子时：只显示海报
 const C=await ctxNew();await C.p.goto(SITE+'?d=paloma&l=zh&c=~ffffff');await C.p.waitForTimeout(3000);
 ok(((await C.p.evaluate(()=>(document.querySelector('#landPo')||{}).innerText||'')).trim())==='','取不到的句子没有回退成只显示海报');
 // 统计页
 const S2=await ctxNew(()=>{localStorage.setItem('yaoyibei-auth',JSON.stringify({access_token:'x',refresh_token:'rt',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user:{id:'g-1',is_anonymous:false,email:'yip@example.com'}}))});
 await S2.p.goto(SITE+'stats.html');await S2.p.waitForTimeout(2500);const st=await S2.p.evaluate(()=>document.querySelector('#out').innerText);
 ok(st.includes('访客')&&st.includes('莫吉托'),'统计页没渲染出来：'+st.slice(0,120));await S2.p.screenshot({path:path.join(require('os').tmpdir(),'stats-page.png'),fullPage:true});
 for(const x of [A,B,C,S2])ok(!x.errs.length,'页面报错：'+x.errs.join(' | '));
 await b.close();if(fails.length){console.log('FAIL\n- '+fails.join('\n- '));process.exit(1)}console.log('PASS 统计与自写句子全部通过');
})();
