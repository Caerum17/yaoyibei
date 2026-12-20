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
      // 中英文：中文按词（Intl.Segmenter 词典分词，不把“屋檐”拆开；不支持时退回按字），拉丁按单词，空白单独
      var buf = '', cjk = '';
      var flush = function () { if (buf) { units.push({ t: buf }); buf = ''; } };
      var flushCJK = function () {
        if (!cjk) return;
        if (global.Intl && Intl.Segmenter) Array.from(new Intl.Segmenter('zh', { granularity: 'word' }).segment(cjk)).forEach(function (seg) { units.push({ t: seg.segment }); });
        else graphemes(cjk).forEach(function (g) { units.push({ t: g }); });
        cjk = '';
      };
      graphemes(s).forEach(function (g) {
        if (/^\s+$/.test(g)) { flush(); flushCJK(); units.push({ t: ' ', ws: true }); }
        else if (isCJK(g)) { flush(); cjk += g; }
        else { flushCJK(); buf += g; }
      });
      flush(); flushCJK();
    });

    // 合并：行首禁则标点并到前一块；行尾禁则符号并到后一块
    var toks = [];
    for (var i = 0; i < units.length; i++) {
      var u = units[i];
      if (u.ws) { if (toks.length) toks[toks.length - 1].spaceAfter = true; continue; }
      var first = graphemes(u.t)[0];
      // 泰文 ๆ（重复符）/ ฯ 不能出现在行首：连同前面的空格并到前一个词
      if (toks.length && /^[ๆฯ]/.test(u.t)) { var pv = toks[toks.length - 1]; pv.t += (pv.spaceAfter ? '\u00a0' : '') + u.t; pv.spaceAfter = false; continue; }
      if (toks.length && !toks[toks.length - 1].spaceAfter && NO_START.indexOf(first) >= 0) { toks[toks.length - 1].t += u.t; continue; }
      if (toks.length && !toks[toks.length - 1].spaceAfter && NO_END.indexOf(graphemes(toks[toks.length - 1].t).slice(-1)[0]) >= 0) { toks[toks.length - 1].t += u.t; continue; }
      toks.push({ t: u.t, name: !!u.name });
    }
    toks.forEach(function (t) { var lastc = graphemes(t.t).slice(-1)[0]; t.phrase = PHRASE_END.indexOf(lastc) >= 0 || !!t.spaceAfter && /[,.;:!?]$/.test(t.t); });
    return toks;
  }

  // 字体样式 + 字重（如 'italic 600'），用于 canvas font 字符串
  function fw(style, weight) { return (style && style !== 'normal' ? style + ' ' : '') + weight; }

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
        if (cur.length && measure(text(test)) > (typeof maxW === 'function' ? maxW(lines.length) : maxW)) { lines.push(cur); cur = groups[i].slice(); }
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

  // ---------- 印刷油墨材质（固定种子，逐像素一次性烘焙到画布，渐显过程中不会闪烁） ----------
  function hash2(x, y, seed) {
    var h = (x | 0) * 374761393 + (y | 0) * 668265263 + (seed | 0) * 2246822519;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function vnoise(x, y, seed) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function hexRGB(h) { h = String(h || '#111').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function smooth(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  // 画一组行（主句或副句），DOM 墨迹画布与分享导出共用，保证位置一致
  function drawBlock(x, L, blk, weight, lsEm, skew, bx, y0, bw, Wl, fill) {
    var lines = blk.lines, px = blk.size, lh = blk.lh, t = Math.tan((skew || 0) * Math.PI / 180);
    x.font = weight + ' ' + px + 'px ' + L.fam;
    if ('letterSpacing' in x) x.letterSpacing = (lsEm * px) + 'px';
    x.textBaseline = 'alphabetic';
    var fm = x.measureText('国Hg'), asc = fm.fontBoundingBoxAscent || px * 0.88, desc = fm.fontBoundingBoxDescent || px * 0.12;
    var widest = 0; lines.forEach(function (l) { widest = Math.max(widest, x.measureText(l).width); });
    x.fillStyle = typeof fill === 'function' ? fill(widest, lines.length * px * lh) : fill;
    lines.forEach(function (l, i) {
      var w = blk.widths[i], al = blk.align, aw = blk.w != null ? blk.w * Wl : bw, ax = bx + (blk.dx || 0) * Wl;
      var lx = al === 'right' ? ax + aw - w : al === 'center' ? ax + (aw - w) / 2 : ax;
      var lineTop = y0 + i * px * lh, base = lineTop + (px * lh - (asc + desc)) / 2 + asc;
      var pivot = lineTop + px * lh * 0.82; // 与 CSS transform-origin:0 82% 一致
      x.save(); if (t) x.transform(1, 0, -t, 1, t * pivot, 0);
      if ('letterSpacing' in x || !lsEm) x.fillText(l, lx, base);
      else { var cx = lx; graphemes(l).forEach(function (g) { x.fillText(g, cx, base); cx += x.measureText(g).width + lsEm * px; }); } // 旧版 Safari 的 canvas 没有 letterSpacing：逐字排
      x.restore();
    });
    return y0 + lines.length * px * lh;
  }

  // 把一块文字渲染成带油墨材质的画布。rect 为版面坐标（W 宽度下的 px），r = 每个版面 px 对应的画布像素
  // ink 参数全部按海报原始尺寸（1080 宽）的像素定义，所以手机、桌面和分享图上的纹理是同一张“印刷品”。
  function renderInk(rect, r, s, ink, inkRGB, paper, draw) {
    var cw = Math.max(1, Math.ceil(rect.w * r)), ch = Math.max(1, Math.ceil(rect.h * r));
    var mk = document.createElement('canvas'); mk.width = cw; mk.height = ch;
    var mx = mk.getContext('2d');
    mx.setTransform(r, 0, 0, r, -rect.x * r, -rect.y * r);
    draw(mx);
    var src = mx.getImageData(0, 0, cw, ch).data;
    var out = mx.createImageData(cw, ch), od = out.data;
    var seed = ink.seed || 1, k = 1 / (s * r);           // 画布像素 → 海报像素
    var edge = ink.edge || 0, es = ink.edgeScale || 1.6, eR = edge * s * r;
    var grain = ink.grain || 0, gs = ink.grainSize || 1.1;
    var vd = ink.voidDepth || 0, vc = ink.voidCut == null ? 1 : ink.voidCut, vs = ink.voidScale || 5;
    var tone = ink.tone || 0, ts = ink.toneScale || 38, op = ink.opacity == null ? 1 : ink.opacity;
    var pap = ink.paper || 0, mul = ink.multiply || 0, ag = ink.coverageGamma || 0.7;
    var gradFn = typeof inkRGB === 'function' ? inkRGB : null;
    var ir = gradFn ? 0 : inkRGB[0], ig = gradFn ? 0 : inkRGB[1], ib = gradFn ? 0 : inkRGB[2];
    var pw = paper ? paper.w : 0, ph = paper ? paper.h : 0, pd = paper ? paper.d : null, pb = paper ? paper.b : null, pbw = paper ? paper.bw : 0, pbs = paper ? paper.bs : 1;
    function alphaAt(fx, fy) {                            // 双线性取样 mask 的 alpha
      var x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      function A(xx, yy) { return (xx < 0 || yy < 0 || xx >= cw || yy >= ch) ? 0 : src[(yy * cw + xx) * 4 + 3]; }
      return (A(x0, y0) * (1 - tx) + A(x0 + 1, y0) * tx) * (1 - ty) + (A(x0, y0 + 1) * (1 - tx) + A(x0 + 1, y0 + 1) * tx) * ty;
    }
    for (var j = 0; j < ch; j++) {
      for (var i = 0; i < cw; i++) {
        var px = (rect.x + (i + 0.5) / r) / s, py = (rect.y + (j + 0.5) / r) / s;   // 海报坐标
        var a;
        if (eR) {
          var dx = (vnoise(px / es, py / es, seed + 11) - 0.5) * 1.4 + (vnoise(px / (es * 4), py / (es * 4), seed + 13) - 0.5) * 0.6;
          var dy = (vnoise(px / es, py / es, seed + 23) - 0.5) * 1.4 + (vnoise(px / (es * 4), py / (es * 4), seed + 29) - 0.5) * 0.6;
          a = alphaAt(i - 0.5 + dx * 2 * eR + 0.5, j - 0.5 + dy * 2 * eR + 0.5);
        } else a = src[(j * cw + i) * 4 + 3];
        var o = (j * cw + i) * 4;
        if (a < 1) { od[o + 3] = 0; continue; }
        a = Math.pow(a / 255, ag);                          // 覆盖率伽马：与浏览器文字的抗锯齿浓度一致，不显得发虚
        if (grain) { var g = vnoise(px / gs, py / gs, seed + 3); a *= 1 - grain * g * g * 1.6; }
        if (vd) { var vv = vnoise(px / vs, py / vs, seed + 7) * 0.65 + vnoise(px / (vs * 0.4), py / (vs * 0.4), seed + 8) * 0.35; a *= 1 - vd * smooth(vc, vc + 0.07, vv); }
        var R = ir, G = ig, B = ib, P = null;
        if (gradFn) { var gc = gradFn(px, py); R = gc[0]; G = gc[1]; B = gc[2]; }
        // 浅色墨（深色海报上的白字）：不做 multiply / 纸纹透出，否则会被底色吃掉；深浅变化改为向更亮处轻微浮动
        var light = R * 0.299 + G * 0.587 + B * 0.114 > 150;
        if (light) {
          if (tone) { var tl = Math.max(0, vnoise(px / ts, py / ts, seed + 5) * 1.25 - 0.35) * tone * 0.5; R -= R * tl * 0.15; G -= G * tl * 0.15; B -= B * tl * 0.15; }
          od[o] = R; od[o + 1] = G; od[o + 2] = B; od[o + 3] = Math.max(0, Math.min(255, a * op * 255)); continue;
        }
        if (pd) {
          var qx = Math.min(pw - 1, Math.max(0, px | 0)), qy = Math.min(ph - 1, Math.max(0, py | 0)), q = (qy * pw + qx) * 4;
          P = [pd[q], pd[q + 1], pd[q + 2]];
          var L0 = P[0] * 0.299 + P[1] * 0.587 + P[2] * 0.114;
          var bq = Math.min(pb.length - 1, ((py / pbs) | 0) * pbw + ((px / pbs) | 0)), Lb = pb[bq];
          if (pap) a *= 1 - pap * Math.max(0, Math.min(1, (L0 - Lb) / 22));          // 纸纤维亮处透出
        }
        if (tone) {                                                                  // 墨色深浅
          var tt = Math.max(0, vnoise(px / ts, py / ts, seed + 5) * 1.25 - 0.35) * tone;
          var tr = P ? P[0] : 235, tg = P ? P[1] : 225, tb = P ? P[2] : 210;
          R += (tr - R) * tt; G += (tg - G) * tt; B += (tb - B) * tt;
        }
        if (mul && P) { R += (R * P[0] / 255 - R) * mul; G += (G * P[1] / 255 - G) * mul; B += (B * P[2] / 255 - B) * mul; }
        od[o] = R; od[o + 1] = G; od[o + 2] = B; od[o + 3] = Math.max(0, Math.min(255, a * op * 255));
      }
    }
    var oc = document.createElement('canvas'); oc.width = cw; oc.height = ch;
    oc.getContext('2d').putImageData(out, 0, 0);
    return oc;
  }

  // 墨色渐变（海报坐标）：在整个文字区（主句+副句）上连续过渡，角度同 CSS linear-gradient
  function inkGradient(g, x, y, w, h) {
    var cols = g.colors.map(hexRGB), n = cols.length, stops = g.stops || cols.map(function (_, i) { return i / (n - 1); });
    var a = (g.angle == null ? 135 : g.angle) * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a);
    var half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2, cx = x + w / 2, cy = y + h / 2;
    return function (px, py) {
      var t = Math.max(0, Math.min(1, ((px - cx) * dx + (py - cy) * dy) / (2 * half) + 0.5));
      for (var i = 1; i < n; i++) if (t <= stops[i] || i === n - 1) {
        var u = Math.max(0, Math.min(1, (t - stops[i - 1]) / ((stops[i] - stops[i - 1]) || 1))), A = cols[i - 1], B = cols[i];
        return [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u];
      }
      return cols[n - 1];
    };
  }

  // ---------- 视觉层级（emphasis / visual_weight） ----------
  // o.emphasis: 'first'（默认，第一句为焦点）| 'second'（第二句为焦点）| { keyword: '自由' }（关键词加深墨色）
  // o.visual_weight: 非焦点句相对焦点句的字号比例（如 0.68）；没有就用 typography.leadRatio，再没有就用各自的 subSize/mainSize。
  // typography 的 main* 一组 = 焦点样式，sub* 一组 = 铺垫样式；位置（第一块在上、第二块用 subX/subW/subAlign）不随焦点变化。
  function roleTy(ty, o) {
    var e = {}, k; for (k in ty) e[k] = ty[k];
    var vw = o.visual_weight || ty.leadRatio;
    if (o.emphasis === 'second' || (o.emphasis && o.emphasis._focus === 'second')) {
      var lead = vw ? ty.mainSize * vw : (ty.subSize || ty.mainSize * 0.6);
      e.mainSize = lead; e.minSize = (ty.minSize || ty.mainSize) * lead / ty.mainSize;
      e.mainWeight = ty.subWeight || 400; e.mainStyle = ty.subStyle; e.letterSpacing = ty.subLetterSpacing == null ? ty.letterSpacing : ty.subLetterSpacing;
      e.mainSkew = ty.subSkew; e.lineHeight = ty.subLineHeight || ty.lineHeight;
      e.subSize = ty.mainSize; e.subWeight = ty.mainWeight || 500; e.subStyle = ty.mainStyle; e.subLetterSpacing = ty.letterSpacing || 0;
      e.subSkew = ty.mainSkew; e.subLineHeight = ty.lineHeight;
      e._focus = 'sub';
    } else {
      if (vw) e.subSize = ty.mainSize * vw;
      e._focus = 'main';
    }
    return e;
  }
  // 两块文字各自的墨色：焦点块用 color.main（或墨色渐变），铺垫块用 color.secondary
  function blockColor(part, L, col, gf, ig) {
    var focus = L.ty._focus === part;
    var role = focus ? 'focus' : 'lead';
    if (gf && (!ig.applyTo || ig.applyTo.indexOf(part) >= 0 || ig.applyTo.indexOf(role) >= 0)) return gf;
    return focus ? (col.main || (col.gradient && col.gradient[0]) || '#111') : (col.secondary || col.sub || '#555');
  }
  // 关键词强调：在关键词所在的字形范围内把墨色加深（字号不变），返回海报坐标下的颜色函数
  function keywordColor(base, L, blk, weightStr, lsEm, skew, bx, top, bw, Wl, s, kws, kwHex) {
    if (!kws || !kws.length) return base;
    var px = blk.size, mz = measurer(weightStr + ' ' + px + 'px ' + L.fam, lsEm * px), t = Math.tan((skew || 0) * Math.PI / 180), rects = [];
    blk.lines.forEach(function (l, i) {
      kws.forEach(function (kw) {
        var j = l.indexOf(kw); if (j < 0) return;
        var w = blk.widths[i], al = blk.align, aw = blk.w != null ? blk.w * Wl : bw, ax = bx + (blk.dx || 0) * Wl;
        var lx = al === 'right' ? ax + aw - w : al === 'center' ? ax + (aw - w) / 2 : ax;
        var x0 = lx + (j ? mz(l.slice(0, j)) : 0), x1 = x0 + mz(kw), y0 = top + i * px * blk.lh, y1 = y0 + px * blk.lh;
        rects.push([(x0 - 2) / s, (x1 + t * px + 2) / s, y0 / s, y1 / s, t, (y0 + px * blk.lh * 0.82) / s]);
      });
    });
    if (!rects.length) return base;
    var bf = typeof base === 'function' ? base : (function (c) { return function () { return c; }; })(hexRGB(base));
    var kc = kwHex ? hexRGB(kwHex) : null;
    return function (x, y) {
      var c = bf(x, y);
      for (var q = 0; q < rects.length; q++) {
        var R = rects[q], xs = x + R[4] * (y - R[5]);       // 去掉斜体偏移后判断
        if (y >= R[2] && y < R[3] && xs >= R[0] && xs < R[1]) return kc || [c[0] * 0.62, c[1] * 0.62, c[2] * 0.62];
      }
      return c;
    };
  }

  // 对比度辅助（config.scrim：{color, opacity, spread}）：文字后面一层很淡的局部椭圆渐变，只在浅色字压深色/繁杂底图时使用（GPT contrast_assist）
  function scrimRect(L, bx, by, bw, W) {
    var mainH = L.main.lines.length * L.main.size * L.main.lh;
    var totalH = mainH + (L.sub.lines.length ? L.gap + L.sub.lines.length * L.sub.size * L.sub.lh : 0);
    var tw = Math.max.apply(null, L.main.widths.concat(L.sub.widths.map(function (w) { return w + (L.sub.dx || 0) * W; })).concat([1]));
    return { x: bx, y: by, w: Math.min(bw, tw), h: totalH };
  }
  function scrimGradient(ctx, sc, rc, pad) {
    var cx = rc.x + rc.w / 2, cy = rc.y + rc.h / 2, rx = rc.w / 2 + pad, ry = rc.h / 2 + pad;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx), c = hexRGB(sc.color || '#000'), op = sc.opacity == null ? 0.35 : sc.opacity;
    g.addColorStop(0, 'rgba(' + c.join(',') + ',' + op + ')'); g.addColorStop(0.55, 'rgba(' + c.join(',') + ',' + op * 0.7 + ')'); g.addColorStop(1, 'rgba(' + c.join(',') + ',0)');
    ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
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
    // 装饰层（config.ornaments：细线等辅助艺术细节，与文字共用油墨材质，随副句之后渐显）
    this.ornEl = document.createElement('div'); this.ornEl.className = 'ap-orn';
    this.ornEl.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0';
    el.appendChild(this.ornEl);
    this.text = { main: '', sub: '', lang: 'zh', names: [] };
    var self = this;
    this._ro = new ResizeObserver(function () { if (self.text.main) self._render(); });
    this._ro.observe(el);
  }

  ArtPoster.load = function (dir, file) {
    if (dir && dir.slice(-1) !== '/') dir += '/';
    return fetch(dir + (file || 'config.json')).then(function (r) { if (!r.ok) throw new Error('config ' + r.status); return r.json(); })
      .then(function (cfg) { cfg._base = dir; return cfg; });
  };

  // 加载 config 里声明的本地 WOFF2 字体；完成后等待 document.fonts.ready
  ArtPoster.prototype._fonts = function () {
    var cfg = this.cfg, base = this.base;
    ArtPoster._loaded = ArtPoster._loaded || {};
    var ps = (cfg.fonts || []).map(function (f) {
      var key = f.family + '|' + f.weight + '|' + (f.style || '') + '|' + base + f.src;
      if (!ArtPoster._loaded[key] && global.FontFace) {
        var ff = new FontFace(f.family, 'url(' + base + f.src + ')', { weight: String(f.weight || 400), style: f.style || 'normal', display: 'block' });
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

  // 当前油墨材质参数（cfg.ink 可以是预设名或对象；测试页可用 setInk 覆盖）
  ArtPoster.prototype._ink = function () {
    var v = this._inkOverride !== undefined ? this._inkOverride : this.cfg.ink;
    if (typeof v === 'string') v = (this.cfg.inkPresets || {})[v];
    return v || null;
  };
  ArtPoster.prototype.setInk = function (v) { this._inkOverride = v; return this._render(); };
  // 墨色渐变：color.inkGradient 可以是预设名（cfg.inkGradientPresets）或对象；测试页可用 setGradient 覆盖
  ArtPoster.prototype._grad = function () {
    var v = this._gradOverride !== undefined ? this._gradOverride : (this.cfg.color || {}).inkGradient;
    if (typeof v === 'string') v = (this.cfg.inkGradientPresets || {})[v];
    return v && v.colors && v.colors.length > 1 ? v : null;
  };
  ArtPoster.prototype.setGradient = function (v) { this._gradOverride = v; return this._render(); };

  // 海报像素（按 canvas 尺寸）及其模糊亮度，用于“纸纹透过笔画”和 multiply 融合；只算一次
  ArtPoster.prototype._paper = function () {
    if (this._paperData) return this._paperData;
    var im = this.img; if (!im.complete || !im.naturalWidth) return null;
    var cv = this.cfg.canvas || { width: 1080, height: 1350 }, w = cv.width, h = cv.height;
    try {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var x = c.getContext('2d'), sc = Math.max(w / im.naturalWidth, h / im.naturalHeight);
      x.drawImage(im, (w - im.naturalWidth * sc) / 2, (h - im.naturalHeight * sc) / 2, im.naturalWidth * sc, im.naturalHeight * sc);
      var d = x.getImageData(0, 0, w, h).data;
      var bs = 6, bw = Math.ceil(w / bs), bh = Math.ceil(h / bs);
      var c2 = document.createElement('canvas'); c2.width = bw; c2.height = bh;
      var x2 = c2.getContext('2d'); x2.imageSmoothingQuality = 'high'; x2.drawImage(c, 0, 0, bw, bh);
      var bd = x2.getImageData(0, 0, bw, bh).data, b = new Float32Array(bw * bh);
      for (var i = 0; i < b.length; i++) b[i] = bd[i * 4] * 0.299 + bd[i * 4 + 1] * 0.587 + bd[i * 4 + 2] * 0.114;
      this._paperData = { w: w, h: h, d: d, b: b, bw: bw, bs: bs };
    } catch (e) { this._paperData = null; }
    return this._paperData;
  };

  // 计算排版：返回 {fits, k, main:{lines,size,lh}, sub:{...}, strategy}
  ArtPoster.prototype.layoutFor = function (o, W, H) {
    W = W || this.el.clientWidth; H = H || this.el.clientHeight;
    var sp = this._spec(o.lang), ty = roleTy(sp.ty, o), ar = sp.area, lay = sp.layout;
    var cw = (this.cfg.canvas || { width: 1080 }).width, s = W / cw;
    var maxW = (ar.w || 0.4) * W, maxH = (ar.h || 0.2) * H;
    // 副句可以有自己的安全区（只定 x/w，避开画面元素，例如 Negroni 的红色斜线）；没有就用整个文字区
    var subX = ar.subX == null ? (ar.x || 0) : ar.subX, subW = ar.subW == null ? (ar.w || 0.4) : ar.subW, maxSW = subW * W;
    var fam = '"' + ty.fontFamily + '", serif';
    var mainP = String(o.main || '').split('\n').map(function (x) { return tokenize(x, o.lang, o.names); });
    var subP = o.sub ? String(o.sub).split('\n').map(function (x) { return tokenize(x, o.lang, o.names); }) : null;
    var maxMain = lay.maxMainLines || 3, maxSub = lay.maxSubLines || 2, gap = (lay.paragraphGap || 0) * s;
    var ls = ty.letterSpacing || 0, sls = ty.subLetterSpacing == null ? ls : ty.subLetterSpacing, avoid = lay.avoidOrphanLine !== false;
    var skew = ty.mainSkew || 0, subSkew = ty.subSkew || 0;
    var strategies = ['semantic', 'phrase', 'free'];
    var minK = (ty.minSize || ty.mainSize) / ty.mainSize;
    for (var si = 0; si < strategies.length; si++) {
      for (var k = 1; k >= minK - 1e-6; k -= 0.02) {
        var kk = Math.max(k, minK);
        var mPx = ty.mainSize * s * kk, sPx = (ty.subSize || ty.mainSize * 0.6) * s * kk;
        var mm0 = measurer(fw(ty.mainStyle, ty.mainWeight || 500) + ' ' + mPx + 'px ' + fam, ls * mPx);
        var mm = (function (f, px) { return function (l) { return visW(f, l, px, ls, skew); }; })(mm0, mPx);
        var lh = ty.lineHeight || 1.3, slh = ty.subLineHeight || 1.4;
        // 避让区（textArea.exclude，海报比例坐标）：与避让区同高度的行，右边界收到避让区左侧
        var lineMax = (function (px, lh0) { return function (i) {
          var t = (ar.y || 0) * H + i * px * lh0, b2 = t + px * lh0, m = maxW;
          (ar.exclude || []).forEach(function (ex) { if (b2 > ex.y * H && t < (ex.y + ex.h) * H) m = Math.min(m, (ex.x - (ar.x || 0)) * W - 0.012 * W); });
          return m;
        }; })(mPx, lh);
        var ml = wrap(mainP, strategies[si], mm, lineMax, avoid);
        if (ml.length > maxMain || ml.some(function (l, i) { return mm(l) > lineMax(i) + 0.5; })) continue;
        var sl = [], sm = null;
        if (subP) {
          sm = (function (f, px) { return function (l) { return visW(f, l, px, sls, subSkew); }; })(measurer(fw(ty.subStyle, ty.subWeight || 400) + ' ' + sPx + 'px ' + fam, sls * sPx), sPx);
          // 第二块与第一块同一策略：语义阶段只缩字号不另外断行（焦点句优先保持完整一行）
          sl = wrap(subP, strategies[si], sm, maxSW, avoid);
          if (sl.length > maxSub || sl.some(function (l) { return sm(l) > maxSW + 0.5; })) continue;
        }
        var total = ml.length * mPx * lh + (sl.length ? gap + sl.length * sPx * slh : 0);
        if (total > maxH + 0.5) continue;
        return { fits: true, k: kk, strategy: strategies[si], gap: gap, ty: ty, area: ar, fam: fam, ls: ls, sls: sls, skew: skew, subSkew: subSkew,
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
    m.style.fontFamily = L.fam; m.style.fontWeight = ty.mainWeight || 500; m.style.fontStyle = ty.mainStyle || 'normal'; m.style.fontSize = L.main.size + 'px';
    m.style.lineHeight = L.main.lh; m.style.letterSpacing = L.ls + 'em';
    if (col.gradient && col.gradient.length > 1) {
      m.className = 'ap-main ap-grad'; m.style.backgroundImage = 'linear-gradient(' + (col.gradientAngle || 90) + 'deg,' + col.gradient.join(',') + ')'; m.style.color = '';
      m.style.display = 'inline-block'; // 渐变只铺在文字实际宽度上
    } else { m.className = 'ap-main'; m.style.backgroundImage = ''; m.style.color = ty._focus === 'sub' ? (col.secondary || col.sub || '#555') : (col.main || (col.gradient && col.gradient[0]) || '#111'); m.style.display = 'block'; }
    var subSkewCss = L.subSkew ? 'transform:skewX(' + (-L.subSkew) + 'deg);transform-origin:0 82%;' : '';
    sb.innerHTML = L.sub.lines.map(function (l, i) { return '<span class="ap-line" style="text-align:left;' + subSkewCss + 'margin-left:' + off(L.sub.align, L.sub.widths[i], L.sub) + 'px">' + esc(l) + '</span>'; }).join('');
    sb.style.display = L.sub.lines.length ? 'block' : 'none';
    sb.style.fontFamily = L.fam; sb.style.fontWeight = ty.subWeight || 400; sb.style.fontStyle = ty.subStyle || 'normal'; sb.style.fontSize = L.sub.size + 'px';
    sb.style.lineHeight = L.sub.lh; sb.style.letterSpacing = L.sls + 'em'; sb.style.color = ty._focus === 'sub' ? (col.main || '#111') : (col.secondary || col.sub || '#555');
    sb.style.marginTop = L.gap + 'px';
    var sc = this.cfg.scrim;
    if (sc) {
      var rc = scrimRect(L, 0, 0, bw, W), pad = L.main.size * (sc.spread || 1.2);
      var cvS = document.createElement('canvas'), rr = 1;
      cvS.width = Math.ceil(rc.w + pad * 2); cvS.height = Math.ceil(rc.h + pad * 2);
      scrimGradient(cvS.getContext('2d'), sc, { x: pad, y: pad, w: rc.w, h: rc.h }, pad);
      cvS.className = 'ap-scrim'; cvS.style.cssText = 'position:absolute;pointer-events:none;z-index:-1;left:' + (-pad) + 'px;top:' + (-pad) + 'px;width:' + cvS.width + 'px;height:' + cvS.height + 'px';
      m.appendChild(cvS);
    }
    this._applyInk(L, W, H);
    return L;
  };

  // 有油墨参数时：文字改由画布绘制（DOM 文字保留但透明，供无障碍和布局使用）
  ArtPoster.prototype._applyInk = function (L, W, H) {
    var self = this, ink = this._ink(), m = this.mainEl, sb = this.subEl;
    [m, sb].forEach(function (e) { var old = e.querySelector('canvas.ap-ink'); if (old) old.remove(); e.style.position = 'relative'; });
    this._inkMs = 0;
    if (!ink) { this._renderOrnaments(W, H, Math.min(3, global.devicePixelRatio || 1), W / ((this.cfg.canvas || {}).width || 1080), null, null); return; }
    var t0 = performance.now();
    var col = this._spec(this.text.lang).color, ty = L.ty, ar = L.area;
    var bx = (ar.x || 0) * W, by = (ar.y || 0) * H, bw = (ar.w || 0.4) * W, s = W / ((this.cfg.canvas || {}).width || 1080);
    var r = Math.min(3, global.devicePixelRatio || 1), paper = this._paper();
    var mainH = L.main.lines.length * L.main.size * L.main.lh;
    var totalH = mainH + (L.sub.lines.length ? L.gap + L.sub.lines.length * L.sub.size * L.sub.lh : 0);
    var ig = this._grad(), gf = ig ? inkGradient(ig, bx / s, by / s, bw / s, totalH / s) : null;
    var kws = this.text.keywords, kwHex = col.emphasis;
    var mW = fw(ty.mainStyle, ty.mainWeight || 500), sW = fw(ty.subStyle, ty.subWeight || 400), sTop = by + mainH + L.gap;
    var blocks = [[m, L.main, mW, L.ls, L.skew, by, keywordColor(blockColor('main', L, col, gf, ig), L, L.main, mW, L.ls, L.skew, bx, by, bw, W, s, kws, kwHex), 0]];
    if (L.sub.lines.length) blocks.push([sb, L.sub, sW, L.sls, L.subSkew, sTop, keywordColor(blockColor('sub', L, col, gf, ig), L, L.sub, sW, L.sls, L.subSkew, bx, sTop, bw, W, s, kws, kwHex), 1]);
    blocks.forEach(function (bk) {
      var el = bk[0], blk = bk[1], top = bk[5], pad = blk.size * 0.3;
      // 画布对齐到设备像素网格，避免二次重采样把笔画变灰变虚
      var rx = Math.floor((bx - pad) * r) / r, ry = Math.floor((top - pad) * r) / r;
      var rect = { x: rx, y: ry, w: Math.ceil((bw + pad * 2) * r) / r, h: Math.ceil((blk.lines.length * blk.size * blk.lh + pad * 2) * r) / r };
      var cv = renderInk(rect, r, s, ink, typeof bk[6] === 'function' ? bk[6] : hexRGB(bk[6]), paper, function (x) { drawBlock(x, L, blk, bk[2], bk[3], bk[4], bx, top, bw, W, '#000'); });
      cv.className = 'ap-ink';
      cv.style.cssText = 'position:absolute;pointer-events:none;left:' + (rx - bx) + 'px;top:' + (ry - top) + 'px;width:' + (cv.width / r) + 'px;height:' + (cv.height / r) + 'px';
      el.style.color = 'transparent';
      el.appendChild(cv);
    });
    this._renderOrnaments(W, H, r, s, ink, paper);
    this._inkMs = performance.now() - t0;
  };

  // 画一个装饰（版面坐标 W×H 下）。目前支持 line：x1,y1,x2,y2 为海报比例坐标，width 为 1080 宽基准的线宽
  function drawOrnament(x, o, W, H, s) {
    if (o.type === 'line') {
      x.lineWidth = (o.width || 2) * s; x.lineCap = 'butt'; x.strokeStyle = '#000';
      x.beginPath(); x.moveTo(o.x1 * W, o.y1 * H); x.lineTo(o.x2 * W, o.y2 * H); x.stroke();
    }
  }
  function ornRect(o, W, H, s) {
    var pad = ((o.width || 2) + 6) * s;
    var x0 = Math.min(o.x1, o.x2) * W - pad, y0 = Math.min(o.y1, o.y2) * H - pad;
    return { x: x0, y: y0, w: Math.abs(o.x2 - o.x1) * W + pad * 2, h: Math.abs(o.y2 - o.y1) * H + pad * 2 };
  }
  // 装饰若与文字重叠，整体往下推到文字底部 + avoidGap（1080 基准 px）；o.avoidText=false 可关闭
  function ornShift(o, L, W, H, s) {
    if (o.avoidText === false || !L || !L.fits) return o;
    var ar = L.area, bottom = (ar.y || 0) * H + L.main.lines.length * L.main.size * L.main.lh + (L.sub.lines.length ? L.gap + L.sub.lines.length * L.sub.size * L.sub.lh : 0);
    var top = Math.min(o.y1, o.y2) * H, need = bottom + (o.avoidGap == null ? 18 : o.avoidGap) * s - top;
    if (need <= 0) return o;
    var q = {}, k; for (k in o) q[k] = o[k];
    q.y1 = o.y1 + need / H; q.y2 = o.y2 + need / H; return q;
  }
  ArtPoster.prototype._renderOrnaments = function (W, H, r, s, ink, paper) {
    var el = this.ornEl, L = this.layout; el.innerHTML = '';
    (this.cfg.ornaments || []).map(function (o) { return ornShift(o, L, W, H, s); }).forEach(function (o) {
      var rc = ornRect(o, W, H, s);
      rc.x = Math.floor(rc.x * r) / r; rc.y = Math.floor(rc.y * r) / r;
      var cv = renderInk(rc, r, s, ink || {}, hexRGB(o.color || '#333'), paper, function (x) { drawOrnament(x, o, W, H, s); });
      cv.style.cssText = 'position:absolute;left:' + rc.x + 'px;top:' + rc.y + 'px;width:' + (cv.width / r) + 'px;height:' + (cv.height / r) + 'px';
      el.appendChild(cv);
    });
  };

  ArtPoster.prototype.setText = function (o) {
    this.text = { main: o.main || '', sub: o.sub || '', lang: o.lang || 'zh', names: o.names || [], emphasis: o.emphasis, visual_weight: o.visual_weight,
      keywords: o.emphasis && o.emphasis.keyword ? [].concat(typeof o.emphasis.keyword === 'object' && !Array.isArray(o.emphasis.keyword) ? (o.emphasis.keyword[o.lang || 'zh'] || []) : o.emphasis.keyword) : null };
    var self = this;
    var img = this.img.decode ? this.img.decode().catch(function () {}) : Promise.resolve();
    return Promise.all([this._fonts(), img]).then(function () { return self._render(); });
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
    setAnim(this.ornEl, false, 0, 0, 0, 0, 1, ease, rm);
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
      var od = td + (rm ? 0 : (an.ornamentDelay == null ? (an.subDelay || 0) + 200 : an.ornamentDelay));
      setAnim(self.ornEl, true, tms, od, 0, 0, 0, ease, rm);
      return new Promise(function (res) { setTimeout(function () { res(L); }, Math.max(pms, td + tms + (an.subDelay || 0), od + tms) + 30); });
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
      if (self.cfg.scrim) scrimGradient(x, self.cfg.scrim, scrimRect(L, bx, by, bw, CW), L.main.size * (self.cfg.scrim.spread || 1.2));
      var ink = self._ink(), paper = ink ? self._paper() : null, mainH = L.main.lines.length * L.main.size * L.main.lh;
      var mainFill = col.gradient && col.gradient.length > 1 ? function (w, h) {
        // 与 CSS linear-gradient(角度) 一致的渐变线
        var a = (col.gradientAngle || 90) * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a);
        var half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2, cx = bx + w / 2, cy = by + h / 2;
        var g = x.createLinearGradient(cx - dx * half, cy - dy * half, cx + dx * half, cy + dy * half);
        col.gradient.forEach(function (cc, i) { g.addColorStop(i / (col.gradient.length - 1), cc); });
        return g;
      } : (col.main || (col.gradient && col.gradient[0]) || '#111');
      var totalH = mainH + (L.sub.lines.length ? L.gap + L.sub.lines.length * L.sub.size * L.sub.lh : 0);
      var ig = self._grad(), gf = ig ? inkGradient(ig, bx, by, bw, totalH) : null;
      var kws = self.text.keywords, kwHex = col.emphasis;
      var mW = fw(ty.mainStyle, ty.mainWeight || 500), sW = fw(ty.subStyle, ty.subWeight || 400), sTop = by + mainH + L.gap;
      var c1 = blockColor('main', L, col, gf, ig), c2 = blockColor('sub', L, col, gf, ig);
      var blocks = [[L.main, mW, L.ls, L.skew, by, typeof c1 === 'function' ? mainFill : c1, keywordColor(c1, L, L.main, mW, L.ls, L.skew, bx, by, bw, CW, 1, kws, kwHex)]];
      if (L.sub.lines.length) blocks.push([L.sub, sW, L.sls, L.subSkew, sTop, typeof c2 === 'function' ? (col.secondary || col.sub || '#555') : c2, keywordColor(c2, L, L.sub, sW, L.sls, L.subSkew, bx, sTop, bw, CW, 1, kws, kwHex)]);
      blocks.forEach(function (bk) {
        var blk = bk[0];
        if (!ink) { drawBlock(x, L, blk, bk[1], bk[2], bk[3], bx, bk[4], bw, CW, bk[5]); return; }
        var pad = blk.size * 0.3, rr = (opts && opts.inkScale) || 2;
        var rect = { x: bx - pad, y: bk[4] - pad, w: bw + pad * 2, h: blk.lines.length * blk.size * blk.lh + pad * 2 };
        var cvs = renderInk(rect, rr, 1, ink, typeof bk[6] === 'function' ? bk[6] : hexRGB(bk[6]), paper, function (xx) { drawBlock(xx, L, blk, bk[1], bk[2], bk[3], bx, bk[4], bw, CW, '#000'); });
        x.imageSmoothingQuality = 'high';
        x.drawImage(cvs, rect.x, rect.y, rect.w, rect.h);
      });
      (self.cfg.ornaments || []).map(function (o) { return ornShift(o, L, CW, CH, 1); }).forEach(function (o) {
        var rc = ornRect(o, CW, CH, 1);
        if (!ink) { x.save(); x.strokeStyle = o.color || '#333'; x.lineWidth = o.width || 2; x.beginPath(); x.moveTo(o.x1 * CW, o.y1 * CH); x.lineTo(o.x2 * CW, o.y2 * CH); x.stroke(); x.restore(); return; }
        var cvo = renderInk(rc, 2, 1, ink, hexRGB(o.color || '#333'), paper, function (xx) { drawOrnament(xx, o, CW, CH, 1); });
        x.drawImage(cvo, rc.x, rc.y, rc.w, rc.h);
      });
      x.restore();
      return new Promise(function (r) { c.toBlob(r, 'image/png'); });
    });
  };

  ArtPoster.prototype.replay = function () { return this.show(); };
  ArtPoster.prototype.destroy = function () { this._ro.disconnect(); this.el.innerHTML = ''; this.el.classList.remove('ap'); this.el.style.aspectRatio = ''; this.el.style.background = ''; };


  // ---------- 文案条目 → 排版输入（V2 语义层级） ----------
  // 支持 GPT 的 segments / emphasis（零基索引）/ visual_weight（与 segments 一一对应，最大值 1），按语言取值：
  //   segments: {zh:['风没有形状，','自由也没有。']}, emphasis: {zh:[1]}, visual_weight: {zh:[0.68,1]}
  // 焦点段 = emphasis 第一个索引（没有就取 visual_weight 最大的段）；非焦点段相对字号 = 其权重 / 焦点权重。
  // 文字只按 segments 原样拼接，不改写；line_breaks 若能拼回某一段，就用作该段的推荐断行。
  // 旧格式（line_breaks + sub + emphasis:'first'|'second'|{keyword}）照旧可用。
  function pick(v, lang) { return v && typeof v === 'object' && !Array.isArray(v) ? v[lang] : v; }
  function textFromCopy(cp, lang, names) {
    lang = lang || 'zh';
    var segs = pick(cp.segments, lang), lb = pick(cp.line_breaks, lang) || null;
    var base = { lang: lang, names: names || [] };
    function withBreaks(t) {
      if (!lb) return t;
      var want = t.replace(/\s+/g, '');
      for (var i = 0; i < lb.length; i++) for (var j = i; j < lb.length; j++) {
        if (lb.slice(i, j + 1).join('').replace(/\s+/g, '') === want) return lb.slice(i, j + 1).map(function (x) { return x.trim(); }).join('\n');
      }
      return t;
    }
    if (Array.isArray(segs) && segs.length) {
      segs = segs.map(function (x) { return String(x).trim(); }).filter(Boolean);
      var em = pick(cp.emphasis, lang), vw = pick(cp.visual_weight, lang), f = 0;
      if (Array.isArray(em) && em.length) f = em[0];
      else if (typeof em === 'number') f = em;
      else if (em === 'second') f = 1;
      else if (Array.isArray(vw)) vw.forEach(function (w, i) { if (w > vw[f]) f = i; });
      f = Math.max(0, Math.min(segs.length - 1, f | 0));
      if (segs.length === 1) return Object.assign(base, { main: withBreaks(segs[0]), sub: '', emphasis: 'first' });
      // 两块排版：焦点段单独成块；焦点是第一段 → [焦点][其余]，否则 → [焦点前的铺垫][焦点及其后]
      var cut = f === 0 ? 1 : f, A = segs.slice(0, cut), B = segs.slice(cut);
      var ratio = null;
      if (Array.isArray(vw) && vw.length === segs.length) {
        var fw = vw[f] || 1, others = vw.filter(function (w, i) { return f === 0 ? i >= 1 : i < cut; });
        ratio = Math.min.apply(null, others.map(function (w) { return w / fw; }));
        if (!(ratio > 0)) ratio = null; else ratio = Math.min(1, ratio);
      }
      var out = Object.assign(base, { main: A.map(withBreaks).join('\n'), sub: B.map(withBreaks).join('\n'), emphasis: f === 0 ? 'first' : 'second' });
      if (ratio != null) out.visual_weight = ratio;
      if (cp.emphasis && cp.emphasis.keyword) out.emphasis = { keyword: cp.emphasis.keyword, _focus: out.emphasis };
      return out;
    }
    // 旧格式
    var sub = pick(cp.sub, lang) || '';
    var two = (cp.emphasis === 'first' || cp.emphasis === 'second') && lb && lb.length === 2 && !sub;
    var full = pick(cp, lang);
    var main = lb ? (two ? lb[0] : lb.join('\n')) : (typeof full === 'string' ? full : '');
    var o = Object.assign(base, { main: main, sub: two ? lb[1] : sub, emphasis: cp.emphasis });
    if (typeof cp.visual_weight === 'number') o.visual_weight = cp.visual_weight;
    return o;
  }
  ArtPoster.textFromCopy = textFromCopy;

  ArtPoster._tokenize = tokenize; // 测试用
  global.ArtPoster = ArtPoster;
})(window);
