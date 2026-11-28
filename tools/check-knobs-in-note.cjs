// Knobs inside the note in the browser (knobs-in-note, step 6 of #95). Compose, example-sway with the drums and the
// arpeggio muted, the pad's LFO on the filter at 1/8 bar: the brightness of the master (its level above 1.5 kHz in dB,
// many frames a bar) measured within one held chord; its spread (standard deviation) tells a swaying filter.
// 1. A held note moved: the LFO's depth at 0, the knob turned to 1 in the middle of a chord: the brightness starts to
//    sway within that chord (its spread grows several times), the song's code is not evaluated while the hand moves.
// 2. Release: the depth is written into the song, the next notes read a fresh bus (the knob's generation flips), the
//    chord sounding keeps swaying (no jump back), no evaluation error.
// 3. Stop and Play (superdough's reset drops the buses): the knob turned to 0 in a chord stills it again.
// 4. Re-evaluation: a hand held across an evaluation and a bar line still moves the next chord.
// 5. The record dot (off on every device by default) and a gesture: depth 0, the dot on, the knob raised over a bar;
//    the device keeps its set value and gets a path, the code a path line; played again from the start, untouched,
//    the bars after the gesture sway and the bars before do not, and the card's knob follows the gesture.
// 6. Exports: the same song exported fast and in real time sways in the same bars as the page (needs ffmpeg); a knob
//    held while the real-time export records is not heard (the bus is off while it records).
// 7. Radio: a Classic radio song with an LFO on the filter of a melodic track, the Movement row's knob moves the live
//    bus of that device (its `.knob(n` is in the code on air), the command goes on the next bar, and no gesture is
//    written into the radio song.
// 8. The editor shows a slider under each `.knob(…)` line; Copy comments the knobs out, the strudel.cc link has none.
// Pictures: the record dot, the recorded curve on the graph, the editor slider (in shots-dir).
// Usage: PLAYWRIGHT_CORE=... PORT=5173 node tools/check-knobs-in-note.cjs [shots-dir] [--no-export] [--no-radio]
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { follow } = require('./radio-view.cjs');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { execFileSync } = require('node:child_process');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
const until = async (fn, ms = 8000, step = 100) => { const t = Date.now(); for (;;) { let v = null; try { v = await fn(); } catch (e) {} if (v || Date.now() - t > ms) return v; await sleep(step); } };
const shots = process.argv.slice(2).find(a => !a.startsWith('--'));
if (shots) fs.mkdirSync(shots, { recursive: true });
const shot = async (page, name, sel = null) => { if (!shots) return; const f = path.join(shots, `${name}.png`); if (sel) { const el = await page.$(sel); if (el) { await el.screenshot({ path: f }).catch(() => page.screenshot({ path: f })); return; } } await page.screenshot({ path: f }); };
const r2 = x => Math.round(x * 100) / 100;

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 1100 }, acceptDownloads: true });
  const page = follow(await ctx.newPage());
  const errors = [], downloads = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && /bmod|knob|Could not|control data/i.test(m.text())) errors.push(m.text().slice(0, 200)); });
  page.on('dialog', d => d.accept().catch(() => {}));
  page.on('download', d => downloads.push(d));
  const base = `http://localhost:${process.env.PORT || 5173}/`;
  const settings = o => page.evaluate(o => { for (const [k, v] of Object.entries(o)) localStorage.setItem(k, JSON.stringify(v)); }, o);
  await page.goto(base); await sleep(2000);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('coding-misk-lang', 'it'); localStorage.setItem('coding-misk-arr-mode', JSON.stringify('sections')); });
  await page.reload(); await sleep(3500);
  const ed = () => page.evaluate(() => { const e = document.querySelector('strudel-editor').editor; return { err: String(e.repl.state.evalError || ''), started: e.repl.scheduler.started, code: e.code, now: e.repl.scheduler.now() }; });
  const draft = () => page.evaluate(() => globalThis.codingMiskPatterns.compose());
  const play = async () => { await page.click('#play'); await until(async () => (await ed()).started, 8000); };
  const stop = async () => { await page.click('#stop').catch(() => {}); await sleep(400); };
  // the master's brightness: its level above 1.5 kHz (dB) every animation frame, with the scheduler's bar
  await page.evaluate(() => {
    const M = globalThis.miskMeter = { rows: [], on: false };
    const tap = () => { const ac = globalThis.getAudioContext(), out = globalThis.getSuperdoughAudioController().output.destinationGain; if (M.node === out) return; M.node = out; M.an = ac.createAnalyser(); M.an.fftSize = 2048; M.an.smoothingTimeConstant = 0; out.connect(M.an); M.buf = new Float32Array(M.an.frequencyBinCount); };
    const loop = () => { requestAnimationFrame(loop); if (!M.on) return; try { tap(); } catch (e) { return; } M.an.getFloatFrequencyData(M.buf); let w = 0; const sr = globalThis.getAudioContext().sampleRate, bin = sr / 2 / M.buf.length; for (let i = Math.ceil(1500 / bin); i < 8000 / bin; i++) w += 10 ** (M.buf[i] / 10); const bar = document.querySelector('strudel-editor').editor.repl.scheduler.now(); if (w > 1e-14) M.rows.push([bar, 10 * Math.log10(w)]); };
    loop();
  });
  const meter = on => page.evaluate(on => { const M = globalThis.miskMeter; if (on) M.rows = []; M.on = on; }, on);
  const spread = (rows, a, b) => { const v = rows.filter(r => r[0] >= a && r[0] < b).map(r => r[1]); if (v.length < 5) return null; const m = v.reduce((x, y) => x + y, 0) / v.length; return Math.sqrt(v.reduce((x, y) => x + (y - m) ** 2, 0) / v.length); };
  const rows = () => page.evaluate(() => globalThis.miskMeter.rows.slice());
  const waitBar = async b => until(async () => (await ed()).now >= b, 30000, 20);

  // ---------- Compose: example-sway ----------
  await page.click('[data-mode="ascolta"]').catch(() => {}); await page.click('[data-tab="componi"]');
  for (let k = 0; k < 12; k++) { await page.locator('#track-pick').selectOption('example-sway').catch(() => {}); await sleep(500); if ((await draft()).T.id === 'example-sway') break; }
  let D = await draft();
  check(D.T.id === 'example-sway', 'example-sway in Compose');
  const ti = D.T.tracks.findIndex(x => x.type === 'pad'), li = (D.T.tracks[ti].rack || []).findIndex(d => d.device === 'lfo');
  // the drums and the arpeggio muted: the master is the pad
  await page.click('#track-panel [data-view="all"]').catch(() => {}); await sleep(300);
  // (example-sway's drums play only in its second section)
  for (const [k, x] of D.T.tracks.entries()) if (k !== ti && x.type !== 'drums') await page.click(`#track-panel [data-cmute="${k}"]`).catch(() => {});
  await sleep(300);
  await page.click(`[data-cell="${ti}:0"]`).catch(() => {}); await page.click('#track-panel [data-view="one"]').catch(() => {}); await sleep(400);
  const P = `#track-panel [data-ptrk="${ti}"]`, card = `${P} [data-dev="${li}"]`, knob = `${card} .dev-knob input[type=range]`;
  const turn = (v, change = false) => page.$eval(knob, (x, [v, change]) => { x.value = String(v); x.dispatchEvent(new Event('input', { bubbles: true })); if (change) x.dispatchEvent(new Event('change', { bubbles: true })); }, [v, change]);
  // (rack-compact: the rate, the gesture's curve and its clear button are in the device's Details, opened once and kept open)
  if (await page.$eval(`${card} [data-dev-open]`, x => x.getAttribute('aria-expanded')).catch(() => 'true') !== 'true') { await page.click(`${card} [data-dev-open]`); await sleep(300); }
  // stopped: the knob writes its value (step 5); the rate at 1/8 bar for a quick sway, the depth at 0
  await page.locator(`${card} select[data-dev-arg="${li}:rate"]`).selectOption('0.125'); await sleep(300);
  await turn(0, true); await sleep(400);
  D = await draft();
  check(D.T.tracks[ti].rack[li].depth === 0 && D.T.tracks.filter((x, k) => k !== ti && x.type !== 'drums').every(x => x.mute), 'stopped: depth 0 written, the arpeggio muted');
  const dot = `${card} [data-dev-rec]`;
  check(await page.$eval(dot, x => x.getAttribute('aria-pressed')).catch(() => null) === 'false', 'the record dot is there, off by default');
  await shot(page, 'record-dot-off', card);

  // 1. a held note moved
  await play();
  const code0 = (await ed()).code;
  check(/\.knob\(1, \{ c: 'lpdepth'/.test(code0), 'the page\'s code reads knob 1 on the pad\'s LFO depth');
  await waitBar(2.05); await meter(true);
  await waitBar(2.45);
  const evals0 = await page.evaluate(() => document.querySelector('strudel-editor').editor.code);
  await turn(1);
  const holdUntil = async b => { while ((await ed()).now < b) { await turn(1); await sleep(150); } };
  await holdUntil(2.95);
  const R1 = await rows(); await meter(false);
  const sBefore = spread(R1, 2.08, 2.43), sAfter = spread(R1, 2.55, 2.93);
  check(sBefore !== null && sAfter !== null && sAfter > sBefore + 0.8, 'a held chord: the knob makes its filter sway within the same chord (spread of the brightness)', `before ${r2(sBefore)} dB, after ${r2(sAfter)} dB`);
  check((await ed()).code === evals0 && (await draft()).T.tracks[ti].rack[li].depth === 0, 'while the hand moves the song is not written or evaluated');
  // 2. release
  const st0 = await page.evaluate(() => (globalThis.miskLiveBusState || (() => []))());
  await meter(true);
  await turn(1, true);
  await sleep(700);
  D = await draft();
  const e2 = await ed();
  check(D.T.tracks[ti].rack[li].depth === 1 && /lpdepth\(1\.8\)/.test(e2.code) && e2.started && !e2.err, 'release: depth 1 written, the code follows, still playing, no error', e2.err);
  const bs = await page.evaluate(() => globalThis.miskLiveBusState());
  check(bs.some(k => k.n === 1 && k.gen === 1 && k.u === 0 && Math.abs(k.offsets[0] - 0.3) < 0.01), 'release: knob 1 flipped to its other bus at 0 for the new notes, the old bus keeps the hand for the chord sounding', JSON.stringify(bs));
  const b0 = Math.floor((await ed()).now) + 1; await waitBar(b0 + 0.95);
  const R2 = await rows(); await meter(false);
  const sNext = spread(R2, b0 + 0.05, b0 + 0.93);
  check(sNext > sBefore + 0.8, 'after the release the next chord sways from the written depth (no jump back)', `${r2(sNext)} dB`);
  // 3. Stop and Play: the knob still acts (its bus connected again after the reset)
  await stop(); await play();
  await waitBar(1.05); await meter(true); await waitBar(1.4);
  const holdAt = async (v, b) => { while ((await ed()).now < b) { await turn(v); await sleep(150); } };
  await holdAt(0, 1.95);
  const R3 = await rows(); await meter(false);
  const s3a = spread(R3, 1.08, 1.38), s3b = spread(R3, 1.55, 1.93);
  check(s3a > s3b + 0.8, 'Stop and Play: the knob turned to 0 stills the chord sounding', `before ${r2(s3a)} dB, after ${r2(s3b)} dB`);
  // 4. a hand held across an evaluation and the next bar line
  await page.evaluate(() => document.querySelector('strudel-editor').editor.evaluate());
  await meter(true); const nb = Math.floor((await ed()).now) + 1;
  await holdAt(0, nb + 0.9);
  const R4 = await rows(); await meter(false);
  const s4 = spread(R4, nb + 0.1, nb + 0.88);
  check(s4 !== null && s4 + 0.8 < s3a, 'a hand held across an evaluation still moves the next chord', `${r2(s4)} dB`);
  await turn(0, true); await sleep(700);
  check((await draft()).T.tracks[ti].rack[li].depth === 0, 'released at 0: depth 0 written');
  await stop();

  // 5. a gesture
  await page.click(dot); await sleep(300);
  check(await page.$eval(dot, x => x.getAttribute('aria-pressed')) === 'true', 'the record dot turns on');
  await shot(page, 'record-dot-on', card);
  await play(); await waitBar(1.0);
  for (let k = 0; k <= 10; k++) { await turn(Math.min(1, k / 10)); await sleep(150); }
  await holdAt(1, 2.2);
  await turn(1, true); await sleep(900);
  D = await draft();
  const g = D.T.tracks[ti].rack[li];
  check(g.depth === 0 && g.path && g.path.points.length >= 2 && g.path.points.length <= 256 && Math.abs(g.path.points[g.path.points.length - 1][1] - 1) < 0.01, 'a recorded gesture: the set value stays 0, the device gets a path of offsets ending at +1', JSON.stringify(g.path && g.path.points.slice(-3)));
  const e5 = await ed();
  check(/recorded gesture|gesto registrato/.test(e5.code) && /\.bmod\(\{ b: 1, c: 'lpdepth'/.test(e5.code) && !e5.err, 'the code: the gesture\'s path line and its bmod, no error', e5.err);
  check(await page.$(`${card} [data-dev-gesture] svg`) !== null && await page.$(`${card} [data-dev-recclear]`) !== null, 'the card draws the recorded curve with a clear button');
  await stop(); await page.click(dot); await sleep(200);
  await play(); await meter(true);
  await waitBar(0.5);
  const shown = await page.$eval(knob, x => +x.value);
  await waitBar(3.9);
  const shown2 = await page.$eval(knob, x => +x.value);
  const R5 = await rows(); await meter(false);
  const g0 = spread(R5, 0.1, 0.9), g3 = spread(R5, 3.1, 3.9);
  check(g3 > g0 + 0.8, 'played again untouched: the bars after the gesture sway, the bars before do not', `bar 1: ${r2(g0)} dB, bar 4: ${r2(g3)} dB`);
  check(shown < 0.1 && shown2 > 0.9, 'the card\'s knob follows the gesture when it plays', `${shown} → ${shown2}`);
  await shot(page, 'gesture-curve', card);
  await page.$eval(`${card} [data-dev-gesture]`, x => x.scrollIntoView({ block: 'center' })).catch(() => {});
  await shot(page, 'gesture-panel');
  // 8. the editor's slider, Copy and the link
  const sl = await page.$$eval('.cm-knob input[type=range]', l => l.length);
  check(sl >= 1, `the editor shows a slider under the knob's lines (${sl})`);
  await page.$eval('.cm-knob', x => x.scrollIntoView({ block: 'center' })).catch(() => {});
  await shot(page, 'editor-knob-slider', '#code-col');
  const link = await page.evaluate(() => { document.querySelector('#share').dispatchEvent(new Event('focus')); const h = document.querySelector('#share').href, b = atob(decodeURIComponent(h.split('#')[1])); return new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))); });
  check(!/\.knob\(/.test(link) && link.startsWith('// coding-misk: knobs') && /\.bmod\(\{ b: 1,/.test(link), 'the strudel.cc link: the gesture kept, the knobs left out, one comment line');
  await stop();

  // 6. exports: fast and real time against the page
  if (!process.argv.includes('--no-export')) {
    const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'knob-export-'));
    const pcm = f => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
    const exportAs = async (speed, during = null) => {
      await settings({ 'coding-misk-export-format': 'wav', 'coding-misk-export-speed': speed });
      const n = downloads.length, t0 = Date.now();
      await page.click('#tr-export');
      await sleep(1200);
      if (during) await during();
      while (Date.now() - t0 < 120000) { const busy = await page.evaluate(() => !!globalThis.codingMiskExport.job) || /REC|●/.test(await page.textContent('#tr-export').catch(() => '')); if (!busy && downloads.length > n) break; await sleep(500); }
      await sleep(800);
      const d = downloads.slice(n).find(x => /\.wav$/.test(x.suggestedFilename()));
      if (!d) return null;
      const f = path.join(TMP, `${speed}.wav`); await d.saveAs(f); return pcm(f);
    };
    // (the brightness of each bar from a file: the level above 1.5 kHz (four one-pole high-passes) in windows of 1024
    // samples, 58 a bar, in dB; its spread per bar)
    const centroidSpread = (a, bpm, bars) => {
      const sr = 48000, bar = 240 / bpm * sr, k = 1 - Math.exp(-2 * Math.PI * 1500 / sr);
      let hi = a; for (let p = 0; p < 4; p++) { const o = new Float32Array(a.length); let y = 0; for (let i = 0; i < a.length; i++) { y += k * (hi[i] - y); o[i] = hi[i] - y; } hi = o; }
      const out = [];
      for (let b = 0; b < bars; b++) {
        const v = [];
        for (let j = 3; j < 61; j++) { const i0 = Math.round(b * bar + j * bar / 64); let q = 0; for (let i = i0; i < i0 + 1024 && i < hi.length; i++) q += hi[i] * hi[i]; v.push(10 * Math.log10(q / 1024 + 1e-14)); }
        const m = v.reduce((x, z) => x + z, 0) / v.length;
        out.push(Math.sqrt(v.reduce((x, z) => x + (z - m) ** 2, 0) / v.length));
      }
      return out;
    };
    const F = await exportAs('fast');
    // (a knob held at 0 while the real-time export records: the export must not hear it)
    const R = await exportAs('real', async () => { await sleep(4000); for (let k = 0; k < 12; k++) { await turn(0); await sleep(150); } });
    if (!F || !R) check(false, 'exported fast and in real time', `${!!F} ${!!R}`);
    else {
      const sf = centroidSpread(F, 124, 5), sr = centroidSpread(R, 124, 5);
      check(sf[3] > sf[0] + 1.5 && sf[4] > sf[0] + 1.5, 'the fast export: still before the gesture (bar 1), swaying after it (bars 4 and 5), as the page', sf.map(r2).join(' '));
      // (the real-time file starts a little late: its first bar is not compared; a hand held at 0 while it records would
      // have cancelled the gesture on bars 3 and 4)
      check(Math.abs(sr[3] - sf[3]) < 1 && Math.abs(sr[4] - sf[4]) < 1 && sr[3] > sf[0] + 1.5, 'the real-time export sways as the fast one, the hand held during the recording not heard', sr.map(r2).join(' '));
    }
    await settings({ 'coding-misk-export-speed': 'fast' });
  }
  check(!errors.length, 'Compose: no page error, no bus modulator error', errors.slice(0, 3).join(' | '));

  // 7. radio
  if (!process.argv.includes('--no-radio')) {
    await stop();
    await page.evaluate(() => localStorage.setItem('coding-misk-radio', JSON.stringify({ styles: ['berlin-techno'], chaos: 0.3, energy: 0.6, complexity: 0.5, talk: 0.5, artist: null, transition: 'cut', harmony: 'compatible', scope: 'song', profile: 'classic' })));
    await page.reload(); await sleep(3500);
    await page.click('[data-tab="radio"]'); await sleep(300);
    await page.fill('#radio-seed', 'knobs-in-note');
    await page.click('#radio-start');
    const up = await until(() => page.evaluate(() => { const s = globalThis.codingMiskRadio.steering; return !!(s && s.plan && document.querySelector('#radio-steer .steer-mixer')); }), 30000);
    check(up, 'the radio is on air');
    await sleep(1500);
    const rel = () => page.evaluate(() => { const r = globalThis.codingMiskRadio.state, it = r.stream[r.onAir]; return document.querySelector('strudel-editor').editor.repl.scheduler.now() - it.start; });
    await page.evaluate(() => { const s = globalThis.codingMiskRadio.steering; globalThis.codingMiskRadio.seek(Math.min(4 * s.plan.phrase, s.plan.bars - 6 * s.plan.phrase)); }).catch(() => {});
    const pick = () => page.evaluate(() => { const s = globalThis.codingMiskRadio.steering, type = id => (s.song.tracks.find(t => t.id === id) || {}).type; return [...document.querySelectorAll('#radio-steer [data-card]')].filter(b => !b.disabled).map(b => b.dataset.card).find(id => ['pad', 'bass', 'arp', 'hook'].includes(type(id))) || null; });
    const id = await until(pick, 40000, 500);
    check(!!id, 'a melodic track in the Mixer', String(id));
    if (id) {
      await page.click(`#radio-steer [data-card="${id}"]`); await sleep(400);
      // a sound command (as the card's New sound sends) that brings an LFO on the filter
      await page.evaluate(id => globalThis.codingMiskRadio.command({ kind: 'sound', track: id, set: {}, rack: [{ device: 'lfo', target: 'filter', rate: 0.25, depth: 0.3, shape: 'sine', phase: 0 }] }), id);
      const at = await until(() => page.evaluate(id => { const c = (globalThis.codingMiskRadio.steering.commands || []).filter(x => x.kind === 'sound' && x.track === id).pop(); return c ? c.at : null; }, id), 20000, 300);
      check(typeof at === 'number', 'a sound command brings an LFO on the filter', String(at));
      if (typeof at === 'number') {
        await page.evaluate(b => globalThis.codingMiskRadio.seek(b), Math.max(0, at - 1)).catch(() => {});
        await until(async () => (await rel()) > at + 0.2, 40000, 200);
        const row = await until(() => page.$(`#radio-steer [data-card-track="${id}"] .tc-move`), 40000, 300);
        const kins = row ? await page.$$eval(`#radio-steer [data-card-track="${id}"] .tc-move input[type=range]`, xs => xs.map(x => ({ dev: x.dataset.dev, v: +x.value, min: +x.min, max: +x.max }))) : [];
        const k = kins.find(x => /^(sweep\|(filter|hpf)|lfo\|(filter|pitch))$/.test(x.dev));
        check(!!k, 'the Movement row shows the knob', JSON.stringify(kins));
        const code = (await ed()).code;
        check(/\.knob\(\d+, \{/.test(code), 'the code on air reads a live knob');
        if (k) {
          const sel = `#radio-steer .tc-move input[data-dev="${k.dev}"]`, target = k.v > (k.min + k.max) / 2 ? k.min + (k.max - k.min) * 0.2 : k.min + (k.max - k.min) * 0.8;
          await page.$eval(sel, (x, v) => { x.value = String(v); x.dispatchEvent(new Event('input', { bubbles: true })); }, target);
          await sleep(150);
          const st = await page.evaluate(() => globalThis.miskLiveBusState());
          // (the node's value is read only when a note pulls the bus: the hand's offset and the node are checked)
          check(st.some(b => Math.abs(b.u - (target - k.v)) < 0.01 && b.offsets[b.gen] !== null), 'the radio\'s Movement knob drives its live bus while the song plays', JSON.stringify(st));
          await shot(page, 'radio-knob', `#radio-steer [data-card-track="${id}"]`);
          await sleep(800);
          const kc = await until(() => page.evaluate(() => (globalThis.codingMiskRadio.steering.commands || []).filter(c => c.kind === 'knob').pop() || null), 5000, 200);
          check(kc && kc.dev === k.dev, 'the value goes as a knob command on the next bar', JSON.stringify(kc));
          if (kc) await until(async () => (await rel()) > kc.at + 0.6, 12000, 200);
          const st2 = await page.evaluate(() => globalThis.miskLiveBusState());
          check(st2.every(b => b.pending === null), 'on the command\'s bar the knob\'s new notes read a fresh bus', JSON.stringify(st2));
          const paths = await page.evaluate(() => { const r = globalThis.codingMiskRadio.state; return r.stream.some(it => String(JSON.stringify(it.song || null)).includes('"path":{')); });
          check(!paths, 'no gesture written into the radio song while it plays');
          const e7 = await ed();
          check(e7.started && !e7.err, 'the radio plays on, no evaluation error', e7.err);
        }
      }
    }
    await page.click('#radio-stop').catch(() => {});
  }
  check(!errors.length, 'no page error', errors.slice(0, 3).join(' | '));
  await browser.close();
  console.log(failed ? `\n${failed} failed` : '\nall passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
