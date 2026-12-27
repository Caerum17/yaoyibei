'use strict';
const $=id=>document.getElementById(id), stage=$('stage');
const T=(zh,th,en)=>({zh,th,en}), langs=['zh','th','en'];
const MODES=[{id:'ice',name:T('破冰','ปาร์ตี้','ICE')},{id:'flirt',name:T('暧昧 18+','จีบกัน 18+','FLIRT 18+')},{id:'adult',name:T('成人 18+','ผู้ใหญ่ 18+','AFTER DARK')}];
const GAMES=[
{id:'pressure',glyph:'◈',name:T('加压','อัดแรงดัน','HOLD'),title:T('气泡危机','แรงดันลุ้นระเบิด','PRESSURE')},
{id:'balance',glyph:'⊜',name:T('平衡','ทรงตัว','BALANCE'),title:T('危险平衡','ทรงตัวให้รอด','BALANCE')},
{id:'timing',glyph:'◉',name:T('停针','หยุดเข็ม','STOP'),title:T('精准停针','หยุดในช่อง','STOP THE NEEDLE')},
{id:'duel',glyph:'⚡',name:T('对决','ดวล','DUEL'),title:T('双人反应对决','ดวลปฏิกิริยา','REACTION DUEL')},
{id:'wheel',glyph:'✹',name:T('转盘','วงล้อ','SPIN'),title:T('挑战转盘','วงล้อภารกิจ','CHALLENGE WHEEL')}
];
const S={langs:langs.slice(),mode:'ice',game:'pressure',round:1,screen:'game',data:null,card:null,resultType:'',resultLabel:null,decks:createDecks(),busy:false,wheelAngle:0,wheelMode:'card',seats:6,selected:-1};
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
function savePrefs(){try{localStorage.setItem('nht-prefs-v02',JSON.stringify({langs:S.langs,mode:S.mode,players:S.seats}))}catch{}}
function restorePrefs(){try{const p=JSON.parse(localStorage.getItem('nht-prefs-v02'));if(p?.langs?.length)S.langs=langs.filter(l=>p.langs.includes(l));if(!S.langs.length)S.langs=langs.slice();if(MODES.some(m=>m.id===p?.mode))S.mode=p.mode;if(Number.isInteger(p?.players)&&p.players>=2&&p.players<=12)S.seats=p.players}catch{}}
function head(title,number=null){return '<div class="stage-top"><div class="stage-name">'+flag(title)+'</div>'+(number!==null?'<div class="round">'+number+'<small>ROUND</small></div>':'')+'</div>'}
function button(obj,{id='action',extra='',secondary=false}={}){return '<button type="button" class="'+(secondary?'secondary':'action')+(extra?' '+extra:'')+'" id="'+id+'">'+flag(obj)+'</button>'}
function instructions(obj){return '<div id="message" class="instructions" role="status" aria-live="polite">'+msg(obj)+'</div>'}
const NEXT=T('下一位','คนต่อไป','Next player'), NEW=T('再来一轮','เล่นรอบใหม่','New round'), LOSS=T('挑战时间','ถึงเวลาท้าทาย','Challenge time'), HOLD=T('按住','กดค้าง','Hold'), STOP=T('停！','หยุด!','STOP!');
const DRINK_NOTE=T('喝酒或软饮都行。在泰国，满 20 岁才能喝酒。','เหล้าหรือน้ำอัดลมก็ได้ ในไทยต้องอายุ 20 ปีขึ้นไปถึงดื่มเหล้าได้','Alcohol or a soft drink, both count. In Thailand you must be 20 to drink alcohol.');
const OR_SIP=T('不想做，就喝一口','ไม่อยากทำ ดื่ม 1 อึกแทนได้','Or take a sip instead'), NOD=T('对方点头才做；摇头，你喝一口','เขาพยักหน้าค่อยทำ ถ้าส่ายหน้า คุณดื่ม 1 อึก','Only if they nod. If not, you take a sip');
const ICE_HELP=T('输了小游戏或转到转盘的人抽卡，卡上的「你」和「自己」就是抽卡的人，照着做就行，酒或软饮都算。不方便做就换一张。改人数会重新配牌。已经喝多的人不抽，也不能被选。','คนแพ้มินิเกมหรือคนหมุนวงล้อเป็นคนจั่วการ์ด “คุณ” ในการ์ดคือคนที่จั่ว ทำตามการ์ดได้เลย เหล้าหรือน้ำอัดลมก็ได้ ถ้าไม่สะดวกทำก็เปลี่ยนการ์ด เปลี่ยนจำนวนคนแล้วระบบจะจัดการ์ดใหม่ ใครเมามากแล้วไม่ต้องเล่นและห้ามเลือกเขา','Lose a game or spin the wheel and you draw a card. “You” is whoever drew it. Just do what it says; alcohol or a soft drink both count. Can’t do it? Swap the card. Changing the number of players deals a new deck. Anyone who has had too much doesn’t draw and can’t be picked.');
function renderPlayers(){
  const label=T('人数','จำนวนคน','Players');
  $('playersLabel').innerHTML=flag(label);$('players-count').textContent=S.seats;
  $('minus').disabled=S.busy||S.seats<=2;$('plus').disabled=S.busy||S.seats>=12;
}
function changePlayers(by){
  const n=clamp(S.seats+by,2,12);if(S.busy||n===S.seats)return;
  S.seats=n;savePrefs();renderPlayers();
  if(S.screen==='game'&&S.game==='wheel'&&S.wheelMode==='pick')renderStage();
}
function renderNav(){
  $('languages').innerHTML=langs.map(l=>'<button type="button" data-lang="'+l+'" aria-pressed="'+S.langs.includes(l)+'" class="'+(S.langs.includes(l)?'active':'')+'">'+({zh:'中',th:'ไทย',en:'EN'}[l])+'</button>').join('');
  $('modes').innerHTML=MODES.map(m=>'<button type="button" data-mode="'+m.id+'" aria-pressed="'+(S.mode===m.id)+'" class="mode '+(S.mode===m.id?'active':'')+'">'+flag(m.name)+'</button>').join('');
  $('tools').innerHTML=GAMES.map(g=>'<button type="button" data-game="'+g.id+'" aria-pressed="'+(S.game===g.id)+'" class="tool '+(S.game===g.id?'active':'')+'"><span class="glyph" aria-hidden="true">'+g.glyph+'</span>'+flag(g.name)+'</button>').join('');
  renderPlayers();
  $('foot').textContent=phrase(T('一张桌 · 多种语言','โต๊ะเดียวกัน หลายภาษา','One table · many languages'));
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
function renderStage(){clearCycle();if(S.busy){S.busy=false;renderPlayers()}stage.className='stage'+(S.screen==='result'&&S.resultType==='loss'?' lose':'');if(S.screen==='result')renderResult();else ({pressure:pressure,balance:balance,timing:timing,duel:duel,wheel:wheel}[S.game])()}
function fresh(game=S.game,resetRound=true){S.game=game;S.screen='game';S.card=null;if(resetRound)S.round=1;S.data=newData(game);S.selected=-1;renderNav();renderStage()}
function refreshLanguage(){renderNav();if(S.screen==='result'){renderStage();return}if(S.game==='pressure'){S.data.held=false;renderStage();return}S.data=newData(S.game);renderStage()}
function showResult(reason,kind='loss'){
  if(S.screen!=='game')return;
  S.resultLabel=reason;S.resultType=kind;S.card=S.decks.draw(S.mode,S.seats);S.screen='result';renderStage();
}
function lose(reason,delay=650){setMsg(reason);vibrate([75,70,150]);stage.classList.add('shock');later(()=>showResult(reason),delay)}
function swapCard(){S.card=S.decks.draw(S.mode,S.seats);renderStage()}
function renderResult(){
  const mode=MODES.find(m=>m.id===S.mode),card=S.card;
  if(S.mode==='ice'){
    stage.innerHTML=head(S.resultLabel||LOSS)+'<div class="center"><div class="result result-v03" data-cardid="'+escape(card.id)+'" data-mode="ice"><div class="result-symbol" aria-hidden="true">'+card.icon+'</div><div class="result-body">'+msg(card)+'</div></div></div><div class="actions">'+button(T('换一张','เปลี่ยนการ์ด','Swap'),{id:'swap',secondary:true})+button(T('下一轮','รอบต่อไป','Next round'),{id:'next'})+'</div>';
    listenClick('swap',swapCard);listenClick('next',()=>fresh(S.game));return;
  }
  const seat=S.selected+1,actor=S.resultType==='pick'?T('你 = 第 '+seat+' 位','คุณ = คนที่ '+seat,'You = Seat '+seat):S.resultType==='draw'?T('你 = 抽卡者','คุณ = คนเปิดการ์ด','You = Spinner'):T('你 = 本轮输家','คุณ = คนแพ้รอบนี้','You = Loser');
  const scope=CARD_SCOPES[card.scope],kind=CARD_KINDS[card.kind];
  stage.innerHTML=head(S.resultLabel||LOSS)+'<div class="center"><div class="result result-v03" data-cardid="'+escape(card.id)+'" data-kind="'+escape(card.kind)+'" data-scope="'+escape(card.scope)+'" data-mode="'+escape(S.mode)+'"><div class="result-top"><div class="deck-label">'+escape(phrase(mode.name))+'</div><div class="result-kind">'+flag(kind)+'</div></div><div class="result-symbol" aria-hidden="true">'+card.icon+'</div><div class="result-scope">'+flag(scope)+'</div><div class="result-body">'+msg(card)+'</div><div class="result-rule">'+flag(card.scope==='pair'?NOD:OR_SIP)+'</div><div class="result-actor">'+escape(phrase(actor))+'</div></div></div><div class="actions">'+button(T('喝一口','ดื่ม 1 อึก','Take a sip'),{id:'sip',secondary:true})+button(T('做了','ทำแล้ว','Did it'),{id:'next'})+'</div><button type="button" class="swap" id="swap">'+escape(phrase(T('做不了？换一张','ทำไม่ได้? เปลี่ยนการ์ด','Can’t play this? Swap')))+'</button>';
  listenClick('swap',swapCard);listenClick('next',()=>fresh(S.game));listenClick('sip',()=>fresh(S.game));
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
 const d=S.data;
 const START=T('长按加压，松手换人','กดค้างเพิ่มแรงดัน ปล่อยให้คนต่อไป','Hold to pump. Release to pass.');
 const ACTIVE=T('继续加压…','เพิ่มแรงดันต่อ…','Pressure rising…');
 const PASS=T('松手，交给下一位','ปล่อยแล้วส่งให้คนต่อไป','Release to pass');
 const BURST=T('爆了！','ระเบิดแล้ว!','BOOM!');
 stage.innerHTML=head(GAMES[0].title,S.round)+'<div class="center"><div class="pressure-visual"><div class="gauge"><div id="needle" class="needle"></div><div id="pressure-value" class="gauge-text">8</div></div><div id="tank" class="tank" aria-hidden="true"><div class="bottle-glow"></div><div class="bottle-glass"><div class="bottle-interior"><div id="liquid" class="liquid"></div><div class="bottle-reflections"></div><div class="bottle-label"><span>FIZZ</span><i></i></div></div></div><div class="bottle-cap"></div><div class="bottle-splash"><i></i><i></i><i></i><i></i><i></i><i></i></div></div></div><div class="flash" id="flash"></div></div><div class="pressure-track"><div id="pressure-bar"></div></div><div class="hold-meter"><i><b id="hold-bar"></b></i><span id="hold-hint">'+escape(phrase(T('长按有效','กดค้าง','HOLD')) )+'</span></div>'+instructions(d.passed?NEXT:START)+button(HOLD,{extra:'hold'});
 let dead=false,passAnnounced=false;const action=$('action');
 const paint=(now=0)=>{
  $('needle').style.transform='rotate('+(-135+d.value*2.7)+'deg)';
  $('pressure-value').textContent=Math.round(d.value)+'%';$('pressure-bar').style.width=d.value+'%';
  $('liquid').style.height=(8+d.value*.85)+'%';
  $('tank').style.transform='scale('+(1+d.value*.0011)+','+(1+d.value*.0016)+') rotate('+(d.held?Math.sin(now/45)*d.value*.043:0)+'deg)';
  if(d.held)$('hold-bar').style.width=clamp((now-d.start)/650*100,0,100)+'%';
 };
 const explode=()=>{if(dead)return;dead=true;d.held=false;action.disabled=true;action.classList.remove('holding');$('tank').classList.add('burst');$('flash').classList.add('hit');setButton('action',BURST);lose(BURST,950)};
 const advance=now=>{const dt=Math.max(0,now-d.last)/1000;d.last=now;const ceiling=13.2/.052;d.value=(d.value+ceiling)*Math.exp(.052*dt)-ceiling;if(d.value>=d.limit){d.value=d.limit;paint(now);explode();return false}paint(now);return true};
 const tick=now=>{if(dead||!d.held||!advance(now))return false;if(!passAnnounced&&now-d.start>=650){passAnnounced=true;setMsg(PASS)}return true};
 const start=()=>{if(dead||d.held)return;d.held=true;d.passed=false;passAnnounced=false;d.start=d.last=performance.now();action.classList.add('holding');setMsg(ACTIVE);animate(tick)};
 const end=(ev,cancelled)=>{if(dead||!d.held)return;const now=performance.now(),elapsed=now-d.start;if(!cancelled&&!advance(now))return;d.held=false;cancelAnimationFrame(frameId);action.classList.remove('holding');$('hold-bar').style.width='0%';paint();if(!cancelled&&elapsed>=630){S.round++;d.passed=true;stage.querySelector('.round').innerHTML=S.round+'<small>ROUND</small>';setMsg(NEXT);vibrate(30)}else setMsg(START)};
 holdInput(action,start,null,end);paint();
}
// Balance: drag direction changes the beam angle, not the outcome. Position, velocity and elapsed hold time are continuous.
function balance(){
 const d=S.data, START=T('按住并左右拖动，让球留在绿区','กดค้างแล้วลากซ้ายขวา ให้ลูกบอลอยู่ในเขตสีเขียว','Hold and drag left/right. Keep the ball in green.');
 const ACTIVE=T('控制平衡！','รักษาสมดุล!','KEEP IT BALANCED');
 const FAIL=T('球掉了！','ลูกบอลตกแล้ว!','BALL FELL!');
 const OK=T('稳住了，下一位！','รอดแล้ว คนต่อไป!','SAFE! NEXT PLAYER');
 stage.innerHTML=head(GAMES[1].title,S.round)+'<div class="center"><div id="balance-board" tabindex="0" role="button" aria-label="'+escape(phrase(START))+'" class="balance-board"><div class="balance-zone"></div><div id="balance-time" class="balance-time">5.0</div><div class="balance-meter"><b id="balance-meter"></b></div><div class="balance-prop"></div><div class="beam" id="beam"><div class="ball" id="ball"></div></div><div id="balance-hand" class="balance-hand">◀︎ &nbsp; ● &nbsp; ▶︎</div></div></div>'+instructions(START)+button(HOLD,{extra:'hold'});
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
   $('balance-meter').style.background=d.out>.15?'#f6768d':'#adf0a4';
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
 const d=S.data, START=T('让光标停在绿色区域','หยุดเข็มในแถบสีเขียว','Stop the needle in the green zone');
 const ACTIVE=T('看准时机！','จับจังหวะให้ดี!','WATCH THE TIMING');
 const SAFE=T('命中！下一位','โดนแล้ว คนต่อไป','HIT! NEXT PLAYER');
 const FAIL=T('没停准！','พลาดแล้ว!','MISSED!');
 stage.innerHTML=head(GAMES[2].title,S.round)+'<div class="center"><div class="timing-board"><div class="timing-value" id="timing-value">•</div><div class="timing-track" id="timing-track"><div class="timing-window" style="left:'+((d.target-d.width/2)*100)+'%;width:'+(d.width*100)+'%"></div><div id="cursor" class="cursor"></div></div><div class="target-mark"><i></i>'+escape(phrase(T('目标','เป้าหมาย','TARGET')) )+'</div></div></div>'+instructions(START)+button(T('开始','เริ่ม','Start'));
 const action=$('action');let dead=false;
 function begin(){d.active=true;d.start=performance.now();setMsg(ACTIVE);setButton('action',STOP);animate(now=>{if(!d.active)return false;const speed=clamp(.64+(S.round-1)*.12,.64,1.54);let x=((now-d.start)/1000*speed)%2;d.x=x<=1?x:2-x;$('cursor').style.left=(d.x*100)+'%';$('timing-value').textContent='↔';return true})}
 function click(){if(dead)return;if(d.success){S.round++;S.data=newData('timing');renderStage();return}if(!d.active){begin();return}
   d.active=false;cancelAnimationFrame(frameId);
   // Evaluate the last displayed cursor. Input timing is not randomized.
   const hit=Math.abs(d.x-d.target)<=d.width/2;
   if(hit){d.success=true;$('timing-track').classList.add('success');$('timing-value').textContent='✓';setMsg(SAFE);setButton('action',NEXT);vibrate(45)}
   else{dead=true;action.disabled=true;$('timing-track').classList.add('fail');$('timing-value').textContent='×';lose(FAIL,650)}
 }
 listenClick('action',click);listenClick('timing-track',click);
}
function duel(){
 const d=S.data, INIT=T('两人各按住一侧，绿灯亮就松手','สองคนกดค้างคนละฝั่ง ปล่อยเมื่อไฟเขียว','Two players hold a side. Release when green.');
 const WAIT=T('别松手！','อย่าเพิ่งปล่อย!','WAIT…'), GO=T('松手！','ปล่อยเลย!','RELEASE!');
 const side=[T('左侧','ฝั่งซ้าย','LEFT'),T('右侧','ฝั่งขวา','RIGHT')];
 stage.innerHTML=head(GAMES[3].title)+'<div class="center"><div class="duel-signal" id="signal"><b></b><b></b></div><div class="duel"><button type="button" id="pad0" class="duel-pad"><div class="pad-symbol">L</div><div class="pad-name">'+flag(side[0])+'</div><div class="pad-key">⌨ A</div></button><button type="button" id="pad1" class="duel-pad b"><div class="pad-symbol">R</div><div class="pad-name">'+flag(side[1])+'</div><div class="pad-key">⌨ L</div></button></div></div>'+instructions(INIT)+'<div class="small-note" style="text-align:center">'+escape(phrase(T('同时按，两指同屏','กดพร้อมกัน สองนิ้วบนหน้าจอ','Two fingers on one screen')) )+'</div>';
 const pads=[$('pad0'),$('pad1')], signal=$('signal');
 function paint(){for(let i=0;i<2;i++){pads[i].classList.toggle('held',d.held[i]);pads[i].classList.toggle('go',d.phase==='go')};signal.className='duel-signal '+d.phase}
 function ready(){const token=++d.waitToken;d.phase='wait';setMsg(WAIT);paint();later(()=>{if(d.waitToken===token&&d.phase==='wait'&&d.held.every(Boolean)){d.phase='go';d.greenAt=performance.now();setMsg(GO);paint();vibrate(35)}},rand(1100,2900))}
 function press(i){if(d.ends||d.held[i]||(d.phase==='go'&&d.first===i))return;d.held[i]=true;paint();if(d.phase==='idle'&&d.held.every(Boolean))ready()}
 function finishLoser(i,early){
   if(d.ends)return;d.ends=true;d.phase='done';pads[i].classList.add('lost');pads[1-i].classList.add('win');pads.forEach(p=>p.classList.remove('go'));
   const reason=i===0?T(early?'左侧抢跑！':'左侧输了！',early?'ฝั่งซ้ายปล่อยเร็วไป!':'ฝั่งซ้ายแพ้!',early?'LEFT — TOO SOON!':'LEFT LOSES!'):T(early?'右侧抢跑！':'右侧输了！',early?'ฝั่งขวาปล่อยเร็วไป!':'ฝั่งขวาแพ้!',early?'RIGHT — TOO SOON!':'RIGHT LOSES!');
   lose(reason,750);
 }
 function resetTie(){if(d.ends)return;d.waitToken++;d.finishToken++;d.phase='idle';d.first=-1;d.held=[false,false];d.ids.clear();setMsg(T('平局，再来一次','เสมอ เล่นอีกครั้ง','TIE — TRY AGAIN'));paint()}
 function release(i,cancelled=false){
   if(d.ends||!d.held[i])return;d.held[i]=false;paint();
   if(cancelled){if(d.phase!=='idle'){d.waitToken++;d.finishToken++;d.phase='idle';d.held=[false,false];d.first=-1;d.ids.clear();setMsg(INIT);paint()}return}
   if(d.phase==='wait'){finishLoser(i,true);return}
   if(d.phase==='go'){
     const now=performance.now();
     // A release inside the initial reaction floor is an anticipatory release, not a valid win.
     if(now-d.greenAt<70){finishLoser(i,true);return}
     if(d.first===-1){d.first=i;d.time=now;const token=++d.finishToken;later(()=>{if(d.finishToken===token&&d.phase==='go'&&!d.ends&&d.first===i)finishLoser(1-i,false)},700)}
     else if(d.first!==i){if(now-d.time<35)resetTie();else finishLoser(i,false)}
   }
 }
 pads.forEach((pad,i)=>{
  on(pad,'pointerdown',ev=>{if(ev.button>0||d.ids.has(ev.pointerId)||d.held[i]||d.ends)return;ev.preventDefault();d.ids.set(ev.pointerId,i);try{pad.setPointerCapture(ev.pointerId)}catch{};press(i)});
  const up=ev=>{if(d.ids.get(ev.pointerId)!==i)return;d.ids.delete(ev.pointerId);release(i,ev.type!=='pointerup')};
  for(const e of ['pointerup','pointercancel','lostpointercapture'])on(pad,e,up);
 });
 on(window,'keydown',ev=>{const i=ev.code==='KeyA'?0:ev.code==='KeyL'?1:-1;if(i!==-1&&!ev.repeat){ev.preventDefault();press(i)}});
 on(window,'keyup',ev=>{const i=ev.code==='KeyA'?0:ev.code==='KeyL'?1:-1;if(i!==-1){ev.preventDefault();release(i,false)}});
 on(window,'blur',()=>{if(!d.ends){d.waitToken++;d.finishToken++;d.phase='idle';d.held=[false,false];d.first=-1;d.ids.clear();setMsg(INIT);paint()}});
 paint();
}
function wheel(){
 let spinning=false;
 if(S.wheelMode==='pick'){picker();return}
 stage.innerHTML=head(GAMES[4].title)+'<div class="center"><div class="wheel-box"><div class="pointer"></div><div class="wheel" id="wheel" style="transform:rotate('+S.wheelAngle+'deg)">'+Array.from({length:6},(_,i)=>'<span class="wheel-number" style="transform:rotate('+i*60+'deg) translateY(-72px) rotate('+(-i*60)+'deg)">'+['✦','♡','△','☾','✹','◇'][i]+'</span>').join('')+'</div></div></div>'+instructions(T('直接抽取一张挑战','สุ่มภารกิจหนึ่งใบ','Spin for a challenge'))+button(T('转动','หมุน','Spin'))+button(T('改为随机选人','เปลี่ยนเป็นสุ่มคน','Pick a person instead'),{id:'picker-mode',secondary:true});
 listenClick('action',()=>{if(spinning)return;spinning=true;$('action').disabled=true;$('picker-mode').disabled=true;const slot=rint(6);const angle=(360-slot*60)%360;S.wheelAngle=360*(Math.floor(S.wheelAngle/360)+4)+angle;$('wheel').style.transform='rotate('+S.wheelAngle+'deg)';later(()=>showResult(LOSS,'draw'),1550)});
 listenClick('picker-mode',()=>{S.wheelMode='pick';S.selected=-1;renderStage()});
}
function picker(){
 const PICK=T('随机选择','สุ่มเลย','Pick'),DRAW=T('抽卡','จั่วการ์ด','Draw a card'),ORDER=T('按座位顺序编号','นับตามลำดับที่นั่ง','Number seats in order');
 let running=false;S.selected=-1;
 stage.innerHTML=head(T('随机选人','สุ่มคน','PICK A SEAT'))+'<div class="center"><div class="seat-picker"><div id="seats" class="seats"></div></div></div>'+instructions(ORDER)+button(PICK)+button(T('返回挑战转盘','กลับไปวงล้อภารกิจ','Back to challenges'),{id:'wheel-mode',secondary:true});
 function paint(hot=false){$('seats').innerHTML=Array.from({length:S.seats},(_,i)=>'<div class="seat '+(i===S.selected?(hot?'hot':'selected'):'')+'">'+(i+1)+'</div>').join('')}
 listenClick('action',()=>{if(running)return;if(S.selected>=0){showResult(T('第 '+(S.selected+1)+' 位','คนที่ '+(S.selected+1),'Seat '+(S.selected+1)),'pick');return}running=S.busy=true;renderPlayers();$('action').disabled=true;$('wheel-mode').disabled=true;const end=rint(S.seats);let tick=0;function step(){S.selected=(S.selected+1)%S.seats;if(++tick>=15){S.selected=end;running=S.busy=false;renderPlayers();paint();setMsg(T('第 '+(end+1)+' 位，请抽卡','คนที่ '+(end+1)+' จั่วการ์ดเลย','Seat '+(end+1)+', draw a card'));setButton('action',DRAW);$('action').disabled=false;$('wheel-mode').disabled=false;vibrate(40)}else{paint(true);later(step,45+tick*4)}}step()});
 listenClick('wheel-mode',()=>{S.wheelMode='card';renderStage()});paint();
}
$('languages').addEventListener('click',ev=>{const l=ev.target.closest('button')?.dataset.lang;if(!l)return;if(S.langs.includes(l)){if(S.langs.length===1)return;S.langs=S.langs.filter(x=>x!==l)}else S.langs=langs.filter(x=>S.langs.includes(x)||x===l);savePrefs();refreshLanguage()});
$('modes').addEventListener('click',ev=>{const m=ev.target.closest('button')?.dataset.mode;if(m&&m!==S.mode){S.mode=m;savePrefs();fresh(S.game)}});
$('tools').addEventListener('click',ev=>{const g=ev.target.closest('button')?.dataset.game;if(g&&g!==S.game){S.wheelMode='card';fresh(g)}});
$('help').addEventListener('click',()=>{const panel=$('helpPanel');panel.hidden=!panel.hidden;$('help').setAttribute('aria-expanded',String(!panel.hidden))});
$('minus').addEventListener('click',()=>changePlayers(-1));$('plus').addEventListener('click',()=>changePlayers(1));
restorePrefs();fresh('pressure');
