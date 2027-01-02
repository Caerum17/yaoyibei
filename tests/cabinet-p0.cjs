const fs=require('fs'),vm=require('vm'),assert=require('assert'),noop=()=>{}
function test(file,vintage){
const nodes={},el=()=>({style:{setProperty:noop,removeProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>true},dataset:{},addEventListener:noop,after:noop,prepend:noop,append:noop,appendChild:noop,setAttribute:noop,removeAttribute:noop,querySelector:el,querySelectorAll:()=>[],parentElement:{},click:noop,innerHTML:'',textContent:'',scrollIntoView:noop,replaceWith:noop,replaceChildren:noop})
let q=k=>nodes[k]??=el(),store={getItem:k=>k==='yaoyibei_theme'?'classic':k.endsWith('_mig')?'1':null,setItem:noop,removeItem:noop}
const ctx={Image:function(){},console,document:{querySelector:q,querySelectorAll:()=>[],head:el(),body:el(),documentElement:el(),createElement:()=>{let e=el();Object.defineProperty(e,"id",{set(id){nodes["#"+id]=e}});return e},addEventListener:noop,getElementById:k=>q('#'+k)},window:null,localStorage:store,sessionStorage:store,location:new URL('file:///test'),URL,URLSearchParams,setTimeout:noop,clearTimeout,addEventListener:noop,navigator:{},scrollTo:noop,matchMedia:()=>({matches:false}),fetch:async()=>{throw Error('offline')}}
ctx.window=ctx;vm.createContext(ctx)
for(let m of fs.readFileSync(file,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)){
let s=m[1];if(s.includes('const THEMES='))vm.runInContext(s,ctx)
if(!s.includes('const DATA ='))continue
s=s.split('applyStatic();renderAll();loadTheme();')[0]
vm.runInContext(s+'\nwindow.recipes=R;window.shown=()=>last;window.route=[];showArt=(r)=>{route.push(r.id);return true};applyStatic();renderAll();'+(vintage?'THEME="vintage_press";':'loadTheme();'),ctx)
}
if(vintage){
 vm.runInContext(fs.readFileSync('themes/vintage_press/theme.js','utf8'),ctx)
 ctx.THEME_START("themes/vintage_press/")
 const open=ctx.showRecipe
 ctx.showRecipe=id=>{ctx.route.push(id);open(id)}
 ctx.shown=()=>ctx.route.at(-1)??null
}
const run=x=>vm.runInContext(x,ctx),stock=run("S"),ready=()=>run("barMatches(null).ready.map(r=>r.id)"),gains=()=>run('barGains')
for(const lang of ['zh','en','th']){
 ctx.setLang(lang)
 ctx.bookScope(false)
 assert(q('#bookTabs').innerHTML.includes('bookScope(true)'))
 assert.equal((q('#recList').innerHTML.match(/class="saveDrink"/g)||[]).length,ctx.recipes.length)
 ctx.bookScope(true)
 assert(q('#recList').innerHTML.includes('bookEmpty'))
 ctx.toggleFav('gin_tonic')
 assert(q('#recList').innerHTML.includes("showRecipe('gin_tonic')"))
 assert(!q('#recList').innerHTML.includes('undefined'))
 ctx.bookFilter('one')
 const oldStore=ctx.sessionStorage,oldContains=q('#t-cab').classList.contains
 let state=null
 ctx.sessionStorage={setItem:(k,v)=>state=v,getItem:()=>state,removeItem:()=>state=null}
 q('#t-cab').classList.contains=()=>false
 ctx.rememberCabinet();ctx.bookScope(false);ctx.resumeCabinet()
 assert(run("savedOnly&&filt==='one'"))
 ctx.sessionStorage=oldStore;q('#t-cab').classList.contains=oldContains
 ctx.bookFilter('all');ctx.toggleFav('gin_tonic')
 assert(run('savedOnly')&&q('#recList').innerHTML.includes('bookEmpty'))
 ctx.bookScope(false)

 run("openBarAccount()")
 const guest=run('accountBody()')
 assert(guest.includes('googleLogin()')&&guest.includes('id="skins"'))
 assert(!/createHome|joinHome|homeJoinCode|copyCode|leaveHome/.test(guest))
 run('sbUser={email:"preview@example.org"}; S.home={id:"test",code:"SECRET"};memberCount=1;setSync("syncFail")')
 assert.equal(q('#barAccount').dataset.status,'syncFail')
 const personal=run('accountBody()')
 assert(personal.includes('logout()')&&!personal.includes('leaveHome()')&&!personal.includes('SECRET'))
 run('memberCount=2;setSync("synced")')
 assert(run('accountBody()').includes('leaveHome()'))
 assert(!run('accountBody()').includes('SECRET'))
 run('memberCount=0;sbUser=null')
 assert(run('accountBody()').includes('leaveHome()'))
 run('delete S.home;setSync("");closeSheet()')
}
ctx.setLang('zh')
const catalog=JSON.parse(fs.readFileSync('products/index.json','utf8'))
run('PRODUCTS='+JSON.stringify(catalog))
const untouched=JSON.stringify(stock)
for(const lang of ['zh','en','th']){
 ctx.setLang(lang);ctx.renderShelf()
 assert(q('#barPanel').innerHTML.includes('starterBar()'))
 const plans=ctx.firstBottles()
 assert(plans.length>0)
 assert.equal(q('#shelf').innerHTML.includes('ink-glass'),vintage)
 assert.equal(q('#shelf').innerHTML.includes('ink-add'),vintage&&lang==='zh')
 assert(q('#cabCount').disabled)
 ctx.starterBar()
 assert.equal(q('#sheet').innerHTML.includes('ink-first'),vintage&&lang==='zh')
 assert.equal(q('#sheet').innerHTML.includes('starterText'),vintage)
 for(const {base,extra,list} of plans){
   assert(extra.length<=2)
   ctx.starterPlan(base)
   assert(q('#sheet').innerHTML.includes(vintage?'themes/vintage_press/press/':'art/posters/'))
   assert(!q('#sheet').innerHTML.includes('undefined'))
   const old=stock.mixers
   stock.bottles.push({type:base,left:700,size:700})
   stock.mixers=[...old,...extra]
   assert.deepStrictEqual(Array.from(ready()),Array.from(list,r=>r.id))
   stock.mixers=old;stock.bottles.pop()
 }
 assert(ctx.guideBody('tonic').includes('Big C'))
 assert(ctx.guideBody('orange_juice').includes('Lotus'))
 assert(ctx.guideBody('gin').includes('7-Eleven'))
 assert(!ctx.guideBody('gin').includes('undefined'))
}
assert.equal(JSON.stringify(stock),untouched)
ctx.setLang('zh')
ctx.addExample('th-gordons')
assert(q('#fBrand').value.includes('Gordon'))
assert.equal(stock.bottles.length,0)
ctx.ownMaterial('gin')
assert.equal(q('#fType').value,'gin')
assert.equal(stock.bottles.length,0)
ctx.closeSheet()
function bottle(type,ml,i=-1){
 q('#fType').value=type;q('#fBrand').value='test';q('#fSize').value='700';q('#fLeft').value=String(ml);ctx.saveBottle(i)
}
ctx.editBottle(-1)
assert(q('#sheet').innerHTML.includes('quickFill(1)'))
ctx.setSize(700)
for(const [mode,left] of [[1,70],[2,0],[0,700]]){
 ctx.quickFill(mode)
 assert.equal(+q('#fLeft').value,left)
 assert(q('#fillHint').textContent.includes(left+' / 700 ml'))
}
assert.equal(ready().length,0);ctx.barDraw();assert.equal(ctx.shown(),null)
if(vintage)ctx.VP.mixer('tonic');else ctx.toggleMix('tonic');bottle('gin',20)
assert(!ready().includes('gin_tonic'))
ctx.openNear();assert(q('#sheet').innerHTML.includes('ingredientDeal'))
ctx.ownMaterial('tonic');assert.equal(stock.mixers.filter(k=>k==='tonic').length,1)
ctx.ownMaterial('cola');ctx.ownMaterial('cola')
assert.equal(stock.mixers.filter(k=>k==='cola').length,1)
ctx.toggleMix('cola')
assert(run("barMatches('gin').groups.some(([k,l])=>k==='gin'&&l.some(r=>r.id==='gin_tonic'))"))
bottle('gin',25);assert(gains().includes('gin_tonic'));assert(q('#toast').textContent.includes(String(gains().length)))
ctx.barList(true);assert(q('#sheet').innerHTML.includes('gin_tonic'))
bottle('gin',700);bottle('gin',700);assert(!gains().length)
bottle('scotch',700);if(vintage)ctx.VP.mixer('soda');else ctx.toggleMix('soda');assert(gains().includes('highball'));assert(q('#toast').textContent.includes(String(gains().length)))
ctx.toggleMix('soda');assert(!ready().includes('highball'))
ctx.toggleMix('soda');ctx.selectBarType(0);assert.equal(run("barType"),'gin')
for(const lang of ['zh','en','th']){
 ctx.setLang(lang)
 const detail=q('#barPanel').innerHTML
 assert(detail.includes('selectedRoll'))
 {
  assert(!detail.includes('bottleDetails')&&detail.includes('barList()'))
  assert(q('#shelf').innerHTML.includes('editBottle(0)'))
 }
 assert(!detail.includes('undefined'))
}
ctx.setLang('zh')
stock.shakeNear=true
for(let i=0;i<10;i++){ctx.barDraw();assert(ready().includes(ctx.shown()));assert(run("barMatches('gin').ready.some(r=>r.id===shown())"))}
ctx.selectBarType(0);assert.equal(run("barType"),null)
for(let lang of ['zh','en','th']){ctx.setLang(lang);ctx.openNear(true);assert(!q('#barPanel').innerHTML.includes('undefined'));assert(!q('#sheet').innerHTML.includes('undefined'))}
ctx.selectBarType(4);ctx.delBottle(4);assert.equal(run("barType"),null)
for(let i=0;i<4;i++)bottle('gin',0,i)
assert(!ready().includes('gin_tonic'));bottle('gin',45,0);assert(gains().includes('gin_tonic'))
ctx.makeIt('gin_tonic');assert(!ready().includes('gin_tonic'))
run('S.bottles=Object.keys(I).filter(isTracked).map(type=>({type,left:750,size:750}));S.mixers=Object.keys(I).filter(k=>!isTracked(k));renderAll()')
assert.equal(ready().length,100)
for(const r of ctx.recipes){
 for(const ing of r.ingredients.filter(g=>!g.optional)){
 const k=ing.item;let mixer=stock.mixers.includes(k),b=stock.bottles.find(x=>x.type===k)
 if(mixer)stock.mixers=stock.mixers.filter(x=>x!==k);else b.left=ing.ml-1
 const result=run("barMatches(null)")
 assert(!result.ready.includes(r));assert(result.groups.some(([key,list])=>key===k&&list.includes(r)))
 if(mixer)stock.mixers.push(k);else b.left=750
 }}
{
 const shelf=q('#shelf');shelf.clientWidth=390;shelf.scrollTo=({left})=>shelf.scrollLeft=left
 const all=stock.bottles.slice()
 if(vintage){
  assert.equal(run("Object.keys(pressSheets).length"),18)
  for(const [type,frame] of Object.entries(run('pressSheets'))){
   const [x,y,w,h,sheet,W,H]=frame
   assert(x>=0&&y>=0&&x+w<=W&&y+h<=H)
   assert(fs.existsSync('themes/vintage_press/art/'+sheet+'.webp'))
   assert(ctx.pressArt(type).includes('url(themes/vintage_press/art/'+sheet+'.webp)'))
  }
  for(const lang of ['zh','en','th']){
   ctx.setLang(lang);ctx.renderShelf()
   assert(shelf.innerHTML.includes('url(themes/vintage_press/art/print3.webp)'))
   assert(!shelf.innerHTML.includes('--decanters'))
   assert(!q('#typeRail').innerHTML.includes('undefined'))
   ctx.allBarTypes();assert(q('#sheet').innerHTML.includes('selectBarType'))
  }
  stock.bottles=[{...all[0],photo:"data:image/png;base64,AAAA"}]
  ctx.renderShelf();assert(shelf.innerHTML.includes('userBottle'))
  stock.bottles=all
 }
 for(const n of [0,1,2,3,4,12,13,18]){
  stock.bottles=all.slice(0,n);ctx.renderShelf()
  assert.equal(ctx.shelfSlots().length,n)
  assert.equal(q("#pager").hidden,n<=3)
  assert.equal((shelf.innerHTML.match(/class="pickGlass"/g)||[]).length,n)
  if(!n)assert(shelf.innerHTML.includes("editBottle(-1)"))
 }
 stock.bottles=all.slice(0,12);ctx.renderShelf()
 // Same gestures on touch and desktop. Simulate the scroll event before release.
 shelf.setPointerCapture=id=>assert.equal(id,7)
 let clickGuard
 delete shelf.dataset.dragBound
 shelf.addEventListener=(event,fn)=>{if(event==='click')clickGuard=fn}
 ctx.renderShelf()
 const point=(x,y,t)=>({type:'pointerup',button:0,pointerId:7,clientX:x,clientY:y,timeStamp:t,target:{closest:()=>({dataset:{slot:'0'}})}})
 function drag(dx,dy,dt,end){
   shelf.onpointerdown(point(315,100,0))
   shelf.onpointermove(point(315+dx,100+dy,dt))
   shelf.onscroll()
   const moved=shelf.scrollLeft
   shelf.onpointerup(point(315+dx,100+dy,end))
   return moved
 }
 assert.equal(drag(-95,3,700,750),95)
 assert.equal(shelf.scrollLeft,130)
 let prevented=false
 clickGuard({detail:1,preventDefault:()=>prevented=true,stopImmediatePropagation:noop})
 assert(prevented)
 drag(-60,0,30,55);assert.equal(shelf.scrollLeft,520)
 drag(40,1,300,450);assert.equal(shelf.scrollLeft,520)
 drag(40,105,80,110);assert.equal(shelf.scrollLeft,520)
 drag(65,0,50,56);assert.equal(shelf.scrollLeft,260)
 drag(2,1,60,70);assert(!run('blockTap'))
 let hold
 ctx.setTimeout=(fn,ms)=>{if(ms===550)hold=fn}
 const edit=ctx.editBottle
 let edited=-1
 ctx.editBottle=i=>edited=i
 shelf.onpointerdown(point(80,80,0));hold()
 assert.equal(edited,0);assert(run('blockTap'))
 ctx.editBottle=edit;ctx.setTimeout=noop
 ctx.scrollLayer(-1)
 ctx.browseBottles();assert(q('#sheet').innerHTML.includes('locateBottle(11)'))
 if(vintage){
   assert(!q('#cabCount').disabled)
   assert.equal((ctx.bottleRows().match(/class="stockRow"/g)||[]).length,12)
   stock.bottles[5].brand='<brandXYZ>'
   const filtered=ctx.bottleRows('xyz')
   assert(filtered.includes('locateBottle(5)')&&filtered.includes('&lt;brandXYZ&gt;')&&!filtered.includes('<brandXYZ>'))
   assert(!ctx.bottleRows('no-match-4321').includes('locateBottle('))
   stock.bottles[5].brand=''
 }
 ctx.locateBottle(5);assert.equal(shelf.scrollLeft,520)
 ctx.selectBarType(5);ctx.selectBarType(5);assert.equal(shelf.scrollLeft,520)
 const oldSession=ctx.sessionStorage
 let memo=null
 ctx.sessionStorage={getItem:()=>memo,setItem:(key,value)=>memo=value,removeItem:()=>memo=null}
 ctx.rememberCabinet();run('shelfIndex=0');ctx.resumeCabinet()
 assert.equal(shelf.scrollLeft,520);assert.equal(memo,null)
 ctx.selectBarType(5);ctx.rememberCabinet();run('barType=null');ctx.resumeCabinet()
 assert.equal(run('barType'),stock.bottles[5].type);ctx.selectBarType(5)
 ctx.sessionStorage=oldSession
 ctx.locateBottle(11);assert.equal(shelf.scrollLeft,1170);assert.equal(run("barType"),null)
 assert.equal(q('#layerNo').textContent.trim(),'10–12 / 12')
 stock.bottles.splice(9);ctx.renderShelf();assert.equal(shelf.scrollLeft,780)
 stock.bottles.push({...stock.bottles[0]})
 ctx.selectBarType(9);assert.equal(ctx.shelfSlots().join(','),'0,9')
 assert.equal(shelf.scrollLeft,0)
 assert(q("#layerNext").hidden && q("#layerNo").hidden && !q("#pager").hidden)
 ctx.selectBarType(-1);assert.equal(ctx.shelfSlots().length,10)
 ctx.editMixers();assert(q('#cellarMix').innerHTML.includes('toggleMix'))
 if(vintage){
   const ids=Array.from(q('#cellarMix').innerHTML.matchAll(/toggleMix\('([a-z_]+)'\)/g),m=>m[1])
   assert.equal(new Set(ids).size,ids.length)
   assert.equal(ids.sort().join(','),run("Object.keys(I).filter(k=>!isTracked(k)&&!ALWAYS.includes(k)).sort().join(',')"))
 }
}
console.log('Cabinet tests passed',vintage?'Vintage Press':'Classic')
}
for(const vintage of [false,true]) test('index.html',vintage)

for(const path of ['index.html','lab/cabinet/index.html','lab/vintage/index.html']){
 const source=require('fs').readFileSync(path,'utf8').split('<section class="tab" id="t-cab">')[1].split('</section>')[0]
 const order=['typeRail','shelf','pager','barPanel','cellarMixPreview'].map(id=>source.indexOf('id="'+id+'"'))
 if(!order.every((x,i)=>x>=0&&(!i||x>order[i-1])))throw Error('Cabinet order: '+path)
}

const landing=require('fs').readFileSync('index.html','utf8')
if(!landing.includes(`<a href="tonight/">'+w[6]+'</a>`)||!landing.includes('clamp(18px,5.15cqw,24px)'))throw Error('Classic game entry')
