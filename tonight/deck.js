'use strict';
/* 三场共用的牌堆（只算牌，不碰页面）。规则（Yip，2026-12-28）：
   - 张数随人数变；抽走不放回，「换一张」也算抽走；抽完自动重洗。
   - 同一题之间至少隔 3 张；同一张全桌题（table）之间至少隔 30 张，跨重洗也算。短牌堆排不下时，全桌题顺延到下一副。
   - 破冰的直接饮用牌（type:'drink'）最多连 2 张，之后优先排互动牌。i21 和 i22 不挨着。
   整副牌在洗牌时一次排好。尝试次数有上限；真排不出时依次放宽饮用牌规则、同题间隔，不会卡死。 */
const DECK_GAP=3,DECK_TABLE_GAP=30,DECK_APART=[['i21','i22']];
const deckInt=n=>Math.floor(Math.random()*n);
function deckCount(mode,card,n){
  if(n===2&&card.min2===false)return 0;
  if(mode==='ice')return Math.max(1,card.count(n));
  if(card.scope==='all')return 1;
  return Math.max(1,n-(card.rare?3:card.scope==='pair'?1:2));
}
const deckTable=c=>!!c.table||c.scope==='all';
function arrangeDeck(units,past,byId,relax){
  const left=new Map(units),seq=past.slice(),start=seq.length,last=new Map();
  seq.forEach((id,i)=>last.set(id,i));
  const type=id=>byId.get(id)?.type,rival=id=>DECK_APART.find(p=>p.includes(id))?.find(x=>x!==id);
  for(;;){
    const at=seq.length;let must=0,total=0;const open=[];
    for(const [id,c] of left){
      if(!c)continue;const table=deckTable(byId.get(id));if(!table)must+=c;
      if(last.has(id)&&at-last.get(id)<=(table?DECK_TABLE_GAP:relax>1?0:DECK_GAP))continue;
      if(rival(id)&&seq[at-1]===rival(id))continue;
      open.push(id);
    }
    if(!must&&!open.length)return seq.slice(start);
    let pick=open;
    if(relax<1&&at>1&&type(seq[at-1])==='drink'&&type(seq[at-2])==='drink')pick=open.filter(id=>type(id)==='play');
    if(!pick.length){if(relax<2)return null;pick=open.length?open:[...left].filter(([id,c])=>c&&!deckTable(byId.get(id))).map(x=>x[0])}
    for(const id of pick)total+=left.get(id);
    let r=deckInt(total),id;for(id of pick){r-=left.get(id);if(r<0)break}
    left.set(id,left.get(id)-1);last.set(id,at);seq.push(id);
  }
}
function buildDeck(mode,n,past=[]){
  const cards=DECKS[mode],byId=new Map(cards.map(c=>[c.id,c])),units=cards.map(c=>[c.id,deckCount(mode,c,n)]).filter(x=>x[1]);
  for(const relax of [0,1,2])for(let i=0;i<200;i++){const d=arrangeDeck(units,past,byId,relax);if(d?.length)return d}
  return units.map(x=>x[0]);
}
/* 每场一副：切游戏、切语言、切场次都不动它；人数和这副牌的人数不同时，下一次抽卡才重建。 */
function createDecks(){
  const state={};
  return {state,draw(mode,n){
    const s=state[mode]||(state[mode]={n:0,cards:[],past:[]});
    if(s.n!==n||!s.cards.length){s.cards=buildDeck(mode,n,s.past);s.n=n}
    const id=s.cards.shift();s.past.push(id);if(s.past.length>DECK_TABLE_GAP+10)s.past.shift();
    const c=DECKS[mode].find(x=>x.id===id);return n===2&&c.two?{...c,...c.two}:c;
  }};
}
if(typeof module==='object')module.exports={buildDeck,createDecks,deckCount,deckTable};
