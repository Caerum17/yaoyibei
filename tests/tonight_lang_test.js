// 首次打开的语言测试：node tests/tonight_lang_test.js [baseURL]   （先在仓库根目录 python3 -m http.server 8765）
const {chromium}=require('playwright');
const BASE=process.argv[2]||'http://localhost:8765/';
const fails=[];const ok=(c,m)=>{if(!c)fails.push(m)};
(async()=>{const b=await chromium.launch();
const open=async(o={})=>{const c=await b.newContext({viewport:{width:390,height:844},...o});return [c,await c.newPage()]};
// 首次打开跟随手机语言（主页和游戏）；手动选过的优先；没选过时换手机语言会跟着变
for(const [locale,site,prefs,home,game] of [['th-TH',,,'th','th,zh,en'],['zh-TW',,,'zh','zh,th,en'],['en-GB',,,'en','en,zh,th'],['ja-JP',,,'en','en,zh,th'],
 ['en-US','th',,'th','th,zh,en'],['th-TH',,{langs:['zh','th','en'],mode:'ice'},'th','th,zh,en'],['th-TH',,{langs:['zh','th','en'],picked:true},'th','zh,th,en'],['th-TH',,{langs:['en','zh']},'th','en,zh']]){
 const [c,p]=await open({locale});const tag='语言 '+[locale,site,JSON.stringify(prefs)];await p.addInitScript(([s,x])=>{if(sessionStorage.x)return;sessionStorage.x=1;if(s)localStorage.setItem('yaoyibei_lang',s);if(x)localStorage.setItem('nht-prefs-v02',JSON.stringify(x))},[site,prefs]);
 await p.goto(BASE);let v=await p.evaluate(()=>document.documentElement.lang.slice(0,2));ok(v===home,tag+' 主页 '+v);
 await p.goto(BASE+'tonight/');v=await p.evaluate(()=>S.langs.join());ok(v===game,tag+' 游戏 '+v);
 await p.click('#plus');ok(await p.evaluate(()=>!!JSON.parse(localStorage['nht-prefs-v02']).langs===langPicked),tag+' 没选语言却存了');
 await p.reload();v=await p.evaluate(()=>S.langs.join());ok(v===game,tag+' 刷新后 '+v);await c.close()}
await b.close();console.log(fails.length?'FAIL\n'+fails.join('\n'):'PASS 首次打开的语言全部通过');process.exit(fails.length?1:0)})().catch(e=>{console.error(e);process.exit(1)});
