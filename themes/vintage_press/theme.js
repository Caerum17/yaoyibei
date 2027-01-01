/* Vintage Press（调酒）首页和酒谱页。由 src/template.html 的 loadTheme() 加载，直接用主页面的酒谱、酒柜、三语和收藏。
   酒谱是整张复古印刷海报 press/<酒谱 id>-<语言>.webp：酒名、用量、步骤都印在图上，下面只留能操作的材料、库存和按钮；
   图没到手（断网又没看过）才把这些文字显示出来。旧的艺术海报只在「自定义分享图」里用。
   酒柜只通过原来的 editBottle / toggleMix 写入。口味 → 酒见 theme.json 的 flavors[].drinks（第一款每次打开先出）。 */
(() => {
const X = {
zh: { q: "今晚，想喝点什么？", fresh: "清爽一点", sweet: "甜一点", rich: "浓郁一点", sour: "酸一点", any: "随便，听你的",
  egg: "我戒酒了。明天生效。", jokes: ["上次你也是这么说的。", "我替你的冰箱保密。", "那你收藏酒谱干什么？", "你最好是。"],
  door: "今晚不在家？", cab: "只用我酒柜里的酒摇一杯", back: "返回", swap: "同口味换一杯", again: "换个口味", share: "分享海报", fav: "收藏", faved: "已收藏",
  use: "这一杯要用 {0}", have: "酒柜里有", low: "酒柜里只剩 {0} ml", no: "酒柜里还没有", left: "还剩 {0} ml", add: "我已经有了，放入酒柜",
  addHint: "下一步填品牌、容量和剩余量，点保存才会放进酒柜。", mixHint: "点了才会记到酒柜的辅料里。", more: "再加一瓶", close: "返回酒谱", tap: "点开看详情", stock: "材料与库存" },
en: { q: "What are you in the mood for?", fresh: "Fresh", sweet: "Sweet", rich: "Rich", sour: "Sour", any: "Surprise me",
  egg: "I quit drinking. Effective tomorrow.", jokes: ["That's what you said last time.", "Your fridge's secret is safe with me.", "So why are you saving recipes?", "Sure. If you say so."],
  door: "Not home tonight?", cab: "Shake with only what's in my bar", back: "Back", swap: "Another one like this", again: "Try another flavor", share: "Share the poster", fav: "Save", faved: "Saved",
  use: "This drink needs {0}", have: "In your bar", low: "Only {0} ml left in your bar", no: "Not in your bar yet", left: "{0} ml left", add: "I have it, add to my bar",
  addHint: "Next, fill in brand, size and what's left. Nothing is added until you tap Save.", mixHint: "Added to your mixers only when you tap.", more: "Add another bottle", close: "Back to recipe", tap: "Tap for details", stock: "Ingredients & stock" },
th: { q: "คืนนี้อยากดื่มอะไรดี?", fresh: "สดชื่น", sweet: "หวาน", rich: "เข้มข้น", sour: "เปรี้ยว", any: "อะไรก็ได้ เลือกให้หน่อย",
  egg: "ฉันเลิกเหล้าแล้ว เริ่มพรุ่งนี้", jokes: ["คราวที่แล้วก็พูดแบบนี้", "เรื่องในตู้เย็นของคุณ ฉันจะเก็บเป็นความลับ", "แล้วเก็บสูตรไว้ทำไมล่ะ?", "จ้า เชื่อก็ได้"],
  door: "คืนนี้ไม่อยู่บ้านเหรอ?", cab: "เขย่าจากของที่มีในบาร์ของฉัน", back: "กลับ", swap: "ขออีกแก้วรสเดียวกัน", again: "เปลี่ยนรสชาติ", share: "แชร์โปสเตอร์", fav: "บันทึก", faved: "บันทึกแล้ว",
  use: "แก้วนี้ใช้ {0}", have: "มีในบาร์แล้ว", low: "ในบาร์เหลือแค่ {0} ml", no: "ยังไม่มีในบาร์", left: "เหลือ {0} ml", add: "มีแล้ว เพิ่มเข้าบาร์",
  addHint: "ขั้นต่อไปกรอกยี่ห้อ ขนาด และปริมาณที่เหลือ ต้องกดบันทึกก่อนจึงจะเพิ่มเข้าบาร์", mixHint: "จะเพิ่มในมิกเซอร์เมื่อกดเท่านั้น", more: "เพิ่มอีกขวด", close: "กลับไปที่สูตร", tap: "แตะเพื่อดูรายละเอียด", stock: "วัตถุดิบและของในบาร์" }
};
const x = (k, a) => X[LANG][k].replace("{0}", a);
const TH = THEMES.vintage_press, FL = TH.flavors, ALL = FL.flatMap(f => f.drinks);
let dir = "", view = "home", cur = { id: null, fl: null, from: "home" }, joke = -1, said = false, order = [0, 1, 2, 3], box = null;
const byId = id => R.find(r => r.id === id), flOf = id => FL.find(f => f.id === id);

// 首页是一整张按语言印好的主图（1080×1740），真正的按钮透明地叠在上面，位置跟着图走（见 theme.css）。
// 图还在下载（wait）：原位先显示按钮文字；图打不开（noPlate）：换成普通的文字按钮
const homeHTML = () => `<div class="vpCover">
 <img class="vpPlate" src="${dir}art/home-${LANG}.webp" alt="Shake One" width="1080" height="1740" onload="VP.plate(this,1)" onerror="VP.plate(this,0)">
 <button id="vpEgg" class="vpEgg${said?' said':''}" onclick="VP.joke()"><span class="in"><span class="slip" aria-live="polite">${said?X[LANG].jokes[order[joke%4]]:x("egg")}</span></span></button>
 <h2 class="vpQ">${x("q")}</h2>
 <div class="vpFl">${['fresh','sweet','rich','sour'].map(k=>`<button data-fl="${k}" onclick="VP.flavor('${k}')">${x(k)}</button>`).join('')}</div>
 <button class="vpGo" id="vpAny" onclick="VP.any()">${x("any")}</button>
 <a class="vpDoor" id="vpDoor" href="tonight/">${x("door")}</a>
 </div>
 <button class="vpCab" id="vpCab" onclick="askMotion();doShake()"><span>${x("cab")}</span><span aria-hidden="true">›</span></button>
 <p class="vpSmall">${t("stAge")}</p>`;

const top = extra => `<div class="vpTop"><button class="vpBack" onclick="VP.back()">← ${x("back")}</button>${extra || ""}</div>`;
// 材料在酒柜里的状态：ok 够用 / low 有但不够 / no 没有
function state(g) {
  if (!isTracked(g.item)) return ALWAYS.includes(g.item) || S.mixers.includes(g.item) ? "ok" : "no";
  const n = stock(g.item); return n > 0 ? (n >= (g.ml || 0) ? "ok" : "low") : "no";
}
const stText = g => { const s = state(g); return s === "ok" ? "✓ " + x("have") : s === "low" ? x("low", Math.round(stock(g.item))) : x("no"); };
const amount = g => g.ml ? g.ml + " ml" : tp(g.qty, g.item);
const favBtn = id => { const on = FAV.includes(id); return `<button class="vpFav" data-id="${id}" aria-pressed="${on}" onclick="VP.fav('${id}')">${on ? "♥ " + x("faved") : "♡ " + x("fav")}</button>`; };

/* 酒谱海报。换过图就把 PRESS_V 加一（见 tools/press_sync.py）：带版本号的图 sw.js 直接用缓存，不用每次等网络 */
const PRESS_V = 2, W = 1080, H = 1872, prints = {};
const printURL = id => `${dir}press/${id}-${LANG}.webp?v=${PRESS_V}`;
// 同一张海报只建一次：酒柜变了重画页面时原样放回去，不闪、不重新下载。at：recipe 酒谱页 / shake 酒柜模式，各用各的，不互相抢
function print(r, at) {
  const k = `${at}-${r.id}-${LANG}`; let p = prints[k];
  if (!p || p.state === "bad") {
    for (const o in prints) if (!prints[o].el.isConnected) delete prints[o]; // 只留屏幕上的，不占内存
    const im = new Image(), el = document.createElement("div"); p = prints[k] = { state: "wait", el, im };
    const set = s => { if (p.state === "ok" || prints[k] !== p) return; p.state = s; document.querySelectorAll(`.vpRc[data-print="${k}"]`).forEach(e => { e.dataset.state = s; }); el.dataset.state = s; };
    el.className = "vpPic"; el.innerHTML = `<b>${esc(rname(r))}</b>`;
    im.alt = rname(r); im.width = W; im.height = H; im.decoding = "async";
    im.onload = () => set("ok"); im.onerror = () => { im.remove(); set("bad"); };
    setTimeout(() => { if (p.state === "wait") set("slow"); }, 6000); // 网慢：先把文字给出来，图到了再收起
    im.src = printURL(r.id); el.append(im);
  }
  return p;
}
// 海报下面的材料和库存。酒谱页和「只用我酒柜里的酒摇」共用
function panel(r, at, fl) {
  const p = print(r, at);
  return `<div class="vpRc" data-drink="${r.id}" data-print="${at}-${r.id}-${LANG}" data-state="${p.state}"${fl ? ` style="--fl:${fl.ink}"` : ""}>
  <div class="vpTx vpDup"><h2>${rname(r)}</h2><div class="mt">${rsub(r)} · ${tp(r.glass)} · ${"★".repeat(r.difficulty)}</div></div>
  <h3 class="vpStock">${x("stock")}</h3>
  ${r.ingredients.map((g, i) => `<button class="vpLine" data-item="${g.item}" onclick="VP.item(${i},'${r.id}')" title="${x("tap")}"><span>${ingName(g.item)}${g.optional ? ` <small style="display:inline">${t("optional")}</small>` : ""}<small class="${state(g)}">${stText(g)}</small></span><span class="n"><span class="vpDup">${amount(g)} </span>›</span></button>`).join("")}
  <ol class="vpDup">${r.steps.map(s => `<li>${tp(s, r.id)}</li>`).join("")}</ol>
  ${check(r).length ? "" : `<button class="vpOut vpMade" onclick="makeIt('${r.id}')">${t("makeIt")}</button>`}</div>`;
}
function recipeView() {
  const r = byId(cur.id), f = cur.fl && flOf(cur.fl);
  return top(favBtn(r.id)) + `<div id="vpPic"></div>
  <div class="vpBar"><button class="vpGo" id="vpShare" onclick="openShare('${r.id}')">${x("share")}</button>${f ? `<button class="vpOut" id="vpSwap" onclick="VP.flavor('${f.id}','swap')">${x("swap")} ↻</button>` : ""}</div>
  ${panel(r, "recipe", f)}${f ? `<button class="vpOut" id="vpAgain" onclick="VP.home()">${x("again")} ↩</button>` : ""}`;
}

/* 接管主页面的三处：摇出来的海报、海报下面的配方、默认分享 */
function hooks() {
  window.showArt = r => {
    if (artAP) { artAP.destroy(); artAP = null; }
    artFor = r.id; $("#artBox").replaceChildren(print(r, "shake").el);
    $("#artHint").textContent = t("tapAgain"); $("#shakeZone").classList.add("art"); return true;
  };
  // 二维码落地页（noCheck）仍是朋友分享的那张艺术海报，配方照旧
  const html = window.recipeHTML;
  window.recipeHTML = (r, withMake, noCheck) => noCheck ? html(r, withMake, noCheck)
    : `<div class="vpBar"><button class="vpGo" onclick="openShare('${r.id}')">${x("share")}</button>${favBtn(r.id)}</div>` + panel(r, "shake");
  // 只切换本次分享的格式，不换界面主题，不写酒柜。
  const original = window.openShare;
  window.openShare = (id, mode = "press") => {
    const picker = '<div class="shRow" style="margin-top:10px">' +
      ["press", "original"].map(key => '<button type="button" data-format="'+key+'" aria-pressed="'+(key===mode)+'" class="btn '+(key===mode?'':'ghost')+'">'+t(key==="press"?"shRecipe":"shOriginal")+'</button>').join("") + '</div>';
    function bindPicker(){
      document.querySelectorAll("#sheet [data-format]").forEach(btn => {
        btn.onclick = () => {
          if (btn.dataset.format === mode) return;
          closeSheet();
          window.openShare(id,btn.dataset.format);
        };
      });
    }
    if (mode === "original") { original(id,picker); bindPicker(); return; }
    const r = byId(id), st = shareState = { id, photo: null, blob: null, url: null, ap: null, line: "press", qr: false, n: 0 }; track("share_open", id);
    openSheet(`${backButton()}<h3 style="margin:0">${t("shTitle")}</h3>
    ${picker}
    <div id="vpProof"><div class="shWait">${t("shMaking")}</div></div>
    <button class="btn" id="shGo" onclick="shareGo()" disabled>${t("shShare")}</button>
    <p class="mute">${t("shHint")}</p>`);
    bindPicker();
    const im = new Image(); im.alt = rname(r); im.width = W; im.height = H; im.src = printURL(id);
    // 网页里是 WebP（小），发出去的转成 JPEG：LINE、微信和各家相册都认
    im.decode().then(() => {
      if (shareState !== st) return; $("#vpProof").replaceChildren(im);
      const c = document.createElement("canvas"); c.width = W; c.height = H; c.getContext("2d").drawImage(im, 0, 0, W, H);
      return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error("jpeg")), "image/jpeg", .92));
    }).then(b => {
      if (shareState !== st) return;
      st.blob = b; st.url = URL.createObjectURL(b);
      const can = navigator.canShare && navigator.canShare({ files: [shareFile(st)] });
      $("#shGo").textContent = t(can ? "shShare" : "shSave"); $("#shGo").disabled = false;
    }).catch(() => { if (shareState === st && !st.blob) $("#vpProof").innerHTML = `<div class="shWait">${t("shFail")}</div>`; });
  };
}
function render() {
  box.innerHTML = view === "home" ? homeHTML() : view === "recipe" ? recipeView() : top();
  if (view === "home") { const im = $(".vpPlate"); setTimeout(() => { if (im.isConnected && !im.complete) im.parentElement.classList.add("wait"); }, 200); }
  else if (view === "recipe") $("#vpPic").replaceWith(print(byId(cur.id), "recipe").el);
  else if (view === "shake") { const e = document.querySelector("#result .vpRc"); if (e) { const r = byId(e.dataset.drink); $("#result").innerHTML = recipeHTML(r, true); if (artFor === r.id) showArt(r); } } // 刚加了酒：库存状态跟着变
}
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
  cur = { id, fl, from }; if (fl) lastOf[fl] = id;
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
  fav(id) { toggleFav(id); document.querySelectorAll(".vpFav").forEach(e => { if (e.dataset.id === id) e.outerHTML = favBtn(id); }); },
  plate(im, ok) { const c = im.parentElement.classList; c.remove("wait"); c.toggle("noPlate", !ok); },
  joke() { // 只吐槽，不跳转；四句轮完再洗，不连着重复
    joke++; if (joke % 4 === 0) { const l = order[3]; do shuffle(order); while (joke && order[0] === l); }
    const e = $("#vpEgg"); said = true; e.classList.add("said"); e.querySelector(".slip").textContent = X[LANG].jokes[order[joke % 4]];
  },
  item(i, id) {
    const g = byId(id).ingredients[i], k = g.item, tr = isTracked(k), s = state(g);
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
  dir = d; hooks();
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
