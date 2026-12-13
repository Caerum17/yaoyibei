/* 摇一杯 · 艺术海报 V2（ArtPoster）
 * 流程：完整海报由模糊到清晰淡入 → 文案渐变浮现 → 停在完整作品。
 * 每款酒一个 config.json（见 posters/negroni/config.json），引擎不含任何美术。
 * 用法：
 *   const cfg = await ArtPoster.load('posters/negroni/');      // 读 config.json
 *   const ap = new ArtPoster(el, cfg);
 *   await ap.show({ l1: '主句', l2: '副句', lang: 'zh' });   // 播放揭晓
 *   ap.setText({...}); ap.replay(); ap.destroy();
 */
(function (global) {
  'use strict';
  var STYLE_ID = 'art-poster-style';
  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style'); s.id = STYLE_ID;
    s.textContent =
      '.ap{position:relative;overflow:hidden;width:100%}' +
      '.ap-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;opacity:0;will-change:opacity,filter,transform}' +
      '.ap-text{position:absolute;pointer-events:none;transform-origin:0 0}' +
      '.ap-l1,.ap-l2{display:block;white-space:pre-line;opacity:0;will-change:opacity,filter,transform}' +
      '.ap-l1.grad{-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-box-decoration-break:clone;box-decoration-break:clone}';
    document.head.appendChild(s);
  }
  function pick(v, lang) { return v && typeof v === 'object' && !Array.isArray(v) ? (v[lang] != null ? v[lang] : v.zh) : v; }
  function merge(a, b) { // 浅层 + 一层嵌套合并（用于分语言覆盖）
    var o = {}, k;
    for (k in a) o[k] = a[k];
    for (k in b) o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') ? merge(a[k], b[k]) : b[k];
    return o;
  }
  var reduced = function () { return global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches; };

  function ArtPoster(el, cfg) {
    injectStyle();
    this.el = el; this.cfg = cfg; this.base = cfg._base || '';
    el.classList.add('ap'); el.innerHTML = '';
    var sz = cfg.size || [1080, 1350];
    el.style.aspectRatio = sz[0] + ' / ' + sz[1];
    if (cfg.background) el.style.background = cfg.background;
    this.img = document.createElement('img'); this.img.className = 'ap-img'; this.img.alt = '';
    this.img.decoding = 'async';
    this.img.src = this.base + cfg.poster;
    el.appendChild(this.img);
    this.box = document.createElement('div'); this.box.className = 'ap-text';
    this.l1 = document.createElement('span'); this.l1.className = 'ap-l1';
    this.l2 = document.createElement('span'); this.l2.className = 'ap-l2';
    this.box.appendChild(this.l1); this.box.appendChild(this.l2);
    el.appendChild(this.box);
    this.text = { l1: '', l2: '', lang: 'zh' };
    var self = this;
    this._ro = new ResizeObserver(function () { self._layout(); });
    this._ro.observe(el);
  }

  // 读取某款酒的 config.json，并加载其中声明的字体
  ArtPoster.load = function (dir) {
    if (dir && dir.slice(-1) !== '/') dir += '/';
    return fetch(dir + 'config.json').then(function (r) { if (!r.ok) throw new Error('config ' + r.status); return r.json(); })
      .then(function (cfg) { cfg._base = dir; return cfg; });
  };

  ArtPoster.prototype._fonts = function () {
    var cfg = this.cfg, base = this.base;
    if (!global.FontFace || !cfg.fonts) return Promise.resolve();
    var lang = this.text.lang;
    return Promise.all(cfg.fonts.map(function (f) {
      if (f.lang && f.lang !== lang) return null;
      var key = f.family + '|' + f.weight;
      ArtPoster._loaded = ArtPoster._loaded || {};
      if (!ArtPoster._loaded[key]) {
        var ff = new FontFace(f.family, 'url(' + base + f.src + ')', { weight: String(f.weight || 400), display: 'swap' });
        ArtPoster._loaded[key] = ff.load().then(function (x) { document.fonts.add(x); }).catch(function () {});
      }
      return ArtPoster._loaded[key];
    }));
  };

  // 当前语言下的文字参数（config.text 与 config.lang[lang] 合并）
  ArtPoster.prototype._t = function () {
    var t = this.cfg.text || {}, o = (this.cfg.lang || {})[this.text.lang];
    return o ? merge(t, o) : t;
  };

  ArtPoster.prototype._style = function () {
    var W = this.el.clientWidth, H = this.el.clientHeight, t = this._t(), lang = this.text.lang;
    if (!W) return null;
    var b = this.box.style;
    b.left = (t.x || 0) * W + 'px'; b.top = (t.y || 0) * H + 'px'; b.width = (t.w || 0.8) * W + 'px';
    b.textAlign = t.align || 'left';
    b.transform = t.rotate ? 'rotate(' + t.rotate + 'deg)' : '';
    this.box.lang = lang;
    var a = t.l1 || {}, c = t.l2 || {};
    var s1 = this.l1.style, s2 = this.l2.style;
    s1.fontFamily = pick(a.font, lang) || 'serif'; s1.fontWeight = a.weight || 600;
    var lh1 = pick(a.lineHeight, lang) || 1.3; if (lang === 'th') lh1 = Math.max(lh1, 1.5);
    s1.lineHeight = lh1; s1.letterSpacing = (pick(a.letterSpacing, lang) || 0) + 'em';
    if (a.gradient && a.gradient.length > 1) {
      this.l1.classList.add('grad'); s1.color = '';
      s1.backgroundImage = 'linear-gradient(' + (a.gradientAngle || 90) + 'deg,' + a.gradient.join(',') + ')';
    } else { this.l1.classList.remove('grad'); s1.backgroundImage = ''; s1.color = a.color || (a.gradient && a.gradient[0]) || '#111'; }
    s2.fontFamily = pick(c.font, lang) || s1.fontFamily; s2.fontWeight = c.weight || 400;
    var lh2 = pick(c.lineHeight, lang) || 1.5; if (lang === 'th') lh2 = Math.max(lh2, 1.5);
    s2.lineHeight = lh2; s2.letterSpacing = (pick(c.letterSpacing, lang) || 0) + 'em';
    s2.color = c.color || '#111';
    if (c.gradient && c.gradient.length > 1) { s2.backgroundImage = 'linear-gradient(' + (c.gradientAngle || 90) + 'deg,' + c.gradient.join(',') + ')'; s2.webkitBackgroundClip = s2.backgroundClip = 'text'; s2.color = 'transparent'; }
    s2.paddingLeft = (c.indent || 0) * W + 'px';
    this.l2.style.display = this.text.l2 ? 'block' : 'none';
    return { W: W, H: H, t: t, a: a, c: c };
  };

  // 字号自适应：超过文字区高度时按比例缩小主句和副句，最小到 minSize
  ArtPoster.prototype._fit = function () {
    var st = this._style(); if (!st) return;
    var W = st.W, H = st.H, a = st.a, c = st.c;
    var base = (pick(a.size, this.text.lang) || 0.06) * W, min = (pick(a.minSize, this.text.lang) || pick(a.size, this.text.lang) || 0.06) * W, size = base;
    var self = this;
    function apply() {
      var k = size / base;
      self.l1.style.fontSize = size + 'px';
      self.l2.style.fontSize = (pick(c.size, self.text.lang) || 0.03) * W * k + 'px';
      self.l2.style.marginTop = (c.marginTop == null ? 0.03 : c.marginTop) * W * k + 'px';
    }
    apply();
    var maxH = (st.t.h || 1) * H, maxW = (st.t.w || 0.8) * W, guard = 0;
    // 用 offsetHeight 量高度（不受浮现动画的位移影响）
    function tall() { return self.l1.offsetHeight + (self.l2.style.display === 'none' ? 0 : self.l2.offsetHeight + parseFloat(self.l2.style.marginTop || 0)); }
    while ((tall() > maxH + 0.5 || this.l1.scrollWidth > maxW + 1) && size > min && guard++ < 40) { size = Math.max(min, size * 0.95); apply(); }
    this.fitted = size / W;
  };

  ArtPoster.prototype._layout = function () { this._fit(); };

  ArtPoster.prototype.setText = function (o) {
    this.text = { l1: o.l1 || '', l2: o.l2 || '', lang: o.lang || this.text.lang || 'zh' };
    this.l1.textContent = this.text.l1; this.l2.textContent = this.text.l2;
    var self = this;
    this._fit();
    return this._fonts().then(function () { self._fit(); });
  };

  function setAnim(el, on, ms, delay, blur, rise, scale, rm) {
    var s = el.style;
    s.transition = 'none';
    if (!on) {
      s.opacity = '0';
      s.filter = rm ? 'none' : 'blur(' + blur + 'px)';
      s.transform = rm ? 'none' : 'translateY(' + rise + 'px)' + (scale ? ' scale(' + scale + ')' : '');
      return;
    }
    void el.offsetWidth;
    var e = 'cubic-bezier(.2,.65,.2,1)';
    s.transition = 'opacity ' + ms + 'ms ' + e + ' ' + delay + 'ms, filter ' + ms + 'ms ' + e + ' ' + delay + 'ms, transform ' + ms + 'ms ' + e + ' ' + delay + 'ms';
    s.opacity = '1'; s.filter = 'none'; s.transform = 'none';
  }

  // 播放揭晓：海报模糊→清晰淡入，然后文案浮现（主句、副句依次）
  ArtPoster.prototype.show = function (o) {
    var self = this, an = this.cfg.animation || {}, rm = reduced();
    if (o) this.setText(o);
    var ms = rm ? 300 : (an.posterDuration || 1200);
    setAnim(this.img, false, 0, 0, an.posterBlur == null ? 18 : an.posterBlur, 0, an.posterScale || 1, rm);
    setAnim(this.l1, false, 0, 0, an.textBlur == null ? 8 : an.textBlur, an.textRise == null ? 14 : an.textRise, 0, rm);
    setAnim(this.l2, false, 0, 0, an.textBlur == null ? 8 : an.textBlur, an.textRise == null ? 14 : an.textRise, 0, rm);
    var ready = Promise.all([
      this.img.decode ? this.img.decode().catch(function () {}) : Promise.resolve(),
      this._fonts()
    ]);
    return ready.then(function () {
      self._fit();
      var td = rm ? 200 : (an.textDelay == null ? 650 : an.textDelay), tms = rm ? 300 : (an.textDuration || 1100);
      setAnim(self.img, true, ms, 0, 0, 0, 0, rm);
      setAnim(self.l1, true, tms, td, 0, 0, 0, rm);
      setAnim(self.l2, true, tms, td + (rm ? 0 : (an.l2Delay == null ? 350 : an.l2Delay)), 0, 0, 0, rm);
      return new Promise(function (res) { setTimeout(res, td + tms + (an.l2Delay || 0) + 50); });
    });
  };
  ArtPoster.prototype.replay = function () { return this.show(); };
  ArtPoster.prototype.destroy = function () { this._ro.disconnect(); this.el.innerHTML = ''; this.el.classList.remove('ap'); this.el.style.aspectRatio = ''; this.el.style.background = ''; };

  global.ArtPoster = ArtPoster;
})(window);
