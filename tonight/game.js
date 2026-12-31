'use strict';
const $=id=>document.getElementById(id), stage=$('stage');
const T=(zh,th,en)=>({zh,th,en}), langs=['zh','th','en'];
const MODES=[{id:'ice',name:T('破冰','ปาร์ตี้','ICE')},{id:'flirt',name:T('暧昧 18+','จีบกัน 18+','FLIRT 18+')},{id:'adult',name:T('成人 18+','ผู้ใหญ่ 18+','AFTER DARK')}];
const GAMES=[
{id:'pressure',title:T('气泡危机','แรงดันลุ้นระเบิด','Pressure')},
{id:'balance',title:T('危险平衡','ทรงตัวให้รอด','Balance')},
{id:'timing',title:T('精准停针','หยุดเข็มให้ตรง','Stop the needle')},
{id:'duel',title:T('反应对决','ดวลความไว','Reaction duel')},
{id:'wheel',title:T('命运转盘','วงล้อเสี่ยงดวง','Wheel of fate')}
];
const S={langs:langs.slice(),mode:'ice',game:'pressure',round:1,screen:'game',view:'home',data:null,card:null,resultLabel:null,decks:createDecks(),busy:false,wheelAngle:0,wheelMode:'card',seats:6,selected:-1};
let epoch=0,frameId=0,timers=new Set(),cleanups=[];
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const rint=n=>Math.floor(Math.random()*n);
const rand=(a,b)=>a+Math.random()*(b-a);
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const flag=(obj)=>S.langs.map((l,i)=>'<span class="'+(i?'alt':'head')+'" lang="'+l+'">'+escape(obj[l])+'</span>').join('');
const msg=(obj)=>S.langs.map((l,i)=>'<div class="'+(i?'translation':'primary')+'" lang="'+l+'">'+escape(obj[l])+'</div>').join('');
const phrase=obj=>S.langs.map(l=>obj[l]).join(' · ');
const setMsg=obj=>{const e=$('message');if(e)e.innerHTML=msg(obj)};
const setButton=(id,obj)=>{const e=$(id);if(e)e.innerHTML=flag(obj)};
function vibrate(pattern){try{navigator.vibrate?.(pattern)}catch{}}
function later(fn,ms){const e=epoch;const id=setTimeout(()=>{timers.delete(id);if(e===epoch)fn()},ms);timers.add(id);return id}
function clearCycle(){epoch++;cancelAnimationFrame(frameId);frameId=0;timers.forEach(clearTimeout);timers.clear();cleanups.forEach(fn=>fn());cleanups=[]}
function animate(fn){const e=epoch;const loop=now=>{if(e!==epoch)return;if(fn(now)!==false&&e===epoch)frameId=requestAnimationFrame(loop)};cancelAnimationFrame(frameId);frameId=requestAnimationFrame(loop)}
function on(el,event,fn,options){el.addEventListener(event,fn,options);cleanups.push(()=>el.removeEventListener(event,fn,options))}
function listenClick(id,fn){on($(id),'click',fn)}
/* 没在游戏里选过语言时：先用摇一杯里手动选过的，再看手机语言，都不是中、泰、英就用英文。三种语言仍全开，只换主语言。
   langPicked：只有玩家自己动过语言才存 langs，否则换了手机语言会跟不上。 */
let langPicked=false;
function autoLang(){let l=null;try{l=localStorage.getItem('yaoyibei_lang')}catch{}if(langs.includes(l))return l;l=(navigator.language||'').slice(0,2).toLowerCase();return langs.includes(l)?l:'en'}
function savePrefs(){try{localStorage.setItem('nht-prefs-v02',JSON.stringify({...(langPicked?{langs:S.langs,picked:true}:{}),mode:S.mode,players:S.seats}))}catch{}}
/* S.langs 的顺序就是显示顺序：第一位是主语言（大字），其余是小字翻译。存的时候按这个顺序存，读回来也不重排。 */
function cleanLangs(list){const out=[];for(const l of Array.isArray(list)?list:[])if(langs.includes(l)&&!out.includes(l))out.push(l);return out}
function restorePrefs(){setMainLang(autoLang());try{const p=JSON.parse(localStorage.getItem('nht-prefs-v02'));const saved=cleanLangs(p?.langs);/* 旧版本没选过语言也会存下默认的 zh,th,en，没有 picked 标记就当没选过 */if(saved.length&&(p.picked||saved.join()!==langs.join())){S.langs=saved;langPicked=true}if(MODES.some(m=>m.id===p?.mode))S.mode=p.mode;if(Number.isInteger(p?.players)&&p.players>=2&&p.players<=12)S.seats=p.players}catch{}}
const ROUGH=' style="filter:url(#rough)"';
function head(title,number=null){return '<div class="stage-top"><h2 class="stage-name torn pink"><span lang="'+S.langs[0]+'"'+ROUGH+'>'+escape(title[S.langs[0]])+'</span>'+S.langs.slice(1).map(l=>'<small lang="'+l+'">'+escape(title[l])+'</small>').join('')+'</h2>'+(number!==null?'<div class="round">'+number+'<small>ROUND</small></div>':'')+'</div>'}
function button(obj,{id='action',extra='',secondary=false}={}){return '<button type="button" class="torn '+(secondary?'secondary paper':'action pink')+(extra?' '+extra:'')+'" id="'+id+'">'+flag(obj)+'</button>'}
function instructions(obj){return '<div id="message" class="instructions" role="status" aria-live="polite">'+msg(obj)+'</div>'}
const NEXT=T('下一位','คนต่อไป','Next player'), LOSS=T('挑战时间','ถึงเวลาท้าทาย','Challenge time'), HOLD=T('按住','กดค้าง','Hold'), STOP=T('停！','หยุด!','STOP!');
const DRINK_NOTE=T('喝酒或软饮都行。在泰国，满 20 岁才能喝酒。','เหล้าหรือน้ำอัดลมก็ได้ ในไทยต้องอายุ 20 ปีขึ้นไปถึงดื่มเหล้าได้','Alcohol or a soft drink, both count. In Thailand you must be 20 to drink alcohol.');
const PICK_TITLE=T('玩哪个？','เล่นอะไรดี?','Pick one');
const ARROW='<svg class="arrow" viewBox="0 0 40 40" aria-hidden="true"><path d="M6 35L33 8M14 7l20 0l-1 20"/></svg>';
const SCRIBBLE='<svg class="scribble" viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true"><path d="M4 30C80 14 190 6 296 6M110 36C160 24 210 18 268 17"/></svg>';
const ICE_HELP=T('输了小游戏或转到转盘的人抽卡，卡上的「你」和「自己」就是抽卡的人，照着做就行，酒或软饮都算。不方便做就换一张。改人数会重新配牌。已经喝多的人不抽，也不能被选。','คนแพ้มินิเกมหรือคนหมุนวงล้อเป็นคนจั่วการ์ด “คุณ” ในการ์ดคือคนที่จั่ว ทำตามการ์ดได้เลย เหล้าหรือน้ำอัดลมก็ได้ ถ้าไม่สะดวกทำก็เปลี่ยนการ์ด เปลี่ยนจำนวนคนแล้วระบบจะจัดการ์ดใหม่ ใครเมามากแล้วไม่ต้องเล่นและห้ามเลือกเขา','Lose a game or spin the wheel and you draw a card. “You” is whoever drew it. Just do what it says; alcohol or a soft drink both count. Can’t do it? Swap the card. Changing the number of players deals a new deck. Anyone who has had too much doesn’t draw and can’t be picked.');
function renderPlayers(){
  const label=T('人数','จำนวนคน','Players');
  $('playersLabel').innerHTML=flag(label);
  document.querySelectorAll('.players-count').forEach(e=>e.textContent=S.seats);
  document.querySelectorAll('[data-step]').forEach(b=>b.disabled=S.busy||(+b.dataset.step<0?S.seats<=2:S.seats>=12));
}
function changePlayers(by){
  const n=clamp(S.seats+by,2,12);if(S.busy||n===S.seats)return;
  S.seats=n;savePrefs();renderPlayers();
  if(S.view==='game'&&S.screen==='game'&&S.game==='wheel'&&S.wheelMode==='pick')renderStage();
}
/* 语言栏：三个按钮各管开关（至少留一种）；地球按钮打开「主语言」小菜单，选中的语言排到第一位、用大字。
   主语言按钮是粉色贴纸，其他开着的语言是粉色下划线。新打开的语言排到最后，当小字翻译。 */
