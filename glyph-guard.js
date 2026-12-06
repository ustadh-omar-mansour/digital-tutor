#!/usr/bin/env node
/* glyph-guard: opens lesson cards at a real phone width and fails if any glyph's
   ink (letters + tashkeel) leaves its box or sits visibly off-centre. Also checks
   the lesson header stays on one line per row at 390px and 320px.

   usage: node glyph-guard.js [baseUrl] [--width 390] [--from N] [--take N]
                              [--no-header] [--verbose]
   exit 0 = PASS, 1 = FAIL */
const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const args = process.argv.slice(2);
const base = (args.find(a => /^https?:/.test(a)) || 'http://127.0.0.1:8811/').replace(/\/?$/, '/');
const num = (flag, dflt) => { const i = args.indexOf(flag); return i > -1 ? parseInt(args[i + 1], 10) : dflt; };
const WIDTH = num('--width', 390);
const FROM = num('--from', 0);
const TAKE = num('--take', 999);
const HEADER = !args.includes('--no-header');
const VERBOSE = args.includes('--verbose');
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

/* runs in the page: ink extents of a text node, measured by rasterising it */
const inkOf = (span) => {
  const cs = getComputedStyle(span), t = span.textContent || '', fs = parseFloat(cs.fontSize);
  const cv = document.createElement('canvas').getContext('2d');
  cv.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
  const m = cv.measureText(t);
  const pad = Math.ceil(fs * 1.2), w = Math.max(8, Math.ceil(m.width) + pad * 2), h = pad * 2 + Math.ceil(fs * 2.2);
  const c2 = document.createElement('canvas'); c2.width = w; c2.height = h;
  const g = c2.getContext('2d'); g.font = cv.font; g.textBaseline = 'alphabetic'; g.fillStyle = '#000';
  try { g.direction = 'rtl'; } catch (e) {}
  const baseY = pad + Math.ceil(fs);
  g.fillText(t, pad, baseY);
  const d = g.getImageData(0, 0, w, h).data;
  let top = -1, bot = -1;
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) { if (d[(y * w + x) * 4 + 3] > 8) { if (top < 0) top = y; bot = y; break; } } }
  return { asc: top < 0 ? m.fontBoundingBoxAscent : baseY - top, desc: top < 0 ? m.fontBoundingBoxDescent : bot - baseY,
           fbA: m.fontBoundingBoxAscent, fbD: m.fontBoundingBoxDescent };
};

const checkCard = (inkOfSrc) => {
  const inkOf = eval('(' + inkOfSrc + ')');
  const stage = document.querySelector('.player>.cardbox .stage') || document.querySelector('.stage');
  const span = stage && stage.querySelector('.big');
  if (!stage || !span || !span.textContent.trim()) return null;
  const im = inkOf(span), cs = getComputedStyle(span);
  const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
  const r = span.getBoundingClientRect(), sr = stage.getBoundingClientRect();
  const baseY = r.top + (lh - im.fbA - im.fbD) / 2 + im.fbA;
  const inkTop = baseY - im.asc, inkBot = baseY + im.desc;
  const overTop = +(sr.top - inkTop).toFixed(1), overBot = +(inkBot - sr.bottom).toFixed(1);
  const above = inkTop - sr.top, below = sr.bottom - inkBot;
  return { txt: span.textContent.trim().slice(0, 22), fs: cs.fontSize,
           overTop, overBot, above: Math.round(above), below: Math.round(below),
           skew: Math.round(Math.abs(above - below)), stageH: Math.round(sr.height) };
};


/* the site must show the mushaf sukun (U+06E1), never the spelling circle (U+0652),
   and the card font must actually draw it (not .notdef / tofu) */
const checkMarks = () => {
  const stage = document.querySelector('.player>.cardbox .stage') || document.querySelector('.stage');
  const span = stage && stage.querySelector('.big');
  const fam = span ? getComputedStyle(span).fontFamily : getComputedStyle(document.body).fontFamily;
  const px = span ? parseFloat(getComputedStyle(span).fontSize) : 40;
  const raster = (ch) => {
    const c = document.createElement('canvas'); c.width = c.height = Math.max(48, Math.ceil(px * 1.6));
    const g = c.getContext('2d');
    g.font = Math.min(64, px) + 'px ' + fam; g.textBaseline = 'middle'; g.fillStyle = '#000';
    try { g.direction = 'rtl'; } catch (e) {}
    g.fillText(ch, c.width / 2, c.height / 2);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let ink = 0, sig = '';
    for (let i = 3; i < d.length; i += 4) { if (d[i] > 8) { ink++; sig += '1'; } else sig += '0'; }
    return { ink, sig };
  };
  const real = raster('\u06E1'), notdef = raster('\uE000');
  return { circle: (document.body.innerText || '').indexOf('\u0652') > -1,
           tofu: real.ink === 0 || real.sig === notdef.sig, font: fam };
};

