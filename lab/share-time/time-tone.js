/* 摇一杯 · 分享图时间色调（TimeTone）—— 小样，未接入正式页
 * 思路：GPT 出「中性光」底图，网站按用户分享那一刻的本地时间叠色调（光色、光向、明暗、暗角），
 * 小时之间连续插值，所以 14:10 和 17:40 的图也不一样。全部用 Canvas 混合模式（iPhone Safari 支持）。
 *
 *   const canvas = TimeTone.apply(img, hour, cfg.tone);   // hour 可带小数：21.5 = 21:30
 *   const ink = TimeTone.inkFor(canvas, cfg.textArea);     // 'light' | 'dark'，文案用浅字还是深字
 */
(function (global) {
  'use strict';
  // 锚点（时刻 → 参数），中间时刻线性插值，24 小时首尾相接
  // exp 曝光(-1..1)  sat 去饱和  tint 柔光色  col 上色(color 混合)  L 光源 {x,y,r,c,a}  vig 暗角
  var A = [
    { h: 1.0,  name: '深夜', con: 0.55, exp: -0.40, sat: 0.35, tint: [60, 80, 150, 0.50], col: [50, 70, 140, 0.28], L: { x: 0.50, y: -0.05, r: 0.85, c: [150, 170, 230], a: 0.30 }, vig: 0.60 },
    { h: 5.5,  name: '破晓', con: 0.30, exp: -0.12, sat: 0.25, tint: [150, 165, 210, 0.38], col: [130, 140, 190, 0.12], L: { x: 0.10, y: 0.15, r: 0.90, c: [255, 205, 190], a: 0.35 }, vig: 0.30 },
    { h: 8.5,  name: '早晨', con: 0.25, exp: 0.06,  sat: 0.10, tint: [235, 232, 220, 0.22], col: [0, 0, 0, 0],        L: { x: 0.15, y: 0.00, r: 1.00, c: [255, 248, 232], a: 0.30 }, vig: 0.15 },
    { h: 14.5, name: '午后', con: 0.35, exp: 0.03,  sat: 0.00, tint: [255, 200, 120, 0.38], col: [255, 180, 90, 0.10], L: { x: 0.92, y: 0.05, r: 1.05, c: [255, 222, 150], a: 0.45 }, vig: 0.20 },
    { h: 18.0, name: '黄昏', con: 0.45, exp: -0.12, sat: 0.00, tint: [255, 120, 70, 0.45],  col: [230, 110, 80, 0.20], L: { x: 0.08, y: 0.78, r: 0.95, c: [255, 150, 80],  a: 0.55 }, vig: 0.35 },
    { h: 21.0, name: '夜晚', con: 0.60, exp: -0.30, sat: 0.15, tint: [125, 72, 40, 0.42],   col: [95, 60, 40, 0.16],   L: { x: 0.72, y: 0.35, r: 0.50, c: [255, 165, 80],  a: 0.62 }, vig: 0.55 }
  ];
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mixArr(a, b, t) { return a.map(function (v, i) { return lerp(v, b[i], t); }); }
  function params(hour) {
    hour = ((hour % 24) + 24) % 24;
    var i = A.length - 1;
    for (var k = 0; k < A.length; k++) if (A[k].h <= hour) i = k;
    var a = A[i], b = A[(i + 1) % A.length];
    var span = (b.h - a.h + 24) % 24 || 24, t = ((hour - a.h + 24) % 24) / span;
    t = t * t * (3 - 2 * t); // 两个时段之间平滑过渡
    return {
      name: t < 0.5 ? a.name : b.name, con: lerp(a.con, b.con, t), exp: lerp(a.exp, b.exp, t), sat: lerp(a.sat, b.sat, t), vig: lerp(a.vig, b.vig, t),
      tint: mixArr(a.tint, b.tint, t), col: mixArr(a.col, b.col, t),
      L: { x: lerp(a.L.x, b.L.x, t), y: lerp(a.L.y, b.L.y, t), r: lerp(a.L.r, b.L.r, t), c: mixArr(a.L.c, b.L.c, t), a: lerp(a.L.a, b.L.a, t) }
    };
  }
  function rgba(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + a + ')'; }
  function fill(x, W, H, op, style, alpha) {
    if (alpha <= 0.002) return;
    x.save(); x.globalCompositeOperation = op; x.globalAlpha = Math.min(1, alpha); x.fillStyle = style; x.fillRect(0, 0, W, H); x.restore();
  }

  var TimeTone = {
    anchors: A,
    params: params,
    // tone（来自 config.tone，可选）：{ light:[x,y] 夜里灯光/窗光落点, strength:0..1 整体强度 }
    apply: function (img, hour, tone) {
      tone = tone || {};
      var W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
      var c = document.createElement('canvas'); c.width = W; c.height = H;
      var x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
      var p = params(hour), k = tone.strength == null ? 1 : tone.strength;
      if (p.exp < 0) fill(x, W, H, 'multiply', rgba([255 * (1 + p.exp), 255 * (1 + p.exp), 255 * (1 + p.exp)], 1), k);
      else fill(x, W, H, 'screen', rgba([255 * p.exp, 255 * p.exp, 255 * p.exp], 1), k);
      // 对比：把画面自身用柔光叠一次，暗处更沉、亮处更亮，避免发灰
      if (p.con > 0) { var cp = document.createElement('canvas'); cp.width = W; cp.height = H; cp.getContext('2d').drawImage(c, 0, 0);
        x.save(); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = Math.min(1, p.con * k); x.drawImage(cp, 0, 0); x.restore(); }
      fill(x, W, H, 'saturation', '#808080', p.sat * k);
      fill(x, W, H, 'soft-light', rgba(p.tint, 1), p.tint[3] * k);
      fill(x, W, H, 'color', rgba(p.col, 1), p.col[3] * k);
      // 光：夜里如果底图给了灯光落点，就用它；白天光向跟着时间走
      var night = hour >= 19.5 || hour < 4.5, lx = p.L.x, ly = p.L.y;
      if (night && tone.light) { lx = tone.light[0]; ly = tone.light[1]; }
      var R = p.L.r * Math.max(W, H), g = x.createRadialGradient(lx * W, ly * H, 0, lx * W, ly * H, R);
      g.addColorStop(0, rgba(p.L.c, 1)); g.addColorStop(0.45, rgba(p.L.c, 0.35)); g.addColorStop(1, rgba(p.L.c, 0));
      fill(x, W, H, 'screen', g, p.L.a * k);
      var v = x.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.35, W / 2, H * 0.48, Math.max(W, H) * 0.78);
      v.addColorStop(0, '#fff'); v.addColorStop(1, '#000');
      fill(x, W, H, 'multiply', v, p.vig * k);
      return c;
    },
    // 小样专用：把现有彩色底图压成「中性光」近似，模拟 GPT 新出的不带时段色调底图
    neutralize: function (img) {
      var W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
      var c = document.createElement('canvas'); c.width = W; c.height = H;
      var x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
      fill(x, W, H, 'saturation', '#808080', 0.35);
      fill(x, W, H, 'soft-light', '#8a8a8a', 0.35);
      return c;
    },
    // 文案区平均亮度 → 用浅字还是深字
    inkFor: function (canvas, area) {
      area = area || { x: 0.08, y: 0.7, w: 0.5, h: 0.2 };
      var W = canvas.width, H = canvas.height, x = canvas.getContext('2d');
      var r = { x: Math.round(area.x * W), y: Math.round(area.y * H), w: Math.max(1, Math.round((area.w || 0.4) * W)), h: Math.max(1, Math.round((area.h || 0.2) * H)) };
      var d = x.getImageData(r.x, r.y, Math.min(r.w, W - r.x), Math.min(r.h, H - r.y)).data, s = 0, n = 0;
      for (var i = 0; i < d.length; i += 16) { s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; n++; }
      return s / n / 255 < 0.55 ? 'light' : 'dark';
    }
  };
  global.TimeTone = TimeTone;
})(window);