const LANG_SHORT={zh:'中文',th:'ไทย',en:'EN'},LANG_FULL={zh:'中文',th:'ไทย',en:'English'};
const MAIN_TITLE=T('主语言（大字）','ภาษาหลัก (ตัวใหญ่)','Main language (big text)'),MAIN_NOTE=T('其他语言用小字翻译','ภาษาอื่นเป็นคำแปลตัวเล็ก','Others show as small translations');
let langMenu=false;
function renderLangs(){
  const main=S.langs[0];
  $('languages').innerHTML='<button type="button" id="mainLang" class="main-lang" aria-haspopup="true" aria-expanded="'+langMenu+'" aria-controls="langMenu" aria-label="'+escape(langs.map(l=>MAIN_TITLE[l]).join(' · ')+': '+LANG_FULL[main])+'"><svg class="globe" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c-6 6-6 13 0 19c6-6 6-13 0-19M4.5 7h15M4.5 17h15"/></svg><svg class="caret" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4l4-4"/></svg></button>'
    +langs.map(l=>{const on=S.langs.includes(l);return '<button type="button" data-lang="'+l+'" lang="'+l+'" aria-pressed="'+on+'" class="'+(l===main?'active main':on?'active':'')+'">'+LANG_SHORT[l]+'</button>'}).join('')
    +'<div class="lang-menu torn paper" id="langMenu" role="group" aria-label="'+escape(langs.map(l=>MAIN_TITLE[l]).join(' · '))+'"'+(langMenu?'':' hidden')+'>'
    +'<div class="lang-menu-title">'+langs.map(l=>'<span lang="'+l+'">'+escape(MAIN_TITLE[l])+'</span>').join('')+'</div>'
    +'<div class="lang-menu-options">'+langs.map(l=>'<button type="button" data-main="'+l+'" lang="'+l+'" aria-pressed="'+(l===main)+'" class="torn '+(l===main?'pink':'ink')+'">'+LANG_FULL[l]+'</button>').join('')+'</div>'
    +'<div class="lang-menu-note">'+langs.map(l=>'<span lang="'+l+'">'+escape(MAIN_NOTE[l])+'</span>').join('')+'</div></div>';
}
function setMainLang(l){if(!langs.includes(l))return;S.langs=[l,...S.langs.filter(x=>x!==l)]}
function toggleLang(l){if(S.langs.includes(l)){if(S.langs.length===1)return false;S.langs=S.langs.filter(x=>x!==l)}else S.langs=[...S.langs,l];return true}
function openLangMenu(open,focus=true){if(langMenu===open)return;langMenu=open;renderLangs();if(!focus)return;if(open)document.querySelector('#langMenu [aria-pressed=true]')?.focus();else $('mainLang')?.focus()}
function renderNav(){
  document.body.dataset.view=S.view;
  renderLangs();
  $('modes').innerHTML=MODES.map(m=>'<button type="button" data-mode="'+m.id+'" aria-pressed="'+(S.mode===m.id)+'" class="mode torn '+(S.mode===m.id?'pink active':'paper')+'">'+flag(m.name)+'</button>').join('');
  $('start').innerHTML='<span class="start-text">'+flag(T('开始游戏','เริ่มเกม','Start'))+'</span>'+ARROW;
  $('pickTitle').innerHTML='<span lang="'+S.langs[0]+'"'+ROUGH+'>'+escape(PICK_TITLE[S.langs[0]])+'</span>'+S.langs.slice(1).map(l=>'<small lang="'+l+'">'+escape(PICK_TITLE[l])+'</small>').join('')+SCRIBBLE;
  $('tools').innerHTML=GAMES.map(g=>'<button type="button" data-game="'+g.id+'" class="tool"><span class="pic pic-'+g.id+'" aria-hidden="true"><i></i></span><span class="tool-name">'+flag(g.title)+'</span>'+ARROW+'</button>').join('');
  $('back').setAttribute('aria-label',phrase(T('返回','กลับ','Back')));
  renderPlayers();
  $('help').textContent=phrase(T('玩法','วิธีเล่น','Rules'));
  const help=S.mode==='ice'?ICE_HELP:T('输了小游戏或转到转盘的人抽卡，卡上的「你」就是抽卡的人。不想做，就喝一口，这张卡就过了，别人不能再追加。「选一个人」就是用手指对方：对方点头才做；摇头，你喝一口，对方不用喝。暧昧场和成人场仅限 18 岁以上，不拍照、不录像；已经喝多的人不抽，也不能被选。','คนแพ้มินิเกมหรือคนหมุนวงล้อเป็นคนจั่วการ์ด “คุณ” ในการ์ดคือคนที่จั่ว ไม่อยากทำก็ดื่ม 1 อึกแทน แล้วผ่านเลย ห้ามใครสั่งเพิ่ม “เลือกหนึ่งคน” คือชี้ไปที่เขา เขาพยักหน้าค่อยทำ ถ้าส่ายหน้า คุณดื่ม 1 อึก เขาไม่ต้องดื่ม โหมดจีบกันและโหมดผู้ใหญ่สำหรับอายุ 18 ปีขึ้นไป ห้ามถ่ายรูปหรือวิดีโอ ใครเมามากแล้วไม่ต้องเล่นและห้ามเลือกเขา','Lose a game or spin the wheel and you draw a card. “You” is whoever drew it. Don’t want to do it? Take one sip and the card is over; nobody can add more. “Pick someone” means point at them: they nod, you do it. They shake their head, you take a sip and they don’t. Flirt and After Dark are 18+ only, with no photos or video. Anyone who has had too much doesn’t draw and can’t be picked.');
  $('helpPanel').innerHTML=S.langs.map(l=>'<p lang="'+l+'">'+escape(help[l])+'</p>').join('');
  $('drinkNote').innerHTML=S.langs.map(l=>'<span lang="'+l+'">'+escape(DRINK_NOTE[l])+'</span>').join('');
  document.documentElement.lang=S.langs[0]==='zh'?'zh-Hans':S.langs[0];
}
function newData(game=S.game){
 if(game==='pressure')return {value:8,limit:rand(58,94),held:false,start:0,last:0,passed:false};
 if(game==='balance')return {x:0,v:0,tilt:0,phase:rand(0,6),held:false,elapsed:0,out:0,last:0,success:false,started:false};
 if(game==='timing')return {x:0,target:rand(.24,.76),width:clamp(.28-(S.round-1)*.019,.10,.28),active:false,success:false,start:0};
 if(game==='duel')return {held:[false,false],phase:'idle',first:-1,time:0,ends:false,ids:new Map(),greenAt:0,waitToken:0,finishToken:0};
 return {};
}
function renderStage(){clearCycle();if(S.busy){S.busy=false;renderPlayers()}stage.className='stage g-'+S.game;stage.innerHTML='';document.body.dataset.tone='';if(S.view!=='game')return;if(S.screen==='result')renderResult();else ({pressure:pressure,balance:balance,timing:timing,duel:duel,wheel:wheel}[S.game])()}
/* 三个画面：home 首页 → pick 选游戏 → game 游戏和揭晓。手机的返回手势和左上角箭头走同一条路。 */
const VIEWS=['home','pick','game'];
// One random id per game selection. Never send the bar visitor id or card text.
try{if(location.hash==='#internal')localStorage.setItem('caerum-internal','1');if(location.hash==='#count-me')localStorage.removeItem('caerum-internal')}catch{}
let visitId='',visibleSince=0,elapsed=0;
function pauseClock(){if(visibleSince){elapsed+=performance.now()-visibleSince;visibleSince=0}}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)pauseClock();else if(S.screen==='result')visibleSince=performance.now();
});
function metric(event){
 try{
  if(location.hostname!=='drink.caerum.top'||navigator.globalPrivacyControl||localStorage.getItem('caerum-internal')==='1')return;
  if(event==='start')visitId=crypto.randomUUID();
  if(!visitId)return;
  const p={event,sid:visitId,game:S.game,mode:S.mode,seats:S.seats,langs:langs.filter(l=>S.langs.includes(l)).join('-')};
  if(event==='show'){elapsed=0;visibleSince=document.hidden?0:performance.now()}
  if(event==='swap'||event==='next'){pauseClock();p.seconds=Math.min(300,Math.round(elapsed/1000))}
  if(S.card)p.card=S.card.id;
  const SB_URL="https://ctbzixfcdxqmldoalztd.supabase.co", SB_KEY="sb_publishable_RN-Yqptsj4oCA_lPs4LKsA_t1UjKIEy";
  fetch(SB_URL+'/rest/v1/rpc/party_event',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({p})}).catch(()=>{});
 }catch{}
}
function show(view){S.view=view;if(view==='game'){fresh(S.game);metric('start')}else{S.screen='game';S.card=null;renderNav();renderStage()}scrollTo(0,0)}
function go(view){try{history.pushState({nht:view},'')}catch{}show(view)}
function fresh(game=S.game,resetRound=true){S.game=game;S.screen='game';S.card=null;if(resetRound)S.round=1;S.data=newData(game);S.selected=-1;renderNav();renderStage()}
function refreshLanguage(){renderNav();if(S.view!=='game')return;if(S.screen==='result'){renderStage();return}if(S.game==='pressure'){S.data.held=false;renderStage();return}S.data=newData(S.game);renderStage()}
function showResult(reason){
  if(S.screen!=='game')return;
  S.resultLabel=reason;S.card=S.decks.draw(S.mode,S.seats);S.screen='result';renderStage();metric('round');metric('show');scrollTo(0,0);
}
function lose(reason,delay=650){setMsg(reason);vibrate([75,70,150]);stage.classList.add('shock');later(()=>showResult(reason),delay)}
function swapCard(){metric('swap');S.card=S.decks.draw(S.mode,S.seats);renderStage();metric('show');scrollTo(0,0)}
/* 揭晓分四类：个人=照片＋粉，指定=黑底粉箭头，全桌=整张粉，幸免=反白天使。破冰的方向从题意来，暧昧和成人看 scope。 */
const ICE_SELF=['i01','i02','i10','i21','i22'],ICE_TURN={i04:-1,i07:-1,i05:1,i08:1,i14:1};
function revealKind(card){
  if(card.type==='safe')return 'safe';
  if(card.table||card.scope==='all')return 'all';
  if(S.mode==='ice'?ICE_SELF.includes(card.id):card.scope==='solo')return 'self';
  return 'aim';
}
const AIM='<svg class="aim" viewBox="0 0 200 130" aria-hidden="true"><path'+ROUGH+' d="M6 50l108-4l-3-40l84 60l-80 60l-2-38l-103 5l9-21z"/></svg>';
const EVERYONE='<svg class="everyone" viewBox="0 0 320 150" aria-hidden="true"><g'+ROUGH+'>'+Array.from({length:9},(_,i)=>'<path transform="rotate('+(-80+i*20)+' 160 176)" d="M151 8h18l-1 52h15l-24 34l-22-34h15z"/>').join('')+'</g></svg>';
const ANGEL='<svg class="angel" viewBox="0 0 320 210" aria-hidden="true"><g'+ROUGH+'><ellipse class="halo" cx="160" cy="27" rx="50" ry="13"/><path class="wing" d="M106 122C84 70 46 48 8 52c10 9 15 15 18 24c-9-2-14-1-20 2c12 7 19 14 24 24c-7 0-12 2-17 6c14 4 23 9 30 18c-6 1-10 4-13 8c26 8 54 7 76-12z"/><path class="wing" d="M214 122c22-52 60-74 98-70c-10 9-15 15-18 24c9-2 14-1 20 2c-12 7-19 14-24 24c7 0 12 2 17 6c-14 4-23 9-30 18c6 1 10 4 13 8c-26 8-54 7-76-12z"/><circle class="face" cx="160" cy="118" r="60"/><path class="shade" d="M102 96l116-3l-2 14c-2 21-12 29-27 29c-16 0-23-10-26-25h-6c-3 16-10 26-26 26c-15 0-25-9-27-28z"/><path class="glint" d="M118 106l14-1l-9 19zM176 104l14-1l-9 19z"/><path class="grin" d="M126 148c22 15 48 13 70-8c-4 24-18 34-35 34c-15 0-28-8-35-26z"/><path class="tooth" d="M150 157l13 0l-1 9l-11 0z"/></g><g class="sparkles" fill="var(--paper)"><path d="M70 11q2 15 14 16-12 2-14 16-2-14-14-16 12-1 14-16"/><path d="M241 7q2 12 11 13-9 2-11 13-2-11-11-13 9-1 11-13"/><path d="M268 24q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9"/></g></svg>';
function renderResult(){
  const card=S.card,kind=revealKind(card),turn=S.mode==='ice'?(S.seats>2||!card.two?ICE_TURN[card.id]:0)||0:0;
  const size=Math.max(...S.langs.map((l,i)=>card[l].length*(l==='zh'?2.2:1)*(i?.62:1))),len=size<34?'s':size<62?'m':size<105?'l':'xl';
  const soloMark='<svg class="solo-mark" viewBox="0 0 200 160" aria-hidden="true"><g'+ROUGH+'><path d="M84 3l32 2-2 34 26-3-41 38-38-38 24 2z"/><circle cx="100" cy="102" r="21"/><path d="M47 154q4-28 53-28t53 28zM31 67l27 16-4 9-31-10zM169 67l-27 16 4 9 31-10zM23 108l31-6 2 9-30 11zM177 108l-31-6-2 9 30 11z"/></g></svg>';
  document.body.dataset.tone=kind;
  stage.innerHTML='<div class="card-frame"><div class="reveal k-'+kind+' len-'+len+'" data-cardid="'+escape(card.id)+'" data-mode="'+S.mode+'">'
    +'<div class="who torn pink">'+escape(phrase(S.resultLabel||LOSS))+'</div>'
    +'<div class="card-art">'+(kind==='self'?soloMark:kind==='aim'?'<div class="aim-box turn'+(turn<0?'-left':turn>0?'-right':'-pick')+'">'+AIM+'</div>':kind==='all'?EVERYONE:kind==='safe'?ANGEL+'<div class="lucky"'+ROUGH+'>LUCKY BASTARD!</div>':'')
    +'</div><div class="card-copy"><div class="reveal-text">'+msg(card)+'</div></div></div></div>'
    +'<div class="actions">'+button(T('换一张','เปลี่ยนการ์ด','Swap'),{id:'swap',secondary:true})+button(T('下一轮','รอบต่อไป','Next round'),{id:'next'})+'</div>';
  // 短句按标点断行，不把词拆开
  const main=stage.querySelector('.reveal-text .primary');
  if(main.lang==='zh'&&(len==='s'||len==='m'))main.innerHTML=card.zh.match(/[^，。！？：]+[，。！？：]?/g).map(s=>'<span class="seg">'+escape(s)+'</span>').join('');
  if(kind!=='safe')main.insertAdjacentHTML('beforeend',SCRIBBLE);
  const slot=stage.querySelector('.card-copy'),text=slot.firstElementChild;
  function fit(){
    if(!slot.isConnected||!slot.clientHeight)return;
    const max=Math.min(slot.clientWidth*.14,kind==='safe'?32:56);
    function measure(t){
      text.style.setProperty('--big',(13+(max-13)*t)+'px');
      text.style.setProperty('--small',(11+9*Math.min(1,t*1.45))+'px');
      return text.getBoundingClientRect().height<=slot.clientHeight-1 && text.scrollWidth<=slot.clientWidth+1;
    }
    if(!measure(1)){
    let low=0,high=1;
    for(let n=0;n<8;n++){const mid=(low+high)/2;if(measure(mid))low=mid;else high=mid}
    measure(low);
    }
    if(kind==='safe'){
      const art=stage.querySelector('.card-art'),label=art.querySelector('.lucky');
      const room=text.getBoundingClientRect().top-art.getBoundingClientRect().top-label.offsetHeight-16;
      const height=Math.min(art.clientWidth*.60,art.clientHeight*1.28,Math.max(0,room));
      art.style.setProperty('--angel-height',height+'px');
    }
  }
  fit();document.fonts.ready.then(fit);
  const observer=new ResizeObserver(fit);observer.observe(slot);cleanups.push(()=>observer.disconnect());
  listenClick('swap',swapCard);listenClick('next',()=>{metric('next');fresh(S.game)});
}
// Unified pointer/keyboard hold: stable element, pointer capture; no click-to-pump shortcuts.
function holdInput(el,start,move,end){
 let current=null,keyboard=false;
 on(el,'pointerdown',ev=>{if(current!==null||keyboard||ev.button>0)return;ev.preventDefault();current=ev.pointerId;try{el.setPointerCapture(ev.pointerId)}catch{};start(ev)});
 on(el,'pointermove',ev=>{if(ev.pointerId===current)move?.(ev)});
 const finish=ev=>{if(ev.pointerId!==current)return;current=null;end(ev,ev.type==='pointercancel'||ev.type==='lostpointercapture')};
 on(el,'pointerup',finish);on(el,'pointercancel',finish);on(el,'lostpointercapture',finish);
 on(el,'keydown',ev=>{if((ev.code==='Space'||ev.code==='Enter')&&!ev.repeat&&current===null){ev.preventDefault();keyboard=true;start(null)}else if(keyboard&&['ArrowLeft','ArrowRight'].includes(ev.code)){ev.preventDefault();move?.(ev)}});
 on(el,'keyup',ev=>{if(keyboard&&(ev.code==='Space'||ev.code==='Enter')){ev.preventDefault();keyboard=false;end(null,false)}});
 on(window,'blur',()=>{if(keyboard||current!==null){keyboard=false;current=null;end(null,true)}});
}
function pressure(){
 const d=S.data,holdMs=630;
 const START=T('长按加压，松手换人','กดค้างเพิ่มแรงดัน ปล่อยให้คนต่อไป','Hold to pump. Release to pass.');
 const ACTIVE=T('继续加压…','เพิ่มแรงดันต่อ…','Pressure rising…');
 const PASS=T('松手，交给下一位','ปล่อยแล้วส่งให้คนต่อไป','Release to pass');
 const BURST=T('爆了！','ระเบิดแล้ว!','BOOM!');
 stage.innerHTML='<div class="poster"><div class="fizz"'+ROUGH+'>FIZZ</div><div class="round">'+S.round+'<small>ROUND</small></div>'+ '<div id="tank" class="tank" aria-hidden="true"><div class="bottle dim"></div><div id="liquid" class="bottle lit"></div><div class="bubbles"></div><div class="bottle cap"></div><div class="splash">'+Array.from({length:14},(_,i)=>'<i style="--dx:'+Math.round(Math.cos(i*.449)*(70+i*13%60))+'px;--dy:'+Math.round(-30-Math.sin(i*.449/2)*(60+i*17%70))+'px;--s:'+(6+i*5%13)+'px"></i>').join('')+'</div></div>' + '<div class="meter"><div class="hold-meter"><b id="hold-bar"></b></div><b>'+escape(T("压力","แรงดัน","PRESSURE")[S.langs[0]])+'</b><strong id="pressure-value"></strong><svg viewBox="0 0 120 62"><path d="M6 59A54 54 0 0 1 114 59" stroke="currentColor" stroke-width="4" fill="none"/><path d="M96 22Q111 33 113 58L95 58Q94 45 84 34Z" fill="#b04a53"/>'+Array.from({length:11},(_,i)=>'<path d="M60 5v10" stroke="currentColor" stroke-width="2" transform="rotate('+(-90+i*18)+' 60 59)"/>').join('')+'<path id="needle" d="M55 59L60 7L65 59Z" fill="currentColor"/></svg></div><div id="flash"></div><button class="hold" id="action" aria-label="'+escape(phrase(HOLD))+'"><strong>HOLD</strong><span>'+escape(S.langs.filter(l=>l!=="en").map(l=>HOLD[l]).join(" · "))+'</span></button></div>'+instructions(d.passed?NEXT:START);
 let dead=false,passAnnounced=false;const action=$('action');

 const tank=$('tank'), field=tank.querySelector('.bubbles'), reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const motes=[],randFloat=Math.random;
 let strength=0,last=performance.now(),carry=0,flow=.08,raf=0;
 function spawn(seed=false){
   const el=document.createElement('i'),r=1.6+Math.pow(randFloat(),2)*6;
   const y=seed?.18+randFloat()*.41:.42+randFloat()*.21;
   const x=.15+randFloat()*.68;
   el.style.cssText='width:'+r+'px;height:'+r+'px;left:'+100*x+'%;top:'+100*y+'%;opacity:0';
   field.appendChild(el);
   motes.push({el,r,x,y,start:y,phase:randFloat()*6.28,speed:.6+randFloat()*.8,alpha:.38+randFloat()*.6,age:seed?1:0});
 }
 function drift(time){
   const dt=Math.min(.05,Math.max(0,(time-last)/1000));last=time;
   const p=d.value/100;
   flow+=((dead?1.3:p*.72+(d.held?.28:0))-flow)*(1-Math.exp(-dt*5));
   if(!dead&&!reduced.matches){
     carry+=dt*(4+flow*flow*63);
     while(carry>=1){if(motes.length<100)spawn();carry--}
   }
   const width=field.clientWidth,h=field.clientHeight;
   for(let k=motes.length-1;k>=0;k--){
     const b=motes[k];b.age+=dt;
     b.y-=dt*(.065+.024*b.r+.19*flow)*b.speed;
     if(b.y<.062){b.el.remove();motes.splice(k,1);continue}
     const neck=Math.min(1,Math.max(0,(b.y-.12)/.21));
     const x=.5+(b.x-.5)*(.25+.75*neck)+(.008+.018*neck)*Math.sin(b.age*5+b.phase);
     b.el.style.transform='translate3d('+((x-b.x)*width)+'px,'+((b.y-b.start)*h)+'px,0) scale('+(1+(b.start-b.y)*.8)+')';
     b.el.style.opacity=b.alpha*Math.min(1,b.age*5,(b.y-.062)*18);
   }
   if(!dead){
     strength+=(Number(d.held)-strength)*(1-Math.exp(-dt*17));
     const wave=reduced.matches?0:strength*Math.sin(time/37);
     tank.style.transform='translateY('+(-wave*p*3)+'px) rotate('+(29+wave*(.3+p*2))+'deg)';
   }
   if(!reduced.matches)raf=requestAnimationFrame(drift);
 }
 for(let n=0;n<15;n++)spawn(true);
 drift(last);cleanups.push(()=>cancelAnimationFrame(raf));
 const paint=(now=0)=>{
  const p=d.value/100;
  $('needle').setAttribute('transform','rotate('+(-90+180*p)+' 60 59)');
  $('pressure-value').textContent=Math.round(d.value)+'%';
  if(d.held)$('hold-bar').style.width=clamp((now-d.start)/holdMs*100,0,100)+'%';
 };
 const explode=()=>{if(dead)return;dead=true;d.held=false;action.disabled=true;action.classList.remove('holding');$('tank').classList.add('burst');$('flash').classList.add('hit');lose(BURST,950)};
 const advance=now=>{const dt=Math.max(0,now-d.last)/1000;d.last=now;const ceiling=13.2/.052;d.value=(d.value+ceiling)*Math.exp(.052*dt)-ceiling;if(d.value>=d.limit){d.value=d.limit;paint(now);explode();return false}paint(now);return true};
 const tick=now=>{if(dead||!d.held||!advance(now))return false;if(!passAnnounced&&now-d.start>=holdMs){passAnnounced=true;setMsg(PASS)}return true};
 const start=()=>{if(dead||d.held)return;d.held=true;d.passed=false;passAnnounced=false;d.start=d.last=performance.now();action.classList.add('holding');setMsg(ACTIVE);animate(tick)};
 const end=(ev,cancelled)=>{if(dead||!d.held)return;const now=performance.now(),elapsed=now-d.start;if(!cancelled&&!advance(now))return;d.held=false;cancelAnimationFrame(frameId);action.classList.remove('holding');$('hold-bar').style.width='0%';paint();if(!cancelled&&elapsed>=holdMs){S.round++;d.passed=true;stage.querySelector('.round').innerHTML=S.round+'<small>ROUND</small>';setMsg(NEXT);vibrate(30)}else setMsg(START)};
 on(action,'contextmenu',e=>e.preventDefault());
 holdInput(action,start,null,(ev,cancelled)=>{const short=performance.now()-d.start<holdMs;end(ev,cancelled);if(short&&!dead&&!cancelled)setMsg(T('按住圆钮别松手','กดปุ่มกลมค้างไว้','Keep holding the circle'))});paint();
}
// Balance: drag direction changes the beam angle, not the outcome. Position, velocity and elapsed hold time are continuous.
function balance(){
 const d=S.data, START=T('按住左右拖，别让球滚出虚线','กดค้างแล้วลากซ้ายขวา อย่าให้ลูกบอลออกนอกเส้นประ','Hold and drag left/right. Keep the ball inside the dashes.');
 const ACTIVE=T('控制平衡！','รักษาสมดุล!','KEEP IT BALANCED');
 const FAIL=T('球掉了！','ลูกบอลตกแล้ว!','BALL FELL!');
 const OK=T('稳住了，下一位！','รอดแล้ว คนต่อไป!','SAFE! NEXT PLAYER');
 stage.innerHTML=head(GAMES[1].title,S.round)+'<div class="center"><div id="balance-board" tabindex="0" role="button" aria-label="'+escape(phrase(START))+'" class="balance-board"><div id="balance-time" class="balance-time">5.0</div><div class="balance-meter"><b id="balance-meter"></b></div><div class="beam" id="beam"><div class="balance-zone"></div><div class="ball" id="ball"></div></div><div class="balance-prop"></div></div></div>'+instructions(START)+button(HOLD,{extra:'hold'});
 const board=$('balance-board'),action=$('action');
 const duration=5,point=ev=>{
   if(!ev)return;
   if(ev.code==='ArrowLeft')d.tilt=clamp(d.tilt-.28,-1,1);
   else if(ev.code==='ArrowRight')d.tilt=clamp(d.tilt+.28,-1,1);
   else if(typeof ev.clientX==='number'){const rect=board.getBoundingClientRect();d.tilt=clamp((ev.clientX-rect.left-rect.width/2)/(rect.width*.42),-1,1)}
 };
 let dead=false;
 function render(){
   $('balance-time').textContent=Math.max(0,duration-d.elapsed).toFixed(1);
   $('beam').style.transform='rotate('+(d.tilt*14)+'deg)';
   $('ball').style.left=(50+d.x*48)+'%';
   $('balance-meter').style.width=clamp((1-d.out/1.0)*100,0,100)+'%';
   $('balance-meter').style.background=d.out>.15?'#dc8b95':'#f2eae3';
 }
 function success(){
   d.held=false;d.success=true;board.classList.remove('active');vibrate(35);setMsg(OK);render();
   // Replace the held control; a release from the completed hold cannot advance the turn.
   const next=action.cloneNode(true);next.classList.remove('hold','holding');next.innerHTML=flag(NEXT);action.replaceWith(next);
   on(next,'click',()=>{S.round++;S.data=newData('balance');renderStage()});
 }
 function tick(now){
   if(!d.held||dead||d.success)return false;
   let remaining=Math.max(0,(now-d.last)/1000);d.last=now;
   const severity=clamp(1+(S.round-1)*.17,1,2.3);
   // Fixed simulation substeps make slow devices and normal frame rates equivalent.
   while(remaining>1e-6&&d.elapsed<duration){
     const dt=Math.min(.02,remaining,duration-d.elapsed);remaining-=dt;d.elapsed+=dt;
     const wind=(Math.sin(d.elapsed*1.65+d.phase)*.72+Math.sin(d.elapsed*3.25+d.phase*1.4)*.24)*severity;
     d.v=(d.v+(d.tilt*2.45+wind)*dt)*Math.exp(-.85*dt);
     d.x+=d.v*dt;d.out=clamp(d.out+(Math.abs(d.x)>.36?dt:-dt*1.8),0,1.1);
     if(Math.abs(d.x)>.96||d.out>=1.05){render();dead=true;d.held=false;action.disabled=true;board.classList.remove('active');$('ball').style.transform='translate(-50%,75px) rotate(50deg)';$('ball').style.transition='transform .35s ease-in';lose(FAIL,680);return false}
   }
   render();
   if(d.elapsed>=duration-1e-6){success();return false}
   return true;
 }
 const start=ev=>{if(dead||d.held||d.success)return;d.held=true;d.started=true;d.last=performance.now();point(ev);board.classList.add('active');action.classList.add('holding');setMsg(ACTIVE);animate(tick)};
 const end=(ev,cancelled)=>{if(!d.held||dead||d.success)return;if(!cancelled&&!tick(performance.now()))return;d.held=false;cancelAnimationFrame(frameId);board.classList.remove('active');action.classList.remove('holding');setMsg(T('继续按住，不要让球掉下','กดค้างต่อ อย่าให้ลูกบอลตก','Hold again to continue'))};
 const move=ev=>{if(d.held&&tick(performance.now()))point(ev)};
 holdInput(board,start,move,end);
 // The large button also works as a drag surface; its x coordinates map to the board.
 holdInput(action,start,move,end);
 render();
}
function timing(){
 const d=S.data, START=T('让指针停在粉色区域','หยุดเข็มในแถบสีชมพู','Stop the needle in the pink zone');
 const ACTIVE=T('看准时机！','จับจังหวะให้ดี!','WATCH THE TIMING');
 const SAFE=T('命中！下一位','โดนแล้ว คนต่อไป','HIT! NEXT PLAYER');
 const FAIL=T('没停准！','พลาดแล้ว!','MISSED!');
 // 光标 0–1 对应表盘 -150° 到 150°，粉色扇形就是判定范围
 const deg=x=>-150+x*300,a0=deg(d.target-d.width/2),a1=deg(d.target+d.width/2);
 stage.innerHTML=head(GAMES[2].title,S.round)+'<div class="center"><div class="watch" id="timing-track"><div class="watch-zone" style="background:conic-gradient(from '+a0+'deg,#dc8b95 0 '+(a1-a0)+'deg,transparent 0)"></div><div id="cursor" class="watch-hand" style="transform:rotate('+deg(d.x)+'deg)"></div><div class="timing-value" id="timing-value"></div></div></div>'+instructions(START)+button(T('开始','เริ่ม','Start'));
 const action=$('action');let dead=false;
 function begin(){d.active=true;d.start=performance.now();setMsg(ACTIVE);setButton('action',STOP);animate(now=>{if(!d.active)return false;const speed=clamp(.64+(S.round-1)*.12,.64,1.54);let x=((now-d.start)/1000*speed)%2;d.x=x<=1?x:2-x;$('cursor').style.transform='rotate('+deg(d.x)+'deg)';return true})}
 function click(){if(dead)return;if(d.success){S.round++;S.data=newData('timing');renderStage();return}if(!d.active){begin();return}
   d.active=false;cancelAnimationFrame(frameId);
   // Evaluate the last displayed cursor. Input timing is not randomized.
   const hit=Math.abs(d.x-d.target)<=d.width/2;
   if(hit){d.success=true;$('timing-track').classList.add('success');$('timing-value').textContent='✓';setMsg(SAFE);setButton('action',NEXT);vibrate(45)}
   else{dead=true;action.disabled=true;$('timing-track').classList.add('fail');$('timing-value').textContent='×';lose(FAIL,650)}
 }
 listenClick('action',click);listenClick('timing-track',click);
}
/* 事件发生的时间，和 performance.now() 同一个时钟。很老的浏览器给的是 1970 年起的毫秒数，或者给 0，那种情况退回到现在的时间。 */
function eventTime(ev){const now=performance.now(),t=ev?.timeStamp;return typeof t==='number'&&t>0&&t<=now+1&&now-t<10000?t:now}
function duel(){
 const d=S.data, INIT=T('两人各按住一侧，变粉就松手','สองคนกดค้างคนละฝั่ง พอเป็นสีชมพูให้ปล่อย','Two players hold a side. Release when it turns pink.');
 const WAIT=T('别松手！','อย่าเพิ่งปล่อย!','WAIT…'), GO=T('松手！','ปล่อยเลย!','RELEASE!');
 const side=[T('左侧','ฝั่งซ้าย','LEFT'),T('右侧','ฝั่งขวา','RIGHT')];
 stage.innerHTML=head(GAMES[3].title)+'<div class="center"><div class="duel"><button type="button" id="pad0" class="duel-pad"><i class="pad-face"></i><span class="pad-name torn paper">'+flag(side[0])+'</span></button><button type="button" id="pad1" class="duel-pad b"><i class="pad-face"></i><span class="pad-name torn paper">'+flag(side[1])+'</span></button><div class="duel-signal" id="signal" aria-hidden="true"><svg viewBox="0 0 100 100"><path'+ROUGH+' d="M58 2L18 56h26L34 98l48-58H54z"/></svg></div></div></div>'+instructions(INIT);
 const pads=[$('pad0'),$('pad1')], signal=$('signal');
 function paint(){for(let i=0;i<2;i++){pads[i].classList.toggle('held',d.held[i]);pads[i].classList.toggle('go',d.phase==='go')};signal.className='duel-signal '+d.phase;stage.classList.toggle('duel-go',d.phase==='go')}
 function ready(){const token=++d.waitToken;d.phase='wait';setMsg(WAIT);paint();later(()=>{if(d.waitToken===token&&d.phase==='wait'&&d.held.every(Boolean)){d.phase='go';d.greenAt=performance.now();setMsg(GO);paint();vibrate(35)}},rand(1100,2900))}
 function press(i){if(d.ends||d.held[i]||(d.phase==='go'&&d.first===i))return;d.held[i]=true;paint();if(d.phase==='idle'&&d.held.every(Boolean))ready()}
 function finishLoser(i,early){
   if(d.ends)return;d.ends=true;d.phase='done';pads[i].classList.add('lost');pads[1-i].classList.add('win');pads.forEach(p=>p.classList.remove('go'));
   const reason=i===0?T(early?'左侧抢跑！':'左侧输了！',early?'ฝั่งซ้ายปล่อยเร็วไป!':'ฝั่งซ้ายแพ้!',early?'LEFT — TOO SOON!':'LEFT LOSES!'):T(early?'右侧抢跑！':'右侧输了！',early?'ฝั่งขวาปล่อยเร็วไป!':'ฝั่งขวาแพ้!',early?'RIGHT — TOO SOON!':'RIGHT LOSES!');
   lose(reason,750);
 }
 function resetTie(){if(d.ends)return;d.waitToken++;d.finishToken++;d.phase='idle';d.first=-1;d.held=[false,false];d.ids.clear();setMsg(T('平局，再来一次','เสมอ เล่นอีกครั้ง','TIE — TRY AGAIN'));paint()}
 function release(i,cancelled=false,at=performance.now()){
   if(d.ends||!d.held[i])return;d.held[i]=false;paint();
   if(cancelled){if(d.phase!=='idle'){d.waitToken++;d.finishToken++;d.phase='idle';d.held=[false,false];d.first=-1;d.ids.clear();setMsg(INIT);paint()}return}
   if(d.phase==='wait'){finishLoser(i,true);return}
   if(d.phase==='go'){
     // 用松手事件自己的时间戳比先后，不用回调运行的时间：两个手指的事件可能排队、乱序到达。
     // A release inside the initial reaction floor is an anticipatory release, not a valid win.
     if(at-d.greenAt<70){finishLoser(i,true);return}
     if(d.first===-1){d.first=i;d.time=at;const token=++d.finishToken;later(()=>{if(d.finishToken===token&&d.phase==='go'&&!d.ends&&d.first===i)finishLoser(1-i,false)},700)}
     // 只有时间戳完全相同才算平局重来（同一次触摸采样里松开），否则晚的输；后到的事件时间更早，就是先到的那边输。
     else if(d.first!==i){if(at===d.time)resetTie();else finishLoser(at>d.time?i:d.first,false)}
   }
 }
 pads.forEach((pad,i)=>{
  on(pad,'pointerdown',ev=>{if(ev.button>0||d.ids.has(ev.pointerId)||d.held[i]||d.ends)return;ev.preventDefault();d.ids.set(ev.pointerId,i);try{pad.setPointerCapture(ev.pointerId)}catch{};press(i)});
  const up=ev=>{if(d.ids.get(ev.pointerId)!==i)return;d.ids.delete(ev.pointerId);release(i,ev.type!=='pointerup',eventTime(ev))};
  for(const e of ['pointerup','pointercancel','lostpointercapture'])on(pad,e,up);
 });
 on(window,'keydown',ev=>{const i=ev.code==='KeyA'?0:ev.code==='KeyL'?1:-1;if(i!==-1&&!ev.repeat){ev.preventDefault();press(i)}});
 on(window,'keyup',ev=>{const i=ev.code==='KeyA'?0:ev.code==='KeyL'?1:-1;if(i!==-1){ev.preventDefault();release(i,false,eventTime(ev))}});
 on(window,'blur',()=>{if(!d.ends){d.waitToken++;d.finishToken++;d.phase='idle';d.held=[false,false];d.first=-1;d.ids.clear();setMsg(INIT);paint()}});
 paint();
}
function wheel(){
 let spinning=false;
 if(S.wheelMode==='pick'){picker();return}
 stage.innerHTML=head(GAMES[4].title)+'<div class="center"><div class="wheel-box" aria-hidden="true"><div class="wheel" id="wheel" style="transform:rotate('+S.wheelAngle+'deg)"></div><div class="pointer"></div></div></div>'+instructions(T('直接抽取一张挑战','สุ่มภารกิจหนึ่งใบ','Spin for a challenge'))+button(T('转动','หมุน','Spin'))+button(T('改为随机选人','เปลี่ยนเป็นสุ่มคน','Pick a person instead'),{id:'picker-mode',secondary:true});
 listenClick('action',()=>{if(spinning)return;spinning=true;$('action').disabled=true;$('picker-mode').disabled=true;const slot=rint(6); const angle=(360-slot*60)%360;S.wheelAngle=360*(Math.floor(S.wheelAngle/360)+4)+angle;$('wheel').style.transform='rotate('+S.wheelAngle+'deg)';later(()=>showResult(LOSS),1550)});
 listenClick('picker-mode',()=>{S.wheelMode='pick';S.selected=-1;renderStage()});
}
function picker(){
 const PICK=T('随机选择','สุ่มเลย','Pick'),DRAW=T('抽卡','จั่วการ์ด','Draw a card'),ORDER=T('按座位顺序编号','นับตามลำดับที่นั่ง','Number seats in order');
 let running=false;S.selected=-1;
 stage.innerHTML=head(T('随机选人','สุ่มคน','PICK A SEAT'))+'<div class="center"><div class="seat-picker"><div class="seat-count"><button data-step="-1" type="button" aria-label="−1">−</button><b class="players-count">'+S.seats+'</b><button data-step="1" type="button" aria-label="+1">+</button></div><div id="seats" class="seats"></div></div></div>'+instructions(ORDER)+button(PICK)+button(T('返回挑战转盘','กลับไปวงล้อภารกิจ','Back to challenges'),{id:'wheel-mode',secondary:true});
 function paint(hot=false){$('seats').innerHTML=Array.from({length:S.seats},(_,i)=>'<div class="seat '+(i===S.selected?(hot?'hot':'selected'):'')+'">'+(i+1)+'</div>').join('')}
 listenClick('action',()=>{if(running)return;if(S.selected>=0){showResult(T('第 '+(S.selected+1)+' 位','คนที่ '+(S.selected+1),'Seat '+(S.selected+1)));return}running=S.busy=true;renderPlayers();$('action').disabled=true;$('wheel-mode').disabled=true;const end=rint(S.seats);let tick=0;function step(){S.selected=(S.selected+1)%S.seats;if(++tick>=15){S.selected=end;running=S.busy=false;renderPlayers();paint();setMsg(T('第 '+(end+1)+' 位，请抽卡','คนที่ '+(end+1)+' จั่วการ์ดเลย','Seat '+(end+1)+', draw a card'));setButton('action',DRAW);$('action').disabled=false;$('wheel-mode').disabled=false;vibrate(40)}else{paint(true);later(step,45+tick*4)}}step()});
 listenClick('wheel-mode',()=>{S.wheelMode='card';renderStage()});renderPlayers();paint();
}
$('languages').addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;
 if(b.id==='mainLang'){openLangMenu(!langMenu);return}
 const m=b.dataset.main;if(m){langMenu=false;if(m===S.langs[0]){langPicked=true;savePrefs();renderLangs()}else{setMainLang(m);langPicked=true;savePrefs();refreshLanguage()}$('mainLang')?.focus();return}
 const l=b.dataset.lang;if(!l||!toggleLang(l))return;langMenu=false;langPicked=true;savePrefs();refreshLanguage()});
