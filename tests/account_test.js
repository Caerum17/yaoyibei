// Google 账号登录自动测试（不连真的 Google/Supabase，全部用假响应）：node tests/account_test.js
// 检查：三语账号卡片、匿名→Google 升级后保留酒柜并建家庭、Google 账号已在别处用过时直接登录并取回家庭酒柜、
// 退出登录、github.io 旧网址：没数据直接跳 / 有数据先提示 / 登录后带着登录状态跳到 drink.caerum.top
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const ROOT=path.join(__dirname,'..');
const SB='https://ctbzixfcdxqmldoalztd.supabase.co';
const OLD='https://caerum17.github.io/yaoyibei/',NEW='https://drink.caerum.top/';
const fails=[];const ok=(c,msg)=>{if(!c)fails.push(msg)};
const MIME={html:'text/html',js:'application/javascript',json:'application/json',webp:'image/webp',png:'image/png',svg:'image/svg+xml',woff2:'font/woff2',wasm:'application/wasm'};
// 路由拦不到 302 之后的请求，用页面脚本跳转代替
const jump=(r,to)=>r.fulfill({status:200,contentType:'text/html',body:'<script>location.replace('+JSON.stringify(to)+')</script>'});
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'HS256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated'})+'.x';
const ANON={id:'anon-1',is_anonymous:true,email:'',aud:'authenticated',role:'authenticated',identities:[]};
const GUSER={id:'g-1',is_anonymous:false,email:'yip@example.com',aud:'authenticated',role:'authenticated',identities:[{provider:'google'}]};
const sess=u=>({access_token:jwt(u.id),refresh_token:'rt-'+u.id,expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer',user:u});

// 假后端：mode = link（匿名身份直接升级）或 exists（这个 Google 账号已经属于 g-1，且 g-1 已有家庭）
async function setup(ctx,mode,log){
 let current=ANON;
 await ctx.route(/^https:\/\/(caerum17\.github\.io\/yaoyibei|drink\.caerum\.top)\//,r=>{
  const u=new URL(r.request().url());let f=u.pathname.replace(/^\/yaoyibei/,'').replace(/^\//,'')||'index.html';if(f.endsWith('/'))f+='index.html';
  const fp=path.join(ROOT,f);if(!fs.existsSync(fp))return r.fulfill({status:404,body:''});
  r.fulfill({status:200,contentType:MIME[f.split('.').pop()]||'application/octet-stream',body:fs.readFileSync(fp)})});
 await ctx.route(SB+'/**',async r=>{
  const u=new URL(r.request().url()),m=r.request().method(),j=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});
  log.push(m+' '+u.pathname+(u.searchParams.get('provider')?'?'+u.searchParams.get('provider'):''));
  const back=u.searchParams.get('redirect_to');
  if(u.pathname==='/auth/v1/signup'){current=ANON;return j(sess(ANON))}
  if(u.pathname==='/auth/v1/user/identities/authorize')return j({url:SB+'/fake-google?link=1&back='+encodeURIComponent(back)});
  if(u.pathname==='/auth/v1/authorize')return jump(r,SB+'/fake-google?back='+encodeURIComponent(back));
  if(u.pathname==='/fake-google'){const bk=u.searchParams.get('back');
   if(u.searchParams.get('link')&&mode==='exists')return jump(r,bk+'?error=server_error&error_code=identity_already_exists&error_description=Identity+is+already+linked+to+another+user');
   const s=sess(mode==='exists'?GUSER:{...GUSER,id:'anon-1'});current=s.user;
   return jump(r,bk+'#access_token='+s.access_token+'&refresh_token='+s.refresh_token+'&expires_in=3600&expires_at='+s.expires_at+'&token_type=bearer')}
  if(u.pathname==='/auth/v1/user')return j(current);
  if(u.pathname==='/auth/v1/token'){const body=JSON.parse(r.request().postData()||'{}');const id=(body.refresh_token||'').replace('rt-','');current=id==='g-1'?GUSER:{...GUSER,id};return j(sess(current))}
  if(u.pathname==='/auth/v1/logout')return r.fulfill({status:204,body:''});
  if(u.pathname==='/rest/v1/rpc/create_household')return j({id:'h-new',name:'我家酒柜',invite_code:'NEWCODE1'});
  if(u.pathname==='/rest/v1/rpc/join_household')return j({id:'h-old',name:'我家酒柜',invite_code:'OLDCODE1'});
  if(u.pathname==='/rest/v1/household_members'&&m==='GET'){
   if((r.request().headers()['prefer']||'').includes('count'))return r.fulfill({status:200,contentType:'application/json',headers:{'content-range':'*/1'},body:'[]'});
   return j(current.id==='g-1'?[{joined_at:'2026-12-01',households:{id:'h-cloud',name:'我家酒柜',invite_code:'CLOUD123'}}]:[])}
  if(u.pathname==='/rest/v1/cabinets'&&m==='GET'){const hid=u.searchParams.get('household_id');
   return j(hid==='eq.h-cloud'?{data:{bottles:[{type:'gin',size:700,left:500,brand:'云端金酒',photo:'',added:1}],mixers:[],made:3,log:[]},updated_at:'2026-12-17T00:00:00Z'}:{data:{},updated_at:'2026-12-17T00:00:01Z'})}
  if(u.pathname==='/rest/v1/cabinets')return j([{updated_at:new Date().toISOString()}]); // PATCH + select：PostgREST 返回数组
  if(u.pathname.startsWith('/realtime'))return r.abort();
  return j({});
 });
}
const BOTTLE=[{type:'vodka',size:700,left:300,brand:'本机伏特加',photo:'',added:1}];
async function page(b,mode,init){const ctx=await b.newContext({viewport:{width:390,height:800},serviceWorkers:'block'});const log=[];await setup(ctx,mode,log);
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 if(init)await p.addInitScript(([k,v])=>{if(!sessionStorage.x){sessionStorage.x=1;for(const [a,c] of Object.entries({yaoyibei_theme:'classic',yaoyibei_theme_mig:'1',yaoyibei_theme_mig2:'1',...v}))localStorage.setItem(a,c)}},['',init]);
 return {ctx,p,errs,log}}
