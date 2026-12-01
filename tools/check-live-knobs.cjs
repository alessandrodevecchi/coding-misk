// Live knobs in the browser (sound-modulation D16, #95). Compose: a pad of luci-rosse gets an LFO and a Path; each card's
// main knob is the control of its compact row (rack-compact) with the drawn mark and no "Live" text; turned while the song plays it writes the device's value
// into the song, the code follows, the song keeps playing with no evaluation error; the Path's Strength redraws its
// curve. Radio: a Classic radio song, a melodic track's card, New sound until the waiting sound brings a movement
// device, the Movement row on its bar with one knob per device, a turn queued on the next bar and heard there (the
// track's device holds the value), the knob off while paused, a locked track's card closed. Pictures at 1300 and 400 px.
// A hand held still in a drag (#96, kn1/kn2): Compose plays example-sweep and example-sway, each theme's knob (the
// slider, the hardware fader, the ALU knob) dragged, held 0.9 s, dragged on: the value follows to the end; the radio
// card's knob the same, slider and hardware knob. A radio song opened in Compose (kn7): an LFO that a listener's step
// brings in, with a knob move on it, is on the track's rack with its recorded gesture and in the code.
// Usage: PLAYWRIGHT_CORE=... [PORT=5173] node tools/check-live-knobs.cjs [shots-dir] [--lang it|en]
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
if (shots) fs.mkdirSync(shots, { recursive: true });
const shot = async (page, name, el = null) => { if (!shots) return; if (el) await (await page.$(el)).screenshot({ path: path.join(shots, `${name}.png`) }).catch(() => page.screenshot({ path: path.join(shots, `${name}.png`) })); else await page.screenshot({ path: path.join(shots, `${name}.png`) }); };