document.addEventListener('pointerdown',ev=>{if(langMenu&&!ev.target.closest('#languages'))openLangMenu(false,false)},true);
document.addEventListener('keydown',ev=>{if(langMenu&&ev.key==='Escape'){ev.preventDefault();openLangMenu(false)}});
$('modes').addEventListener('click',ev=>{const m=ev.target.closest('button')?.dataset.mode;if(m&&m!==S.mode){S.mode=m;savePrefs();renderNav()}});
$('tools').addEventListener('click',ev=>{const g=ev.target.closest('button')?.dataset.game;if(g){S.game=g;S.wheelMode='card';go('game')}});
$('help').addEventListener('click',()=>{const panel=$('helpPanel');panel.hidden=!panel.hidden;$('help').setAttribute('aria-expanded',String(!panel.hidden))});
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-step]');if(b)changePlayers(+b.dataset.step)});
$('start').addEventListener('click',()=>go('pick'));
$('back').addEventListener('click',ev=>{if(S.view==='home')return;ev.preventDefault();if(history.state?.nht===S.view)history.back();else show(VIEWS[VIEWS.indexOf(S.view)-1])});
addEventListener('popstate',ev=>show(VIEWS.includes(ev.state?.nht)?ev.state.nht:'home'));
restorePrefs();try{history.replaceState({nht:'home'},'')}catch{}
show('home');
