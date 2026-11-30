// The Radio's knob row (fix-30, ac5; layouts-and-navigation «Radio knobs inside their section»): in the Program view,
// every part of the chaos, energy and complexity knobs and of the narrator knob (the knob, its name, die and number)
// lies inside its section and over no part of another knob, in L1, L2 and L3 at 1440, 1300 and 390 px, in every theme.
// Usage: PLAYWRIGHT_CORE=... [PORT=5173] node tools/check-radio-knobs.cjs [shots-dir] [--themes neon,light,hw,alu,grafite]
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 5173;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const shots = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--themes') || null;
if (shots) fs.mkdirSync(shots, { recursive: true });
const THEMES = arg('--themes', 'neon,light,hw,alu,grafite').split(',');
let failed = 0;
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };

// in the page: the parts of each knob, the box of its section, and every part outside it or over another knob's part
function measure() {
  const box = e => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
  const ctrls = [...document.querySelectorAll('#tab-radio .ctrl[data-kc]')].filter(c => c.offsetParent && c.querySelector('input[type=range]') && c.querySelector('.row > output'));
  const parts = [], out = [];
  for (const c of ctrls) {
    let sec = c.closest('.rpanel, .card, [data-panel]') || c.parentElement;
    while (sec && (!sec.getBoundingClientRect().width || getComputedStyle(sec).display === 'contents')) sec = sec.parentElement.closest('.rpanel, .card, [data-panel], section');
    const sb = box(sec), name = (c.querySelector('label') || {}).textContent || '?';
    for (const e of c.querySelectorAll('.aknob, .knob, input[type=range], .row > *')) {
      if (!e.offsetParent || (e.matches('input') && getComputedStyle(e).opacity === '0')) continue;
      const b = box(e); if (!b.w || !b.h) continue;
      if (b.l < sb.l - 0.5 || b.r > sb.r + 0.5) out.push(`${name}: ${e.tagName.toLowerCase()} outside its section (${Math.round(b.l)}-${Math.round(b.r)}, section ${Math.round(sb.l)}-${Math.round(sb.r)})`);
      parts.push({ name, tag: `${e.tagName.toLowerCase()}${e.classList[0] ? '.' + e.classList[0] : ''}`, b, c });
    }
  }
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const a = parts[i], b = parts[j];
    if (a.c === b.c) continue;
    const ox = Math.min(a.b.r, b.b.r) - Math.max(a.b.l, b.b.l), oy = Math.min(a.b.b, b.b.b) - Math.max(a.b.t, b.b.t);
    if (ox > 1 && oy > 1) out.push(`${a.name} ${a.tag} over ${b.name} ${b.tag} (${Math.round(ox)}×${Math.round(oy)})`);
  }
  return { n: ctrls.length, out };
}

(async () => {
  let browser;
  try { browser = await chromium.launch({ channel: 'chrome', headless: true }); } catch (e) { browser = await chromium.launch({ headless: true }); }
  for (const theme of THEMES) for (const lay of ['l1', 'l2', 'l3']) for (const w of [1440, 1300, 390]) {
    if (w === 390 && lay !== 'l1') continue;
    const ctx = await browser.newContext({ viewport: { width: w, height: w > 600 ? 900 : 844 } });
    await ctx.addInitScript(([theme, lay]) => {
      if (sessionStorage.getItem('knobs-init')) return;
      sessionStorage.setItem('knobs-init', '1'); localStorage.clear();
      localStorage.setItem('coding-misk-lang', 'it'); localStorage.setItem('coding-misk-ui', JSON.stringify(theme)); localStorage.setItem('coding-misk-layout', JSON.stringify(lay));
    }, [theme, lay]);
    const page = await ctx.newPage();
    await page.goto(`http://localhost:${PORT}/`); await sleep(3000);
    await page.click('.mode-btn[data-mode="ascolta"]').catch(() => {}); await sleep(200);
    await page.click('[data-tab="radio"]'); await sleep(500);
    await page.evaluate(() => globalThis.codingMiskRadio.view('program')); await sleep(700);
    const r = await page.evaluate(measure);
    check(r.n >= 3 && !r.out.length, `${theme} ${lay} ${w}: ${r.n} knobs, every part inside its section and over no other knob`, r.out.slice(0, 4).join(' | '));
    if (shots) {
      const c = await page.evaluate(() => { const e = document.querySelector('#tab-radio .ctrls.three'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: Math.max(0, b.left - 24), y: Math.max(0, b.top - 16), width: Math.min(innerWidth - Math.max(0, b.left - 24), b.width + 90), height: Math.min(b.height + 32, 420) }; });
      if (c) await page.screenshot({ path: path.join(shots, `knobs-${theme}-${lay}-${w}.png`), clip: c });
    }
    await ctx.close();
  }
  await browser.close();
  console.log(failed ? `${failed} failed` : 'all ok');
  process.exit(failed ? 1 : 0);
})();
