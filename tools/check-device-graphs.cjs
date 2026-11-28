// Device graphs in the browser (rack-graphs, #95). Compose, luci-rosse's pad: every device the add menu offers gets a
// card with a drawn graph (movement devices under their knob, in pairs, as a track holds two); a slider redraws its
// graph at once; a click on the Rhythmic gate's graph closes a step and the pattern follows; while the song plays the
// playhead of a movement graph moves and when stopped it hides; the movement map opens and Escape closes it; the
// Envelope writes its calls once and is not offered on drums. Radio: a melodic track's card with a movement device
// shows a mini graph beside each knob, and its playhead moves. Pictures in neon, light and hardware at 1300 and 400 px.
// The compact rack (rack-compact): one row per device (switch, name, small graph, main control, icons) at most 56 px
// tall at 1300 px, details with the large graph, a new device open alone, Open all and Close all, the open state kept
// after a reload, the empty rack on one line, 44 px row controls at 400 px.
// No page error, no console error.
// Usage: PLAYWRIGHT_CORE=... [PORT=5173] node tools/check-device-graphs.cjs [shots-dir] [--lang it|en] [--no-radio]
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { follow } = require('./radio-view.cjs');
// (the theme and language buttons live in the top bar's menu, header-menu D5)
const { pickUi } = require('./ui-menu.cjs');
const fs = require('node:fs'), path = require('node:path');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
const until = async (fn, ms = 8000, step = 100) => { const t = Date.now(); for (;;) { let v = null; try { v = await fn(); } catch (e) {} if (v || Date.now() - t > ms) return v; await sleep(step); } };
const shots = process.argv.slice(2).find(a => !a.startsWith('--') && !['it', 'en'].includes(a));
const li = process.argv.indexOf('--lang'), lang = li > 0 ? process.argv[li + 1] : 'it';
const noRadio = process.argv.includes('--no-radio');
if (shots) fs.mkdirSync(shots, { recursive: true });
const shot = async (page, name, el = null) => {
  if (!shots) return;
  const file = path.join(shots, `${name}.png`);
  if (el) { const h = await page.$(el); if (h) { await h.screenshot({ path: file }).catch(() => page.screenshot({ path: file })); return; } }
  await page.screenshot({ path: file });
};

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 1100 } });
  const page = follow(await ctx.newPage());
  const errors = [], consoleErr = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::|404|sample|fetch/i.test(m.text())) consoleErr.push(m.text()); });
  page.on('dialog', d => d.accept().catch(() => {}));
  const base = `http://localhost:${process.env.PORT || 5173}/`;
  await page.goto(base); await sleep(2000);
  await page.evaluate(l => { localStorage.clear(); localStorage.setItem('coding-misk-lang', l); localStorage.setItem('coding-misk-arr-mode', JSON.stringify('sections')); localStorage.setItem('coding-misk-radio', JSON.stringify({ styles: ['berlin-techno'], chaos: 0.3, energy: 0.6, complexity: 0.5, talk: 0.5, artist: null, transition: 'cut', harmony: 'compatible', scope: 'song', profile: 'classic' })); }, lang);
  await page.reload(); await sleep(3500);
  const ed = () => page.evaluate(() => { const e = document.querySelector('strudel-editor').editor; return { err: String(e.repl.state.evalError || ''), started: e.repl.scheduler.started, code: e.code }; });
  const draft = () => page.evaluate(() => globalThis.codingMiskPatterns.compose());

  // ---------- Compose ----------
  await page.click('[data-mode="ascolta"]').catch(() => {}); await page.click('[data-tab="componi"]');
  await page.locator('#track-pick').selectOption('luci-rosse'); await sleep(1500);
  await page.click('#track-panel [data-view="one"]').catch(() => {}); await sleep(200);
  const D0 = await draft(), ti = D0.T.tracks.findIndex(x => x.type === 'pad'), di = D0.T.tracks.findIndex(x => x.type === 'drums');
  check(ti >= 0, 'luci-rosse has a pad');
  // the drums' add menu: no Envelope
  await page.click(`[data-cell="${di}:0"]`); await sleep(400);
  const drumOpts = await page.$$eval(`#track-panel [data-ptrk="${di}"] #p${di}_rk-type option`, xs => xs.map(x => x.value));
  check(drumOpts.length > 0 && !drumOpts.includes('adsr'), 'drums: the add menu has no Envelope', String(drumOpts.length));
  await page.click(`[data-cell="${ti}:0"]`); await sleep(400);
  const P = `#track-panel [data-ptrk="${ti}"]`;
  const opts = await page.$$eval(`${P} #p${ti}_rk-type option`, xs => xs.map(x => x.value));
  check(opts.includes('adsr'), 'pad: the add menu offers the Envelope');
  const add = async dev => { await page.locator(`${P} #p${ti}_rk-type`).selectOption(dev); await page.click(`${P} #p${ti}_rk-add`); await sleep(350); };
  const rack = async () => (await draft()).T.tracks[ti].rack || [];
  const clear = async () => { for (let n = 0; n < 60 && (await rack()).length; n++) { await page.click(`${P} [data-dev-del="0"]`); await sleep(120); } };
  const card = i => `${P} [data-dev="${i}"]`;
  // the compact rack: every device's details open (Open all), or all closed
  const setAll = async open => { const b = await page.$(`${P} [data-rack-all]`); if (!b) return; const all = await page.$$eval(`${P} [data-dev-open]`, xs => xs.every(x => x.getAttribute('aria-expanded') === 'true')); if (all !== open) { await b.click(); await sleep(250); } };
  const openFlags = () => page.$$eval(`${P} [data-dev-open]`, xs => xs.map(x => x.getAttribute('aria-expanded') === 'true'));
  const graphOf = async i => page.$eval(`${card(i)} [data-dev-graph]`, x => { const s = x.querySelector('svg'); return s ? { html: s.innerHTML.length, curve: (x.querySelector('.dg-curve, .dg-n1, .dg-tap, .dg-grain, .dg-dot1') || {}).tagName || null, w: s.getBoundingClientRect().width } : null; }).catch(() => null);
  const missing = [];
  // the non-movement devices, all on the pad
  await clear();
  const plain = opts.filter(k => !['sweep', 'lfo', 'pump', 'gate', 'path'].includes(k));
  for (const k of plain) await add(k);
  const flags = await openFlags();
  check(flags.length === plain.length && flags[flags.length - 1] && flags.filter(Boolean).length === 1, 'the device just added is open, the others closed', JSON.stringify(flags));
  // every row: switch, name, small graph drawn, main control or "no values", four icons; 56 px at most
  const rows = await page.$$eval(`${P} .dev-row`, xs => xs.map(x => ({ h: Math.round(x.getBoundingClientRect().height), led: !!x.querySelector('[data-dev-on]'), mini: !!x.querySelector('[data-dev-mini] svg .dg-bg'), main: !!x.querySelector('.dev-main [data-dev-arg], .dev-none'), icons: x.querySelectorAll('.dev-tools .dev-ico svg').length })));
  const badRows = rows.map((x, i) => (x.h <= 56 && x.led && x.mini && x.main && x.icons === 4 ? null : `${i}:${JSON.stringify(x)}`)).filter(Boolean);
  check(!badRows.length, `every row (${rows.length}): switch, name, small graph, main control, icons, at most 56 px`, badRows.join(' '));
  await setAll(true);
  check((await openFlags()).every(Boolean) && /Chiudi|Close/.test(await page.$eval(`${P} [data-rack-all]`, x => x.textContent)), 'Open all opens every device and the command says Close all');
  let r = await rack();
  for (let i = 0; i < r.length; i++) { const g = await graphOf(i); if (!g || !g.curve || g.w < 100) missing.push(`${r[i].device}:${JSON.stringify(g)}`); }
  check(r.length === plain.length && !missing.length, `every sound and note device (${plain.length}) has a drawn graph`, missing.join(' '));
  // a slider redraws its graph: Low-pass resonance
  const lp = r.findIndex(d => d.device === 'lpf');
  const d0 = await page.$eval(`${card(lp)} [data-dev-graph] .dg-curve`, x => x.getAttribute('d'));
  await page.$eval(`${card(lp)} input[data-dev-arg="${lp}:reso"]`, x => { x.value = '12'; x.dispatchEvent(new Event('input', { bubbles: true })); });
  await sleep(150);
  const d1 = await page.$eval(`${card(lp)} [data-dev-graph] .dg-curve`, x => x.getAttribute('d'));
  check(d0 !== d1, 'Low-pass: the resonance slider redraws the graph at once');
  // the Envelope's code
  await sleep(500);
  const code = (await ed()).code, padBlock = code.slice(code.indexOf('========== pad'));
  check(/\.attack\(0\.01\)\.decay\(0\.2\)\.sustain\(0\.6\)\.release\(0\.3\)/.test(padBlock), 'the Envelope writes attack, decay, sustain and release on the pad');
  await shot(page, 'componi-altri-moduli', `${P} .tp-rack`);
  await setAll(false);
  check((await openFlags()).every(x => !x), 'Close all closes every device');
  await shot(page, 'componi-altri-moduli-chiusi', `${P} .tp-rack`);
  // the movement devices, two at a time
  const pairs = [['pump', 'path'], ['gate', 'lfo'], ['sweep']];
  const moveMissing = [];
  for (const pair of pairs) {
    await clear();
    for (const k of pair) await add(k);
    await setAll(true);
    r = await rack();
    for (let i = 0; i < r.length; i++) {
      const pos = await page.$eval(card(i), c => { const k = c.querySelector('.dev-row .dev-main.dev-knob [data-dev-arg]'), m = c.querySelector('.dev-row [data-dev-mini] .dg-curve'), g = c.querySelector('.dev-body [data-dev-graph]'); return k && m && g ? 'row-and-details' : 'wrong'; }).catch(() => null);
      const g = await graphOf(i);
      if (!g || !g.curve || pos !== 'row-and-details') moveMissing.push(`${r[i].device}:${pos}`);
    }
    await shot(page, `componi-movimento-${pair.join('-')}`, `${P} .tp-rack`);
  }
  check(!moveMissing.length, 'every movement device: its knob and small graph in the row, the large graph in the details', moveMissing.join(' '));
  // the Gate: a click on its graph's first step closes it
  await clear(); await add('gate');
  r = await rack();
  const before = r[0].pattern;
  await page.$eval(`${card(0)} [data-dev-graph]`, x => x.scrollIntoView({ block: 'center' })); await sleep(200);
  const box = await page.$eval(`${card(0)} [data-dev-graph] svg`, s => { const b = s.getBoundingClientRect(), vb = s.viewBox.baseVal; return { x: b.left + (44 + 0.5 * (vb.width - 50) / 16) / vb.width * b.width, y: b.top + b.height / 2 }; });
  await page.mouse.click(box.x, box.y); await sleep(300);
  r = await rack();
  check(before === 'x.x.x.x.x.x.x.x.' && r[0].pattern === '..x.x.x.x.x.x.x.', 'Gate: a click on the graph\'s first step closes it', `${before} → ${r[0].pattern}`);
  const stepRow = await page.$eval(`${card(0)} [data-dev-step="0:pattern:0"]`, x => x.getAttribute('aria-pressed'));
  check(stepRow === 'false', 'Gate: the step row follows');
  // the playhead moves while playing, hides when stopped
  await add('path'); await setAll(true);
  const head = () => page.$eval(`${card(0)} [data-dev-graph] .dg-head`, x => ({ v: x.getAttribute('visibility'), x: +x.getAttribute('x1') }));
  const h0 = await head();
  check(h0.v === 'hidden', 'stopped: the playhead is hidden', JSON.stringify(h0));
  await page.click('#play'); await until(async () => (await ed()).started, 8000);
  await sleep(1500);
  const xs = [];
  for (let n = 0; n < 6; n++) { xs.push(await head()); await sleep(250); }
  check(xs.every(h => h.v === 'visible') && new Set(xs.map(h => h.x)).size >= 3, 'playing: the Gate\'s playhead moves', xs.map(h => h.x.toFixed(0)).join(' '));
  await page.$eval(card(1), x => x.scrollIntoView({ block: 'center' })); await sleep(400);
  const p1 = await page.$eval(`${card(1)} [data-dev-graph] .dg-head`, x => +x.getAttribute('x1'));
  await sleep(2200);
  const p2 = await page.$eval(`${card(1)} [data-dev-graph] .dg-head`, x => +x.getAttribute('x1'));
  check(p2 > p1, 'playing: the Path\'s playhead goes forward through the song', `${p1} → ${p2}`);
  const m1 = await page.$eval(`${card(1)} [data-dev-mini] .dg-head`, x => `${x.getAttribute('visibility')}:${x.getAttribute('x1')}`);
  await sleep(1500);
  const m2 = await page.$eval(`${card(1)} [data-dev-mini] .dg-head`, x => `${x.getAttribute('visibility')}:${x.getAttribute('x1')}`);
  check(m1.startsWith('visible') && m1 !== m2, 'playing: the small graph of the row has its playhead too', `${m1} → ${m2}`);
  await shot(page, 'componi-gate-percorso-suona', `${P} .tp-rack`);
  // the movement map
  await page.click(`${P} [data-rack-map]`); await sleep(200);
  const mapOpen = await page.$eval(`${P} .rack-map`, x => !x.hidden && x.textContent.length > 200 && x.querySelectorAll('.dgraph svg').length === 4);
  check(mapOpen, 'the movement map opens with its rules and four small graphs');
  await shot(page, 'componi-mappa', `${P} .rack-map`);
  await page.keyboard.press('Escape'); await sleep(150);
  check(await page.$eval(`${P} .rack-map`, x => x.hidden), 'Escape closes the map');
  // the open state after a reload (rack-compact D4): the Gate closed, the Path open
  await page.click(`${card(0)} [data-dev-open]`); await sleep(200);
  const beforeReload = await openFlags();
  await page.click('#play').catch(() => {}); await sleep(400);
  await page.reload(); await sleep(3500);
  await page.click('[data-mode="ascolta"]').catch(() => {}); await page.click('[data-tab="componi"]'); await sleep(800);
  await page.click('#track-panel [data-view="one"]').catch(() => {}); await page.click(`[data-cell="${ti}:0"]`).catch(() => {}); await sleep(500);
  const afterReload = await openFlags();
  check(JSON.stringify(beforeReload) === '[false,true]' && JSON.stringify(afterReload) === JSON.stringify(beforeReload), 'the open devices are remembered after a reload', `${JSON.stringify(beforeReload)} → ${JSON.stringify(afterReload)}`);
  await page.click('#play'); await until(async () => (await ed()).started, 8000);
  // pictures: themes and widths (playing, with a few devices)
  await clear(); for (const k of ['pump', 'path', 'lpf', 'delay', 'adsr', 'echo']) await add(k);
  await sleep(600);
  for (const theme of ['neon', 'light', 'hw']) {
    await pickUi(page, theme); await sleep(500);
    for (const w of [1300, 400]) {
      await page.setViewportSize({ width: w, height: 1100 }); await sleep(400);
      if (w === 400) {
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); check(wide <= 1, `Compose ${theme} at 400 px: no sideways scroll`, String(wide));
        const small = await page.$$eval(`${P} .dev-row`, xs => xs.flatMap(x => [...x.querySelectorAll('.dev-tools .dev-ico, .led')].filter(b => b.offsetParent).map(b => Math.round(Math.min(b.getBoundingClientRect().height, b.getBoundingClientRect().width))).filter(v => v < 44)));
        check(!small.length, `Compose ${theme} at 400 px: the row's buttons are 44 px at least`, small.join(' '));
      }
      await page.$eval(`${P} .tp-rack`, x => x.scrollIntoView({ block: 'start' }));
      await shot(page, `componi-${theme}-${w}`, `${P} .tp-rack`);
    }
  }
  await pickUi(page, 'neon'); await page.setViewportSize({ width: 1300, height: 1100 }); await sleep(300);
  const e1 = await ed();
  check(e1.started && !e1.err, 'Compose plays on with the devices, no evaluation error', e1.err);
  await page.click('#play').catch(() => {});
  const stopped = await until(async () => !(await ed()).started, 6000); await sleep(300);
  check(!!stopped, 'Play again stops the song');
  const hid = await page.$eval(`${card(0)} [data-dev-graph] .dg-head`, x => x.getAttribute('visibility'));
  check(hid === 'hidden', 'stopped again: the playhead hides', hid);
  await clear();
  const empty = await page.$eval(`${P} .tp-rack`, x => ({ h: Math.round(x.getBoundingClientRect().height), one: x.classList.contains('rack-empty') && !!x.querySelector('.row #p' + x.closest('[data-ptrk]').dataset.ptrk + '_rk-add') }));
  check(empty.one && empty.h <= 60, 'the empty rack is one line, 60 px at most', JSON.stringify(empty));
  await shot(page, 'componi-rack-vuoto', `${P} .tp-rack`);

  // ---------- Radio ----------
  if (!noRadio) {
    await page.click('[data-tab="radio"]'); await sleep(300);
    await page.fill('#radio-seed', 'graph-check');
    await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start')));
    const up = await until(() => page.evaluate(() => { const s = globalThis.codingMiskRadio.steering; return !!(s && s.plan && document.querySelector('#radio-steer .steer-mixer')); }), 30000);
    check(up, 'the radio is on air with its console');
    await sleep(1500);
    const pick = () => page.evaluate(() => { const s = globalThis.codingMiskRadio.steering, type = id => (s.song.tracks.find(t => t.id === id) || {}).type; return [...document.querySelectorAll('#radio-steer [data-card]')].filter(b => !b.disabled).map(b => b.dataset.card).find(id => ['pad', 'bass', 'arp', 'hook'].includes(type(id))) || null; });
    await page.evaluate(() => { const s = globalThis.codingMiskRadio.steering; globalThis.codingMiskRadio.seek(Math.min(4 * s.plan.phrase, s.plan.bars - 6 * s.plan.phrase)); }).catch(() => {});
    const id = await until(pick, 40000, 500);
    check(!!id, 'a melodic track in the Mixer', String(id));
    if (id) {
      await page.click(`#radio-steer [data-card="${id}"]`); await sleep(400);
      let move = null;
      for (let n = 0; n < 10 && !move; n++) {
        await page.click(`#radio-steer [data-card-roll="${id}"]`); await sleep(700);
        move = await page.evaluate(id => { const s = globalThis.codingMiskRadio.steering; const all = [...(s.commands || []), ...(globalThis.codingMiskRadio.pendingCards || []).filter(Boolean)]; const c = all.filter(x => x.kind === 'sound' && x.track === id).pop(); return c && (c.rack || []).some(d => ['sweep', 'lfo', 'pump', 'gate', 'path'].includes(d.device)) ? true : null; }, id);
      }
      if (move) move = await until(() => page.evaluate(id => { const s = globalThis.codingMiskRadio.steering; const c = (s.commands || []).filter(x => x.kind === 'sound' && x.track === id).pop(); return c && (c.rack || []).some(d => ['sweep', 'lfo', 'pump', 'gate', 'path'].includes(d.device)) ? c.at : null; }, id), 60000, 300);
      check(typeof move === 'number', 'New sound brought a movement device', String(move));
      if (typeof move === 'number') {
        await page.evaluate(b => globalThis.codingMiskRadio.seek(b), Math.max(0, move - 1)).catch(() => {});
        const row = await until(() => page.$(`#radio-steer [data-card-track="${id}"] .tc-move .dgraph svg`), 40000, 300);
        check(!!row, 'the Movement row shows a mini graph beside the knob');
        const n = await page.$$eval(`#radio-steer [data-card-track="${id}"] .tc-knob`, xs => xs.map(x => !!x.querySelector('.dgraph svg')));
        check(n.length >= 1 && n.every(Boolean), 'every knob of the row has its mini graph', JSON.stringify(n));
        const sel = `#radio-steer [data-card-track="${id}"] .tc-knob .dgraph`;
        // (a graph out of view keeps its playhead still while playing, by design: bring the row into view first)
        await page.$eval(sel, x => x.scrollIntoView({ block: 'center' })); await sleep(400);
        const hx = [];
        for (let k = 0; k < 6; k++) { hx.push(await page.$eval(`${sel} .dg-head`, x => `${x.getAttribute('visibility')}:${(+x.getAttribute('x1')).toFixed(1)}`).catch(() => 'none')); await sleep(300); }
        check(hx.every(x => x.startsWith('visible')) && new Set(hx).size >= 2, 'the mini graph\'s playhead moves', hx.join(' '));
        // turning the knob redraws the mini graph at once
        const g0 = await page.$eval(`${sel} .dg-curve`, x => x.getAttribute('d'));
        await page.$eval(`#radio-steer [data-card-track="${id}"] .tc-knob input[type=range]`, x => { const v = +x.value > (+x.min + +x.max) / 2 ? +x.min + (+x.max - +x.min) * 0.2 : +x.min + (+x.max - +x.min) * 0.8; x.value = String(v); x.dispatchEvent(new Event('input', { bubbles: true })); });
        await sleep(150);
        const g1 = await page.$eval(`${sel} .dg-curve`, x => x.getAttribute('d'));
        check(g0 !== g1, 'turning the knob redraws the mini graph');
        await shot(page, 'radio-scheda-grafici', `#radio-steer [data-card-track="${id}"]`);
        for (const theme of ['light', 'hw']) { await pickUi(page, theme); await sleep(500); await shot(page, `radio-scheda-grafici-${theme}`, `#radio-steer [data-card-track="${id}"]`); }
        await pickUi(page, 'neon'); await sleep(300);
        await page.setViewportSize({ width: 400, height: 900 }); await sleep(700);
        const w2 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        check(w2 <= 1, 'radio at 400 px: no sideways scroll', String(w2));
        await page.$eval(`#radio-steer [data-card-track="${id}"] .tc-move`, x => x.scrollIntoView({ block: 'center' })).catch(() => {});
        await sleep(200); await shot(page, 'radio-400px');
      }
    }
  }
  check(errors.length === 0, 'no page error', errors.slice(0, 3).join(' | '));
  check(consoleErr.length === 0, 'no console error', consoleErr.slice(0, 3).join(' | '));
  await browser.close();
  console.log(failed ? `\n${failed} failed` : '\nall passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
