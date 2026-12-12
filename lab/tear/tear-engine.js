/* 摇一杯 · 撕纸引擎 TearPoster v0.1
 * 与美术资产分离：引擎只认 config（见 compositions.js），不含任何正式美术。
 * 坐标：config 里一律用海报的相对坐标（0~1），角度用屏幕坐标（0°=向右，90°=向下）。
 * 用法：
 *   const tp = new TearPoster(el, config, {onProgress(p){}, onComplete(){}, debug:false});
 *   tp.reset(); tp.finish(); tp.destroy(); tp.progress
 */
(function (global) {
  'use strict';

  // ---------- 小工具 ----------
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function noise1D(rand, n) { // 平滑值噪声，返回 f(u) u∈[0,1] → [-1,1]
    var k = []; for (var i = 0; i <= n; i++) k.push(rand() * 2 - 1);
    return function (u) {
      var x = Math.max(0, Math.min(0.9999, u)) * n, i = Math.floor(x), f = x - i;
      f = f * f * (3 - 2 * f);
      return k[i] * (1 - f) + k[i + 1] * f;
    };
  }
  // 不规则间距的噪声：节点间距随机，避免出现规律的波浪
  function noiseIrr(rand, n) {
    var xs = [0], ys = [rand() * 2 - 1], x = 0;
    while (x < 1) { x += (0.2 + rand() * 1.8) / n; xs.push(x); ys.push(rand() * 2 - 1); }
    return function (u) {
      var lo = 0, hi = xs.length - 1;
      while (hi - lo > 1) { var m = (lo + hi) >> 1; if (xs[m] <= u) lo = m; else hi = m; }
      var f = (u - xs[lo]) / (xs[hi] - xs[lo] || 1); f = f * f * (3 - 2 * f);
      return ys[lo] * (1 - f) + ys[hi] * f;
    };
  }
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  var RAD = Math.PI / 180;

  // 用半平面 nx*x+ny*y <= c 裁剪多边形（Sutherland–Hodgman，单边）
  function clipHalf(poly, nx, ny, c) {
    var out = [], n = poly.length; if (!n) return out;
    for (var i = 0; i < n; i++) {
      var a = poly[i], b = poly[(i + 1) % n];
      var da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c;
      if (da <= 0) out.push(a);
      if ((da <= 0) !== (db <= 0)) {
        var t = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  }
  function pathPoly(ctx, poly) {
    ctx.moveTo(poly[0][0], poly[0][1]);
    for (var i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
    ctx.closePath();
  }

  var STYLE_ID = 'tear-engine-style';
  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style'); s.id = STYLE_ID;
    s.textContent =
      '.tp{position:relative;touch-action:pan-y pinch-zoom;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
      '.tp-under{position:absolute;inset:0;background-size:cover;background-position:center}' +
      '.tp-reveal{position:absolute;pointer-events:none;will-change:opacity,filter,transform}' +
      '.tp-reveal .l1{white-space:pre-line;font-weight:800;line-height:1.35;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-box-decoration-break:clone}' +
      '.tp-reveal .l2{white-space:pre-line;margin-top:.5em;line-height:1.5;opacity:.8}' +
      '.tp-reveal.done{transition:opacity .9s,filter .9s,transform .9s;opacity:1!important;filter:none!important;transform:none!important}' +
      '.tp canvas{position:absolute;pointer-events:none}';
    document.head.appendChild(s);
  }

  function TearPoster(el, config, opts) {
    injectStyle();
    this.el = el; this.cfg = config; this.opts = opts || {};
    this.debug = !!this.opts.debug;
    el.classList.add('tp');
    el.innerHTML = '';
    var u = config.under || {};
    this.underEl = document.createElement('div'); this.underEl.className = 'tp-under';
    this.underEl.style.backgroundColor = u.color || '#e9e1d2';
    if (u.image) this.underEl.style.backgroundImage = 'url("' + u.image + '")';
    el.appendChild(this.underEl);

    // 隐藏文字：可以一块，也可以多块（每块绑定某个撕口、显示 l1 / l2）
    var rv = config.reveal == null ? {} : config.reveal;
    this.reveals = (Array.isArray(rv) ? rv : [rv]).map(function (r) {
      var e = document.createElement('div'); e.className = 'tp-reveal';
      var lines = r.lines || ['l1', 'l2'];
      e.innerHTML = lines.map(function (l) { return '<div class="' + l + '"></div>'; }).join('');
      e.style.textAlign = r.align || 'left';
      var g = r.gradient || ['#f2b84b', '#ff7a8a'];
      var l1 = e.querySelector('.l1');
      if (l1) l1.style.backgroundImage = 'linear-gradient(' + (r.gradientAngle || 90) + 'deg,' + g.join(',') + ')';
      var l2 = e.querySelector('.l2');
      if (l2 && r.color2) l2.style.color = r.color2;
      if (l2 && lines[0] === 'l2') { l2.style.marginTop = '0'; l2.style.opacity = '1'; }
      if (r.rotate) e.style.rotate = r.rotate + 'deg';
      if (typeof r.font === 'string') e.style.fontFamily = r.font;
      if (r.weight && l1) l1.style.fontWeight = r.weight;
      if (r.tracking) e.style.letterSpacing = r.tracking + 'em';
      if (r.vertical) { e.style.writingMode = 'vertical-rl'; e.style.height = 'auto'; }
      if (r.color && l1) { l1.style.backgroundImage = 'none'; l1.style.color = r.color; }
      el.appendChild(e);
      return { r: r, el: e };
    });
    this.revealEl = this.reveals.length ? this.reveals[0].el : null;

    this.canvas = document.createElement('canvas');
    el.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');

    this.tears = (config.tears || []).map(function (t) {
      return { c: t, D: 0, h: 0, ang: t.angle * RAD, done: false, k: t.lift == null ? 0.6 : t.lift };
    });
    this.progress = 0; this.completed = false;
    this._raf = 0; this._anims = []; this._hintT0 = performance.now(); this._touched = false;
    this._frames = []; // 帧时间（调试）

    var self = this;
    this.img = new Image();
    this.img.decoding = 'async';
    this.img.onload = function () { self._buildPoster(); self._kick(); };
    this.img.src = config.image;
    var pb = (config.paper || {}).backImage;
    if (pb) {
      this._backImg = new Image();
      this._backImg.onload = function () { self._buildBackImg(); self._kick(); };
      this._backImg.src = pb;
    }

    this._onDown = this._down.bind(this); this._onMove = this._move.bind(this); this._onUp = this._up.bind(this);
    el.addEventListener('pointerdown', this._onDown);
    el.addEventListener('pointermove', this._onMove);
    el.addEventListener('pointerup', this._onUp);
    el.addEventListener('pointercancel', this._onUp);
    // 手指按在纸角附近才拦截滚动；按在海报其他位置，页面照常上下滚动
    this._onTouch = function (e) {
      if (self._drag) { e.preventDefault(); return; }
      if (e.type === 'touchstart' && e.touches.length === 1 && self._hit(self._local(e.touches[0]))) e.preventDefault();
    };
    el.addEventListener('touchstart', this._onTouch, { passive: false });
    el.addEventListener('touchmove', this._onTouch, { passive: false });
    this._reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this._ro = new ResizeObserver(function () { self._layout(); });
    this._ro.observe(el);
    this._layout();
  }

  TearPoster.prototype.setText = function (l1, l2, lang) {
    this.lang = lang || this.lang || 'zh';
    var self = this;
    this.reveals.forEach(function (R) {
      var a = R.el.querySelector('.l1'), b = R.el.querySelector('.l2'), r = R.r;
      if (a) a.textContent = l1 || ''; if (b) b.textContent = l2 || '';
      R.el.lang = self.lang;
      // 按语言选字体、行高（泰语有上下标，行高至少 1.5）
      if (r.font && typeof r.font === 'object') R.el.style.fontFamily = r.font[self.lang] || r.font.zh || '';
      var lh = r.lineHeight && typeof r.lineHeight === 'object' ? r.lineHeight[self.lang] : r.lineHeight;
      if (self.lang === 'th') lh = Math.max(lh || 1.55, 1.5);
      if (a) a.style.lineHeight = lh || '';
      // 副句（l2）单独的层级：字号、字距、缩进、字重、颜色
      var c2 = r.l2;
      if (b && c2) {
        if (c2.font) b.style.fontFamily = typeof c2.font === 'object' ? (c2.font[self.lang] || c2.font.zh) : c2.font;
        if (c2.weight) b.style.fontWeight = c2.weight;
        b.style.letterSpacing = self.lang === 'th' ? '0' : (c2.tracking || 0) + 'em';
        if (c2.color) b.style.color = c2.color;
        b.style.opacity = c2.opacity == null ? 1 : c2.opacity;
      }
    });
    this._fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { self._fit(); });
    if (document.fonts && !this._fontHook) { this._fontHook = function () { self._fit(); }; document.fonts.addEventListener('loadingdone', this._fontHook); }
  };
  // 字号自适应：超出文字区高度就逐步缩小，最小到 minSize
  TearPoster.prototype._fit = function () {
    if (!this.W) return;
    var W = this.W, H = this.H;
    this.reveals.forEach(function (R) {
      var r = R.r, size = (r.size || 0.064) * W, min = (r.minSize || r.size || 0.064) * W;
      var b = R.el.querySelector('.l2'), c2 = r.l2, base = (r.size || 0.064) * W;
      var apply = function () {
        R.el.style.fontSize = size + 'px';
        if (b && c2) {
          var k = size / base;
          b.style.fontSize = (c2.size || 0.03) * W * k + 'px';
          b.style.marginTop = (c2.marginTop == null ? 0.03 : c2.marginTop) * W * k + 'px';
          b.style.paddingLeft = (c2.indent || 0) * W + 'px';
          b.style.lineHeight = '1.5';
        }
      };
      apply();
      if (!r.h) return;
      var maxH = r.h * H, guard = 0;
      while (R.el.scrollHeight > maxH && size > min && guard++ < 30) { size = Math.max(min, size * 0.94); apply(); }
      R.fitted = size / W;
    });
  };

  TearPoster.prototype._layout = function () {
    var W = this.el.clientWidth, H = this.el.clientHeight;
    if (!W || !H) return;
    this.W = W; this.H = H;
    this.M = Math.round(Math.max(W, H) * 0.35);
    this.dpr = Math.min(2, global.devicePixelRatio || 1);
    var cw = W + 2 * this.M, ch = H + 2 * this.M;
    this.canvas.width = Math.round(cw * this.dpr); this.canvas.height = Math.round(ch * this.dpr);
    this.canvas.style.width = cw + 'px'; this.canvas.style.height = ch + 'px';
    this.canvas.style.left = -this.M + 'px'; this.canvas.style.top = -this.M + 'px';
    this.reveals.forEach(function (R) {
      var r = R.r, rs = R.el.style;
      rs.left = (r.x == null ? 0.1 : r.x) * W + 'px'; rs.top = (r.y == null ? 0.4 : r.y) * H + 'px'; rs.width = (r.w || 0.8) * W + 'px';
      if (r.h) rs.maxHeight = 'none';
      var l2 = R.el.querySelector('.l2'); if (l2) l2.style.fontSize = r.lines && r.lines[0] === 'l2' ? '1em' : '0.55em';
    });
    this._fit();
    this._buildGeometry();
    this._buildBack();
    this._buildBackImg();
    if (this.img.complete && this.img.naturalWidth) this._buildPoster();
    this._kick();
  };

  // 海报本体：只画一次到离屏画布
  TearPoster.prototype._buildPoster = function () {
    if (!this.W) return;
    var c = this._poster || (this._poster = document.createElement('canvas'));
    c.width = Math.round(this.W * this.dpr); c.height = Math.round(this.H * this.dpr);
    var x = c.getContext('2d'), iw = this.img.naturalWidth || 800, ih = this.img.naturalHeight || 1000;
    var s = Math.max(c.width / iw, c.height / ih); // cover
    x.drawImage(this.img, (c.width - iw * s) / 2, (c.height - ih * s) / 2, iw * s, ih * s);
    this._posterReady = true;
  };

  TearPoster.prototype._buildBackImg = function () {
    var im = this._backImg; if (!im || !im.naturalWidth || !this.W) return;
    var pat = this.ctx.createPattern(im, 'repeat');
    var sc = this.W / im.naturalWidth;
    if (pat.setTransform && global.DOMMatrix) pat.setTransform(new DOMMatrix().scaleSelf(sc, sc));
    this._backImgPat = pat;
  };

  // 纸背纹理（纤维 + 颗粒），做成 pattern
  TearPoster.prototype._buildBack = function () {
    var p = this.cfg.paper || {};
    var S = 180, c = document.createElement('canvas'); c.width = c.height = S;
    var x = c.getContext('2d'), rand = mulberry32(99);
    x.fillStyle = p.back || '#ece4d4'; x.fillRect(0, 0, S, S);
    var gr = p.grain || 0; // 纸背颗粒强度（0~1），粗纸可以调高
    for (var i = 0; i < 1400 * (1 + gr * 3); i++) {
      var sz = rand() < gr * 0.4 ? 2 : 1;
      x.fillStyle = 'rgba(0,0,0,' + (rand() * 0.05 * (1 + gr * 3)) + ')';
      x.fillRect(rand() * S, rand() * S, sz, sz);
      x.fillStyle = 'rgba(255,255,255,' + (rand() * 0.08 * (1 + gr * 2)) + ')';
      x.fillRect(rand() * S, rand() * S, sz, sz);
    }
    x.strokeStyle = p.fiber || 'rgba(120,100,70,.18)'; x.lineWidth = 0.6;
    for (var j = 0; j < 70; j++) {
      var a = rand() * Math.PI, l = 4 + rand() * 14, px = rand() * S, py = rand() * S;
      x.beginPath(); x.moveTo(px, py);
      x.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + rand() * 3, py + Math.sin(a) * l * 0.5 + rand() * 3, px + Math.cos(a) * l, py + Math.sin(a) * l);
      x.stroke();
    }
    this._backPat = this.ctx.createPattern(c, 'repeat');
  };

  // 撕裂通道：沿方向 d 的一条带锯齿边缘的带子
  TearPoster.prototype._buildGeometry = function () {
    var W = this.W, H = this.H, diag = Math.hypot(W, H);
    this.tears.forEach(function (T) {
      var c = T.c, rand = mulberry32(c.seed || 1);
      var O = [c.origin[0] * W, c.origin[1] * H];
      var a = c.angle * RAD, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
      var L = (c.length || 0.6) * diag;
      var w0 = (c.width ? c.width[0] : 0.3) * W / 2, w1 = (c.width ? c.width[1] : 0.25) * W / 2;
      var jag = c.jag == null ? 0.18 : c.jag;
      var nl = noise1D(rand, 7), nr = noise1D(rand, 7), drift = noise1D(rand, 3);
      var jf = (c.jagFine == null ? 0 : c.jagFine) * W / 360;
      var fl = noiseIrr(rand, 22), fr = noiseIrr(rand, 22), fl2 = noiseIrr(rand, 60), fr2 = noiseIrr(rand, 60), fl3 = noiseIrr(rand, 150), fr3 = noiseIrr(rand, 150);
      var rwl = noiseIrr(rand, 30), rwr = noiseIrr(rand, 30), notchL = 0, notchR = 0;
      var jit = c.jagFine ? 0.9 : 2.4;
      var t0 = -0.25 * L, step = 3.5, N = Math.ceil((L - t0) / step);
      var left = [], right = [], fibL = [], fibR = [];
      for (var i = 0; i <= N; i++) {
        var t = t0 + (L - t0) * i / N, u = clamp(t / L, 0, 1);
        var base = lerp(w0, w1, u), rr = c.endRound || 0;
        if (rr > 0 && u > 1 - rr) { var q = (u - (1 - rr)) / rr; base *= Math.sqrt(Math.max(0, 1 - q * q)) * 0.92 + 0.08; } // 撕口末端收圆
        var off = drift(u) * base * 0.35 * (c.wander == null ? 1 : c.wander);
        // 偶尔出现的小缺口/断裂
        if (jf && rand() < 0.025) notchL = (1 + rand() * 3) * jf; if (jf && rand() < 0.025) notchR = (1 + rand() * 3) * jf;
        notchL *= 0.6; notchR *= 0.6;
        var j1 = (rand() - 0.5) * jit + jf * (3.2 * fl(u) + 1.5 * fl2(u) + 0.7 * fl3(u)) - notchL;
        var j2 = (rand() - 0.5) * jit + jf * (3.2 * fr(u) + 1.5 * fr2(u) + 0.7 * fr3(u)) + notchR; // 细碎毛边
        var sl = off + base * (1 + jag * nl(u)) + j1, sr = off - base * (1 + jag * nr(u)) + j2;
        left.push({ t: t, p: [O[0] + d[0] * t + n[0] * sl, O[1] + d[1] * t + n[1] * sl], rw: 0.55 + 0.75 * rwl(u) + (rand() - 0.5) * 0.4 });
        right.push({ t: t, p: [O[0] + d[0] * t + n[0] * sr, O[1] + d[1] * t + n[1] * sr], rw: 0.55 + 0.75 * rwr(u) + (rand() - 0.5) * 0.4 });
        fibL.push([rand(), rand(), rand()]); fibR.push([rand(), rand(), rand()]);
      }
      // 末端锯齿收口
      var capL = left[left.length - 1].p, capR = right[right.length - 1].p, cap = [];
      for (var k = 1; k < 8; k++) {
        var f = k / 8, wob = (rand() - 0.5) * 8 + Math.sin(f * Math.PI) * 6;
        cap.push([lerp(capL[0], capR[0], f) + d[0] * wob, lerp(capL[1], capR[1], f) + d[1] * wob]);
      }
      var poly = left.map(function (q) { return q.p; }).concat(cap, right.slice().reverse().map(function (q) { return q.p; }));
      T.O = O; T.d = d; T.L = L; T.left = left; T.right = right; T.fibL = fibL; T.fibR = fibR; T.poly = poly;
      if (!T.D && !T.h) T.h = 0;
    });
  };

  // 当前撕开区域（露出底层的洞）
  TearPoster.prototype._hole = function (T) {
    var W = this.W, H = this.H, ux = Math.cos(T.ang), uy = Math.sin(T.ang);
    var p = T.poly;
    p = clipHalf(p, -1, 0, 0); p = clipHalf(p, 1, 0, W); p = clipHalf(p, 0, -1, 0); p = clipHalf(p, 0, 1, H);
    var c = ux * T.O[0] + uy * T.O[1] + T.h;
    p = clipHalf(p, ux, uy, c);
    // 已经撕开但平躺的部分不算洞：洞只到折线
    return { poly: p, u: [ux, uy], c: c };
  };

  TearPoster.prototype._tip = function (T) {
    var h = Math.max(T.h, this._hintH(T));
    var f = 1 + T.k;
    return [T.O[0] + f * h * Math.cos(T.ang), T.O[1] + f * h * Math.sin(T.ang)];
  };
  TearPoster.prototype._hintH = function (T) {
    if (T.touched || T.done || T.D > 0 || this.completed || this.cfg.hint === false) return 0;
    var base = Math.min(this.W, this.H) * 0.045, t = (performance.now() - this._hintT0) / 1000;
    var wig = this._reduced ? 0.6 : 0.5 + 0.5 * Math.sin(t * 2.6);
    return base * (0.75 + 0.5 * wig * wig);
  };

  // ---------- 交互 ----------
  TearPoster.prototype._local = function (e) {
    var r = this.el.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  TearPoster.prototype._hit = function (P) {
    if (this.completed || !this.W) return null;
    var best = null, bd = 1e9, R = Math.max(56, this.W * 0.14);
    for (var i = 0; i < this.tears.length; i++) {
      var T = this.tears[i]; if (T.done) continue;
      var tip = this._tip(T), tx = clamp(tip[0], 8, this.W - 8), ty = clamp(tip[1], 8, this.H - 8);
      var dd = Math.min(Math.hypot(P[0] - tip[0], P[1] - tip[1]), Math.hypot(P[0] - tx, P[1] - ty));
      if (dd < R && dd < bd) { bd = dd; best = T; }
    }
    return best;
  };
  TearPoster.prototype._down = function (e) {
    if (this.completed || this._drag) return;
    var P = this._local(e), best = this._hit(P);
    if (!best) return;
    e.preventDefault();
    this._touched = true; best.touched = true;
    this._anims = this._anims.filter(function (a) { return a.T !== best; });
    var tip = this._tip(best);
    this._drag = { T: best, id: e.pointerId, off: [tip[0] - P[0], tip[1] - P[1]] };
    try { this.el.setPointerCapture(e.pointerId); } catch (_) {}
    this._move(e);
  };
  TearPoster.prototype._move = function (e) {
    var g = this._drag; if (!g || e.pointerId !== g.id) return;
    var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    var ev = evs && evs.length ? evs[evs.length - 1] : e;
    var P = this._local(ev), T = g.T, c = T.c;
    var vx = P[0] + g.off[0] - T.O[0], vy = P[1] + g.off[1] - T.O[1];
    var a0 = c.angle * RAD, va = Math.atan2(vy, vx), da = Math.atan2(Math.sin(va - a0), Math.cos(va - a0));
    var mb = (c.maxBend == null ? 22 : c.maxBend) * RAD, dc = clamp(da, -mb, mb);
    var len = Math.hypot(vx, vy), proj = len * Math.cos(da - dc);
    T.ang = a0 + dc;
    T.k = c.lift == null ? 0.6 : c.lift; // 拉起时纸片离开桌面，有透视缩短
    T.h = clamp(proj / (1 + T.k), 0, T.L);
    // 撕裂深度只增不减（纸撕开了就合不回去）；倾斜时按通道方向折算
    T.D = Math.max(T.D, Math.min(T.L, T.h / Math.max(0.6, Math.cos(dc))));
    this._update();
    this._kick();
  };
  TearPoster.prototype._up = function (e) {
    var g = this._drag; if (!g || e.pointerId !== g.id) return;
    this._drag = null;
    var T = g.T, c = T.c, need = c.complete == null ? 0.7 : c.complete;
    if (T.D / T.L >= need) {
      this._finishTear(T, 520);
    } else {
      // 没撕够：纸片稍微回弹落下，但已撕开的裂口保留
      this._animate(T, T.h * 0.72, T.ang, 420, 0.85);
    }
  };

  TearPoster.prototype._finishTear = function (T, ms) {
    var c = T.c, f = c.final == null ? 0.9 : c.final;
    var ang = c.finalBend != null ? (c.angle + c.finalBend) * RAD : T.ang, hTo = Math.max(T.h, f * T.L);
    if (c.finalFold) {
      // 美术直接给最终折线的两个端点：由此算出折线方向和位置
      var A = [c.finalFold[0][0] * this.W, c.finalFold[0][1] * this.H], B = [c.finalFold[1][0] * this.W, c.finalFold[1][1] * this.H];
      var lx = B[0] - A[0], ly = B[1] - A[1], ln = Math.hypot(lx, ly) || 1, nx = ly / ln, ny = -lx / ln;
      if (nx * (A[0] - T.O[0]) + ny * (A[1] - T.O[1]) < 0) { nx = -nx; ny = -ny; }
      ang = Math.atan2(ny, nx);
      var a0 = c.angle * RAD; ang = a0 + Math.atan2(Math.sin(ang - a0), Math.cos(ang - a0));
      hTo = nx * (A[0] - T.O[0]) + ny * (A[1] - T.O[1]);
    }
    T.done = true; T.tipT = 0; T.tipT0 = performance.now(); T.tipMs = ms;
    T.D = Math.max(T.D, Math.min(T.L, hTo / Math.max(0.5, Math.cos(ang - c.angle * RAD))));
    if (this._reduced) ms = 0;
    this._animate(T, hTo, ang, ms, c.finalLift == null ? 0.95 : c.finalLift);
    this._update();
  };

  TearPoster.prototype._animate = function (T, hTo, angTo, ms, kTo) {
    this._anims = this._anims.filter(function (a) { return a.T !== T; });
    this._anims.push({ T: T, h0: T.h, h1: hTo, a0: T.ang, a1: angTo, k0: T.k, k1: kTo == null ? T.k : kTo, t0: performance.now(), ms: ms });
    this._kick();
  };

  TearPoster.prototype._update = function () {
    var self = this, sum = 0;
    this.tears.forEach(function (T) {
      var need = T.c.complete == null ? 0.7 : T.c.complete;
      sum += T.done ? 1 : clamp(T.D / T.L / need, 0, 1);
    });
    var p = this.tears.length ? sum / this.tears.length : 0;
    var mode = this.cfg.need || 'all';
    var done = mode === 'any' ? this.tears.some(function (T) { return T.done; }) : this.tears.every(function (T) { return T.done; });
    if (mode === 'any' && done) p = 1;
    this.progress = p;
    // 隐藏文字：随撕裂逐渐浮现（渐变 + 模糊上浮 + 淡入）
    if (!this.completed) {
      this.reveals.forEach(function (R) {
        var q = p;
        if (R.r.tear != null && self.tears[R.r.tear]) {
          var T = self.tears[R.r.tear], nd = T.c.complete == null ? 0.7 : T.c.complete;
          q = T.done ? 1 : clamp(T.D / T.L / nd, 0, 1);
        }
        var k = smooth(0.12, 0.95, q), rs = R.el.style;
        rs.opacity = k.toFixed(3);
        if (!self._reduced) {
          rs.filter = 'blur(' + ((1 - k) * 7).toFixed(2) + 'px)';
          rs.transform = 'translateY(' + ((1 - k) * 14).toFixed(1) + 'px)';
        }
      });
    }
    if (this.opts.onProgress) this.opts.onProgress(p);
    if (done && !this.completed) {
      this.completed = true;
      this.reveals.forEach(function (R) { R.el.classList.add('done'); });
      // 其余撕口也一起落到最终构图
      this.tears.forEach(function (T) { if (!T.done && T.c.autoFinish !== false && mode === 'all') self._finishTear(T, 600); });
      if (this.opts.onComplete) setTimeout(function () { self.opts.onComplete(); }, 450);
    }
  };

  // 直接显示最终构图（例如用户点“跳过”或减少动态效果）
  TearPoster.prototype.finish = function () {
    var self = this;
    this._touched = true;
    this.tears.forEach(function (T) { if (!T.done) self._finishTear(T, 500); });
  };

  TearPoster.prototype.reset = function () {
    this.tears.forEach(function (T) { T.D = 0; T.h = 0; T.ang = T.c.angle * RAD; T.done = false; T.touched = false; T.tipT = null; T.k = T.c.lift == null ? 0.6 : T.c.lift; });
    this.completed = false; this._touched = false; this._anims = []; this._drag = null;
    this._hintT0 = performance.now();
    this.reveals.forEach(function (R) { R.el.classList.remove('done'); });
    this._update();
    this._kick();
  };

  TearPoster.prototype.destroy = function () {
    cancelAnimationFrame(this._raf); this._ro.disconnect();
    this.el.removeEventListener('pointerdown', this._onDown);
    this.el.removeEventListener('pointermove', this._onMove);
    this.el.removeEventListener('pointerup', this._onUp);
    this.el.removeEventListener('pointercancel', this._onUp);
    this.el.removeEventListener('touchstart', this._onTouch);
    this.el.removeEventListener('touchmove', this._onTouch);
    if (this._fontHook && document.fonts) document.fonts.removeEventListener('loadingdone', this._fontHook);
    this.el.innerHTML = ''; this.el.classList.remove('tp');
  };

  TearPoster.prototype.setDebug = function (v) { this.debug = !!v; this._kick(); };

  // ---------- 渲染 ----------
  TearPoster.prototype._kick = function () {
    if (this._raf) return;
    var self = this;
    this._raf = requestAnimationFrame(function (now) { self._raf = 0; self._frame(now); });
  };

  TearPoster.prototype._frame = function (now) {
    if (this._lastNow) { this._frames.push(now - this._lastNow); if (this._frames.length > 120) this._frames.shift(); }
    this._lastNow = now;
    var self = this, busy = false;
    this._anims = this._anims.filter(function (a) {
      var t = a.ms > 0 ? clamp((now - a.t0) / a.ms, 0, 1) : 1, e = easeOut(t);
      a.T.h = lerp(a.h0, a.h1, e);
      a.T.ang = lerp(a.a0, a.a1, e);
      a.T.k = lerp(a.k0, a.k1, e);
      a.T.D = Math.max(a.T.D, Math.min(a.T.L, a.T.h));
      busy = true;
      return t < 1;
    });
    if (busy) this._update();
    this._draw();
    var self2 = this, hinting = !this.completed && this.cfg.hint !== false && this.tears.some(function (T) { return self2._hintH(T) > 0; });
    if (busy || hinting || this._drag) this._kick(); else this._lastNow = 0;
  };

  TearPoster.prototype._draw = function () {
    var ctx = this.ctx, W = this.W, H = this.H, dpr = this.dpr, M = this.M;
    if (!W) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, M * dpr, M * dpr);
    if (!this._posterReady) return;
    var paper = this.cfg.paper || {}, core = paper.core || '#fbf8f1';
    var self = this;
    // 有效折线：没被摸过时用“翘角提示”
    var states = this.tears.map(function (T) {
      var hh = Math.max(T.h, self._hintH(T));
      var saveH = T.h; T.h = hh;
      var hole = self._hole(T);
      T.h = saveH;
      return { T: T, h: hh, hole: hole, D: Math.max(T.D, hh) };
    });

    // 1) 海报
    ctx.drawImage(this._poster, 0, 0, W, H);

    // 2) 撕口的纸芯白边：洞边缘画粗线（挖洞后只剩海报一侧的一半）；
    //    已撕开但平躺的部分只是一条细缝
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    states.forEach(function (s) {
      if (s.D <= 0) return;
      var ux = s.hole.u[0], uy = s.hole.u[1], c = s.hole.c;
      var nn = [-s.T.d[1], s.T.d[0]];
      [[s.T.left, 1], [s.T.right, -1]].forEach(function (pk) {
        var side = pk[0], sg = pk[1];
        var open = [], flat = [];
        for (var i = 0; i < side.length; i++) {
          if (side[i].t > s.D) break;
          var p = side[i].p;
          if (ux * p[0] + uy * p[1] <= c) open.push(side[i]); else { if (!flat.length && open.length) flat.push(open[open.length - 1].p); flat.push(p); }
        }
        if (open.length > 1) {
          // 纸芯白边：宽度沿边缘起伏的带子（洞那一侧稍后被挖掉）
          var ew = (paper.edge || 0.012) * W, ox = nn[0] * sg, oy = nn[1] * sg;
          var outer = open.map(function (q) { var w = ew * Math.max(0, q.rw); return [q.p[0] + ox * w, q.p[1] + oy * w]; });
          ctx.beginPath(); ctx.moveTo(open[0].p[0] - ox * ew, open[0].p[1] - oy * ew);
          for (var a = 1; a < open.length; a++) ctx.lineTo(open[a].p[0] - ox * ew, open[a].p[1] - oy * ew);
          for (var a2 = outer.length - 1; a2 >= 0; a2--) ctx.lineTo(outer[a2][0], outer[a2][1]);
          ctx.closePath();
          ctx.fillStyle = core; ctx.globalAlpha = paper.coreAlpha == null ? 1 : paper.coreAlpha; ctx.fill(); ctx.globalAlpha = 1;
          // 照片层和纸芯交界处的一道淡淡暗线
          ctx.beginPath(); ctx.moveTo(outer[0][0], outer[0][1]);
          for (var a3 = 1; a3 < outer.length; a3++) ctx.lineTo(outer[a3][0], outer[a3][1]);
          ctx.strokeStyle = 'rgba(40,20,10,.16)'; ctx.lineWidth = 0.6; ctx.stroke();
        }
        if (flat.length > 1) {
          ctx.beginPath(); ctx.moveTo(flat[0][0], flat[0][1]);
          for (var b = 1; b < flat.length; b++) ctx.lineTo(flat[b][0], flat[b][1]);
          ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.stroke();
          ctx.strokeStyle = core; ctx.globalAlpha = 0.8; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1;
        }
      });
    });
    ctx.restore();

    // 3) 挖洞，露出底层
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    states.forEach(function (s) {
      if (s.hole.poly.length < 3) return;
      ctx.beginPath(); pathPoly(ctx, s.hole.poly); ctx.fill();
    });
    ctx.restore();

    // 4) 洞里的内阴影（海报纸有厚度）
    states.forEach(function (s) {
      if (s.hole.poly.length < 3) return;
      ctx.save();
      ctx.beginPath(); pathPoly(ctx, s.hole.poly); ctx.clip();
      ctx.beginPath(); ctx.rect(-M, -M, W + 2 * M, H + 2 * M); pathPoly(ctx, s.hole.poly);
      ctx.shadowColor = paper.shadow || 'rgba(30,18,6,.55)'; ctx.shadowBlur = paper.shadowBlur ? paper.shadowBlur * W : 9;
      ctx.shadowOffsetY = paper.shadowY ? paper.shadowY * W : 0;
      ctx.fillStyle = '#000'; ctx.fill('evenodd');
      ctx.restore();
    });

    // 5) 纤维毛边：从撕口伸出的细纤维
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.strokeStyle = core; ctx.lineWidth = paper.fibers == null ? 0.6 : 0.45; ctx.globalAlpha = paper.fibers == null ? 0.85 : paper.fibers;
    ctx.beginPath();
    states.forEach(function (s) {
      if (s.D <= 0) return;
      var T = s.T, n = [-T.d[1], T.d[0]];
      [[T.left, T.fibL, -1], [T.right, T.fibR, 1]].forEach(function (pack) {
        var side = pack[0], fib = pack[1], sg = pack[2];
        for (var i = 0; i < side.length; i += 2) {
          if (side[i].t > s.D) break;
          var f = fib[i]; if (f[0] < (paper.fibers == null ? 0.45 : 0.7)) continue;
          var p = side[i].p; if (s.hole.u[0] * p[0] + s.hole.u[1] * p[1] > s.hole.c) continue;
          p = side[i].p; var l = (paper.fibers == null ? 1.5 + f[1] * 4.5 : (0.6 + f[1] * f[1] * 5) * W / 360), a = (f[2] - 0.5) * 1.6;
          var dx = n[0] * sg * Math.cos(a) - n[1] * sg * Math.sin(a), dy = n[1] * sg * Math.cos(a) + n[0] * sg * Math.sin(a);
          var bend = (f[0] - 0.85) * 4;
          ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo(p[0] + dx * l * 0.5 - dy * bend, p[1] + dy * l * 0.5 + dx * bend, p[0] + dx * l, p[1] + dy * l);
        }
      });
    });
    ctx.stroke();
    ctx.restore();

    // 6) 翻起的纸片（洞的形状沿折线镜像）：投影 → 纸背 → 卷曲高光 → 边
    states.forEach(function (s) {
      var poly = s.hole.poly; if (poly.length < 3 || s.h < 0.5) return;
      var ux = s.hole.u[0], uy = s.hole.u[1], c = s.hole.c;
      // 沿折线翻折；lift<1 表示纸片还翘在空中（透视缩短），=1 表示完全压平
      var kf = 1 + s.T.k;
      var flap = poly.map(function (p) { var k = kf * (ux * p[0] + uy * p[1] - c); return [p[0] - k * ux, p[1] - k * uy]; });
      // 锥形卷曲：离折线越远，纸片越往一个支点收拢（像纸角卷起来）
      var curl = (s.T.c.curl || 0) * (s.T.done ? 1 : clamp(s.T.D / s.T.L, 0, 1));
      if (curl > 0) {
        var vx = -uy, vy = ux, smax = 1e-6, wmin = 1e9, wmax = -1e9;
        flap.forEach(function (q) { var sd = ux * q[0] + uy * q[1] - c, w = vx * q[0] + vy * q[1]; if (sd > smax) smax = sd; if (sd < 2) { if (w < wmin) wmin = w; if (w > wmax) wmax = w; } });
        if (wmin > wmax) { wmin = wmax = 0; flap.forEach(function (q) { var w = vx * q[0] + vy * q[1]; wmin = Math.min(wmin, w); wmax = Math.max(wmax, w); }); }
        var w0 = lerp(wmin, wmax, ((s.T.c.curlPivot || 0) + 1) / 2);
        flap = flap.map(function (q) {
          var sd = ux * q[0] + uy * q[1] - c, w = vx * q[0] + vy * q[1];
          var k2 = 1 - curl * clamp(sd / smax, 0, 1), nw = w0 + (w - w0) * k2;
          return [q[0] + (nw - w) * vx, q[1] + (nw - w) * vy];
        });
      }
      // 美术指定翘片尖端位置：完成后把最远的点对齐到 flapTip（按离折线距离线性过渡）
      var ft = s.T.c.flapTip;
      if (ft && s.T.done && s.T.tipT < 1) s.T.tipT = s.T.tipMs > 0 ? easeOut(clamp((performance.now() - s.T.tipT0) / s.T.tipMs, 0, 1)) : 1;
      if (ft && s.T.done) {
        var far = null, smx = 0;
        flap.forEach(function (q) { var sd = ux * q[0] + uy * q[1] - c; if (sd > smx) { smx = sd; far = q; } });
        if (far && smx > 1) {
          var dx = ft[0] * W - far[0], dy = ft[1] * H - far[1], amt = s.T.tipT == null ? 1 : s.T.tipT;
          flap = flap.map(function (q) { var f = clamp((ux * q[0] + uy * q[1] - c) / smx, 0, 1) * amt; return [q[0] + dx * f, q[1] + dy * f]; });
        }
      }
      // 翘片外缘也是撕出来的：沿轮廓加不规则起伏（离折线越远越明显）
      var rough = (s.T.c.flapRough || 0) * W / 360;
      if (rough) {
        if (!s.T._rn) { var rr2 = mulberry32((s.T.c.seed || 1) + 99); s.T._rn = [noiseIrr(rr2, 30), noiseIrr(rr2, 90)]; }
        var smr = 1e-6; flap.forEach(function (q) { var sd = ux * q[0] + uy * q[1] - c; if (sd > smr) smr = sd; });
        var nf = flap.length;
        flap = flap.map(function (q, i) {
          var sd = ux * q[0] + uy * q[1] - c, f = clamp(sd / smr, 0, 1), u2 = i / nf;
          var o = rough * f * (3 * s.T._rn[0](u2) + 1.4 * s.T._rn[1](u2));
          return [q[0] + ux * o, q[1] + uy * o];
        });
      }
      // 缩短翘片 + 自然弯曲（离折线越远转得越多，边缘变成弧线）
      var fs = s.T.c.flapScale, fb = (s.T.c.flapBend || 0) * RAD;
      if ((fs && fs !== 1) || fb) {
        var done = s.T.done ? (s.T.tipT == null ? 1 : s.T.tipT) : clamp(s.T.D / s.T.L, 0, 1);
        var bx0 = 0, by0 = 0, bn0 = 0, sm = 1e-6;
        flap.forEach(function (q) { var sd = ux * q[0] + uy * q[1] - c; if (sd < 2) { bx0 += q[0]; by0 += q[1]; bn0++; } if (sd > sm) sm = sd; });
        if (bn0) { bx0 /= bn0; by0 /= bn0; }
        var scl = 1 - (1 - (fs || 1)) * done;
        flap = flap.map(function (q) {
          var sd = Math.max(0, ux * q[0] + uy * q[1] - c);
          var x = q[0] - (1 - scl) * sd * ux, y = q[1] - (1 - scl) * sd * uy;
          if (fb) {
            var th = fb * done * Math.pow(sd / sm, 1.6), cs = Math.cos(th), sn = Math.sin(th), rx = x - bx0, ry = y - by0;
            x = bx0 + rx * cs - ry * sn; y = by0 + rx * sn + ry * cs;
          }
          return [x, y];
        });
      }
      var h = s.h, soft = paper.castShadow == null ? 1 : paper.castShadow;
      ctx.save();
      ctx.shadowColor = 'rgba(20,10,0,' + (0.28 + Math.min(0.17, h / 900)) * soft + ')';
      ctx.shadowBlur = (6 + Math.min(18, h * 0.08)) * (0.6 + 0.4 * soft);
      var lift = 1.6 - s.T.k; ctx.shadowOffsetX = (1 + Math.min(6, h * 0.025)) * lift * soft; ctx.shadowOffsetY = (2 + Math.min(10, h * 0.04)) * lift * soft;
      ctx.beginPath(); pathPoly(ctx, flap); ctx.fillStyle = paper.back || '#ece4d4'; ctx.fill();
      ctx.restore();
      // 接触阴影：纸片贴着纸面的折线处有一道很窄的暗影
      if (paper.contact) {
        var cpts = flap.filter(function (q) { return ux * q[0] + uy * q[1] - c < 2; });
        if (cpts.length > 1) {
          cpts.sort(function (a, b) { return (-uy * a[0] + ux * a[1]) - (-uy * b[0] + ux * b[1]); });
          ctx.save(); ctx.beginPath(); ctx.moveTo(cpts[0][0], cpts[0][1]);
          for (var ci = 1; ci < cpts.length; ci++) ctx.lineTo(cpts[ci][0], cpts[ci][1]);
          ctx.strokeStyle = 'rgba(25,12,4,' + paper.contact + ')'; ctx.lineWidth = 2.2; ctx.shadowColor = 'rgba(25,12,4,' + paper.contact + ')'; ctx.shadowBlur = 5;
          ctx.stroke(); ctx.restore();
        }
      }

      ctx.save();
      ctx.beginPath(); pathPoly(ctx, flap); ctx.clip();
      if (self._backImgPat) {
        // 纸背用美术给的纸张纹理，再按纸背颜色正片叠底
        ctx.fillStyle = self._backImgPat; ctx.fill();
        ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = paper.backTint == null ? 0.6 : paper.backTint;
        ctx.fillStyle = paper.back || '#ece4d4'; ctx.fill();
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.6;
        ctx.fillStyle = self._backPat; ctx.fill(); ctx.globalAlpha = 1;
      } else { ctx.fillStyle = self._backPat; ctx.fill(); }
      // 锥形卷曲的横向明暗：一侧暗、中间一道高光、另一侧再暗
      if ((s.T.c.curl || 0) > 0) {
        var bx = 0, by = 0, bn = 0, far = null, smx = -1;
        flap.forEach(function (q) { var sd = ux * q[0] + uy * q[1] - c; if (sd < 2) { bx += q[0]; by += q[1]; bn++; } if (sd > smx) { smx = sd; far = q; } });
        if (bn && far) {
          bx /= bn; by /= bn;
          var axx = far[0] - bx, axy = far[1] - by, al = Math.hypot(axx, axy) || 1, px = -axy / al, py = axx / al, pmin = 1e9, pmax = -1e9;
          flap.forEach(function (q) { var v = px * (q[0] - bx) + py * (q[1] - by); if (v < pmin) pmin = v; if (v > pmax) pmax = v; });
          var gc = ctx.createLinearGradient(bx + px * pmin, by + py * pmin, bx + px * pmax, by + py * pmax);
          var st = paper.curlShade || 1;
          gc.addColorStop(0, 'rgba(30,20,10,' + 0.34 * st + ')');
          gc.addColorStop(0.22, 'rgba(30,20,10,' + 0.1 * st + ')');
          gc.addColorStop(0.42, 'rgba(255,252,245,' + 0.26 * st + ')');
          gc.addColorStop(0.58, 'rgba(255,252,245,0)');
          gc.addColorStop(0.84, 'rgba(30,20,10,' + 0.14 * st + ')');
          gc.addColorStop(1, 'rgba(30,20,10,' + 0.36 * st + ')');
          ctx.fillStyle = gc; ctx.fillRect(-M, -M, W + 2 * M, H + 2 * M);
          // 沿纸片方向的曲面明暗：根部暗（贴近纸面）、中段亮、尖端稍暗
          var ga = ctx.createLinearGradient(bx, by, far[0], far[1]);
          ga.addColorStop(0, 'rgba(30,20,10,' + 0.3 * st + ')');
          ga.addColorStop(0.15, 'rgba(30,20,10,0)');
          ga.addColorStop(0.45, 'rgba(255,250,240,' + 0.12 * st + ')');
          ga.addColorStop(1, 'rgba(30,20,10,' + 0.18 * st + ')');
          ctx.fillStyle = ga; ctx.fillRect(-M, -M, W + 2 * M, H + 2 * M);
        }
      }
      // 纸片沿折线的卷曲：暗→高光→平，越远越亮一点
      var fx0 = s.T.O[0] + ux * h, fy0 = s.T.O[1] + uy * h; // 折线上一点
      var roll = Math.min(46, 10 + h * 0.22) * (0.6 + 0.4 * s.T.k);
      var g = ctx.createLinearGradient(fx0, fy0, fx0 + ux * roll, fy0 + uy * roll);
      g.addColorStop(0, 'rgba(60,40,20,.38)');
      g.addColorStop(0.18, 'rgba(60,40,20,.10)');
      g.addColorStop(0.42, 'rgba(255,255,255,.45)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(-M, -M, W + 2 * M, H + 2 * M);
      var g2 = ctx.createLinearGradient(fx0, fy0, fx0 + ux * s.T.k * h, fy0 + uy * s.T.k * h);
      g2.addColorStop(0.35, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(70,50,25,.12)');
      ctx.fillStyle = g2; ctx.fillRect(-M, -M, W + 2 * M, H + 2 * M);
      ctx.restore();

      ctx.save();
      ctx.beginPath(); pathPoly(ctx, flap);
      ctx.strokeStyle = paper.flapEdge || 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.2; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.restore();
    });

    // 调试：通道、起点、可抓取点
    if (this.debug) {
      ctx.save();
      ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      states.forEach(function (s) {
        ctx.strokeStyle = '#00e0ff'; ctx.beginPath(); pathPoly(ctx, s.T.poly); ctx.stroke();
        var tip = self._tip(s.T);
        ctx.setLineDash([]); ctx.strokeStyle = '#ff2d6f';
        ctx.beginPath(); ctx.arc(tip[0], tip[1], Math.max(56, W * 0.14), 0, 7); ctx.stroke();
        ctx.fillStyle = '#ff2d6f'; ctx.beginPath(); ctx.arc(s.T.O[0], s.T.O[1], 4, 0, 7); ctx.fill();
        var cf = s.T.c;
        if (cf.finalFold) { ctx.setLineDash([]); ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cf.finalFold[0][0] * W, cf.finalFold[0][1] * H); ctx.lineTo(cf.finalFold[1][0] * W, cf.finalFold[1][1] * H); ctx.stroke(); ctx.lineWidth = 1; }
        if (cf.flapTip) { ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.arc(cf.flapTip[0] * W, cf.flapTip[1] * H, 4, 0, 7); ctx.fill(); }
        if (self.cfg.refPolygon) { ctx.setLineDash([2, 3]); ctx.strokeStyle = '#7CFF6B'; ctx.beginPath(); pathPoly(ctx, self.cfg.refPolygon.map(function (q) { return [q[0] * W, q[1] * H]; })); ctx.stroke(); }
        ctx.setLineDash([4, 4]);
      });
      ctx.restore();
    }
  };

  // 调试用：最近帧耗时统计
  TearPoster.prototype.frameStats = function () {
    var f = this._frames.slice().sort(function (a, b) { return a - b; });
    if (!f.length) return null;
    return { n: f.length, median: f[Math.floor(f.length / 2)], p95: f[Math.floor(f.length * 0.95)] };
  };

  global.TearPoster = TearPoster;
})(window);
