// Requires playwright-core and Google Chrome. Set PLAYWRIGHT_CORE to the playwright-core path (see AGENTS.md).
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { follow, composeView } = require('./radio-view.cjs');
const { pickUi } = require('./ui-menu.cjs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.argv[2];
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = follow(await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage());
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5173}/`); await sleep(5000);
  await pickUi(page, 'hw'); await sleep(500);
  // the faders of the Sound parts (voice-full-controls D17): drag and keyboard move the narrator's value, the same value
  // the track panel's knob shows
  {
    const ok = (c, name, extra = '') => console.log(`${c ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`);
    await page.evaluate(() => localStorage.setItem('coding-misk-voice-folds', JSON.stringify({ 'compose-narrator-sound': true })));
    await page.click('[data-mode="ascolta"]').catch(() => {}); await page.click('[data-tab="componi"]'); await sleep(300);
    await page.selectOption('#track-pick', 'example-voices'); await sleep(1500);
    if ((await page.getAttribute('#live-toggle', 'aria-pressed')) !== 'true') { await page.click('#live-toggle'); await sleep(400); }
    await page.click('#live-profile [data-profile="classic"]'); await sleep(1200);
    // the Voices view stays open for the whole block: follow() opens it only for one call, and the fader's box is read after
    await composeView(page, 'voices'); await sleep(300);
    const sel = '#live-narrator-parts [data-vs-ctl="pitch"]';
    ok(await page.isVisible(`${sel} .fader`) && !(await page.isVisible(`${sel} .knob`)), 'the Sound part shows faders, not knobs');
    const f = await page.$(`${sel} .fader`); await f.evaluate(el => el.scrollIntoView({ block: 'center' })); await sleep(200);
    const b = await f.boundingBox();
    await page.mouse.move(b.x + 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width * 0.2, b.y + b.height / 2, { steps: 4 }); await page.mouse.up(); await sleep(500);
    const pitch = () => page.evaluate(() => { const v = globalThis.codingMiskPatterns.compose().T.tracks.find(x => x.type === 'voice'); return v && v.settings.pitch; });
    const p1 = await pitch();
    ok(p1 > 0.5 && p1 < 1, 'dragging the fader sets the narrator pitch', String(p1));
    await page.focus(`${sel} input`); await page.keyboard.press('ArrowRight'); await sleep(400);
    const p2 = await pitch();
    ok(Math.abs(p2 - p1 - 0.05) < 1e-9, 'the keyboard moves the same value', `${p1} → ${p2}`);
    const ti = await page.evaluate(() => globalThis.codingMiskPatterns.compose().T.tracks.findIndex(x => x.type === 'voice'));
    await composeView(page, 'arrangement'); await sleep(300);
    await page.click(`#arr-grid [data-trk="${ti}"]`); await sleep(500);
    const panel = await page.evaluate(ti => { const i = document.querySelector(`#track-panel [data-ptrk="${ti}"] [data-set="pitch"]`); return i ? +i.value : null; }, ti);
    ok(panel === null || Math.abs(panel - p2) < 1e-9, 'the track panel knob shows the same value', `${panel} / ${p2}`);
    if (OUT) await (await page.$('#live-voices')).screenshot({ path: OUT + '-voices-faders.png' });
  }
  // hardware-compact: the Volume fader and a knob beside its label in the track panel, the player bar at 52 px
  const ok = (c, name, extra = '') => console.log(`${c ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`);
  await page.locator('#track-pick').selectOption('luci-rosse'); await sleep(1500);
  // the first open track panel with a Volume (the full view shows the tracks of the selected section)
  const ti = await page.evaluate(() => { const h = [...document.querySelectorAll('#track-panel [data-ptrk]')].find(x => x.querySelector('[data-ctl="gain"]') && x.querySelector('[data-ctl] > .knob')); return h ? +h.dataset.ptrk : -1; });
  const host = `#track-panel [data-ptrk="${ti}"]`;
  const gainOf = () => page.evaluate(h => { const i = document.querySelector(`${h} input[data-set="gain"]`), o = document.querySelector(`${h} [data-ctl="gain"] output`); return { v: +i.value, out: o ? o.textContent.trim() : '', song: globalThis.codingMiskPatterns.compose().T.tracks[+document.querySelector(h).dataset.ptrk].settings.gain }; }, host);
  // hardware-compact D8: controls grouped by meaning, Volume a knob like its neighbours on desktop
  const grp = await page.evaluate(h => { const p = document.querySelector(h), g = k => { const c = p.querySelector(`[data-ctl="${k}"]`); return c && c.parentElement.classList.contains('cgrp') ? c.parentElement.dataset.grp : null; }; const m = p.querySelector('[data-ctl="move"]'); return { gain: g('gain'), cutoff: g('cutoff'), move: m ? g('move') : 'filter', moveNext: !m || m.previousElementSibling === p.querySelector('[data-ctl="cutoff"]') }; }, host);
  ok(grp.gain === 'sound' && grp.cutoff === 'filter' && grp.move === 'filter' && grp.moveNext, 'the controls are grouped by meaning, the filter movement next to the filter', JSON.stringify(grp));
  ok(await page.locator(`${host} [data-ctl="gain"] > .knob`).isVisible() && !(await page.locator(`${host} [data-ctl="gain"] > .fader`).isVisible()), 'on desktop the Volume is a knob, not a fader');
  // a knob of the cluster: label above, the 42 px knob, the display under it; a drag up raises the value
  const kc = await page.evaluate(h => { const c = [...document.querySelectorAll(`${h} [data-ctl]`)].find(c => c.querySelector(':scope > .knob') && c.dataset.ctl !== 'cutoff'); return `${h} [data-ctl="${c.dataset.ctl}"]`; }, host);
  const lay = await page.evaluate(kc => { const c = document.querySelector(kc), k = c.querySelector(':scope > .knob'), l = c.querySelector('.lbl'), o = c.querySelector('output'); const r = e => e.getBoundingClientRect(); return { order: r(l).bottom <= r(k).top + 1 && r(k).bottom <= r(o).top + 1, h: Math.round(r(c).height), knob: Math.round(r(k).width) }; }, kc);
  ok(lay.order && lay.knob === 42 && lay.h <= 100, 'the knob cluster: label above, 42 px knob, display under', JSON.stringify(lay));
  const knob = page.locator(`${kc} > .knob`); await knob.scrollIntoViewIfNeeded();
  const before = await page.inputValue(`${kc} input`), outBefore = await page.evaluate(kc => document.querySelector(`${kc} output`).textContent.trim(), kc);
  const b = await knob.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 - 40, { steps: 8 }); await page.mouse.up(); await sleep(300);
  const after = await page.inputValue(`${kc} input`);
  const outR = await page.evaluate(kc => document.querySelector(`${kc} output`).textContent.trim(), kc);
  ok(+after > +before && outR !== outBefore, 'dragging a knob up raises its value and the display', `${kc}: ${before} → ${after}, ${outBefore} → ${outR}`);
  await page.focus(`${kc} input`); await page.keyboard.press('ArrowLeft'); await sleep(300);
  ok(+(await page.inputValue(`${kc} input`)) < +after, 'the keyboard moves the knob', await page.inputValue(`${kc} input`));
  // the rack (D8, R4): the row's main value and the Details' values are horizontal faders with the display
  await page.selectOption(`${host} #p${ti}_rk-type`, 'lpf'); await page.click(`${host} #p${ti}_rk-add`); await sleep(800);
  const rk = await page.evaluate(h => { const d = [...document.querySelectorAll(`${h} .tp-rack [data-dev]`)].pop(); const vis = e => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; return { row: vis(d.querySelector('.dev-main > .fader')) && !vis(d.querySelector('.dev-main > .knob')), out: !!d.querySelector('.dev-main > output'), args: [...d.querySelectorAll('.dev-args > .ctrl > input[type=range]')].every(i => vis(i.nextElementSibling) && i.nextElementSibling.classList.contains('fader')) }; }, host);
  ok(rk.row && rk.out && rk.args, 'rack: horizontal faders with the display in the row and in the Details', JSON.stringify(rk));
  // phone (R5): the same Volume is a fader row (label, fader, display); drag and keyboard move it
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(600);
  const pf = page.locator(`${host} [data-ctl="gain"] > .fader.alt`);
  ok(await pf.isVisible() && !(await page.locator(`${host} [data-ctl="gain"] > .knob`).isVisible()), 'on a phone the Volume is a fader, not a knob');
  const prow = await page.evaluate(h => { const c = document.querySelector(`${h} [data-ctl="gain"]`), r = e => e.getBoundingClientRect(); const l = r(c.querySelector('.lbl')), f = r(c.querySelector('.fader.alt')), o = r(c.querySelector('output')); return { line: Math.abs((l.top + l.bottom) / 2 - (f.top + f.bottom) / 2) < 8 && l.right <= f.left && f.right <= o.left, h: Math.round(r(c).height) }; }, host);
  ok(prow.line && prow.h <= 40, 'the phone row: label, fader, display on one line', JSON.stringify(prow));
  await pf.scrollIntoViewIfNeeded(); const fb = await pf.boundingBox();
  await page.mouse.move(fb.x + fb.width * .8, fb.y + fb.height / 2); await page.mouse.down(); await page.mouse.move(fb.x + fb.width * .25, fb.y + fb.height / 2, { steps: 6 }); await page.mouse.up(); await sleep(400);
  const g1 = await gainOf();
  ok(Math.abs(g1.v - .25) < .03 && Math.abs(g1.song - g1.v) < 1e-9, 'dragging the phone fader sets the track volume', JSON.stringify(g1));
  ok(g1.out.includes(String(Math.round(g1.v * 100))), 'the display shows the dragged volume', g1.out);
  await page.focus(`${host} input[data-set="gain"]`); await page.keyboard.press('ArrowRight'); await sleep(300);
  const g2 = await gainOf();
  ok(g2.v > g1.v && Math.abs(g2.song - g2.v) < 1e-9, 'the keyboard moves the Volume', `${g1.v} → ${g2.v}`);
  const pkn = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok(pkn <= 1, 'no sideways scroll at 390 px', String(pkn));
  await page.setViewportSize({ width: 1440, height: 900 }); await sleep(500);
  const pbar = await page.evaluate(() => Math.round(document.querySelector('#pbar').getBoundingClientRect().height));
  ok(pbar === 52, 'the player bar is 52 px', String(pbar));
  // hw-checks: a check box is a key, lit amber with a dark tick when on; the radio export's dots sit in one strip that
  // starts on the first dot and ends on the last, centred on them, each dot on its row's first line (1300 and 390 px);
  // levers; the Decode list's .dcl-sel untouched
  {
    const key = await page.evaluate(() => {
      const c = document.createElement('input'); c.type = 'checkbox'; c.checked = true; document.querySelector('#componi, main, body').appendChild(c);
      const cs = getComputedStyle(c), r = { w: c.getBoundingClientRect().width, bg: cs.backgroundImage, tick: getComputedStyle(c, '::after').borderBottomColor };
      document.documentElement.dataset.hwChecks = 'levers'; r.lever = c.getBoundingClientRect().width; delete document.documentElement.dataset.hwChecks;
      c.classList.add('dcl-sel'); r.dcl = c.getBoundingClientRect().width; c.remove(); return r;
    });
    ok(key.w === 18 && /255, 179, 71/.test(key.bg) && key.tick === 'rgb(27, 19, 6)', 'a check box on is an 18 px key lit amber with a dark tick', JSON.stringify(key));
    ok(key.lever === 30 && key.dcl === 15, 'levers are 30 px wide; the Decode list keeps its 15 px box', `${key.lever} ${key.dcl}`);
    for (const w of [1300, 390]) {
      await page.setViewportSize({ width: w, height: 900 }); await sleep(400);
      await page.click('[data-tab="radio"]'); await sleep(800);
      // the Export key lives in the strip's More menu, opened by hand so it stays open while the menu is measured
      await page.evaluate(() => { const m = document.getElementById('radio-more'); if (m && getComputedStyle(m).display === 'none') document.getElementById('radio-more-btn').click(); }); await sleep(200);
      await page.click('#radio-export'); await sleep(400);
      const g = await page.evaluate(() => {
        const g = document.querySelector('.radio-export-menu .rx-group'), s = getComputedStyle(g, '::before'), gr = g.getBoundingClientRect();
        const top = gr.top + parseFloat(s.top), h = parseFloat(s.height), cx = gr.left + parseFloat(s.left) + parseFloat(s.width) / 2, half = parseFloat(s.width) / 2;
        const dots = [...g.querySelectorAll('input[type=radio]')].map(r => { const b = r.getBoundingClientRect(), t = r.nextElementSibling ? r.nextElementSibling.getBoundingClientRect() : null; return { dx: b.left + b.width / 2 - cx, cy: b.top + b.height / 2, line: t && t.height && t.height < 40 ? t.top + t.height / 2 : null }; });
        return { role: g.getAttribute('role'), n: dots.length, dx: Math.max(...dots.map(d => Math.abs(d.dx))), first: dots[0].cy - top, last: top + h - dots[dots.length - 1].cy, half, line: Math.max(...dots.filter(d => d.line !== null).map(d => Math.abs(d.cy - d.line)), 0) };
      });
      ok(g.role === 'radiogroup' && g.n === 5 && g.dx < 0.6 && Math.abs(g.first - g.half) < 1.5 && Math.abs(g.last - g.half) < 1.5 && g.line < 2.5, `${w} px: the radio export's dots in one strip, centred, from the first dot to the last`, JSON.stringify(g));
      await page.keyboard.press('Escape'); await sleep(200);
      await page.evaluate(() => { const m = document.getElementById('radio-more'); if (m && m.classList.contains('open')) document.getElementById('radio-more-btn').click(); }); await sleep(200);
    }
    await page.setViewportSize({ width: 1440, height: 900 }); await sleep(400);
    await page.click('[data-tab="componi"]'); await sleep(800);
  }
  await page.click('#play'); await sleep(2000);
  await page.click('[data-scene-i="3"]').catch(() => {}); await sleep(3000);
  if (OUT) await page.screenshot({ path: OUT + '-top.png' });
  const code = await page.evaluate(() => document.querySelector('strudel-editor').editor.code.includes('analyze("bass")'));
  const leds = await page.evaluate(() => [...document.querySelectorAll('.act')].map(l => l.style.getPropertyValue('--lv')).join(','));
  ok(code, 'the song plays with the bass analysed');
  ok(leds.split(',').some(v => +v > 0), 'an activity LED is lit while playing');
  if (OUT) { await page.evaluate(h => document.querySelector(h).scrollIntoView({ block: 'start' }), host); await sleep(800); await page.screenshot({ path: OUT + '-panel.png' }); }
  console.log(JSON.stringify({ before, after, code, leds, errs, ui: await page.evaluate(() => document.documentElement.dataset.ui) }));
  await browser.close();
})();
