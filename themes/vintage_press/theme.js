/* Vintage Press（调酒）首页和样例酒谱页。由 src/template.html 的 loadTheme() 加载，直接用主页面的酒谱、酒柜、三语和分享功能。
   数据只写进原来的酒柜（editBottle / mixers），没有自己的存储。口味 → 样例酒见 theme.json 的 flavors。 */
(() => {
const X = {
zh: { q: "今晚，想喝点什么？", fresh: "清爽一点", sweet: "甜一点", rich: "浓郁一点", sour: "酸一点", any: "随便，听你的",
  egg: "喝酒？我从来不喝酒！", jokes: ["上次你也是这么说的。", "我替你的冰箱保密。", "那你收藏酒谱干什么？", "你最好是。"],
  door: "今晚不在家？", cab: "只用我酒柜里的酒摇一杯", classic: "换回经典版", back: "返回", again: "换个口味", share: "分享海报",
  use: "这一杯要用 {0}", have: "酒柜里有", low: "酒柜里只剩 {0} ml", no: "酒柜里还没有", left: "还剩 {0} ml", add: "我已经有了，放入酒柜",
  addHint: "下一步填品牌、容量和剩余量，点保存才会放进酒柜。", mixHint: "点了才会记到酒柜的辅料里。", more: "再加一瓶", close: "返回酒谱", tap: "点开看详情",
  shT: "分享预览", shNote: "这是构图样稿，清晰度还不是成品。", shSave: "保存预览图", shReal: "用现有海报分享（带二维码）" },
en: { q: "What are you in the mood for?", fresh: "Fresh", sweet: "Sweet", rich: "Rich", sour: "Sour", any: "Surprise me",
  egg: "Drink? Me? Never!", jokes: ["That's what you said last time.", "Your fridge's secret is safe with me.", "So why are you saving recipes?", "Sure. If you say so."],
  door: "Not home tonight?", cab: "Shake with only what's in my bar", classic: "Back to Classic", back: "Back", again: "Try another flavor", share: "Share the poster",
  use: "This drink needs {0}", have: "In your bar", low: "Only {0} ml left in your bar", no: "Not in your bar yet", left: "{0} ml left", add: "I have it, add to my bar",
  addHint: "Next, fill in brand, size and what's left. Nothing is added until you tap Save.", mixHint: "Added to your mixers only when you tap.", more: "Add another bottle", close: "Back to recipe", tap: "Tap for details",
  shT: "Share preview", shNote: "This is a layout draft, not final image quality.", shSave: "Save preview", shReal: "Share the current poster (with QR code)" },
th: { q: "คืนนี้อยากดื่มอะไรดี?", fresh: "สดชื่น", sweet: "หวาน", rich: "เข้มข้น", sour: "เปรี้ยว", any: "อะไรก็ได้ เลือกให้หน่อย",
  egg: "ดื่มเหรอ? ฉันไม่เคยดื่มเลย!", jokes: ["คราวที่แล้วก็พูดแบบนี้", "เรื่องในตู้เย็นของคุณ ฉันจะเก็บเป็นความลับ", "แล้วเก็บสูตรไว้ทำไมล่ะ?", "จ้า เชื่อก็ได้"],
  door: "คืนนี้ไม่อยู่บ้านเหรอ?", cab: "เขย่าจากของที่มีในบาร์ของฉัน", classic: "กลับไปแบบคลาสสิก", back: "กลับ", again: "เปลี่ยนรสชาติ", share: "แชร์โปสเตอร์",
  use: "แก้วนี้ใช้ {0}", have: "มีในบาร์แล้ว", low: "ในบาร์เหลือแค่ {0} ml", no: "ยังไม่มีในบาร์", left: "เหลือ {0} ml", add: "มีแล้ว เพิ่มเข้าบาร์",
  addHint: "ขั้นต่อไปกรอกยี่ห้อ ขนาด และปริมาณที่เหลือ ต้องกดบันทึกก่อนจึงจะเพิ่มเข้าบาร์", mixHint: "จะเพิ่มในมิกเซอร์เมื่อกดเท่านั้น", more: "เพิ่มอีกขวด", close: "กลับไปที่สูตร", tap: "แตะเพื่อดูรายละเอียด",
  shT: "ตัวอย่างรูปสำหรับแชร์", shNote: "นี่เป็นแบบร่าง ยังไม่ใช่ความคมชัดจริง", shSave: "บันทึกรูปตัวอย่าง", shReal: "แชร์โปสเตอร์ปัจจุบัน (มี QR code)" }
};
const x = (k, a) => X[LANG][k].replace("{0}", a);
const FL = THEMES.vintage_press.flavors, SHARE = { highball: "share.webp" }; // 目前只有高球有分享样稿
let dir = "", view = "home", cur = null, joke = -1, order = [0, 1, 2, 3], box = null;
const img = (f, alt) => `<img src="${dir}art/${f}" alt="${alt || ""}" onerror="this.parentNode.classList.add('noimg');this.remove()">`; // 缺图时留下文字

const homeHTML = () => `<div class="vpHero">${img("hero.webp", "SHAKE ONE")}<b aria-hidden="true">SHAKE<br><i>ONE</i></b></div>
 <h2 class="vpQ">${x("q")}</h2>
 <div class="vpFl">${FL.map(f => `<button data-fl="${f.id}" onclick="VP.flavor('${f.id}')"><span style="display:contents">${img(f.id + ".webp")}</span>${x(f.id)}</button>`).join("")}</div>
 <button class="vpGo tilt" id="vpAny" onclick="VP.any()"><span aria-hidden="true">⚄</span>${x("any")}</button>
 <button class="vpJoke" id="vpJoke" aria-live="polite" onclick="VP.joke()">${joke < 0 ? x("egg") : X[LANG].jokes[order[joke % 4]]}</button>
 <a class="vpDoor" id="vpDoor" href="tonight/"><span>${x("door")} →</span>${img("door.webp")}</a>
 <button class="vpCab" id="vpCab" onclick="askMotion();doShake()"><span>${x("cab")}</span><span aria-hidden="true">›</span></button>
 <div class="vpSmall"><span>${t("stAge")}</span><button onclick="setTheme('classic')">${x("classic")}</button></div>`;

const top = () => `<div class="vpTop"><button class="vpBack" onclick="VP.home()">← ${x("back")}</button></div>`;
// 材料在酒柜里的状态：ok 够用 / low 有但不够 / no 没有
function state(g) {
  if (!isTracked(g.item)) return ALWAYS.includes(g.item) || S.mixers.includes(g.item) ? "ok" : "no";
  const n = stock(g.item); return n > 0 ? (n >= (g.ml || 0) ? "ok" : "low") : "no";
}
const stText = g => { const s = state(g); return s === "ok" ? "✓ " + x("have") : s === "low" ? x("low", Math.round(stock(g.item))) : x("no"); };
const amount = g => g.ml ? g.ml + " ml" : tp(g.qty);

function recipeView() {
  const f = FL.find(v => v.id === cur), r = R.find(v => v.id === f.sample);
  return top() + `<div class="vpRc" style="--fl:${f.ink}">
  <div class="vpArt"><div class="pic">${img(r.id + ".webp")}<b>${r.nameEn}</b></div>
   <div class="tx"><div class="fl">${x(f.id)}</div><h2>${rname(r)}</h2><div class="mt">${rsub(r)}<br>${tp(r.glass)} · ${"★".repeat(r.difficulty)}</div></div></div>
  ${r.ingredients.map((g, i) => `<button class="vpLine" data-item="${g.item}" onclick="VP.item(${i})" title="${x("tap")}"><span>${ingName(g.item)}<small class="${state(g)}">${stText(g)}</small></span><span class="n">${amount(g)} ›</span></button>`).join("")}
  <ol>${r.steps.map(s => `<li>${tp(s)}</li>`).join("")}</ol>
  <button class="vpGo" id="vpShare" onclick="VP.share('${r.id}')">${x("share")}</button>
  ${check(r).length ? "" : `<button class="vpOut" id="vpMade" onclick="makeIt('${r.id}')">${t("makeIt")}</button>`}
  <button class="vpOut" onclick="VP.home()">${x("again")} ↩</button></div>`;
}
function render() { box.innerHTML = view === "home" ? homeHTML() : view === "recipe" ? recipeView() : top(); }
function go(v) { view = v; document.documentElement.dataset.vp = v; render(); scrollTo(0, 0); }

const VP = window.VP = {
  home: () => go("home"),
  flavor(id, how) { cur = id; const d = FL.find(f => f.id === id).sample; track("shake", d, { theme: "vintage_press", pick: how || id }); go("recipe"); },
  any() { const p = FL.filter(f => f.id !== cur); VP.flavor(p[Math.floor(Math.random() * p.length)].id, "any"); }, // 不连续出同一杯
  joke() { joke++; if (joke % 4 === 0) { const l = order[3]; do order.sort(() => Math.random() - .5); while (joke && order[0] === l); } $("#vpJoke").textContent = X[LANG].jokes[order[joke % 4]]; }, // 只吐槽，不跳转
  item(i) {
    const r = R.find(v => v.id === FL.find(f => f.id === cur).sample), g = r.ingredients[i], k = g.item, tr = isTracked(k), s = state(g);
    const own = tr ? S.bottles.filter(b => b.type === k) : [];
    openSheet(`<div class="vpSheet" id="vpItem"><h3>${ingName(k)}</h3>
     <div class="st">${x("use", amount(g))}<br><b class="${s}">${stText(g)}</b>${own.map(b => `<br>${esc(b.brand) || nm(k)} · ${x("left", Math.round(b.left))}`).join("")}</div>
     ${tr || s === "no" ? `<button class="vpGo" id="vpAdd" onclick="${tr ? `addTyped('${k}')` : `VP.mixer('${k}')`}">${tr && own.length ? x("more") : x("add")}</button><p class="mute">${x(tr ? "addHint" : "mixHint")}</p>` : ""}
     <button class="btn ghost" onclick="closeSheet()">${x("close")}</button></div>`);
  },
  mixer(k) { if (!S.mixers.includes(k)) toggleMix(k); closeSheet(); toast(t("saved")); },
  share(id) {
    if (!SHARE[id]) return openShare(id);
    const u = dir + "art/" + SHARE[id];
    openSheet(`<div class="vpSheet" id="vpShareBox"><h3>${x("shT")}</h3><img class="share" src="${u}" alt="${esc(R.find(r => r.id === id).nameEn)}" onerror="closeSheet();openShare('${id}')">
     <p class="mute">${x("shNote")}</p><a class="vpGo" download="${id}-preview.webp" href="${u}">${x("shSave")}</a>
     <button class="btn ghost" onclick="openShare('${id}')">${x("shReal")}</button></div>`);
  }
};

window.THEME_START = d => {
  dir = d;
  box = document.createElement("div"); box.id = "vp"; $("#t-shake").prepend(box);
  const b = document.createElement("div"); b.className = "vpBrand"; b.textContent = "CAERUM"; $("header .row").prepend(b);
  // 原来的摇一摇（按钮、晃手机、扫码进来的「摇一杯试试」）都转到酒柜模式那一屏
  const shake = window.doShake; window.doShake = () => { if (view !== "shake") go("shake"); shake(); };
  // 酒柜、语言变了，主题页跟着更新
  const all = window.renderAll; window.renderAll = () => { all(); render(); };
  document.querySelectorAll("nav button").forEach(n => n.addEventListener("click", () => { document.documentElement.dataset.tab = n.dataset.t; if (n.dataset.t === "shake") go("home"); }));
  document.documentElement.dataset.tab = "shake"; go("home");
};
})();
