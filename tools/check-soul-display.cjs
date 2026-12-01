// Browser checks for the Soul display (#46, phase 2): hidden screw and "soul" show the tab, OPEN and the question, the display's controls,
// shell selector, override with the SCART cable (the stage shows the soul), cable dragging, power off (L1). L2 and L3
// (layouts-and-navigation D5): the screw, the display in the stage's box at its size, the stage at size zero, the cable
// off with the bar's note, the size back on close, a layout change while open.
// Usage: PLAYWRIGHT_CORE=... node tools/check-soul-display.cjs [shots-dir]   (dev server on :5173)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { follow } = require('./radio-view.cjs');
const { pickUi } = require('./ui-menu.cjs');
const fs = require('node:fs'), path = require('node:path');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
const shots = process.argv[2];
if (shots) fs.mkdirSync(shots, { recursive: true });

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5173}/`); await sleep(2500);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await sleep(3500);
  const D = () => page.evaluate(() => { const d = globalThis.codingMiskSoulDisplay; return { open: d.open, override: d.override, shell: d.shell }; });
  const stageW = () => page.evaluate(() => document.querySelector('#stagewrap').getBoundingClientRect().width);

  check(!(await page.locator('.hud >> text=/soul display/i').count()), 'no button on the stage names the display');
  check(await page.isVisible('.soul-screw') && (await page.locator('.soul-screw').boundingBox()).width < 16, 'a small screw sits in the stage\'s corner');
  await page.click('[data-tab="radio"]'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(2000);
  const w0 = await stageW();
  await page.click('.soul-screw'); await sleep(350); await page.click('.soul-screw'); await sleep(350);
  check(!(await D()).open, 'two turns are not enough');
  await page.click('.soul-screw'); await sleep(1500);
  check(await page.isVisible('.soul-tab') && !(await D()).open, 'three turns: the screw drops and the SONG SOUL ANALYZER tab peeks out');
  await page.click('.soul-tab .st-open'); await sleep(4200);
  let d = await D();
  check(d.open && await page.isVisible('.soulbay .sb-panel') && (await stageW()) < w0 - 300, 'OPEN: the stage shrinks, the display comes out', `${Math.round(w0)} -> ${Math.round(await stageW())}`);
  await sleep(4000);
  check(await page.evaluate(() => globalThis.codingMiskSoulDisplay.mode) === 'prompt', 'the screen asks before reading the soul');
  if (shots) await page.screenshot({ path: path.join(shots, 'prompt.png') });
  await page.keyboard.press('Enter'); await sleep(300);
  check(await page.evaluate(() => globalThis.codingMiskSoulDisplay.mode) === 'soul' && await page.evaluate(() => globalThis.codingMiskSoul.overlay) === 'analyzing', 'yes: the soul is analyzed and shown');
  check(d.shell === 'E', 'neon default shell', d.shell);
  if (shots) await page.screenshot({ path: path.join(shots, 'open.png') });

  const v0 = await page.evaluate(() => globalThis.codingMiskSoul.view);
  await page.click('.sb-panel [data-act="next"]'); await sleep(300);
  check(await page.evaluate(() => globalThis.codingMiskSoul.view) !== v0, 'the display\'s next key changes the view');
  await page.click('.sb-panel [data-act="lock"]'); await sleep(200);
  check(await page.evaluate(() => globalThis.codingMiskSoul.locked), 'the display\'s lock locks the view');
  await page.click('.sb-panel [data-act="lock"]');

  await page.click('.sb-panel [data-act="override"]'); await sleep(1800);
  d = await D();
  const stageSoul = await page.evaluate(() => document.querySelector('#stagewrap').dataset.soul);
  check(d.override && stageSoul === 'true', 'override: the cable plugs in and the stage shows the soul');
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.soul-sock.in')).opacity) === '1', 'the SOUL IN socket is out under the stage');
  if (shots) await page.screenshot({ path: path.join(shots, 'override.png') });
  // drag the cable: pick a point under the stage edge and move it
  const p = await page.evaluate(() => { const P = globalThis.codingMiskSoulDisplay.cable.points; return P[Math.floor(P.length / 2)]; });
  await page.mouse.move(p.x + 3, p.y + 2); await sleep(100);
  const grabbed = await page.evaluate(() => document.body.classList.contains('soul-cable-hover'));
  check(grabbed, 'the pointer can grab the cable');
  if (grabbed) { await page.mouse.down(); await page.mouse.move(p.x - 150, p.y + 40, { steps: 6 }); await sleep(250); const q = await page.evaluate(() => { const P = globalThis.codingMiskSoulDisplay.cable.points; return P[Math.floor(P.length / 2)]; }); check(q.x < p.x - 60, 'the cable follows the pointer', `${Math.round(p.x)} -> ${Math.round(q.x)}`); check(await page.evaluate(() => document.body.classList.contains('soul-dragging')), 'dragging the cable'); if (shots) await page.screenshot({ path: path.join(shots, 'drag.png') }); await page.mouse.up(); }

  await page.click('.sb-sel [data-sel="next"]'); await sleep(4800);
  d = await D();
  check(d.shell === 'F' && d.override, 'the selector changes the shell, override comes back', d.shell);
  check(await page.evaluate(() => localStorage.getItem('coding-misk-soul-shell')) === '"F"', 'the shell is remembered');

  await page.click('.sb-panel [data-act="power"]'); await sleep(4300);
  d = await D();
  check(!d.open && !d.override && await page.evaluate(() => document.querySelector('#stagewrap').dataset.soul) === 'false' && Math.abs((await stageW()) - w0) < 2, 'power off: the visual comes back, the bay closes, the stage gets its width back');
  check(await page.isVisible('.soul-screw'), 'the screw is back');

  await page.keyboard.type('soul'); await sleep(1500);
  check(await page.isVisible('.soul-tab'), 'typing "soul" shows the tab too');
  await page.click('.soul-tab .st-open'); await sleep(8000);
  await page.keyboard.press('n'); await sleep(4800);
  check(!(await D()).open && await page.isVisible('.soul-screw'), 'no: the display closes and the screw goes back');
  await pickUi(page, 'hw'); await page.evaluate(() => localStorage.removeItem('coding-misk-soul-shell')); await page.evaluate(() => globalThis.codingMiskSoulDisplay.themeChanged());
  await page.keyboard.type('soul'); await sleep(1500); await page.click('.soul-tab .st-open'); await sleep(4000);
  check((await D()).shell === 'A', 'HW default shell', (await D()).shell);
  if (shots) await page.screenshot({ path: path.join(shots, 'hw.png') });

  check(!errors.length, 'no page errors', errors.slice(0, 3).join(' | '));

  // ---------- L2 and L3: the display in the stage's place ----------
  for (const l of ['l2', 'l3']) {
    const L = l.toUpperCase();
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pg = follow(await ctx.newPage()), errs = [];
    pg.on('pageerror', e => errs.push(e.message));
    await pg.goto(`http://localhost:${process.env.PORT || 5173}/`); await sleep(1500);
    await pg.evaluate(l => { localStorage.clear(); localStorage.setItem('coding-misk-layout', JSON.stringify(l)); }, l); await pg.reload(); await sleep(3500);
    const G = () => pg.evaluate(() => {
      const r = e => { const b = document.querySelector(e).getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; };
      const d = globalThis.codingMiskSoulDisplay, n = document.querySelector('#soul-note');
      return { open: d.open, place: d.place, off: d.stageOff, override: d.override, box: r('#stagein'), canvas: r('#stage'), bay: document.querySelector('.soulbay').hidden ? null : r('.soulbay'), wrap: r('#stagewrap'), code: r('#codecol'),
        note: !n.hidden && !!n.getBoundingClientRect().width, noteName: n.getAttribute('aria-label') || '', noteText: n.innerText, socks: getComputedStyle(document.querySelector('.soul-sock.in')).opacity };
    });
    await pg.click('#play'); await sleep(2500);
    const g0 = await G();
    check(await pg.isVisible('.soul-screw'), `${L}: the screw is in the stage's corner`);
    for (let i = 0; i < 3; i++) { await pg.click('.soul-screw'); await sleep(i < 2 ? 350 : 1500); }
    check(await pg.isVisible('.soul-tab'), `${L}: three turns show the tab`);
    await pg.click('.soul-tab .st-open'); await sleep(4200);
    let g = await G();
    const same = (a, b) => a && b && Math.abs(a.x - b.x) <= 2 && Math.abs(a.y - b.y) <= 2 && Math.abs(a.w - b.w) <= 2 && Math.abs(a.h - b.h) <= 2;
    check(g.open && g.place === 'in' && same(g.bay, g0.box) && same(g.box, g0.box), `${L}: the display fills the stage's box at the same size`, JSON.stringify({ box: g0.box, bay: g.bay }));
    check(g.off && g.canvas.w === 0 && g.canvas.h === 0, `${L}: the stage goes to size zero and is not drawn`, JSON.stringify(g.canvas));
    check(same(g.wrap, g0.wrap) && same(g.code, g0.code), `${L}: the stage's box and the code keep their places`);
    // (fix-30, dp6: the bar keeps the song's readout; the short cable note shows only on a try, below)
    check(!g.note && await pg.isVisible('#readout'), `${L}: the stage bar keeps the readout, no cable note while nobody tries the cable`, `${g.noteName} | ${g.noteText}`);
    await sleep(4000); await pg.keyboard.press('Enter'); await sleep(300);
    check(await pg.evaluate(() => globalThis.codingMiskSoulDisplay.mode) === 'soul', `${L}: the question and the soul work`);
    if (shots) await pg.screenshot({ path: path.join(shots, `${l}-open.png`) });
    const form0 = await pg.evaluate(() => document.querySelector('#stagebar').dataset.form);
    await pg.click('.sb-panel [data-act="override"]'); await sleep(400);
    g = await G();
    const form1 = await pg.evaluate(() => document.querySelector('#stagebar').dataset.form);
    check(g.note && /no cable here/i.test(g.noteText) && /not available in this layout/i.test(g.noteName) && form1 === form0, `${L}: a try at the cable flashes «No cable here» on the bar, the bar keeps its form`, `${g.noteName} | ${g.noteText} | ${form0} ${form1}`);
    await sleep(2100);
    g = await G();
    check(!g.note, `${L}: the cable note goes after about 2 s`);
    check(!g.override && g.socks === '0' && await pg.evaluate(() => document.querySelector('#stagewrap').dataset.soul) !== 'true', `${L}: the override key does not plug the cable`);
    const v0 = await pg.evaluate(() => globalThis.codingMiskSoul.view);
    await pg.click('.sb-panel [data-act="next"]'); await sleep(300);
    check(await pg.evaluate(() => globalThis.codingMiskSoul.view) !== v0, `${L}: the display's keys work`);
    // the column narrower while open: the display follows the box
    if (l === 'l2') {
      await pg.focus('#code-resize'); for (let k = 0; k < 6; k++) await pg.keyboard.press('ArrowRight'); await sleep(500);
      g = await G();
      check(same(g.bay, g.box) && g.box.w < g0.box.w, `${L}: a narrower column, the display follows the stage's box`, JSON.stringify({ box: g.box, bay: g.bay }));
      await pg.dblclick('#code-resize'); await sleep(500);
    }
    // a layout change while open: L1 puts it in the bay beside the stage, back to the stage's place after
    await pg.evaluate(() => globalThis.codingMiskLayout.setLayout('l1')); await sleep(800);
    g = await G();
    check(g.place === 'bay' && !g.off && g.canvas.w > 100 && !g.note, `${L} → L1 while open: the display moves to the bay, the stage draws again`, JSON.stringify({ place: g.place, canvas: g.canvas, note: g.note }));
    await pg.evaluate(l => globalThis.codingMiskLayout.setLayout(l), l); await sleep(800);
    g = await G();
    check(g.place === 'in' && g.off && !g.note && same(g.bay, g.box), `L1 → ${L} while open: back in the stage's place (no cable note until a try, fix-30)`);
    await pg.click('.sb-panel [data-act="power"]'); await sleep(4300);
    g = await G();
    const size = (a, b) => Math.abs(a.w - b.w) <= 2 && Math.abs(a.h - b.h) <= 2;
    check(!g.open && !g.off && !g.bay && size(g.box, g0.box) && size(g.canvas, g0.canvas) && !g.note, `${L}: closing brings the stage back at the size it had`, JSON.stringify({ box: g.box, canvas: g.canvas }));
    check(await pg.isVisible('.soul-screw'), `${L}: the screw is back`);
    check(!errs.length, `${L}: no page errors`, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close();
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})();