const checkHeader = () => {
  const rows = [...document.querySelectorAll('.player>.hd')];
  const out = { rows: rows.map(h => Math.round(h.getBoundingClientRect().height)), pillRows: 0, cntH: 0, cardTop: null };
  if (rows[0]) out.pillRows = new Set([...rows[0].querySelectorAll('.pill')].map(e => Math.round(e.getBoundingClientRect().top))).size;
  const cnt = rows[1] && rows[1].querySelector('.cnt');
  if (cnt) out.cntH = Math.round(cnt.getBoundingClientRect().height);
  const card = document.querySelector('.cardbox');
  if (card) out.cardTop = Math.round(card.getBoundingClientRect().top);
  return out;
};

(async () => {
  const idx = await (await fetch(base + 'data/index.json')).json();
  const all = []; idx.units.forEach(u => (u.lessons || []).forEach(l => all.push(l.id)));
  const lessons = all.slice(FROM, FROM + TAKE);
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const fails = []; let cardViews = 0;

  const p = await b.newPage();
  await p.setViewport({ width: WIDTH, height: 844, isMobile: true, hasTouch: true });
  for (const id of lessons) {
    await p.goto(base + '?g=' + Date.now() + '#/lesson/' + id, { waitUntil: 'domcontentloaded' });
    await sleep(520);
    let prev = '', guard = 0;
    for (;;) {
      const sig = await p.evaluate(() => {
        const s = document.querySelector('.stage');
        return s ? s.innerText.trim().slice(0, 60) + '|' + (document.querySelector('.cardbox .hd') || {}).innerText : '';
      });
      if (!sig) break;
      cardViews++;
      if (cardViews === 1 || guard === 0) {
        const mk = await p.evaluate(checkMarks);
        if (mk.circle) fails.push({ id, why: 'spelling circle sukun U+0652 shown', txt: '', fs: '', overTop: 0, overBot: 0, above: 0, below: 0 });
        if (mk.tofu) fails.push({ id, why: 'mushaf sukun U+06E1 not drawn by ' + mk.font, txt: '', fs: '', overTop: 0, overBot: 0, above: 0, below: 0 });
      }
      const r = await p.evaluate(checkCard, inkOf.toString());
      if (r && (r.overTop > 0.5 || r.overBot > 0.5)) fails.push(Object.assign({ id, why: 'clipped' }, r));
      else if (r && r.skew > Math.max(8, Math.round(r.stageH * 0.16))) fails.push(Object.assign({ id, why: 'off-centre' }, r));
      if (sig === prev || guard++ > 40) break;
      prev = sig;
      const nxt = await p.$('[data-a="next"]');
      if (!nxt) break;
      await nxt.click().catch(() => {});
      await sleep(150);
    }
    if (VERBOSE) process.stdout.write('.');
  }
  await p.close();

  const hfails = [];
  if (HEADER) {
    for (const W of [390, 320]) {
      const hp = await b.newPage();
      await hp.setViewport({ width: W, height: 844, isMobile: true, hasTouch: true });
      for (const id of ['u1-l1', 'u9-l1', 'u13-l2']) {
        await hp.goto(base + '?h=' + Date.now() + '#/lesson/' + id, { waitUntil: 'networkidle2' });
        await sleep(1200);
        const h = await hp.evaluate(checkHeader);
        if (h.rows.length < 2) hfails.push({ W, id, why: 'header rows missing' });
        else {
          if (Math.max(...h.rows) > 46) hfails.push({ W, id, why: 'header row wrapped (' + h.rows.join('/') + 'px)' });
          if (h.pillRows > 1) hfails.push({ W, id, why: 'chips on ' + h.pillRows + ' rows' });
          if (h.cntH > 30) hfails.push({ W, id, why: 'counter wrapped (' + h.cntH + 'px)' });
          if (h.cardTop > 260) hfails.push({ W, id, why: 'card starts at ' + h.cardTop + 'px' });
        }
      }
      await hp.close();
    }
  }
  await b.close();

  const uniq = [...new Map(fails.map(f => [f.id + f.txt + f.overTop + f.overBot, f])).values()];
  console.log('glyph-guard: ' + lessons.length + ' lessons, ' + cardViews + ' card views, width ' + WIDTH + 'px');
  if (HEADER) console.log('glyph-guard: header checked at 390px and 320px');
  if (!uniq.length && !hfails.length) { console.log('PASS: no clipped glyphs, nothing off-centre' + (HEADER ? ', header holds' : '')); process.exit(0); }
  if (uniq.length) {
    console.log('FAIL: ' + uniq.length + ' card glyph(s)');
    uniq.slice(0, 40).forEach(f => console.log('  ' + f.id + ' "' + f.txt + '" ' + f.why + ' fs=' + f.fs + ' overTop=' + f.overTop + ' overBot=' + f.overBot + ' above=' + f.above + ' below=' + f.below));
  }
  if (hfails.length) {
    console.log('FAIL: ' + hfails.length + ' header problem(s)');
    hfails.slice(0, 20).forEach(f => console.log('  ' + f.W + 'px ' + f.id + ': ' + f.why));
  }
  process.exit(1);
})();
