// 家庭酒柜同步冲突测试（假 Supabase，有状态）：node tests/sync_test.js
// 检查：1) 没人抢着改时，连续两次修改都正常写入；2) 别人刚改过（云端版本变了）时，这台手机不覆盖云端，
// 改为换成云端最新版并提示；3) 同步失败后重试时，若云端已被别人改过，同样不覆盖
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const ROOT=path.join(__dirname,'..'),SB='https://ctbzixfcdxqmldoalztd.supabase.co',SITE='https://drink.caerum.top/';
const MIME={html:'text/html',js:'application/javascript',json:'application/json',webp:'image/webp',png:'image/png',svg:'image/svg+xml',woff2:'font/woff2',wasm:'application/wasm'};
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'HS256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated'})+'.x';
const U={id:'anon-1',is_anonymous:true,email:'',aud:'authenticated',role:'authenticated',identities:[]};
const sess={access_token:jwt('anon-1'),refresh_token:'rt',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer',user:U};
const fails=[];const ok=(c,m)=>{if(!c)fails.push(m)};
let n=0;const ts=()=>new Date(Date.UTC(2026,11,23,0,0,++n)).toISOString().replace('Z','+00:00');
(async()=>{const b=await chromium.launch();
 const ctx=await b.newContext({viewport:{width:390,height:800},serviceWorkers:'block'});
 const srv={data:{bottles:[{type:'gin',size:700,left:700,brand:'云端金酒',photo:'',added:1}],mixers:['ice'],made:0,log:[]},updated_at:ts()},writes=[];let failNext=false;
 await ctx.route(/^https:\/\/drink\.caerum\.top\//,r=>{let f=new URL(r.request().url()).pathname.slice(1)||'index.html';const fp=path.join(ROOT,f);
  if(!fs.existsSync(fp))return r.fulfill({status:404,body:''});r.fulfill({status:200,contentType:MIME[f.split('.').pop()]||'application/octet-stream',body:fs.readFileSync(fp)})});
 await ctx.route(SB+'/**',async r=>{const u=new URL(r.request().url()),m=r.request().method(),j=(o,h)=>r.fulfill({status:200,contentType:'application/json',headers:h,body:JSON.stringify(o)});
  if(u.pathname.startsWith('/auth/v1/'))return j(u.pathname==='/auth/v1/user'?U:sess);
  if(u.pathname==='/rest/v1/household_members')return j([],{'content-range':'*/2'});
  if(u.pathname==='/rest/v1/cabinets'&&m==='GET')return j({data:srv.data,updated_at:srv.updated_at});
  if(u.pathname==='/rest/v1/cabinets'&&m==='PATCH'){
   if(failNext){failNext=false;return r.fulfill({status:503,body:'{}'})}
   const want=u.searchParams.get('updated_at');writes.push(want);
   if(want!=='eq.'+srv.updated_at)return j([]);
   srv.data=JSON.parse(r.request().postData()).data;srv.updated_at=ts();return j([{updated_at:srv.updated_at}])}
  if(u.pathname.startsWith('/realtime'))return r.abort();return j({})});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('yaoyibei_lang','zh');localStorage.setItem('yaoyibei',JSON.stringify({bottles:[],mixers:['ice'],made:0,log:[],home:{id:'h1',name:'我家酒柜',code:'ABCD1234'}}))}});
 await p.goto(SITE);await p.waitForFunction(()=>S.cloudAt,null,{timeout:10000});
 ok(await p.evaluate(()=>S.bottles[0]&&S.bottles[0].brand==='云端金酒'),'打开时没取到云端酒柜');
 const toast=()=>p.evaluate(()=>$('#toast').style.display==='block'?$('#toast').textContent:'');
 const edit=async(left)=>{await p.evaluate(l=>{S.bottles[0].left=l;save()},left);await p.waitForTimeout(1600)};
 // 1. 正常连续修改
 await edit(600);await edit(500);
 ok(srv.data.bottles[0].left===500,'正常修改没写到云端：'+srv.data.bottles[0].left);ok((await toast())!==await p.evaluate(()=>t('syncConflict')),'正常修改却提示冲突');
 // 2. 别人改过
 srv.data={...srv.data,bottles:[{...srv.data.bottles[0],left:100,brand:'家人改过'}]};srv.updated_at=ts();
 await edit(450);
 ok(srv.data.bottles[0].brand==='家人改过'&&srv.data.bottles[0].left===100,'冲突时覆盖了别人的修改');
 ok(await p.evaluate(()=>S.bottles[0].brand==='家人改过'&&S.bottles[0].left===100),'冲突后本机没换成云端最新版');
 ok((await toast())===await p.evaluate(()=>t('syncConflict')),'冲突后没提示');
 // 冲突处理后能继续正常改
 await p.waitForTimeout(2000);await edit(90);ok(srv.data.bottles[0].left===90,'冲突后再改没写进去');
 // 3. 同步失败 → 别人改了 → 重试
 failNext=true;await edit(80);ok(await p.evaluate(()=>syncState)==='syncFail','同步失败没显示');
 srv.data={...srv.data,bottles:[{...srv.data.bottles[0],left:10}]};srv.updated_at=ts();
 await p.evaluate(()=>{clearTimeout(pushTimer);push()});await p.waitForTimeout(800);
 ok(srv.data.bottles[0].left===10,'重试时覆盖了别人的修改');ok(await p.evaluate(()=>S.bottles[0].left===10),'重试冲突后本机没换成云端版');
 ok(!errs.length,'页面报错：'+errs.join(' | '));
 await b.close();
 if(fails.length){console.log('FAIL\n- '+fails.join('\n- '));process.exit(1)}console.log('PASS 同步冲突全部通过');
})();