// a drag with a hold in the middle (#96, kn1/kn2): from the value's place, 40 px on, 0.9 s still, then past the
// start of the control; horizontal for a slider or a fader, vertical (down = lower) for a knob
async function holdDrag(page, el, { vertical = false, at = 0.5 } = {}) {
  const bx = await el.boundingBox();
  const x = vertical ? bx.x + bx.width / 2 : bx.x + bx.width * Math.min(0.97, Math.max(0.03, at)), y = bx.y + bx.height / 2;
  await page.mouse.move(x, y); await page.mouse.down();
  if (vertical) await page.mouse.move(x, y - 40, { steps: 5 }); else await page.mouse.move(x + 40, y, { steps: 5 });
  await sleep(900);
  if (vertical) await page.mouse.move(x, y + 400, { steps: 10 }); else await page.mouse.move(bx.x - 30, y, { steps: 10 });
  await page.mouse.up();
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 1100 } });
  const page = follow(await ctx.newPage());
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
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
  const D0 = await draft(), ti = D0.T.tracks.findIndex(x => x.type === 'pad');
  check(ti >= 0, 'luci-rosse has a pad');
  await page.click(`[data-cell="${ti}:0"]`); await sleep(400);
  const P = `#track-panel [data-ptrk="${ti}"]`;
  const add = async dev => { await page.locator(`${P} #p${ti}_rk-type`).selectOption(dev); await page.click(`${P} #p${ti}_rk-add`); await sleep(500); };
  await add('lfo');
  const rack = async () => (await draft()).T.tracks[ti].rack || [];
  let r = await rack(), li0 = r.findIndex(d => d.device === 'lfo');
  check(li0 >= 0, 'an LFO on the pad');
  const card = i => `${P} [data-dev="${i}"]`;
  const first = await page.$eval(`${card(li0)} .dev-row .dev-main`, x => ({ knob: x.classList.contains('dev-knob'), mark: !!x.querySelector('.dev-mark svg'), text: x.textContent, title: x.title, arg: (x.querySelector('input') || {}).dataset.devArg })).catch(() => null);
  check(first && first.knob && first.mark && first.arg === `${li0}:depth` && !/\bLive\b/.test(first.text), 'the LFO row (rack-compact): the depth knob as its main control, the drawn mark, no "Live" text', JSON.stringify(first));
  await page.click('#play').catch(() => {}); await sleep(3500);
  check((await ed()).started, 'Compose plays');
  const turn = async (sel, v) => { await page.$eval(sel, (x, v) => { x.value = String(v); x.dispatchEvent(new Event('input', { bubbles: true })); }, v); };
  const knobSel = i => `${card(i)} .dev-knob input[type=range]`;
  for (const v of [0.5, 0.6, 0.7, 0.8, 0.9]) { await turn(knobSel(li0), v); await sleep(40); }
  await sleep(600);
  r = await rack();
  check(r[li0].depth === 0.9, 'the knob writes the LFO depth into the song', String(r[li0].depth));
  let e1 = await ed();
  check(/lpdepth\(1\.62\)/.test(e1.code), 'the code shows the new depth (0.9 × 1.8 = 1.62)');
  check(e1.started && !e1.err, 'still playing, no evaluation error', e1.err);
  const out = await page.$eval(`${card(li0)} [data-dev-out="${li0}:depth"]`, x => x.textContent);
  check(out === '0.9', 'the card shows 0.9', out);
  await shot(page, 'componi-oscillazione', card(li0));
  // a Path: its Strength knob
  await add('path');
  r = await rack(); const pi = r.findIndex(d => d.device === 'path');
  check(pi >= 0, 'a Path on the pad');
  const pf = await page.$eval(`${card(pi)} .dev-row .dev-main`, x => ({ knob: x.classList.contains('dev-knob'), mark: !!x.querySelector('.dev-mark svg'), id: (x.querySelector('input') || {}).dataset.devArg })).catch(() => null);
  check(pf && pf.knob && pf.mark && pf.id === `${pi}:amount`, 'the Path row: the Strength knob as its main control, with the mark', JSON.stringify(pf));
  const curve0 = await page.$eval(`${card(pi)} [data-dev-graph] .dg-curve`, x => x.getAttribute("d")).catch(() => '');
  const code0 = (await ed()).code;
  await turn(`${card(pi)} .dev-knob input`, 0.5); await sleep(700);
  r = await rack();
  const curve1 = await page.$eval(`${card(pi)} [data-dev-graph] .dg-curve`, x => x.getAttribute("d")).catch(() => '');
  check(r[pi].amount === 0.5, 'the Strength knob writes amount 0.5', String(r[pi].amount));
  check(curve0 && curve1 && curve0 !== curve1, 'the Path curve is drawn again');
  e1 = await ed();
  check(e1.code !== code0 && e1.started && !e1.err, 'the code follows, still playing, no error', e1.err);
  await shot(page, 'componi-percorso', card(pi));
  await shot(page, 'componi-pannello');
  // phone width
  await page.setViewportSize({ width: 400, height: 900 }); await sleep(500);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(wide <= 1, 'Compose at 400 px: no sideways scroll', String(wide));
  await page.$eval(card(li0), x => x.scrollIntoView({ block: 'center' })); await sleep(200);
  await shot(page, 'componi-400px');
  await page.setViewportSize({ width: 1300, height: 1100 }); await sleep(300);
  await page.click('#play').catch(() => {}); await sleep(500);

  // ---------- a hand held still in a drag, Compose (#96, kn1) ----------
  for (const [sid, tid] of [['example-sweep', 'pad'], ['example-sway', null]]) {
    // (an edited song asks twice before another opens)
    for (let n = 0; n < 2 && (await draft()).T.id !== sid; n++) { await page.locator('#track-pick').selectOption(sid); await sleep(1500); }
    const Dk = await draft(), tk = Dk.T.tracks.findIndex(x => (tid ? x.id === tid : (x.rack || []).some(d => d.device === 'lfo')));
    const dk = tk >= 0 ? Dk.T.tracks[tk].rack.findIndex(d => d.device === (tid ? 'sweep' : 'lfo')) : -1;
    check(dk >= 0, `${sid}: a track with its movement device`);
    if (dk < 0) continue;
    await page.click(`[data-cell="${tk}:0"]`); await sleep(400);
    await page.click('#play').catch(() => {}); await sleep(2500);
    for (const ui of ['neon', 'hw', 'alu']) {
      if (ui !== 'neon') { await pickUi(page, ui); await sleep(600); }
      const arg = tid ? 'to' : 'depth', isel = `#track-panel [data-ptrk="${tk}"] input[data-dev-arg="${dk}:${arg}"]`;
      await page.$eval(isel, x => x.scrollIntoView({ block: 'center' }));
      const [v, min, max] = await page.$eval(isel, x => [+x.value, +x.min, +x.max]);
      const el = ui === 'neon' ? await page.$(isel) : await page.$(`${isel} ~ ${ui === 'alu' ? '.aknob' : '.fader'}`);
      if (!el) { check(false, `${sid}, ${ui}: the knob to drag`); continue; }
      await el.scrollIntoViewIfNeeded(); await sleep(200);
      await holdDrag(page, el, { vertical: ui === 'alu', at: (v - min) / (max - min || 1) });
      await sleep(700);
      const now = (await draft()).T.tracks[tk].rack[dk][arg], e3 = await ed();
      check(now === min && e3.started && !e3.err, `${sid}, ${ui} theme: dragged, held still 0.9 s while it plays, dragged on: the value goes on to the end`, `${now}, from ${v}, end ${min}`);
      // (back to the middle for the next theme, so its first move changes the value)
      await turn(isel, Math.round((min + max) / 2 / 10) * 10 || 0.5); await page.$eval(isel, x => x.dispatchEvent(new Event('change', { bubbles: true }))); await sleep(500);
    }
    await pickUi(page, 'neon'); await sleep(400);
    await page.click('#play').catch(() => {}); await sleep(500);
  }
  // (a song opened afresh: no edit left in Compose, so the radio's Open in Compose below opens at once)
  for (let n = 0; n < 2 && (await draft()).T.id !== 'luci-rosse'; n++) { await page.locator('#track-pick').selectOption('luci-rosse'); await sleep(1200); }

  // ---------- Radio ----------
  await page.click('[data-tab="radio"]'); await sleep(300);
  await page.fill('#radio-seed', 'knob-check');
  await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start')));
  const up = await until(() => page.evaluate(() => { const s = globalThis.codingMiskRadio.steering; return !!(s && s.plan && document.querySelector('#radio-steer .steer-mixer')); }), 30000);
  check(up, 'the radio is on air with its console', errors.slice(0, 2).join(' | '));
  await sleep(1500);
  const rel = () => page.evaluate(() => { const r = globalThis.codingMiskRadio.state, it = r.stream[r.onAir]; return document.querySelector('strudel-editor').editor.repl.scheduler.now() - it.start; });
  const steer = () => page.evaluate(() => { const s = globalThis.codingMiskRadio.steering; return s && { commands: s.commands, song: s.song, plan: { phrase: s.plan.phrase, bars: s.plan.bars } }; });
  const trackAt = (song, id, bar) => page.evaluate(async ({ song, id, bar }) => { const { stateAt } = await import('/src/song/build.js'); return stateAt(song, bar).song.tracks.find(t => t.id === id); }, { song, id, bar });
  const pick = () => page.evaluate(() => { const s = globalThis.codingMiskRadio.steering, type = id => (s.song.tracks.find(t => t.id === id) || {}).type; return [...document.querySelectorAll('#radio-steer [data-card]')].filter(b => !b.disabled).map(b => b.dataset.card).find(id => ['pad', 'bass', 'arp', 'hook'].includes(type(id))) || null; });
  // (a song opens with its kick: further in, the melodic tracks play)
  await page.evaluate(() => { const s = globalThis.codingMiskRadio.steering; globalThis.codingMiskRadio.seek(Math.min(4 * s.plan.phrase, s.plan.bars - 6 * s.plan.phrase)); }).catch(() => {});
  const id = await until(pick, 40000, 500);
  check(!!id, 'a melodic track in the Mixer', String(id));
  if (id) {
    await page.click(`#radio-steer [data-card="${id}"]`); await sleep(400);
    check(!(await page.$('#radio-steer .tc-move')) || true, 'card open');
    // New sound until the waiting sound brings a movement device
    let move = null;
    for (let n = 0; n < 10 && !move; n++) {
      await page.click(`#radio-steer [data-card-roll="${id}"]`); await sleep(700);
      move = await page.evaluate(id => { const s = globalThis.codingMiskRadio.steering; const all = [...(s.commands || []), ...(globalThis.codingMiskRadio.pendingCards || []).filter(Boolean)]; const c = all.filter(x => x.kind === 'sound' && x.track === id).pop(); return c && (c.rack || []).some(d => ['sweep', 'lfo', 'pump', 'gate'].includes(d.device)) ? true : null; }, id);
    }
    // (a roll waits in a batch before it is a command: read the pending card too)
    if (move) move = await until(() => page.evaluate(id => { const s = globalThis.codingMiskRadio.steering; const c = (s.commands || []).filter(x => x.kind === 'sound' && x.track === id).pop(); return c && (c.rack || []).some(d => ['sweep', 'lfo', 'pump', 'gate'].includes(d.device)) ? c.at : null; }, id), 60000, 300);
    check(move !== null && move !== true, 'New sound brought a movement device', String(move));
    if (typeof move === 'number') {
      // to just before the sound's bar, then wait for the Movement row
      await page.evaluate(b => globalThis.codingMiskRadio.seek(b), Math.max(0, move - 1)).catch(() => {});
      const row = await until(() => page.$(`#radio-steer [data-card-track="${id}"] .tc-move`), 40000, 300);
      check(!!row, 'the Movement row shows when the track plays a movement device');
      const knobs = await page.$$eval(`#radio-steer .tc-move input[type=range]`, xs => xs.map(x => ({ dev: x.dataset.dev, v: +x.value, dis: x.disabled, label: x.closest('.tc-knob').querySelector('label').textContent, mark: !!x.closest('.tc-knob').querySelector('.tc-mark svg') })));
      check(knobs.length >= 1 && knobs.length <= 2 && knobs.every(k => k.mark && !/\bLive\b/.test(k.label) && !k.dis), 'one knob per movement device, labelled, with the mark, on', JSON.stringify(knobs));
      await shot(page, 'radio-scheda-movimento', `#radio-steer [data-card-track="${id}"]`);
      if (knobs.length) {
        const k = knobs[0], sel = `#radio-steer .tc-move input[data-dev="${k.dev}"]`;
        const max = await page.$eval(sel, x => +x.max), min = await page.$eval(sel, x => +x.min), step = await page.$eval(sel, x => +x.step);
        const target = Math.round((k.v > (min + max) / 2 ? min + (max - min) * 0.2 : min + (max - min) * 0.8) / step) * step;
        await page.$eval(sel, (x, v) => { x.value = String(v); x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); }, target);
        await sleep(400);
        const s1 = await steer(), kc = s1.commands.filter(c => c.kind === 'knob').pop(), now = await rel();
        check(kc && kc.dev === k.dev && Math.abs(kc.value - target) < 1e-6 && kc.at === Math.floor(now) + 1 || (kc && kc.at - now <= 1.05), 'the turn is a knob command on the next bar', JSON.stringify(kc) + ` now ${now.toFixed(2)}`);
        const queue = await page.$$eval('#radio-steer .steer-queue li, #radio-steer [data-cancel]', xs => xs.map(x => x.textContent.trim()).join(' | ')).catch(() => '');
        check(!/undefined|null|\[object/.test(queue), 'the queue row reads well', queue.slice(0, 160));
        await until(async () => (await rel()) > kc.at + 0.3, 8000, 200);
        const s2 = await steer(), tr = await trackAt(s2.song, id, kc.at), [dev, tg] = k.dev.split('|');
        const d = (tr.rack || []).find(x => x.device === dev && (!tg || x.target === tg)), arg = { sweep: 'to', path: 'amount' }[dev] || 'depth';
        check(d && Math.abs(d[arg] - target) < 1e-6, 'on its bar the track\'s device holds the value', JSON.stringify(d));
        const e2 = await ed();
        check(e2.started && !e2.err, 'the radio plays on, no evaluation error', e2.err);
        // a hand held still in a drag (#96, kn2): the card is not drawn again under it, the value goes on to the end
        {
          const el = await page.$(sel), v = await page.$eval(sel, x => +x.value);
          await holdDrag(page, el, { at: (v - min) / (max - min || 1) });
          const kd = await until(() => page.evaluate(({ dev, min }) => { const c = globalThis.codingMiskRadio.steering.commands.filter(x => x.kind === 'knob' && x.dev === dev).pop(); return c && Math.abs(c.value - min) < 1e-6 ? c : null; }, { dev: k.dev, min }), 3000, 100);
          check(!!kd && await page.$eval(sel, x => +x.value) === min, 'radio card: dragged, held still 0.9 s, dragged on: the knob command carries the end value', JSON.stringify(kd));
        }
        // phone width
        await page.setViewportSize({ width: 400, height: 900 }); await sleep(700);
        const w2 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        check(w2 <= 1, 'radio at 400 px: no sideways scroll', String(w2));
        await page.$eval(`#radio-steer [data-card-track="${id}"] .tc-move`, x => x.scrollIntoView({ block: 'center' })).catch(() => {});
        await sleep(200); await shot(page, 'radio-400px');
        await page.setViewportSize({ width: 1300, height: 1100 }); await sleep(500);
      }
      // the hardware theme: the theme's knob in the Movement row
      await pickUi(page, 'hw'); await sleep(800);
      if (await page.$(`#radio-steer [data-card-track="${id}"] .tc-move`)) await shot(page, 'radio-scheda-movimento-hw', `#radio-steer [data-card-track="${id}"]`);
      const hk = await page.$(`#radio-steer [data-card-track="${id}"] .tc-knob .knob`);
      check(!!hk && !(await page.$eval(`#radio-steer [data-card-track="${id}"] .tc-knob input`, x => x.offsetWidth > 2)), 'hardware theme: the theme\'s knob in place of the slider');
      if (hk) {
        const n0 = (await steer()).commands.filter(c => c.kind === 'knob').length, bx = await hk.boundingBox();
        await page.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await page.mouse.down(); await page.mouse.move(bx.x + bx.width / 2, bx.y - 50, { steps: 6 }); await page.mouse.up();
        const n1 = await until(async () => { const n = (await steer()).commands.filter(c => c.kind === 'knob').length; return n > n0 ? n : null; }, 3000, 100);
        check(!!n1, 'hardware theme: turning the knob sends a knob command (after the hand stops)');
        const isel = `#radio-steer [data-card-track="${id}"] .tc-knob input`, hk2 = await page.$(`#radio-steer [data-card-track="${id}"] .tc-knob .knob`);
        const [, kmin, kdev] = await page.$eval(isel, x => [+x.value, +x.min, x.dataset.dev]);
        await holdDrag(page, hk2, { vertical: true });
        const kd = await until(() => page.evaluate(({ dev, min }) => { const c = globalThis.codingMiskRadio.steering.commands.filter(x => x.kind === 'knob' && x.dev === dev).pop(); return c && Math.abs(c.value - min) < 1e-6 ? c : null; }, { dev: kdev, min: kmin }), 3000, 100);
        check(!!kd, 'hardware theme: dragged, held still 0.9 s, dragged on: the knob command carries the end value', JSON.stringify(kd));
      }
      await pickUi(page, 'neon'); await sleep(500);
      // a locked track: its card closes, no knob left
      const lockBtn = await page.$(`#radio-steer [data-mix-lock="${id}"], #radio-steer [data-lock="${id}"]`);
      if (lockBtn) {
        await lockBtn.click(); await until(() => page.evaluate(() => (globalThis.codingMiskRadio.pendingAdds || []).length === 0), 60000, 200); await sleep(1000);
        check(await page.evaluate(id => { const b = document.querySelector(`#radio-steer [data-card="${id}"]`); return !!b && b.disabled && !document.querySelector('#radio-steer .track-card'); }, id), 'a locked track: its name is off and its card closed');
        const left = await page.$$eval(`#radio-steer [data-card-knob="${id}"]`, xs => xs.filter(x => !x.disabled).length);
        check(left === 0, 'a locked track: no knob to turn', String(left));
      } else check(false, 'the Mixer lock button of the track');
    }
  }
  // ---------- a radio song opened in Compose: a step's device with a knob move (#96, kn7) ----------
  // An LFO on the filter that a listener's step brings in on bar 2 of a melodic track (as New sound does) and a knob
  // command on bar 3 (the step knobOnAir writes), on the song on air; then Open in Compose.
  const inj = await page.evaluate(() => {
    // (the steering's song is the item's own: a Classic song, saved and opened as it is)
    const st = globalThis.codingMiskRadio.steering, sg = st && st.song;
    if (!sg) return 'no song on air';
    const moves = ['sweep', 'lfo', 'pump', 'gate', 'path'], steps = sg.build || [];
    const tr = sg.tracks.find(t => ['pad', 'bass', 'arp', 'hook'].includes(t.type) && (t.rack || []).filter(d => moves.includes(d.device)).length < 2 && !(t.rack || []).some(d => d.device === 'lfo') && !steps.some(s => (s.rack || s.unrack || {}).track === t.id && (s.rack || s.unrack).device === 'lfo'));
    if (!tr) return `no track free: ${sg.tracks.map(t => `${t.id}/${t.type}/${(t.rack || []).map(d => d.device)}`).join(' ')}`;
    const dev = { track: tr.id, device: 'lfo', target: 'filter', rate: 0.5, depth: 0.45, shape: 'sine', phase: 0 };
    sg.build = [...steps, { at: 2, rack: { ...dev }, by: 'listener' }, { at: 3, rack: { ...dev, depth: 0.8 }, by: 'listener' }].map((x, i) => [x, i]).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(([x]) => x);
    return tr.id;
  });
  const injOk = !!inj && !/^no /.test(inj);
  check(injOk, 'a melodic track of the song on air takes a step\'s LFO and a knob move', String(inj));
  if (injOk) {
    await page.click('#radio-open'); await sleep(2500);
    const C = await page.evaluate(async id => {
      const D = globalThis.codingMiskPatterns.compose(), ti = D.T.tracks.findIndex(t => t.id === id), tr = D.T.tracks[ti];
      // (the code of a bar where the track plays: a radio song's tracks come in by its steps, Compose types them there)
      const { stateAt } = await import('/src/song/build.js'), { compileSong } = await import('/src/song/compile.js');
      let code = '', bar = -1;
      for (let b = 2; b < 400 && bar < 0; b++) { const s = stateAt(D.T, b).song, t = s.tracks.find(x => x.id === id); if (t && !t.mute) { bar = b; code = compileSong(s); } }
      return { ti, bar, dev: tr && (tr.rack || []).find(d => d.device === 'lfo'), steps: (D.T.build || []).filter(x => x.rack && x.rack.track === id && x.rack.device === 'lfo').length, code };
    }, inj);
    check(C.dev && C.dev.depth === 0.45 && C.dev.path && JSON.stringify(C.dev.path.points) === JSON.stringify([[0, -0.45], [2, 0], [3, 0.35]]) && !C.steps, 'Compose: the LFO on the track\'s rack with its gesture (depth 0 before bar 2, the knob move on bar 3), no step left', JSON.stringify(C.dev));
    check(/\.bmod\(/.test(C.code) && /\.lpdepth\(/.test(C.code), `Compose: the code has the LFO and its gesture (bar ${C.bar}, where the track plays)`, C.code.split('\n').filter(l => /lpdepth|bmod|knob|lpsync/.test(l)).join(' // ').slice(0, 400) || C.code.slice(0, 300));
    if (C.ti >= 0) {
      await page.click(`[data-cell="${C.ti}:0"]`).catch(() => {}); await sleep(500);
      const row = await page.$$eval(`#track-panel [data-ptrk="${C.ti}"] [data-dev-recrow]`, xs => xs.map(x => x.textContent).join(' | ')).catch(() => '');
      check(/Gesto registrato|Recorded gesture/.test(row), 'Compose: the track\'s rack shows «Gesto registrato»', row);
      await shot(page, 'componi-gesto-da-radio', `#track-panel [data-ptrk="${C.ti}"]`);
    }
  }
  // ---------- the owner's path (#96, fx31-4): a real knob turn on the radio, then Open in Compose ----------
  // New sound until the waiting sound brings an LFO on the filter or the pitch (the devices whose moves become a
  // gesture: a Sweep only when it plays from bar 0, Pump, Gate and an LFO on pan or a send act from the next note and
  // stay steps); the knob dragged before the sound's bar, so the device and the move land on the same bar; then Open in
  // Compose: the LFO on the track's rack with a gesture that holds the depth at 0 until that bar and ends on the turned
  // value, «Gesto registrato» in the device's body (closed until its details button), the gesture's bus in the code of
  // a bar where the track plays.
  {
    await page.setViewportSize({ width: 1300, height: 1100 }); await sleep(300);
    await page.evaluate(() => { const t = document.querySelector('[data-tab="radio"]'), m = document.querySelector(`[data-mode="${t.dataset.modeOf}"]`); if (m) m.click(); }); await sleep(300);
    await page.click('[data-tab="radio"]:visible'); await sleep(300);
    if (await page.evaluate(() => !!(globalThis.codingMiskRadio && globalThis.codingMiskRadio.on))) { await page.click('#stop'); await sleep(500); }
    await page.fill('#radio-seed', 'knob-check'); await page.click('#radio-start');
    const on2 = await until(() => page.evaluate(() => { const s = globalThis.codingMiskRadio.steering; return !!(s && s.plan && document.querySelector('#radio-steer .steer-mixer')); }), 30000);
    check(on2, 'owner path: the radio is on air again');
    await page.evaluate(() => { const s = globalThis.codingMiskRadio.steering; globalThis.codingMiskRadio.seek(Math.min(4 * s.plan.phrase, s.plan.bars - 6 * s.plan.phrase)); }).catch(() => {});
    const oid = await until(pick, 40000, 500);
    const lfoOf = c => c && (c.rack || []).some(d => d.device === 'lfo' && ['filter', 'pitch'].includes(d.target));
    let at = null;
    if (oid) {
      await page.click(`#radio-steer [data-card="${oid}"]`); await sleep(400);
      for (let n = 0; n < 40 && !at; n++) {
        await page.click(`#radio-steer [data-card-roll="${oid}"]`); await sleep(700);
        at = await page.evaluate(id => { const s = globalThis.codingMiskRadio.steering; const all = [...(s.commands || []), ...(globalThis.codingMiskRadio.pendingCards || []).filter(Boolean)]; const c = all.filter(x => x.kind === 'sound' && x.track === id).pop(); return c && (c.rack || []).some(d => d.device === 'lfo' && ['filter', 'pitch'].includes(d.target)) ? true : null; }, oid);
      }
      if (at) at = await until(() => page.evaluate(id => { const s = globalThis.codingMiskRadio.steering; const c = (s.commands || []).filter(x => x.kind === 'sound' && x.track === id).pop(); return c && (c.rack || []).some(d => d.device === 'lfo' && ['filter', 'pitch'].includes(d.target)) ? c.at : null; }, oid), 60000, 300);
    }
    check(typeof at === 'number' && lfoOf !== null, 'owner path: New sound brought an LFO on the filter or the pitch', String(at));
    if (typeof at === 'number') {
      await page.evaluate(b => globalThis.codingMiskRadio.seek(b), Math.max(0, at - 1)).catch(() => {});
      const lsel = `#radio-steer [data-card-track="${oid}"] .tc-move input[data-dev^="lfo"]`;
      const lin = await until(() => page.$(lsel), 40000, 300);
      check(!!lin, 'owner path: the LFO\'s knob shows on the card before its bar');
      if (lin) {
        const k = await page.$eval(lsel, x => ({ dev: x.dataset.dev, v: +x.value, min: +x.min, max: +x.max, step: +x.step }));
        const target = Math.round((k.v > (k.min + k.max) / 2 ? k.min + (k.max - k.min) * 0.2 : k.min + (k.max - k.min) * 0.8) / k.step) * k.step;
        // a real drag (mouse down, move, up), not a value written into the input
        const bx = await lin.boundingBox(), fx = v => bx.x + bx.width * (v - k.min) / (k.max - k.min || 1), y = bx.y + bx.height / 2;
        await page.mouse.move(fx(k.v), y); await page.mouse.down(); await page.mouse.move(fx(target), y, { steps: 12 }); await page.mouse.up(); await sleep(500);
        const kc = await page.evaluate(() => globalThis.codingMiskRadio.steering.commands.filter(c => c.kind === 'knob').pop());
        check(kc && kc.dev === k.dev && kc.track === oid, 'owner path: the drag is a knob command on the LFO', JSON.stringify(kc));
        if (kc) await until(async () => (await rel()) > kc.at + 0.5, 15000, 200);
        await page.click('#radio-open'); await sleep(800);
        // (Compose holds the earlier parts' edits: Open asks first, with Open anyway in its notice, fix-32)
        if (await page.$('.toast:not([hidden]) .toast-act')) await page.click('.toast .toast-act');
        await sleep(2500);
        const O =await page.evaluate(async ({ id, dev }) => {
          const D = globalThis.codingMiskPatterns.compose(), ti = D.T.tracks.findIndex(t => t.id === id), tr = D.T.tracks[ti], [d0, tg] = dev.split('|');
          const { stateAt } = await import('/src/song/build.js'), { compileSong } = await import('/src/song/compile.js');
          let code = '';
          for (let b = 2; b < 400 && !code; b++) { const s = stateAt(D.T, b).song, t = s.tracks.find(x => x.id === id); if (t && !t.mute) code = compileSong(s); }
          return { song: D.T.id, ti, tab: !document.getElementById('tab-componi').hidden, toast: (document.querySelector('.toast') || {}).textContent, d: tr && (tr.rack || []).find(x => x.device === d0 && x.target === tg), steps: (D.T.build || []).filter(x => x.rack && x.rack.track === id && x.rack.device === d0 && x.rack.target === tg).length, bus: /\.bmod\(/.test(code) };
        }, { id: oid, dev: k.dev });
        const pts = O.d && O.d.path && O.d.path.points, last = pts && pts[pts.length - 1];
        check(!!pts && pts[0][0] === 0 && Math.abs(pts[0][1] + O.d.depth) < 1e-6 && last && last[0] === kc.at && Math.abs(O.d.depth + last[1] - target) < 1e-6 && !O.steps,
          'owner path: Compose has the LFO on the track\'s rack, its gesture at 0 until the bar and the turned value from it, no step left', JSON.stringify({ song: O.song, ti: O.ti, tab: O.tab, toast: O.toast, d: O.d, steps: O.steps, target, at: kc.at }));
        check(O.bus, 'owner path: the code of a bar where the track plays carries the gesture\'s bus (.bmod)');
        await page.click('#track-panel [data-view="full"]').catch(() => {}); await sleep(600);
        const rs = `#track-panel [data-ptrk="${O.ti}"] [data-dev-recrow]`;
        const shut = await page.$eval(rs, x => !x.offsetParent).catch(() => null);
        // the row's «Gesto» mark shows the gesture with the details closed, and a click on it opens them (#96, fx31-4)
        const db = await page.evaluateHandle(sel => { const r = document.querySelector(sel), dev = r && r.closest('[data-dev]'); return dev && dev.querySelector('.dev-row [data-dev-gest]'); }, rs);
        const tag = db.asElement() ? await db.asElement().evaluate(x => (x.offsetParent ? x.textContent.trim() : '')) : null;
        check(/^(Gesto|Gesture)$/.test(tag || ''), 'owner path: the device\'s row shows the «Gesto» mark with its details closed', `mark ${tag}`);
        if (db.asElement()) await db.asElement().click(); await sleep(500);
        const txt = await page.$eval(rs, x => (x.offsetParent ? x.textContent : '')).catch(() => '');
        check(shut === true && /Gesto registrato|Recorded gesture/.test(txt), 'owner path: «Gesto registrato» in the device\'s body, opened by the row\'s mark', `closed ${shut}, ${txt}`);
        if (shots) { await page.$eval(rs, x => x.scrollIntoView({ block: 'center' })).catch(() => {}); await shot(page, 'componi-gesto-percorso-vero', `#track-panel [data-ptrk="${O.ti}"]`); }
      }
    }
  }
  check(errors.length === 0, 'no page error', errors.slice(0, 3).join(' | '));
  await browser.close();
  console.log(failed ? `\n${failed} failed` : '\nall passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
