/* Vintage Press（调酒）首页、酒谱页和分享图。由 src/template.html 的 loadTheme() 加载，直接用主页面的酒谱、酒柜、三语、收藏和文案库。
   酒柜只通过原来的 editBottle / toggleMix 写入。口味 → 酒见 theme.json 的 flavors[].drinks（第一款每次打开先出）。 */
(() => {
const X = {
zh: { q: "今晚，想喝点什么？", fresh: "清爽一点", sweet: "甜一点", rich: "浓郁一点", sour: "酸一点", any: "随便，听你的",
  egg: "我戒酒了。明天生效。", jokes: ["上次你也是这么说的。", "我替你的冰箱保密。", "那你收藏酒谱干什么？", "你最好是。"],
  door: "今晚不在家？", cab: "只用我酒柜里的酒摇一杯", back: "返回", swap: "同口味换一杯", again: "换个口味", share: "分享海报", fav: "收藏", faved: "已收藏",
  use: "这一杯要用 {0}", have: "酒柜里有", low: "酒柜里只剩 {0} ml", no: "酒柜里还没有", left: "还剩 {0} ml", add: "我已经有了，放入酒柜",
  addHint: "下一步填品牌、容量和剩余量，点保存才会放进酒柜。", mixHint: "点了才会记到酒柜的辅料里。", more: "再加一瓶", close: "返回酒谱", tap: "点开看详情",
  shT: "分享预览", f45: "4:5 图片", f916: "9:16 竖屏", next: "换一句", hide: "隐藏文案", show: "显示文案", shReal: "加自己的照片或自己写一句", scan: "扫码看做法" },
en: { q: "What are you in the mood for?", fresh: "Fresh", sweet: "Sweet", rich: "Rich", sour: "Sour", any: "Surprise me",
  egg: "I quit drinking. Effective tomorrow.", jokes: ["That's what you said last time.", "Your fridge's secret is safe with me.", "So why are you saving recipes?", "Sure. If you say so."],
  door: "Not home tonight?", cab: "Shake with only what's in my bar", back: "Back", swap: "Another one like this", again: "Try another flavor", share: "Share the poster", fav: "Save", faved: "Saved",
  use: "This drink needs {0}", have: "In your bar", low: "Only {0} ml left in your bar", no: "Not in your bar yet", left: "{0} ml left", add: "I have it, add to my bar",
  addHint: "Next, fill in brand, size and what's left. Nothing is added until you tap Save.", mixHint: "Added to your mixers only when you tap.", more: "Add another bottle", close: "Back to recipe", tap: "Tap for details",
  shT: "Share preview", f45: "4:5 post", f916: "9:16 story", next: "Another line", hide: "Hide the line", show: "Show the line", shReal: "Add my photo or write my own line", scan: "Scan for the recipe" },
th: { q: "คืนนี้อยากดื่มอะไรดี?", fresh: "สดชื่น", sweet: "หวาน", rich: "เข้มข้น", sour: "เปรี้ยว", any: "อะไรก็ได้ เลือกให้หน่อย",
  egg: "ฉันเลิกเหล้าแล้ว เริ่มพรุ่งนี้", jokes: ["คราวที่แล้วก็พูดแบบนี้", "เรื่องในตู้เย็นของคุณ ฉันจะเก็บเป็นความลับ", "แล้วเก็บสูตรไว้ทำไมล่ะ?", "จ้า เชื่อก็ได้"],
  door: "คืนนี้ไม่อยู่บ้านเหรอ?", cab: "เขย่าจากของที่มีในบาร์ของฉัน", back: "กลับ", swap: "ขออีกแก้วรสเดียวกัน", again: "เปลี่ยนรสชาติ", share: "แชร์โปสเตอร์", fav: "บันทึก", faved: "บันทึกแล้ว",
  use: "แก้วนี้ใช้ {0}", have: "มีในบาร์แล้ว", low: "ในบาร์เหลือแค่ {0} ml", no: "ยังไม่มีในบาร์", left: "เหลือ {0} ml", add: "มีแล้ว เพิ่มเข้าบาร์",
  addHint: "ขั้นต่อไปกรอกยี่ห้อ ขนาด และปริมาณที่เหลือ ต้องกดบันทึกก่อนจึงจะเพิ่มเข้าบาร์", mixHint: "จะเพิ่มในมิกเซอร์เมื่อกดเท่านั้น", more: "เพิ่มอีกขวด", close: "กลับไปที่สูตร", tap: "แตะเพื่อดูรายละเอียด",
  shT: "ตัวอย่างรูปสำหรับแชร์", f45: "4:5 โพสต์", f916: "9:16 สตอรี่", next: "เปลี่ยนข้อความ", hide: "ซ่อนข้อความ", show: "แสดงข้อความ", shReal: "ใส่รูปของฉันหรือเขียนเอง", scan: "สแกนดูสูตร" }
};
const x = (k, a) => X[LANG][k].replace("{0}", a);
const TH = THEMES.vintage_press, FL = TH.flavors, ALL = FL.flatMap(f => f.drinks);
// 主题自己的插画：四口味 12 款都有，art/<酒谱 id>.webp，4:5。图上印了英文名，所以页面和分享图不再重复写英文名
const ART = Object.fromEntries(ALL.map(id => [id, id + ".webp"]));
let dir = "", view = "home", cur = { id: null, fl: null, from: "home" }, joke = -1, said = false, order = [0, 1, 2, 3], box = null, photoShare = null;
const byId = id => R.find(r => r.id === id), flOf = id => FL.find(f => f.id === id);
const artURL = id => ART[id] ? dir + "art/" + ART[id] : "art/posters/" + id + "/poster.webp";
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
  <div class="vpPic">${img(artURL(r.id), esc(r.nameEn))}<b>${esc(r.nameEn)}</b></div>
  <div class="vpTx"><div class="fl">${f ? x(f.id) : r.tags.map(tp).join(" · ")}</div><h2>${rname(r)}</h2><div class="mt">${ART[r.id] && LANG !== "en" ? "" : rsub(r) + " · "}${tp(r.glass)} · ${"★".repeat(r.difficulty)}</div></div>
  ${r.ingredients.map((g, i) => `<button class="vpLine" data-item="${g.item}" onclick="VP.item(${i})" title="${x("tap")}"><span>${ingName(g.item)}${g.optional ? ` <small style="display:inline">${t("optional")}</small>` : ""}<small class="${state(g)}">${stText(g)}</small></span><span class="n">${amount(g)} ›</span></button>`).join("")}
  <ol>${r.steps.map(s => `<li>${tp(s)}</li>`).join("")}</ol>
  <button class="vpGo" id="vpShare" onclick="VP.share('${r.id}')">${x("share")}</button>
  ${f ? `<button class="vpOut" id="vpSwap" onclick="VP.flavor('${f.id}','swap')">${x("swap")} ↻</button>` : ""}
  ${check(r).length ? "" : `<button class="vpOut" id="vpMade" onclick="makeIt('${r.id}')">${t("makeIt")}</button>`}
  ${f ? `<button class="vpOut" id="vpAgain" onclick="VP.home()">${x("again")} ↩</button>` : ""}</div>`;
}
function render() { box.innerHTML = view === "home" ? homeHTML() : view === "recipe" ? recipeView() : top(); }
function go(v) { view = v; if (v === "home") said = false; document.documentElement.dataset.vp = v; render(); scrollTo(0, 0); }
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* 同口味换杯：三款洗牌后轮着出，一轮完再洗，不会连着出同一杯。每次打开网页，第一杯先出 theme.json 里排第一的 */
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

/* ---------- 分享图：纸面版式，画布 1080×1350（4:5）或 1080×1920（9:16）。插画按比例放进框里，不拉伸；文案、酒名、二维码在下面的纸上，不压画 ---------- */
const FONTS = [["VP Serif SC", "noto-serif-sc-500.woff2"], ["VP Serif TH", "noto-serif-thai-500.woff2"], ["VP Serif", "cormorant-garamond-600.woff2"]];
let fontsP = null;
const loadFonts = () => fontsP || (fontsP = Promise.all(FONTS.map(([n, f]) => new FontFace(n, `url(art/fonts/${f})`).load().then(v => document.fonts.add(v)).catch(() => {}))));
const FAM = () => (LANG === "en" ? '"VP Serif",' : "") + '"VP Serif TH","VP Serif SC","Songti SC",Georgia,serif', DISP = 'Impact,"Arial Black",system-ui,sans-serif';
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// 把文案切成段，每段带相对字号（文案库的 segments / visual_weight；没有就整句一段）
function parts(e) {
  const s = e.segments && e.segments[LANG], w = e.visual_weight && e.visual_weight[LANG];
  return Array.isArray(s) && s.length ? s.map((v, i) => ({ t: v.trim(), w: w && w[i] || 1 })) : [{ t: e[LANG], w: 1 }];
}
const seg = s => window.Intl && Intl.Segmenter ? [...new Intl.Segmenter(LANG, { granularity: "word" }).segment(s)].map(v => v.segment) : LANG === "en" ? s.split(/(?<= )/) : [...s];
function wrap(c, s, max) {
  const out = []; let l = "";
  for (const w of seg(s)) { // 标点不放行首
    if (l && c.measureText((l + w).trimEnd()).width > max && !/^[，。！？、；：,.!?;:’”」』)]/.test(w)) { out.push(l.trim()); l = w.trimStart(); } else l += w;
  }
  if (l.trim()) out.push(l.trim()); return out;
}
const MAIN = 44, SUB = 36; // 1080 宽画布上主字、副字的下限
// 在 w×h 里排文案：从大字号往下试，放得下就用；最小还放不下返回 null
function layLine(c, e, w, h, max) {
  const lh = LANG === "th" ? 1.5 : 1.35; let best = null;
  for (let s = max; s >= MAIN; s -= 2) {
    if (best && s < best.s * .78) break;
    const ls = parts(e).flatMap(p => { const z = p.w < 1 ? Math.max(SUB, Math.round(s * p.w)) : s; c.font = `${z}px ${FAM()}`; return wrap(c, p.t, w).map(v => ({ t: v, z, wd: c.measureText(v).width })); });
    const H = ls.reduce((a, l) => a + l.z * lh, 0);
    if (H <= h && ls.every(l => l.wd <= w) && (!best || ls.length < best.ls.length)) best = { ls, H, lh, s }; // 稍小一点就能少折一行的，用小的，免得最后一行只剩一个词
  }
  return best;
}
function drawQR(c, url, X0, Y0, W) {
  const q = qrcode(0, "M"); q.addData(url); q.make();
  const n = q.getModuleCount(), cell = Math.floor(W * .86 / n), o = Math.round((W - cell * n) / 2);
  c.fillStyle = "#fffaf0"; c.fillRect(X0, Y0, W, W); c.strokeStyle = TH.border; c.lineWidth = 3; c.strokeRect(X0, Y0, W, W); c.fillStyle = TH.border;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) c.fillRect(X0 + o + j * cell, Y0 + o + i * cell, cell, cell);
}
const BOXES = { // m 边距；top 刊头；pic 插画框；band 文案区；9:16 上下留出快拍界面会盖住的地方
  "4:5": { W: 1080, H: 1350, m: 60, head: 52, pic: [134, 820], picBare: [134, 980], band: 984, bandBare: 1144, end: 1300, max: 62 },
  "9:16": { W: 1080, H: 1920, m: 60, head: 170, pic: [250, 1140], picBare: [250, 1200], band: 1430, bandBare: 1490, end: 1690, max: 72 } };
const hasName = st => LANG !== "en" || !st.printed;
const lineH = st => { const b = BOXES[st.fmt]; return b.end - b.band - (hasName(st) ? 84 : 0); }; // 文案能用的高度，留出酒名那一行
async function drawShare(st) {
  const r = byId(st.id), b = BOXES[st.fmt], cv = document.createElement("canvas"), c = cv.getContext("2d"), bare = !st.show; cv.width = b.W; cv.height = b.H;
  c.fillStyle = TH.background; c.fillRect(0, 0, b.W, b.H); c.imageSmoothingQuality = "high";
  c.fillStyle = c.strokeStyle = TH.border; c.textBaseline = "alphabetic";
  c.font = `900 50px ${DISP}`; c.fillText("CAERUM", b.m, b.head + 40);
  c.font = "700 28px system-ui,sans-serif"; c.textAlign = "right"; c.fillText("SHAKE ONE", b.W - b.m, b.head + 38); c.textAlign = "left"; c.fillRect(b.m, b.head + 56, b.W - 2 * b.m, 4);
  // 插画：等比放进框里，居中，不拉伸
  const [py, ph] = bare ? b.picBare : b.pic, sh = st.img.naturalHeight, sw = st.img.naturalWidth, k = Math.min((b.W - 2 * b.m) / sw, ph / sh), w = Math.round(sw * k), h = Math.round(sh * k), px = Math.round((b.W - w) / 2), y0 = Math.round(py + (ph - h) / 2);
  c.drawImage(st.img, 0, 0, sw, sh, px, y0, w, h); c.lineWidth = 3; c.strokeRect(px, y0, w, h);
  // 下面：左边文案和酒名，右边二维码。插画上已经印了英文名，所以英文版不再写酒名，中文、泰文只写本地名
  const by = bare ? b.bandBare : b.band, q = bare ? Math.min(180, b.end - by) : 212, tw = b.W - 2 * b.m - q - 36, name = hasName(st) ? rname(r) : "", small = "system-ui,'Noto Sans Thai',Thonburi,Loma,sans-serif";
  drawQR(c, st.url(), b.W - b.m - q, by, q);
  c.fillStyle = TH.secondary; c.font = `600 ${bare ? SUB : 28}px ${small}`;
  if (bare) c.fillText(x("scan"), b.m, by + q / 2 + (name ? 52 : 12), tw); else { c.textAlign = "center"; c.fillText(x("scan"), b.W - b.m - q / 2, by + q + 40, q + 30); c.textAlign = "left"; }
  if (name) { c.fillStyle = st.ink; let z = 52; do { c.font = `900 ${z}px system-ui,"PingFang SC","Noto Sans Thai",Thonburi,Loma,sans-serif`; z -= 2; } while (c.measureText(name).width > tw && z >= MAIN); c.fillText(name, b.m, bare ? by + q / 2 - 8 : b.end - 18, tw); }
  let line = null;
  if (!bare && st.line) { const L = line = layLine(c, st.line, tw, lineH(st), b.max); if (L) { let y = by; c.fillStyle = TH.text; for (const l of L.ls) { c.font = `${l.z}px ${FAM()}`; c.fillText(l.t, b.m, y + l.z * L.lh * .76); y += l.z * L.lh; } } }
  VP._last = { W: b.W, H: b.H, pic: { w, h, ratio: sw / sh, full: sh === st.img.naturalHeight }, url: st.url(), name, line: line && { main: Math.max(...line.ls.map(l => l.z)), min: Math.min(...line.ls.map(l => l.z)), lh: line.lh, bottom: by + line.H, limit: b.end - (name ? 84 : 0) } }; // 测试用
  return new Promise((ok, no) => cv.toBlob(v => v ? ok(v) : no(new Error("blob")), "image/jpeg", .92));
}
let sh = null;
async function shareRender() {
  const st = sh, n = ++st.n, go = $("#vpShGo"); if (!go) return; go.disabled = true; $("#vpShNext").disabled = !st.show || st.pool.length < 2;
  $("#vpShHide").textContent = st.show ? x("hide") : x("show"); document.querySelectorAll("[data-fmt]").forEach(e => e.setAttribute("aria-pressed", e.dataset.fmt === st.fmt));
  try {
    const blob = await drawShare(st); if (sh !== st || n !== st.n || !$("#vpShBox")) return;
    if (st.src) URL.revokeObjectURL(st.src); st.src = URL.createObjectURL(blob); st.file = new File([blob], `shake-one-${st.id}-${st.fmt.replace(":", "x")}.jpg`, { type: "image/jpeg" });
    $("#vpShBox").innerHTML = `<img src="${st.src}" alt="${esc(rname(byId(st.id)))}" data-ready="${st.fmt}">`;
    st.can = !!(navigator.canShare && navigator.canShare({ files: [st.file] })); go.textContent = st.can ? t("shShare") : t("shSave"); go.disabled = false;
  } catch (e) { if (sh === st && $("#vpShBox")) $("#vpShBox").textContent = t("shFail"); }
}

const VP = window.VP = {
  home: () => go("home"),
  back() { const f = cur.from; if (view === "recipe" && (f === "cab" || f === "rec")) { go("home"); document.querySelector(`nav button[data-t="${f}"]`).click(); } else go(view === "recipe" && f === "shake" ? "shake" : "home"); },
  flavor(fid, how) { open(draw(fid), fid, how || fid); },
  any() { const p = ALL.filter(d => d !== cur.id), id = p[Math.floor(Math.random() * p.length)]; open(id, FL.find(f => f.drinks.includes(id)).id, "any"); }, // 12 款里随机，不连续出同一杯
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
     ${tr || s === "no" ? `<button class="vpGo" id="vpAdd" onclick="${tr ? `addTyped('${k}')` : `VP.mixer('${k}')`}">${tr && own.length ? x("more") : x("add")}</button><p class="mute">${x(tr ? "addHint" : "mixHint")}</p>` : ""}
     <button class="btn ghost" onclick="closeSheet()">${x("close")}</button></div>`);
  },
  mixer(k) { if (!S.mixers.includes(k)) toggleMix(k); closeSheet(); toast(t("saved")); },
  share(id) {
    if (!ART_POSTERS.includes(id) && !ART[id]) return photoShare(id);
    if (sh && sh.src) URL.revokeObjectURL(sh.src);
    const f = FL.find(v => v.drinks.includes(id));
    const st = sh = { id, fmt: "4:5", show: true, n: 0, pool: [], i: 0, line: null, img: null, printed: !!ART[id], ink: f ? f.ink : TH.text, src: null,
      // 二维码和原来的分享图同一套链接；隐藏文案时 c=u，朋友打开只看到海报
      url: () => SHARE_URL + "?d=" + id + "&l=" + LANG + "&c=" + (st.show && st.line ? cshort(st.line.id) : "u") };
    track("share_open", id, { theme: "vintage_press" });
    openSheet(`<div class="vpSheet" id="vpShareBox"><h3>${x("shT")}</h3><div class="vpShBox" id="vpShBox">${t("shMaking")}</div>
     <div class="vpSeg"><button data-fmt="4:5" onclick="VP.fmt('4:5')" aria-pressed="true">${x("f45")}</button><button data-fmt="9:16" onclick="VP.fmt('9:16')" aria-pressed="false">${x("f916")}</button></div>
     <div class="vpSeg"><button id="vpShNext" onclick="VP.nextLine()" disabled>${x("next")}</button><button id="vpShHide" onclick="VP.toggleLine()">${x("hide")}</button></div>
     <button class="vpGo" id="vpShGo" onclick="VP.export()" disabled>${t("shSave")}</button><button class="lnk" onclick="VP.photo('${id}')">${x("shReal")}</button></div>`);
    const own = fetch("art/posters/" + id + "/copy.json").then(v => v.ok ? v.json() : null).catch(() => null);
    Promise.all([loadImg(artURL(id)).catch(() => { st.printed = false; return loadImg("art/posters/" + id + "/poster.webp"); }), own, loadLib(), loadFonts()]).then(([im, cp, lib]) => {
      if (sh !== st) return; st.img = im;
      const c = document.createElement("canvas").getContext("2d"), b = BOXES["4:5"], fits = e => layLine(c, e, b.W - 2 * b.m - 248, lineH(st), b.max);
      const ok = e => e && e.id && e[LANG], rest = lib.filter(e => ok(e) && (!cp || e.id !== cp.id) && (!(e.drinks || []).length || e.drinks.includes(id)));
      // 这款酒自己的文案在前，通用的随机排后；放不下的不用，不改字
      st.pool = [...(ok(cp) ? [cp] : []), ...rest.filter(e => (e.drinks || []).length), ...shuffle(rest.filter(e => !(e.drinks || []).length))].filter(fits);
      st.line = st.pool[0] || null; return shareRender();
    }).catch(() => { if (sh === st && $("#vpShBox")) $("#vpShBox").textContent = t("shFail"); });
  },
  fmt(f) { if (sh && sh.img && sh.fmt !== f) { sh.fmt = f; shareRender(); } },
  nextLine() { if (sh && sh.img && sh.pool.length > 1) { sh.i = (sh.i + 1) % sh.pool.length; sh.line = sh.pool[sh.i]; track("line_next", sh.id); shareRender(); } },
  toggleLine() { if (sh && sh.img) { sh.show = !sh.show; shareRender(); } },
  photo(id) { sh = null; photoShare(id); },
  export() {
    const st = sh; if (!st || !st.file) return; track("share_done", st.id, { theme: "vintage_press", fmt: st.fmt, line: st.show ? "preset" : "none", how: st.can ? "share" : "save" });
    if (st.can) { navigator.share({ files: [st.file] }).catch(() => {}); return; }
    const a = document.createElement("a"); a.href = st.src; a.download = st.file.name; document.body.appendChild(a); a.click(); a.remove();
  }
};

window.THEME_START = d => {
  dir = d;
  box = document.createElement("div"); box.id = "vp"; $("#t-shake").prepend(box);
  const b = document.createElement("div"); b.className = "vpBrand"; b.textContent = "CAERUM"; $("header .row").prepend(b);
  document.documentElement.dataset.tab = "shake";
  // 原来的摇一摇（按钮、晃手机、扫码进来的「摇一杯试试」）都转到酒柜模式那一屏
  const shake = window.doShake; window.doShake = () => { if (view !== "shake") go("shake"); shake(); };
  // 酒谱列表、收藏、差一样里点开的酒，也用大图酒谱页；做完一杯后的分享也用新的分享图
  window.showRecipe = id => { closeSheet(); VP.open(id); };
  photoShare = window.openShare; window.openShare = id => VP.share(id);
  // 酒柜、语言变了，主题页跟着更新
  const all = window.renderAll; window.renderAll = () => { all(); render(); };
  document.querySelectorAll("nav button").forEach(n => n.addEventListener("click", () => { document.documentElement.dataset.tab = n.dataset.t; if (n.dataset.t === "shake") go("home"); }));
  go("home");
};
})();
