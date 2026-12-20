// 摇一杯 海报自动测试（V2.0 第六条）。仓库根目录：python3 -m http.server 8766 & ; node tools/test_posters.cjs [输出目录]
// 覆盖：三语 × 四种手机宽度排版、字体是否真正加载（无回退）、溢出/放不下、语义层级比例、分享图导出、控制台错误；
//       正式页回归（加载、摇一摇出结果、海报酒显示海报、语言切换、离线缓存清单）。
const path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const BASE = process.env.BASE || 'http://localhost:8766/';
const OUT = process.argv[2] || '/tmp/poster-shots';
const fs = require('fs'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = [320, 375, 390, 430], LANGS = ['zh', 'en', 'th'];
(async () => {
  const exe = fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined;
  const browser = await pw.chromium.launch({ executablePath: exe });
  const list = JSON.parse(fs.readFileSync('lab/poster/posters/index.json', 'utf8')).posters.filter(p => !process.env.ONLY_NEW || p.state !== 'production');
  const rows = [], fails = [];
  for (const p of list) for (const w of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 860 }, deviceScaleFactor: w === 390 ? 2 : 1 });
    const page = await ctx.newPage(); const errs = [];
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', e => errs.push(String(e)));
    await page.goto(BASE + 'lab/poster/?drink=' + p.dir);
    await page.waitForFunction(() => window.__ap && window.__ap.layout, null, { timeout: 15000 });
    for (const lang of LANGS) {
      await page.click('#langs [data-l="' + lang + '"]');
      await page.waitForTimeout(1600);
      const r = await page.evaluate(async (lang) => {
        const ap = window.__ap, L = ap.layout, t = ap.text, fam = L.fam;
        const fontOk = document.fonts.check((L.ty.mainStyle === 'italic' ? 'italic ' : '') + (L.ty.mainWeight || 500) + ' 20px ' + fam, t.main.replace(/\n/g, ''));
        const used = [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/"/g, '') + ' ' + f.weight + ' ' + f.style);
        const blob = await ap.exportImage();
        return { fits: L.fits, strategy: L.strategy, k: L.k, focus: L.ty._focus, mainSize: L.main.size, subSize: L.sub.size, mainLines: L.main.lines, subLines: L.sub.lines,
          vw: t.visual_weight, fontOk, used, exportBytes: blob ? blob.size : 0, main: t.main, sub: t.sub, lang: t.lang };
      }, lang);
      const ratio = r.subLines.length ? (r.focus === 'sub' ? r.mainSize / r.subSize : r.subSize / r.mainSize) : null;
      const row = { poster: p.dir, w, lang, fits: r.fits, focus: r.focus, ratio: ratio && +ratio.toFixed(3), vw: r.vw, lines: r.mainLines.concat(['|'], r.subLines), font: r.fontOk, export: r.exportBytes, errs: errs.length };
      rows.push(row);
      if (!r.fits) fails.push(`${p.dir} ${lang} ${w}px 放不下`);
      if (!r.fontOk) fails.push(`${p.dir} ${lang} ${w}px 字体未加载或缺字`);
      if (r.vw && ratio && Math.abs(ratio - r.vw) > 0.01) fails.push(`${p.dir} ${lang} ${w}px 层级比例 ${ratio.toFixed(2)} ≠ visual_weight ${r.vw}`);
      if (!r.exportBytes) fails.push(`${p.dir} ${lang} 分享图导出失败`);
      if (w === 390) await page.locator('#poster').screenshot({ path: path.join(OUT, `${p.dir}-${lang}.png`) });
    }
    if (errs.length) fails.push(`${p.dir} ${w}px 控制台错误：${errs.slice(0, 3).join(' / ')}`);
    await ctx.close();
  }
  // 正式页回归
  const ctx = await browser.newContext({ viewport: { width: 390, height: 860 } });
  const page = await ctx.newPage(); const perr = [];
  page.on('pageerror', e => perr.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to load resource/i.test(m.text())) perr.push(m.text()); });
  await page.goto(BASE + 'index.html'); await page.waitForTimeout(1500);
  const prod = await page.evaluate(async () => {
    const out = { recipes: typeof R !== 'undefined' ? R.length : -1, art: typeof ART_POSTERS !== 'undefined' ? ART_POSTERS : null, shown: {} };
    for (const id of out.art || []) {
      const r = R.find(x => x.id === id); const ok = showArt(r);
      await new Promise(res => setTimeout(res, 2500));
      out.shown[id] = { ok: !!ok, cls: document.querySelector('#shakeZone').classList.contains('art'), canvas: document.querySelectorAll('#artBox canvas').length + ((document.querySelector('#artBox .ap-main')||{}).textContent||'').trim().length };  // 没有油墨参数的海报用网页文字渲染，不画画布
    }
    hideArt();
    return out;
  });
  const sw = fs.readFileSync('sw.js', 'utf8'); const miss = [];
  for (const id of prod.art || []) for (const f of ['config.json', 'copy.json']) if (!sw.includes(`art/posters/${id}/${f}`)) miss.push(id + '/' + f);
  if (prod.recipes < 1) fails.push('正式页：酒谱没有加载');
  for (const [id, v] of Object.entries(prod.shown)) if (!v.ok || !v.cls || !v.canvas) fails.push('正式页：' + id + ' 海报没显示');
  if (miss.length) fails.push('sw.js 离线清单缺：' + miss.join(', '));
  if (perr.length) fails.push('正式页控制台错误：' + perr.slice(0, 3).join(' / '));
  await browser.close();
  const sum = { rows, prod, fails };
  fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(sum, null, 1));
  for (const r of rows.filter(r => r.w === 390)) console.log(r.poster, r.lang, 'fits=' + r.fits, 'focus=' + r.focus, 'ratio=' + r.ratio, 'vw=' + r.vw, JSON.stringify(r.lines));
  console.log('排版组合', rows.length, '· 放不下', rows.filter(r => !r.fits).length, '· 正式页', JSON.stringify(prod.shown), '· 酒谱', prod.recipes);
  console.log(fails.length ? '问题：\n- ' + fails.join('\n- ') : '全部通过');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