const cab=async p=>{await p.click('nav button[data-t="cab"]');await p.waitForTimeout(300)};
const st=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('yaoyibei')||'{}'));

(async()=>{const b=await chromium.launch();
// 1. 三语账号卡片
for(const lang of ['zh','en','th']){const {ctx,p,errs}=await page(b,'link',{yaoyibei_lang:lang});
 await p.goto(NEW);await cab(p);
 const txt=await p.textContent('#homeCard');ok(/Google/.test(txt),`${lang}: 账号卡片没有 Google 登录按钮`);
 ok(!errs.length,`${lang}: 页面报错 ${errs}`);if(lang==='zh')await p.screenshot({path:'/tmp/acct-zh.png'});await ctx.close()}
// 2. 匿名升级：本机酒柜保留并新建家庭
{const {ctx,p,errs,log}=await page(b,'link',{yaoyibei:JSON.stringify({bottles:BOTTLE,mixers:[],made:1,log:[]})});
 await p.goto(NEW);await cab(p);await p.click('#homeCard button:has-text("Google")');
 await p.waitForURL(u=>!u.hash.includes('access_token')&&u.href.startsWith(NEW),{timeout:8000}).catch(()=>{});await p.waitForTimeout(1500);await cab(p);
 const s=await st(p);ok(s.home&&s.home.id==='h-new',`link: 没有建家庭 ${JSON.stringify(s.home)} ${log.join(',')}`);
 ok(s.bottles&&s.bottles[0].brand==='本机伏特加',`link: 本机酒柜丢了`);
 ok(log.some(x=>x.includes('identities/authorize')),`link: 没走 linkIdentity ${log}`);
 ok(/yip@example.com/.test(await p.textContent('#homeCard')),`link: 没显示已登录邮箱`);
 ok(!p.url().includes('access_token'),`link: 网址里残留 token`);ok(!errs.length,`link: 报错 ${errs}`);
 await p.screenshot({path:'/tmp/acct-linked.png'});
 // 退出登录
 p.on("dialog",d=>d.accept());await p.click('#homeCard button[onclick="logout()"]');await p.waitForTimeout(500);
 const s2=await st(p);ok(!s2.home&&s2.bottles.length===1,`logout: 退出后状态不对`);ok(/Google/.test(await p.textContent('#homeCard')),'logout: 没回到登录按钮');
 await ctx.close()}
// 3. 新手机：Google 账号已存在 → 直接登录并取回云端酒柜
{const {ctx,p,errs,log}=await page(b,'exists',null);
 await p.goto(NEW);await cab(p);await p.click('#homeCard button:has-text("Google")');
 await p.waitForTimeout(3500);await cab(p);
 const s=await st(p);ok(s.home&&s.home.id==='h-cloud',`exists: 没取回账号的家庭 ${JSON.stringify(s.home)} ${log.join(',')}`);
 ok(s.bottles&&s.bottles.some(x=>x.brand==='云端金酒'),`exists: 没拉下云端酒柜 ${JSON.stringify(s.bottles)}`);
 ok(log.some(x=>x.includes('/auth/v1/authorize?google')),`exists: 没改走 signInWithOAuth ${log}`);ok(!errs.length,`exists: 报错 ${errs}`);
 ok(!p.url().includes('error'),`exists: 网址残留错误参数 ${p.url()}`);await ctx.close()}
// 4. 旧网址：没数据直接跳
{const {ctx,p}=await page(b,'link',null);await p.goto(OLD+'?d=negroni&l=th');await p.waitForURL(NEW+'**',{timeout:8000}).catch(()=>{});
 await p.waitForTimeout(800);ok(p.url().startsWith(NEW)&&await p.evaluate(()=>document.querySelector('#modal.on')!==null),`old/empty: 没跳到新网址或没打开分享的配方 ${p.url()}`);await ctx.close()}
// 5. 旧网址有数据：先提示；登录后带着登录状态跳过去，新网址直接是已登录且拿到家庭
{const {ctx,p,errs,log}=await page(b,'exists',{yaoyibei:JSON.stringify({bottles:BOTTLE,mixers:[],made:1,log:[]})});
 await p.goto(OLD);await p.waitForTimeout(800);ok(p.url().startsWith(OLD),'old/data: 有数据没登录不该直接跳');
 ok(/drink\.caerum\.top/.test(await p.textContent('#moveBar')),'old/data: 没显示搬家提示');
 await p.screenshot({path:'/tmp/acct-move.png'});
 await p.click('#moveBar button:has-text("Google")');await p.waitForURL(NEW+'**',{timeout:10000}).catch(()=>{});await p.waitForTimeout(2000);
 ok(p.url().startsWith(NEW)&&!p.url().includes('handoff'),`old/login: 没带登录状态跳到新网址 ${p.url()}`);
 await cab(p);ok(/yip@example.com/.test(await p.textContent('#homeCard')),`old/login: 新网址没登录 ${log.join(',')}`);
 const s=await st(p);ok(s.home&&s.home.id==='h-cloud',`old/login: 新网址没拿到家庭 ${JSON.stringify(s.home)}`);ok(!errs.length,`old/login: 报错 ${errs}`);
 await ctx.close()}
await b.close();
if(fails.length){console.log('FAIL\n'+fails.join('\n'));process.exit(1)}console.log('PASS 账号登录全部通过');
})();
