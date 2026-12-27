// 《今晚不在家》牌堆模拟：node tests/tonight_deck_test.js [每种人数连洗几副，默认 60]
const {DECKS}=require('../tonight/cards.js');global.DECKS=DECKS;
const {buildDeck,createDecks,deckCount,deckTable}=require('../tonight/deck.js');
const DECKS_N=+process.argv[2]||60,fails=new Set(),ok=(c,m)=>{if(!c)fails.add(m)};
const W=n=>[n+2,Math.ceil(n/2),Math.ceil(n/2),n,n,n,n-2,n,n-1,n-2,n-2,n-1,n-3,n-3,n-1,n-2,1,1,1,1,1,1].map(x=>Math.max(1,x));
ok(DECKS.ice.length===22&&DECKS.flirt.length===20&&DECKS.adult.length===20,'题数');
for(let n=3;n<=12;n++)ok(DECKS.ice.map(c=>deckCount('ice',c,n)).join()===W(n).join(),'破冰张数 '+n);
ok(W(6).reduce((a,b)=>a+b)===81&&buildDeck('ice',6).length===81,'6 人不是 81 张');
let drawn=0;const rows=[];
for(let n=2;n<=12;n++)for(const mode of ['ice','flirt','adult']){
 const by=new Map(DECKS[mode].map(c=>[c.id,c])),D=createDecks(),last=new Map(),tag=mode+' '+n+' 人 ',want=new Map(DECKS[mode].map(c=>[c.id,deckCount(mode,c,n)]));
 let pos=0,streak=0,prev='',late=0,seen=new Map();
 for(let k=0;k<DECKS_N;k++){
  const count=new Map();D.draw(mode,n);const deck=[D.state[mode].past.at(-1),...D.state[mode].cards];
  while(D.state[mode].cards.length)D.draw(mode,n);
  for(const id of deck){const c=by.get(id),gap=pos-(last.get(id)??-99)-1;drawn++;
   ok(gap>=(deckTable(c)?30:3),tag+'同题间隔 '+id);streak=c.type==='drink'?streak+1:0;ok(streak<=2,tag+'饮用牌连 3 张');
   ok(!['i21i22','i22i21'].includes(prev+id),tag+'i21 i22 挨着');ok(!(n===2&&c.min2===false),tag+'两人出现 '+id);
   last.set(id,pos++);prev=id;count.set(id,(count.get(id)||0)+1);seen.set(id,(seen.get(id)||0)+1)}
  for(const [id,w] of want){const x=count.get(id)||0;if(deckTable(by.get(id))){ok(x<=1,tag+'全桌题多了');if(x<w)late++}else ok(x===w,tag+id+' 张数 '+x+'≠'+w)}
 }
 for(const [id,w] of want)if(w)ok(seen.get(id)>=DECKS_N*w*.3,tag+id+' 几乎不出现');
 rows.push(`${mode} ${n}人: ${[...want.values()].reduce((a,b)=>a+b)} 张${late?`，全桌题顺延 ${late} 次`:''}`);
}
// 三场独立；人数真变才重建，改过去又改回来（中间没抽）不重建；随机改人数也守间隔、不卡死
{const D=createDecks();D.draw('ice',6);D.draw('flirt',6);ok(D.state.ice.cards.length===80,'抽走后张数');const rest=D.state.ice.cards;for(let i=0;i<9;i++)D.draw('adult',6);ok(D.state.ice.cards===rest&&rest.length===80,'三场互相影响');D.draw('ice',6);ok(D.state.ice.cards===rest&&rest.length===79,'同人数却重建');D.draw('ice',7);ok(D.state.ice.cards!==rest&&D.state.ice.n===7,'人数变了没重建');
 for(const mode of ['ice','flirt','adult']){const last=new Map();const E=createDecks();for(let i=0;i<6000;i++){const c=E.draw(mode,2+Math.floor(Math.random()*11));ok(c&&i-(last.get(c.id)??-99)-1>=(deckTable(c)?30:3),mode+' 频繁改人数后间隔不够');last.set(c.id,i)}}}
console.log(rows.join('\n'));console.log(fails.size?'失败:\n- '+[...fails].join('\n- '):`牌堆模拟通过，共 ${drawn} 张`);process.exit(fails.size?1:0);
