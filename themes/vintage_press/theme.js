/* Vintage Press · localized recipe prints with live cabinet details. */
(() => {
const X = {
zh: { q: "今晚，想喝点什么？", fresh: "清爽一点", sweet: "甜一点", rich: "浓郁一点", sour: "酸一点", any: "随便，听你的",
  egg: "我戒酒了。明天生效。", jokes: ["上次你也是这么说的。", "我替你的冰箱保密。", "那你收藏酒谱干什么？", "你最好是。"],
  door: "今晚不在家？", cab: "只用我酒柜里的酒摇一杯", back: "返回", swap: "同口味换一杯", again: "换个口味", share: "分享海报", fav: "收藏", faved: "已收藏",
  use: "这一杯要用 {0}", have: "酒柜里有", low: "酒柜里只剩 {0} ml", no: "酒柜里还没有", left: "还剩 {0} ml", add: "我已经有了，放入酒柜",
  addHint: "下一步填品牌、容量和剩余量，点保存才会放进酒柜。", mixHint: "点了才会记到酒柜的辅料里。", more: "再加一瓶", close: "返回酒谱", tap: "点开看详情" },
en: { q: "What are you in the mood for?", fresh: "Fresh", sweet: "Sweet", rich: "Rich", sour: "Sour", any: "Surprise me",
  egg: "I quit drinking. Effective tomorrow.", jokes: ["That's what you said last time.", "Your fridge's secret is safe with me.", "So why are you saving recipes?", "Sure. If you say so."],
  door: "Not home tonight?", cab: "Shake with only what's in my bar", back: "Back", swap: "Another one like this", again: "Try another flavor", share: "Share the poster", fav: "Save", faved: "Saved",
  use: "This drink needs {0}", have: "In your bar", low: "Only {0} ml left in your bar", no: "Not in your bar yet", left: "{0} ml left", add: "I have it, add to my bar",
  addHint: "Next, fill in brand, size and what's left. Nothing is added until you tap Save.", mixHint: "Added to your mixers only when you tap.", more: "Add another bottle", close: "Back to recipe", tap: "Tap for details" },
th: { q: "คืนนี้อยากดื่มอะไรดี?", fresh: "สดชื่น", sweet: "หวาน", rich: "เข้มข้น", sour: "เปรี้ยว", any: "อะไรก็ได้ เลือกให้หน่อย",
  egg: "ฉันเลิกเหล้าแล้ว เริ่มพรุ่งนี้", jokes: ["คราวที่แล้วก็พูดแบบนี้", "เรื่องในตู้เย็นของคุณ ฉันจะเก็บเป็นความลับ", "แล้วเก็บสูตรไว้ทำไมล่ะ?", "จ้า เชื่อก็ได้"],
  door: "คืนนี้ไม่อยู่บ้านเหรอ?", cab: "เขย่าจากของที่มีในบาร์ของฉัน", back: "กลับ", swap: "ขออีกแก้วรสเดียวกัน", again: "เปลี่ยนรสชาติ", share: "แชร์โปสเตอร์", fav: "บันทึก", faved: "บันทึกแล้ว",
  use: "แก้วนี้ใช้ {0}", have: "มีในบาร์แล้ว", low: "ในบาร์เหลือแค่ {0} ml", no: "ยังไม่มีในบาร์", left: "เหลือ {0} ml", add: "มีแล้ว เพิ่มเข้าบาร์",
  addHint: "ขั้นต่อไปกรอกยี่ห้อ ขนาด และปริมาณที่เหลือ ต้องกดบันทึกก่อนจึงจะเพิ่มเข้าบาร์", mixHint: "จะเพิ่มในมิกเซอร์เมื่อกดเท่านั้น", more: "เพิ่มอีกขวด", close: "กลับไปที่สูตร", tap: "แตะเพื่อดูรายละเอียด" }
};
const x = (k, a) => X[LANG][k].replace("{0}", a);
const TH = THEMES.vintage_press, FL = TH.flavors, ALL = FL.flatMap(f => f.drinks);
let dir = "", view = "home", cur = { id: null, fl: null, from: "home" }, joke = -1, said = false, order = [0, 1, 2, 3], box = null, pic = null;
const byId = id => R.find(r => r.id === id), flOf = id => FL.find(f => f.id === id);
const img = (src, alt) => `<img src="${src}" alt="${alt || ""}" onerror="this.parentNode.classList.add('noimg');this.remove()">`; // 缺图时留下文字

// 彩蛋贴纸：没点过是带英文的图（图加载不了就显示同义的本地文字），点了换成本地化的回复纸片，不叠在英文图上
const eggHTML = () => `<button class="vpEgg${said ? " said" : ""}" id="vpEgg" ${said ? "" : `aria-label="${esc(x("egg"))}"`} onclick="VP.joke()"><span class="in">${said ? "" : img(dir + "art/egg.webp")}<span class="slip" aria-live="polite">${said ? X[LANG].jokes[order[joke % 4]] : x("egg")}</span></span></button>`;
const homeHTML = () => `<div class="vpHero">${img(dir + "art/hero.webp", "SHAKE ONE")}<b aria-hidden="true">SHAKE<br><i>ONE</i></b>${eggHTML()}</div>
 <h2 class="vpQ">${x("q")}</h2>
 <div class="vpFl">${FL.map(f => `<button data-fl="${f.id}" onclick="VP.flavor('${f.id}')"><span style="display:contents">${img(dir + "art/" + f.id + ".webp")}</span>${x(f.id)}</button>`).join("")}</div>
 <button class="vpGo tilt" id="vpAny" onclick="VP.any()"><span aria-hidden="true">⚄</span>${x("any")}</button>
 <a class="vpDoor" id="vpDoor" href="tonight/"><span>${x("door")}\u00a0→</span><span class="pic">${img(dir + "art/door.webp")}</span></a>
 <button class="vpCab" id="vpCab" onclick="askMotion();doShake()"><span>${x("cab")}</span><span aria-hidden="true">›</span></button>
 <p class="vpSmall">${t("stAge")}</p>`;

const top = extra => `<div class="vpTop"><button class="vpBack" onclick="VP.back()">← ${x("back")}</button>${extra || ""}</div>`;
// 材料在酒柜里的状态：ok 够用 / low 有但不够 / no 没有
function state(g) {
  if (!isTracked(g.item)) return ALWAYS.includes(g.item) || S.mixers.includes(g.item) ? "ok" : "no";
  const n = stock(g.item); return n > 0 ? (n >= (g.ml || 0) ? "ok" : "low") : "no";
}
const stText = g => { const s = state(g); return s === "ok" ? "✓ " + x("have") : s === "low" ? x("low", Math.round(stock(g.item))) : x("no"); };
const amount = g => g.ml ? g.ml + " ml" : tp(g.qty);
const favBtn = id => { const on = FAV.includes(id); return `<button class="vpFav" id="vpFav" aria-pressed="${on}" onclick="VP.fav()">${on ? "♥ " + x("faved") : "♡ " + x("fav")}</button>`; };

function recipeView() {
  const r = byId(cur.id), f = cur.fl && flOf(cur.fl);
  return top(favBtn(r.id)) + `<div class="vpRc" data-drink="${r.id}" style="--fl:${f ? f.ink : TH.text}">
  <div class="vpPic"></div>
  <div class="vpPrintBar"><button class="vpGo" id="vpShare" onclick="openShare('${r.id}')">${x("share")}</button>
  ${f ? `<button class="vpOut" id="vpSwap" onclick="VP.flavor('${f.id}','swap')">${x("swap")} ↻</button>` : ""}</div>
  <details class="vpInventory" open><summary>${LANG==="th"?"วัตถุดิบในตู้":LANG==="en"?"Ingredients & stock":"配料与酒柜"}</summary>
  <div class="vpTx"><div class="fl">${f ? x(f.id) : r.tags.map(tp).join(" · ")}</div><h2>${rname(r)}</h2><div class="mt">${rsub(r)} · ${tp(r.glass)} · ${"★".repeat(r.difficulty)}</div></div>
  ${r.ingredients.map((g, i) => `<button class="vpLine" data-item="${g.item}" onclick="VP.item(${i})" title="${x("tap")}"><span>${ingName(g.item)}${g.optional ? ` <small style="display:inline">${t("optional")}</small>` : ""}<small class="${state(g)}">${stText(g)}</small></span><span class="n">${amount(g)} ›</span></button>`).join("")}
  <ol>${r.steps.map(s => `<li>${tp(s)}</li>`).join("")}</ol>
  </details>
  ${check(r).length ? "" : `<button class="vpOut" id="vpMade" onclick="makeIt('${r.id}')">${t("makeIt")}</button>`}
  ${f ? `<button class="vpOut" id="vpAgain" onclick="VP.home()">${x("again")} ↩</button>` : ""}</div>`;
}

const printURL = (id,lang=LANG) => dir+"press/"+id+"-"+lang+".jpg";
function poster(){
  const r=byId(cur.id), el=box.querySelector(".vpPic"), img=new Image();
  img.alt=rname(r); img.width=1080; img.height=1872;
  img.onload=()=>el.parentElement?.classList.add("vpReady");
  img.onerror=()=>{el.hidden=true};
  el.append(img); img.src=printURL(r.id);
}
// Use the same JPEG for the visible print, native share and download.
// Keep the original composer available for photo, text and QR customizations.
function pressHooks(){
  const composer=window.openShare, oldArt=window.showArt;
  window.showArt=function(r){
    if(!ALL.includes(r.id))return oldArt(r);
    if(artAP){artAP.destroy();artAP=null}
    artFor=r.id;
    const img=new Image();img.alt=rname(r);img.style.cssText="display:block;width:100%;height:auto";
    img.onerror=()=>{if(artFor===r.id && img.isConnected){hideArt();showMood(r)}};
    $("#artBox").replaceChildren(img);img.src=printURL(r.id);
    $("#artHint").textContent=t("tapAgain");$("#shakeZone").classList.add("art");return true;
  };
  window.openShare=function(id){
    if(!ALL.includes(id))return composer(id);
    const lang=LANG,url=printURL(id,lang);
    const st=shareState={id,photo:null,blob:null,url:null,ap:null,line:"press",qr:false,n:0};
    track("share_open",id);
    openSheet(backButton()+'<div id="vpProof"></div><button class="btn" id="shGo" disabled onclick="shareGo()">'+t("shShare")+'</button><button class="btn ghost" id="vpCompose">'+({zh:"自定义分享图",th:"ปรับแต่งภาพแชร์",en:"Customize share card"})[lang]+'</button>');
    const target=$("#vpProof"),img=new Image();img.alt=rname(byId(id));img.src=url;target.append(img);
    $("#vpCompose").onclick=()=>{closeSheet();composer(id)};
    fetch(url).then(res=>{if(!res.ok)throw Error();return res.blob()}).then(blob=>{
      if(shareState!==st)return;
      if(!blob.type.startsWith("image/"))throw Error();
      st.blob=blob;st.url=URL.createObjectURL(blob);$("#shGo").disabled=false;
    }).catch(()=>{if(shareState===st){target.textContent=t("shFail")}});
  };
}
function render() { box.innerHTML = view === "home" ? homeHTML() : view === "recipe" ? recipeView() : top(); if (view === "recipe") poster(); }
function go(v) { view = v; if (v === "home") said = false; document.documentElement.dataset.vp = v; render(); scrollTo(0, 0); }
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* 同口味换杯：按口味洗牌后轮着出，一轮完再洗，不会连着出同一杯。每次打开网页，第一杯先出 theme.json 里排第一的 */
const bags = {}, lastOf = {};
function draw(fid) {
  let b = bags[fid];
  if (!b) { const [a, ...rest] = flOf(fid).drinks; b = [a, ...shuffle(rest)]; }
  const no = id => id === cur.id || id === lastOf[fid]; // 屏幕上这杯、这个口味上次出的那杯，都不马上再出
  if (!b.some(id => !no(id))) b = b.concat(shuffle(flOf(fid).drinks.filter(id => !b.includes(id))));
  const id = b.splice(b.findIndex(id => !no(id)), 1)[0];
  bags[fid] = b; return id;
}
function open(id, fl, how) {
  const tab = document.documentElement.dataset.tab, from = tab !== "shake" ? tab : view === "recipe" ? cur.from : view;
  cur = { id, fl, from }; if (pic && pic.ap) pic.ap.destroy(); pic = null; if (fl) lastOf[fl] = id;
  if (how) track("shake", id, { theme: "vintage_press", pick: how });
  if (tab !== "shake") document.querySelector('nav button[data-t="shake"]').click();
  go("recipe");
}

const VP = window.VP = {
  home: () => go("home"),
  back() { const f = cur.from; if (view === "recipe" && (f === "cab" || f === "rec")) { go("home"); document.querySelector(`nav button[data-t="${f}"]`).click(); } else go(view === "recipe" && f === "shake" ? "shake" : "home"); },
  flavor(fid, how) { open(draw(fid), fid, how || fid); },
  any() { const p = ALL.filter(d => d !== cur.id), id = p[Math.floor(Math.random() * p.length)]; open(id, FL.find(f => f.drinks.includes(id)).id, "any"); }, // 全部酒款随机，不连续出同一杯
  open: id => open(id, null),
  fav() { toggleFav(cur.id); $("#vpFav").outerHTML = favBtn(cur.id); },
  joke() { // 只吐槽，不跳转；四句轮完再洗，不连着重复
    joke++; if (joke % 4 === 0) { const l = order[3]; do shuffle(order); while (joke && order[0] === l); }
    const e = $("#vpEgg"), im = e.querySelector("img"); said = true; if (im) im.remove(); e.classList.add("said"); e.removeAttribute("aria-label"); e.querySelector(".slip").textContent = X[LANG].jokes[order[joke % 4]];
  },
  item(i) {
    const g = byId(cur.id).ingredients[i], k = g.item, tr = isTracked(k), s = state(g);
    const own = tr ? S.bottles.filter(b => b.type === k) : [];
    openSheet(`<div class="vpSheet" id="vpItem"><h3>${ingName(k)}</h3>
     <div class="st">${x("use", amount(g))}<br><b class="${s}">${stText(g)}</b>${own.map(b => `<br>${esc(b.brand) || nm(k)} · ${x("left", Math.round(b.left))}`).join("")}</div>
     ${buyGuide(k)}
     ${tr || s === "no" ? `<button class="vpGo" id="vpAdd" onclick="${tr ? `addTyped('${k}')` : `VP.mixer('${k}')`}">${tr && own.length ? x("more") : x("add")}</button><p class="mute">${x(tr ? "addHint" : "mixHint")}</p>` : ""}
     <button class="btn ghost" onclick="closeSheet()">${x("close")}</button></div>`);
  },
  mixer(k) { if (!S.mixers.includes(k)) toggleMix(k); closeSheet(); toast(t("saved")); }
};

window.THEME_START = d => {
  dir = d; pressHooks();
  box = document.createElement("div"); box.id = "vp"; $("#t-shake").prepend(box);
  document.documentElement.dataset.tab = "shake";
  // 原来的摇一摇（按钮、晃手机、扫码进来的「摇一杯试试」）都转到酒柜模式那一屏
  const shake = window.doShake; window.doShake = () => { if (view !== "shake") go("shake"); shake(); };
  // 酒谱列表、收藏、差一样里点开的酒，也用大图酒谱页
  window.showRecipe = id => { closeSheet(); VP.open(id); };
  // 酒柜、语言变了，主题页跟着更新
  const all = window.renderAll; window.renderAll = () => { all(); render(); };
  document.querySelectorAll("nav button").forEach(n => n.addEventListener("click", () => { document.documentElement.dataset.tab = n.dataset.t; if (n.dataset.t === "shake") go("home"); }));
  go("home");
};
})();
