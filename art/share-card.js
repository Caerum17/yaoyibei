/* 摇一杯 · 社交分享图（ShareCard）——按 GPT《Negroni 分享图 · 版式对照》实现
 *   A 纯海报（默认）：海报 + 文案 + 右下角网站二维码
 *   B 海报 + 实拍（可选）：再贴一张用户实拍，倾斜拍立得样式
 * 单张 4:5（与海报同尺寸 1080×1350）。照片只在本机合成，不上传。
 *
 *   const blob = await ShareCard.render(artPoster, { photo: imgOrBitmap, url, date: '2026.12.15' });
 *
 * 底图：artPoster 就是要用的海报（ArtPoster 实例，已 setText）。如果某款酒有 GPT 的「社交版底图」，
 * 调用方用那份 config 建 ArtPoster 即可（同一套 config.json 格式：poster.webp + 文字区 + 颜色）。
 * 位置：config.share = { qr:{x,y,w}, photo:{x,y,w,rotate} }（海报比例坐标）可逐款指定；
 * 没写就自动放：二维码默认右下角，拍立得默认在二维码上方偏右，都会避开文案区。
 */
(function (global) {
  'use strict';

  var LINEN = '#F3E9DC', INK = '#2A1C14';

  function rectsOverlap(a, b, pad) {
    pad = pad || 0;
    return a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
  }

  // 当前文案在海报上的大致范围（像素），用来避让
  function textRect(ap, CW, CH) {
    var L = ap.layoutFor(ap.text, CW, CH);
    if (!L.fits) return null;
    var ar = L.area, x = (ar.x || 0) * CW, y = (ar.y || 0) * CH;
    var mw = Math.max.apply(null, L.main.widths.concat([0]));
    var sw = L.sub.lines.length ? (L.sub.dx || 0) * CW + Math.max.apply(null, L.sub.widths) : 0;
    var h = L.main.lines.length * L.main.size * L.main.lh + (L.sub.lines.length ? L.gap + L.sub.lines.length * L.sub.size * L.sub.lh : 0);
    var w = Math.max(mw, sw);
    if (ar.rotate) { var e = Math.abs(Math.sin(ar.rotate * Math.PI / 180)) * Math.max(w, h); return { x: x - e, y: y - e, w: w + 2 * e, h: h + 2 * e }; }
    return { x: x, y: y, w: w, h: h };
  }

  function rel(o, CW, CH) { return { x: o.x * CW, y: o.y * CH, w: o.w * CW, h: (o.h != null ? o.h * CH : o.w * CW) }; }

  // 二维码方块：亚麻白底 + 深色码（模版里的 QR 占位位置：右下角）
  function qrRect(cfg, txt, CW, CH, avoid) {
    if (cfg && cfg.qr) return rel(cfg.qr, CW, CH);
    var s = Math.round(CW * 0.115), m = Math.round(CW * 0.055);
    var cands = [{ x: CW - m - s, y: CH - m - s }, { x: m, y: CH - m - s }, { x: CW - m - s, y: m + CH * 0.06 }];
    for (var i = 0; i < cands.length; i++) {
      var r = { x: cands[i].x, y: cands[i].y, w: s, h: s };
      if (!(txt && rectsOverlap(r, txt, 12)) && !(avoid || []).some(function (a) { return rectsOverlap(r, a, 12); })) return r;
    }
    return { x: cands[0].x, y: cands[0].y, w: s, h: s };
  }

  function drawQR(x, url, r) {
    if (!global.qrcode) return;
    var q = global.qrcode(0, 'M'); q.addData(url); q.make();
    var n = q.getModuleCount(), pad = r.w * 0.09, cell = Math.floor((r.w - pad * 2) / n);
    var size = cell * n, ox = Math.round(r.x + (r.w - size) / 2), oy = Math.round(r.y + (r.h - size) / 2);
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.28)'; x.shadowBlur = r.w * 0.06; x.shadowOffsetY = r.w * 0.02;
    x.fillStyle = LINEN; x.fillRect(Math.round(r.x), Math.round(r.y), Math.round(r.w), Math.round(r.h));
    x.restore();
    x.fillStyle = INK;
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect(ox + j * cell, oy + i * cell, cell, cell);
  }

  // 拍立得：白边相纸，正方形照片居中裁切，底边留宽，写日期；整体倾斜，带投影
  function polaroidRect(cfg, txt, qr, CW, CH) {
    var w = Math.round(CW * 0.25), h = Math.round(w * 1.14), rot = 4;
    if (cfg && cfg.photo) { var p = rel(cfg.photo, CW, CH); return { x: p.x, y: p.y, w: p.w, h: p.w * 1.14, rot: cfg.photo.rotate == null ? rot : cfg.photo.rotate }; }
    var m = CW * 0.05;
    var cands = [
      { x: CW - m - w, y: qr.y - h - CH * 0.02, rot: rot },          // 模版位置：二维码正上方偏右
      { x: m, y: CH - m - h, rot: -rot },                             // 左下
      { x: CW - m - w, y: CH * 0.36, rot: rot },                      // 右侧中部
      { x: m, y: CH * 0.36, rot: -rot }                               // 左侧中部
    ];
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i], r = { x: c.x, y: c.y, w: w, h: h };
      if (!(txt && rectsOverlap(r, txt, 16)) && !rectsOverlap(r, qr, 8)) return { x: c.x, y: c.y, w: w, h: h, rot: c.rot };
    }
    return { x: cands[0].x, y: cands[0].y, w: w, h: h, rot: rot };
  }

  function drawPolaroid(x, photo, p, caption, fam) {
    var border = p.w * 0.06, ph = p.w - border * 2;
    x.save();
    x.translate(p.x + p.w / 2, p.y + p.h / 2); x.rotate(p.rot * Math.PI / 180); x.translate(-p.w / 2, -p.h / 2);
    x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = p.w * 0.09; x.shadowOffsetY = p.w * 0.035;
    x.fillStyle = '#F7F2EA'; x.fillRect(0, 0, p.w, p.h);
    x.shadowColor = 'transparent';
    var iw = photo.naturalWidth || photo.width, ih = photo.naturalHeight || photo.height, s = Math.min(iw, ih);
    x.imageSmoothingQuality = 'high';
    x.drawImage(photo, (iw - s) / 2, (ih - s) / 2, s, s, border, border, ph, ph);
    // 相纸内侧一圈极淡的阴影，像照片嵌在纸里
    x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 1; x.strokeRect(border + 0.5, border + 0.5, ph - 1, ph - 1);
    if (caption) {
      x.fillStyle = 'rgba(42,28,20,0.72)'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = Math.round(p.w * 0.062) + 'px ' + fam;
      x.fillText(caption, p.w / 2, border + ph + (p.h - border - ph) / 2);
    }
    x.restore();
  }

  function loadImage(src) {
    return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = src; });
  }

  var ShareCard = {
    // ap: ArtPoster（已 setText）；opts: { photo, url, date, type }
    render: function (ap, opts) {
      opts = opts || {};
      var cv = ap.cfg.canvas || { width: 1080, height: 1350 }, CW = cv.width, CH = cv.height, cfg = ap.cfg.share || {};
      return ap.exportImage().then(function (blob) {
        var u = URL.createObjectURL(blob);
        return loadImage(u).then(function (base) { URL.revokeObjectURL(u); return base; });
      }).then(function (base) {
        var c = document.createElement('canvas'); c.width = CW; c.height = CH;
        var x = c.getContext('2d');
        x.drawImage(base, 0, 0, CW, CH);
        var txt = textRect(ap, CW, CH);
        var qr = qrRect(cfg, txt, CW, CH);
        if (opts.photo) drawPolaroid(x, opts.photo, polaroidRect(cfg, txt, qr, CW, CH), opts.date || '', '"Cormorant Garamond", "Noto Serif SC", serif');
        if (opts.url) drawQR(x, opts.url, qr);
        return new Promise(function (r) { c.toBlob(r, opts.type || 'image/jpeg', 0.92); });
      });
    },
    // 从 <input type=file> 读照片（iPhone 相册/相机都可以）
    readPhoto: function (file) {
      var u = URL.createObjectURL(file);
      return loadImage(u).then(function (i) { return i; }, function (e) { URL.revokeObjectURL(u); throw e; });
    }
  };
  global.ShareCard = ShareCard;
})(window);
