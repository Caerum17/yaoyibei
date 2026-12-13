/* 摇一杯 · 艺术海报 V2（ArtPoster）——按《艺术海报动态文字规范 V1.0》实现
 * 流程：完整海报模糊→清晰淡入；文案渐变浮现；停在完整作品。无物理撕纸动画。
 * 每款酒一个 config.json（见 posters/negroni/config.json），引擎不含任何美术，不做统一模板。
 *
 *   const cfg = await ArtPoster.load('posters/negroni/');
 *   const ap = new ArtPoster(el, cfg);
 *   ap.fits({ main, sub, lang, names })   // 预先判断这条文案放不放得下（放不下就换短文案）
 *   await ap.show({ main: '不必讨好\n所有人的口味。', sub: '生活也是。', lang: 'zh', names: ['尼格罗尼'] });
 *   const blob = await ap.exportImage();   // 分享图片（海报原尺寸）
 *
 * 断行规则（规范第 5–9 条）：
 *   1) 优先使用文案中的语义断行（\n）；
 *   2) 其次只在标点/短语边界断行；
 *   3) 最后才按词（泰语用 Intl.Segmenter 分词、英文按单词、中文按字）断行；
 *   每种方式都从默认字号逐步缩小到最小字号；都放不下 → fits=false，由调用方换一条更短的文案。
 *   酒名不拆；中文标点不出现在行首、开引号不留在行尾；英文不截断单词；泰语不拆组合字符；末行不留孤字；不使用省略号。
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
      '.ap-main,.ap-sub{display:block;opacity:0;will-change:opacity,filter,transform}' +
      '.ap-line{display:block;white-space:nowrap}' +
      '.ap-grad{-webkit-background-clip:text;background-clip:text;color:transparent}';
    document.head.appendChild(s);
  }
  var reduced = function () { return global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  function merge(a, b) {
    var o = {}, k;
    for (k in a) o[k] = a[k];
    for (k in b) o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') ? merge(a[k], b[k]) : b[k];
    return o;
  }

  // ---------- 断行 ----------
  var NO_START = '，。、；：！？）」』》〉】〕…—·％%,.;:!?)]}’”';   // 不能出现在行首
  var NO_END = '（「『《〈【〔“‘([{';                              // 不能留在行尾
  var PHRASE_END = '，。、；：！？…,.;:!?—';                       // 短语边界（第二种断行方式）
  var isCJK = function (c) { return /[㐀-鿿豈-﫿　-〿＀-￯]/.test(c); };
  var isThai = function (c) { return /[฀-๿]/.test(c); };

  function graphemes(str) {
    if (global.Intl && Intl.Segmenter) return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(str), function (x) { return x.segment; });
    return Array.from(str);
  }

  // 把一段文字切成不可拆的“块”；每块记录：文字、前面能否断行、前面是否有空格、是否短语结尾
  function tokenize(text, lang, names) {
    // 先把酒名（含「」包裹的）替换成占位，保证不被拆开
    var prot = [];
    (names || []).filter(Boolean).sort(function (a, b) { return b.length - a.length; }).forEach(function (n) {
      var forms = ['「' + n + '」', n];
      forms.forEach(function (f) {
        var i;
        while ((i = text.indexOf(f)) >= 0) { prot.push(f); text = text.slice(0, i) + '\u0001' + (prot.length - 1) + '\u0002' + text.slice(i + f.length); }
      });
    });
    var units = []; // {t, space}
    var re = /\u0001(\d+)\u0002/g, last = 0, m, pieces = [];
    while ((m = re.exec(text))) { if (m.index > last) pieces.push({ s: text.slice(last, m.index) }); pieces.push({ name: prot[+m[1]] }); last = m.index + m[0].length; }
    if (last < text.length) pieces.push({ s: text.slice(last) });

    pieces.forEach(function (p) {
      if (p.name) { units.push({ t: p.name, name: true }); return; }
      var s = p.s;
      if (lang === 'th' && global.Intl && Intl.Segmenter) {
        Array.from(new Intl.Segmenter('th', { granularity: 'word' }).segment(s)).forEach(function (seg) {
          if (/^\s+$/.test(seg.segment)) units.push({ t: ' ', ws: true }); else units.push({ t: seg.segment });
        });
        return;
      }
      // 中英文：中文按字，拉丁按单词，空白单独
      var buf = '';
      var flush = function () { if (buf) { units.push({ t: buf }); buf = ''; } };
      graphemes(s).forEach(function (g) {
        if (/^\s+$/.test(g)) { flush(); units.push({ t: ' ', ws: true }); }
        else if (isCJK(g)) { flush(); units.push({ t: g }); }
        else buf += g;
      });
      flush();
    });

    // 合并：行首禁则标点并到前一块；行尾禁则符号并到后一块
    var toks = [];
    for (var i = 0; i < units.length; i++) {
      var u = units[i];
      if (u.ws) { if (toks.length) toks[toks.length - 1].spaceAfter = true; continue; }
      var first = graphemes(u.t)[0];
      if (toks.length && !toks[toks.length - 1].spaceAfter && NO_START.indexOf(first) >= 0) { toks[toks.length - 1].t += u.t; continue; }
      if (toks.length && !toks[toks.length - 1].spaceAfter && NO_END.indexOf(graphemes(toks[toks.length - 1].t).slice(-1)[0]) >= 0) { toks[toks.length - 1].t += u.t; continue; }
      toks.push({ t: u.t, name: !!u.name });
    }
    toks.forEach(function (t) { var lastc = graphemes(t.t).slice(-1)[0]; t.phrase = PHRASE_END.indexOf(lastc) >= 0 || !!t.spaceAfter && /[,.;:!?]$/.test(t.t); });
    return toks;
  }

  // 测量器（canvas，带字距）
  var _mctx;
  function measurer(font, lsPx) {
    _mctx = _mctx || document.createElement('canvas').getContext('2d');
    var hasLS = 'letterSpacing' in _mctx;
    return function (str) {
      _mctx.font = font; if (hasLS) _mctx.letterSpacing = lsPx + 'px';
      var w = _mctx.measureText(str).width;
      if (!hasLS) w += lsPx * graphemes(str).length;
      return w;
    };
  }

  // 视觉宽度：去掉末字后多出的字距；行末全角标点（。，、等）只算半个字宽（标点悬挂）；斜体加上顶部右倾的伸出量
  var HANG = '。，、．：；';
  function visW(measure, str, px, lsEm, skewDeg) {
    var g = graphemes(str), w = measure(str) - lsEm * px;
    if (g.length > 1 && HANG.indexOf(g[g.length - 1]) >= 0) w -= px * 0.5;
    if (skewDeg) w += Math.tan(Math.abs(skewDeg) * Math.PI / 180) * px * 0.82;
    return w;
  }

  // 把块排成行。mode: 'semantic' 只在 \n 断；'phrase' 再加短语边界；'free' 任意块边界
  function wrap(paragraphs, mode, measure, maxW, avoidOrphan) {
    var lines = [];
    for (var p = 0; p < paragraphs.length; p++) {
      var toks = paragraphs[p], cur = [], curW = 0;
      var text = function (arr) { return arr.map(function (t, i) { return t.t + (t.spaceAfter && i < arr.length - 1 ? ' ' : ''); }).join(''); };
      if (mode === 'semantic') { lines.push(toks); continue; }
      // 分组：phrase 模式下，一个短语是最小单位
      var groups = [];
      if (mode === 'phrase') {
        var g = [];
        toks.forEach(function (t) { g.push(t); if (t.phrase) { groups.push(g); g = []; } });
        if (g.length) groups.push(g);
      } else groups = toks.map(function (t) { return [t]; });
      for (var i = 0; i < groups.length; i++) {
        var test = cur.concat(groups[i]);
        if (cur.length && measure(text(test)) > maxW) { lines.push(cur); cur = groups[i].slice(); }
        else cur = test;
      }
      if (cur.length) lines.push(cur);
    }
    // 末行孤字：最后一行只有一个块（且不是酒名）时，从上一行挪一个块下来
    if (avoidOrphan && mode !== 'semantic' && lines.length > 1) {
      var L = lines[lines.length - 1], P = lines[lines.length - 2];
      var lone = L.length === 1 && !L[0].name && graphemes(L[0].t.replace(/[\s，。、；：！？…,.;:!?]/g, '')).length <= 1;
      var loneWord = L.length === 1 && P.length > 2 && !L[0].name && !isCJK(L[0].t[0]);
      if ((lone || loneWord) && P.length > 1) { L.unshift(P.pop()); }
    }
    return lines.map(function (arr) { return arr.map(function (t, i) { return t.t + (t.spaceAfter && i < arr.length - 1 ? ' ' : ''); }).join(''); });
  }

  function ArtPoster(el, cfg) {
    injectStyle();
    this.el = el; this.cfg = cfg; this.base = cfg._base || '';
    el.classList.add('ap'); el.innerHTML = '';
    var c = cfg.canvas || { width: 1080, height: 1350 };
    el.style.aspectRatio = c.width + ' / ' + c.height;
    if (cfg.background) el.style.background = cfg.background;
    this.img = document.createElement('img'); this.img.className = 'ap-img'; this.img.alt = '';
    this.img.decoding = 'async'; this.img.src = this.base + cfg.poster;
    el.appendChild(this.img);
    this.box = document.createElement('div'); this.box.className = 'ap-text';
    this.mainEl = document.createElement('div'); this.mainEl.className = 'ap-main';
    this.subEl = document.createElement('div'); this.subEl.className = 'ap-sub';
    this.box.appendChild(this.mainEl); this.box.appendChild(this.subEl);
    el.appendChild(this.box);
    this.text = { main: '', sub: '', lang: 'zh', names: [] };
    var self = this;
    this._ro = new ResizeObserver(function () { if (self.text.main) self._render(); });
    this._ro.observe(el);
  }

  ArtPoster.load = function (dir) {
    if (dir && dir.slice(-1) !== '/') dir += '/';
    return fetch(dir + 'config.json').then(function (r) { if (!r.ok) throw new Error('config ' + r.status); return r.json(); })
      .then(function (cfg) { cfg._base = dir; return cfg; });
  };

  // 加载 config 里声明的本地 WOFF2 字体；完成后等待 document.fonts.ready
  ArtPoster.prototype._fonts = function () {
    var cfg = this.cfg, base = this.base;
    ArtPoster._loaded = ArtPoster._loaded || {};
    var ps = (cfg.fonts || []).map(function (f) {
      var key = f.family + '|' + f.weight + '|' + base + f.src;
      if (!ArtPoster._loaded[key] && global.FontFace) {
        var ff = new FontFace(f.family, 'url(' + base + f.src + ')', { weight: String(f.weight || 400), style: 'normal', display: 'block' });
        ArtPoster._loaded[key] = ff.load().then(function (x) { document.fonts.add(x); return true; }).catch(function () { return false; });
      }
      return ArtPoster._loaded[key];
    });
    return Promise.all(ps).then(function () { return document.fonts ? document.fonts.ready : null; });
  };

  // 当前语言的排版参数（像素均按画布宽度 canvas.width 计）
  ArtPoster.prototype._spec = function (lang) {
    var cfg = this.cfg, ty = (cfg.typography || {})[lang] || (cfg.typography || {}).zh || {};
    var area = merge(cfg.textArea || {}, ((cfg.textAreaByLang || {})[lang]) || {});
    return { ty: ty, area: area, layout: cfg.layout || {}, color: cfg.color || {} };
  };

  // 计算排版：返回 {fits, k, main:{lines,size,lh}, sub:{...}, strategy}
  ArtPoster.prototype.layoutFor = function (o, W, H) {
    W = W || this.el.clientWidth; H = H || this.el.clientHeight;
    var sp = this._spec(o.lang), ty = sp.ty, ar = sp.area, lay = sp.layout;
    var cw = (this.cfg.canvas || { width: 1080 }).width, s = W / cw;
    var maxW = (ar.w || 0.4) * W, maxH = (ar.h || 0.2) * H;
    // 副句可以有自己的安全区（只定 x/w，避开画面元素，例如 Negroni 的红色斜线）；没有就用整个文字区
    var subX = ar.subX == null ? (ar.x || 0) : ar.subX, subW = ar.subW == null ? (ar.w || 0.4) : ar.subW, maxSW = subW * W;
    var fam = '"' + ty.fontFamily + '", serif';
    var mainP = String(o.main || '').split('\n').map(function (x) { return tokenize(x, o.lang, o.names); });
    var subP = o.sub ? String(o.sub).split('\n').map(function (x) { return tokenize(x, o.lang, o.names); }) : null;
    var maxMain = lay.maxMainLines || 3, maxSub = lay.maxSubLines || 2, gap = (lay.paragraphGap || 0) * s;
    var ls = ty.letterSpacing || 0, sls = ty.subLetterSpacing == null ? ls : ty.subLetterSpacing, avoid = lay.avoidOrphanLine !== false;
    var skew = ty.mainSkew || 0;
    var strategies = ['semantic', 'phrase', 'free'];
    var minK = (ty.minSize || ty.mainSize) / ty.mainSize;
    for (var si = 0; si < strategies.length; si++) {
      for (var k = 1; k >= minK - 1e-6; k -= 0.02) {
        var kk = Math.max(k, minK);
        var mPx = ty.mainSize * s * kk, sPx = (ty.subSize || ty.mainSize * 0.6) * s * kk;
        var mm0 = measurer((ty.mainWeight || 500) + ' ' + mPx + 'px ' + fam, ls * mPx);
        var mm = (function (f, px) { return function (l) { return visW(f, l, px, ls, skew); }; })(mm0, mPx);
        var ml = wrap(mainP, strategies[si], mm, maxW, avoid);
        if (ml.length > maxMain || ml.some(function (l) { return mm(l) > maxW + 0.5; })) continue;
        var sl = [], sm = null;
        if (subP) {
          sm = (function (f, px) { return function (l) { return visW(f, l, px, sls, 0); }; })(measurer((ty.subWeight || 400) + ' ' + sPx + 'px ' + fam, sls * sPx), sPx);
          sl = wrap(subP, strategies[si] === 'semantic' ? 'semantic' : 'free', sm, maxSW, avoid);
          if (sl.length > maxSub || sl.some(function (l) { return sm(l) > maxSW + 0.5; })) {
            sl = wrap(subP, 'free', sm, maxSW, avoid);
            if (sl.length > maxSub || sl.some(function (l) { return sm(l) > maxSW + 0.5; })) continue;
          }
        }
        var lh = ty.lineHeight || 1.3, slh = ty.subLineHeight || 1.4;
        var total = ml.length * mPx * lh + (sl.length ? gap + sl.length * sPx * slh : 0);
        if (total > maxH + 0.5) continue;
        return { fits: true, k: kk, strategy: strategies[si], gap: gap, ty: ty, area: ar, fam: fam, ls: ls, sls: sls, skew: skew,
          main: { lines: ml, size: mPx, lh: lh, widths: ml.map(mm), align: ty.mainAlign || lay.align || 'left' },
          sub: { lines: sl, size: sPx, lh: slh, widths: sl.map(function (l) { return sm(l); }), align: ty.subAlign || lay.align || 'left', dx: subX - (ar.x || 0), w: subW } };
      }
    }
    return { fits: false };
  };

  ArtPoster.prototype.fits = function (o) { return this.layoutFor(o).fits; };

  ArtPoster.prototype._render = function () {
    var W = this.el.clientWidth, H = this.el.clientHeight;
    if (!W) return null;
    var o = this.text, L = this.layoutFor(o, W, H);
    this.layout = L;
    if (!L.fits) { this.mainEl.innerHTML = ''; this.subEl.innerHTML = ''; return L; }
    var ar = L.area, lay = this._spec(o.lang).layout, col = this._spec(o.lang).color, ty = L.ty;
    var b = this.box.style;
    b.left = (ar.x || 0) * W + 'px'; b.top = (ar.y || 0) * H + 'px'; b.width = (ar.w || 0.4) * W + 'px';
    b.textAlign = lay.align || 'left';
    b.transform = ar.rotate ? 'rotate(' + ar.rotate + 'deg)' : '';
    this.box.lang = o.lang;
    var esc = function (t) { return t.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); };
    var m = this.mainEl, sb = this.subEl;
    var bw = (ar.w || 0.4) * W;
    var off = function (al, w, blk) { var aw = blk && blk.w != null ? blk.w * W : bw, d = blk && blk.dx ? blk.dx * W : 0; return d + (al === 'right' ? aw - w : al === 'center' ? (aw - w) / 2 : 0); };
    var skewCss = L.skew ? 'transform:skewX(' + (-L.skew) + 'deg);transform-origin:0 82%;' : '';
    m.innerHTML = L.main.lines.map(function (l, i) { return '<span class="ap-line" style="text-align:left;' + skewCss + 'margin-left:' + off(L.main.align, L.main.widths[i]) + 'px">' + esc(l) + '</span>'; }).join('');
    m.style.fontFamily = L.fam; m.style.fontWeight = ty.mainWeight || 500; m.style.fontSize = L.main.size + 'px';
    m.style.lineHeight = L.main.lh; m.style.letterSpacing = L.ls + 'em';
    if (col.gradient && col.gradient.length > 1) {
      m.className = 'ap-main ap-grad'; m.style.backgroundImage = 'linear-gradient(' + (col.gradientAngle || 90) + 'deg,' + col.gradient.join(',') + ')'; m.style.color = '';
      m.style.display = 'inline-block'; // 渐变只铺在文字实际宽度上
    } else { m.className = 'ap-main'; m.style.backgroundImage = ''; m.style.color = col.main || (col.gradient && col.gradient[0]) || '#111'; m.style.display = 'block'; }
    sb.innerHTML = L.sub.lines.map(function (l, i) { return '<span class="ap-line" style="text-align:left;margin-left:' + off(L.sub.align, L.sub.widths[i], L.sub) + 'px">' + esc(l) + '</span>'; }).join('');
    sb.style.display = L.sub.lines.length ? 'block' : 'none';
    sb.style.fontFamily = L.fam; sb.style.fontWeight = ty.subWeight || 400; sb.style.fontSize = L.sub.size + 'px';
    sb.style.lineHeight = L.sub.lh; sb.style.letterSpacing = L.sls + 'em'; sb.style.color = col.secondary || '#555';
    sb.style.marginTop = L.gap + 'px';
    return L;
  };

  ArtPoster.prototype.setText = function (o) {
    this.text = { main: o.main || '', sub: o.sub || '', lang: o.lang || 'zh', names: o.names || [] };
    var self = this;
    return this._fonts().then(function () { return self._render(); });
  };

  function setAnim(el, on, ms, delay, blur, rise, scale, ease, rm) {
    var s = el.style;
    if (!on) {
      s.transition = 'none'; s.opacity = '0';
      s.filter = rm || !blur ? 'none' : 'blur(' + blur + 'px)';
      s.transform = rm ? 'none' : 'translateY(' + (rise || 0) + 'px)' + (scale && scale !== 1 ? ' scale(' + scale + ')' : '');
      return;
    }
    void el.offsetWidth;
    s.transition = ['opacity', 'filter', 'transform'].map(function (p) { return p + ' ' + ms + 'ms ' + ease + ' ' + delay + 'ms'; }).join(',');
    s.opacity = '1'; s.filter = 'none'; s.transform = 'none';
  }

  // 揭晓：海报模糊→清晰淡入，文案渐变浮现（等字体真正加载并重新测量之后才开始）
  ArtPoster.prototype.show = function (o) {
    var self = this, an = this.cfg.animation || {}, rm = reduced();
    var ease = an.easing || 'cubic-bezier(0.22,1,0.36,1)';
    [this.img, this.mainEl, this.subEl].forEach(function (e, i) {
      setAnim(e, false, 0, 0, i === 0 ? (an.posterBlurFrom == null ? (an.blurFrom == null ? 4 : an.blurFrom) : an.posterBlurFrom) : (an.blurFrom == null ? 4 : an.blurFrom), i === 0 ? 0 : (an.translateYFrom == null ? 6 : an.translateYFrom), i === 0 ? (an.posterScaleFrom || 1) : 1, ease, rm);
    });
    var ready = Promise.all([
      this.img.decode ? this.img.decode().catch(function () {}) : Promise.resolve(),
      o ? this.setText(o) : this._fonts().then(function () { return self._render(); })
    ]);
    return ready.then(function (r) {
      var L = r[1];
      var pms = rm ? 250 : (an.posterDuration || 600), td = rm ? 100 : (an.textDelay == null ? 250 : an.textDelay), tms = rm ? 250 : (an.textDuration || 900);
      setAnim(self.img, true, pms, 0, 0, 0, 0, ease, rm);
      setAnim(self.mainEl, true, tms, td, 0, 0, 0, ease, rm);
      setAnim(self.subEl, true, tms, td + (rm ? 0 : (an.subDelay || 0)), 0, 0, 0, ease, rm);
      return new Promise(function (res) { setTimeout(function () { res(L); }, Math.max(pms, td + tms + (an.subDelay || 0)) + 30); });
    });
  };

  // 分享图片：按海报原始尺寸重新绘制（海报 + 当前排版的文字），返回 PNG Blob
  ArtPoster.prototype.exportImage = function (opts) {
    var self = this, cv = this.cfg.canvas || { width: 1080, height: 1350 };
    var CW = cv.width, CH = cv.height;
    return this._fonts().then(function () {
      var L = self.layoutFor(self.text, CW, CH);
      var c = document.createElement('canvas'); c.width = CW; c.height = CH;
      var x = c.getContext('2d');
      if (self.cfg.background) { x.fillStyle = self.cfg.background; x.fillRect(0, 0, CW, CH); }
      var iw = self.img.naturalWidth, ih = self.img.naturalHeight, sc = Math.max(CW / iw, CH / ih);
      x.drawImage(self.img, (CW - iw * sc) / 2, (CH - ih * sc) / 2, iw * sc, ih * sc);
      if (!L.fits) return new Promise(function (r) { c.toBlob(r, 'image/png'); });
      var ar = L.area, col = self._spec(self.text.lang).color, ty = L.ty, lay = self._spec(self.text.lang).layout;
      var bx = (ar.x || 0) * CW, by = (ar.y || 0) * CH, bw = (ar.w || 0.4) * CW;
      x.save();
      if (ar.rotate) { x.translate(bx, by); x.rotate(ar.rotate * Math.PI / 180); x.translate(-bx, -by); }
      x.textBaseline = 'alphabetic';
      var drawLines = function (blk, weight, y0, fill, lsEm, skew) {
        var lines = blk.lines, px = blk.size, lh = blk.lh, t = Math.tan((skew || 0) * Math.PI / 180);
        x.font = weight + ' ' + px + 'px ' + L.fam;
        if ('letterSpacing' in x) x.letterSpacing = (lsEm * px) + 'px';
        var fm = x.measureText('国Hg'), asc = fm.fontBoundingBoxAscent || px * 0.88, desc = fm.fontBoundingBoxDescent || px * 0.12;
        var widest = 0; lines.forEach(function (l) { widest = Math.max(widest, x.measureText(l).width); });
        var f = typeof fill === 'function' ? fill(widest, lines.length * px * lh) : fill;
        x.fillStyle = f;
        lines.forEach(function (l, i) {
          var w = blk.widths[i], al = blk.align, aw = blk.w != null ? blk.w * CW : bw, ax = bx + (blk.dx || 0) * CW;
          var lx = al === 'right' ? ax + aw - w : al === 'center' ? ax + (aw - w) / 2 : ax;
          var lineTop = y0 + i * px * lh, base = lineTop + (px * lh - (asc + desc)) / 2 + asc;
          var pivot = lineTop + px * lh * 0.82; // 与 CSS transform-origin:0 82% 一致
          x.save(); if (t) x.transform(1, 0, -t, 1, t * pivot, 0);
          x.fillText(l, lx, base); x.restore();
        });
        return y0 + lines.length * px * lh;
      };
      var mainFill = col.gradient && col.gradient.length > 1 ? function (w, h) {
        // 与 CSS linear-gradient(角度) 一致的渐变线
        var a = (col.gradientAngle || 90) * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a);
        var half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2, cx = bx + w / 2, cy = by + h / 2;
        var g = x.createLinearGradient(cx - dx * half, cy - dy * half, cx + dx * half, cy + dy * half);
        col.gradient.forEach(function (cc, i) { g.addColorStop(i / (col.gradient.length - 1), cc); });
        return g;
      } : (col.main || (col.gradient && col.gradient[0]) || '#111');
      var y = drawLines(L.main, ty.mainWeight || 500, by, mainFill, L.ls, L.skew);
      if (L.sub.lines.length) drawLines(L.sub, ty.subWeight || 400, y + L.gap, col.secondary || '#555', L.sls, 0);
      x.restore();
      return new Promise(function (r) { c.toBlob(r, 'image/png'); });
    });
  };

  ArtPoster.prototype.replay = function () { return this.show(); };
  ArtPoster.prototype.destroy = function () { this._ro.disconnect(); this.el.innerHTML = ''; this.el.classList.remove('ap'); this.el.style.aspectRatio = ''; this.el.style.background = ''; };

  ArtPoster._tokenize = tokenize; // 测试用
  global.ArtPoster = ArtPoster;
})(window);
