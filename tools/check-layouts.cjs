// Browser checks for the layouts (layouts-and-navigation, #96).
// Usage: PLAYWRIGHT_CORE=... [PORT=5173] node tools/check-layouts.cjs [shots-dir] [--only part,part] [--write] [--json out]
// Parts: radio-perf (the on-air card's redraws and long tasks, tests/snapshots/radio-perf.json; --write records it),
// layouts (each layout and the stacked form at 1440, 1280, 1024, 900 and 390 px), handles (drag, keys, limits, double
// click, sizes per layout, reload without a jump), header (one row, Groove Lab, narrow and phone), bar (stage bar forms).
// Without --only every part runs except radio-perf.
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
const PORT = process.env.PORT || 5173, URL = `http://localhost:${PORT}/`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const ONLY = arg('--only', '') ? arg('--only', '').split(',') : null, WRITE = argv.includes('--write'), JSON_OUT = arg('--json', null);
const shots = argv.find((a, i) => !a.startsWith('--') && !['--only', '--json'].includes(argv[i - 1])) || null;
if (shots) fs.mkdirSync(shots, { recursive: true });
const SNAP = path.join(__dirname, '..', 'tests', 'snapshots', 'radio-perf.json');
const want = p => (ONLY ? ONLY.includes(p) : p !== 'radio-perf');
let failed = 0;
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
const load = () => os.loadavg().map(x => +x.toFixed(2));
const out = {};

// ---------------------------------------------------------------------------------------------------------------------
// radio-perf (D12): over 15 s of a Classic radio song (seed radio-perf, berlin-techno) at 1440 × 900, the rebuilds of
// #radio-now and #radio-steer (a childList change of the element itself: its content replaced), the time with renderNow
// and renderSteer on the stack (CPU profile, 200 µs samples), the longest task and the tasks over 100 ms, at 1× and with
// the CPU slowed 4×; then a curve drag of four sweeps up and down at 4× (longest task, tasks over 100 ms).
const PERF_SECONDS = 15;
async function radioPerf(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => {
    window.__lt = [];
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push({ s: e.startTime, d: e.duration }); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  const R = (fn, a) => page.evaluate(fn, a);
  await page.goto(URL); await sleep(2500);
  await R(() => { localStorage.clear(); localStorage.setItem('coding-misk-lang', 'en'); localStorage.setItem('coding-misk-radio', JSON.stringify({ styles: ['berlin-techno'], chaos: 0.3, energy: 0.6, complexity: 0.5, talk: 0, artist: null, transition: 'cut', harmony: 'compatible', scope: 'song', profile: 'classic', compilation: 'off' })); });
  await page.reload(); await sleep(3500);
  await page.click('[data-mode="ascolta"]');
  await page.click('[data-tab="radio"]'); await sleep(300);
  await page.fill('#radio-seed', 'radio-perf');
  await page.click('#radio-start');
  let ready = false;
  for (let k = 0; k < 200 && !ready; k++) { await sleep(250); ready = await R(() => { const r = globalThis.codingMiskRadio, s = r && r.state, it = s && s.stream[s.onAir]; return !!(r && r.on && it && !it.growing && document.querySelector('#radio-now svg.steer')); }); }
  check(ready, 'radio-perf: the radio song plays');
  await sleep(3000);
  const observe = () => R(() => {
    window.__rb = { now: 0, steer: 0 };
    if (window.__rbObs) window.__rbObs.disconnect();
    const obs = new MutationObserver(list => { const seen = new Set(); for (const m of list) if (m.type === 'childList' && (m.target.id === 'radio-now' || m.target.id === 'radio-steer')) seen.add(m.target.id); for (const id of seen) window.__rb[id === 'radio-now' ? 'now' : 'steer']++; });
    for (const id of ['radio-now', 'radio-steer']) { const el = document.getElementById(id); if (el) obs.observe(el, { childList: true }); }
    window.__rbObs = obs;
  });
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  const onStack = (profile, names) => {
    const byId = new Map(profile.nodes.map(n => [n.id, n])), parent = new Map();
    for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
    const memo = new Map();
    const hits = id => { if (memo.has(id)) return memo.get(id); const n = byId.get(id), own = names.filter(x => n.callFrame.functionName === x), p = parent.has(id) ? hits(parent.get(id)) : []; const r = [...new Set([...own, ...p])]; memo.set(id, r); return r; };
    const ms = Object.fromEntries(names.map(x => [x, 0]));
    const deltas = profile.timeDeltas || [];
    for (let i = 0; i < profile.samples.length; i++) { const d = (deltas[i + 1] ?? 0) / 1000; for (const x of hits(profile.samples[i])) ms[x] += d; }
    return Object.fromEntries(Object.entries(ms).map(([k, v]) => [k, +v.toFixed(1)]));
  };
  const window15 = async rate => {
    if (rate !== 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    await sleep(1000);
    await observe();
    const t0 = await R(() => performance.now());
    await cdp.send('Profiler.start');
    await sleep(PERF_SECONDS * 1000);
    const { profile } = await cdp.send('Profiler.stop');
    const t1 = await R(() => performance.now());
    const rb = await R(() => window.__rb), lt = (await R(() => window.__lt)).filter(x => x.s >= t0 && x.s <= t1);
    if (rate !== 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const ms = onStack(profile, ['renderNow', 'renderSteer', 'movePos']);
    return { rebuildsNow: rb.now, rebuildsSteer: rb.steer, renderNowMs: ms.renderNow, renderSteerMs: ms.renderSteer, movePosMs: ms.movePos, longest: +Math.max(0, ...lt.map(x => x.d)).toFixed(0), over100: lt.filter(x => x.d > 100).length, longTasks: lt.length };
  };
  const x1 = await window15(1);
  console.log(`      1×: ${JSON.stringify(x1)}`);
  const x4 = await window15(4);
  console.log(`      4×: ${JSON.stringify(x4)}`);
  // the curve drag: the last handle of the energy curve, moved up and down four times at 4×, then the command cancelled
  let drag = null;
  await page.$eval('#radio-now svg.steer', el => el.scrollIntoView({ block: 'center' })); await sleep(400);
  const h = await R(() => { const hs = [...document.querySelectorAll('#radio-now svg.steer rect.handle')], x = hs[hs.length - 1], sv = document.querySelector('#radio-now svg.steer'); if (!x || !sv) return null; const r = x.getBoundingClientRect(), q = sv.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, top: q.y + 6, bottom: q.y + q.height - 6 }; });
  if (h) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const t0 = await R(() => performance.now());
    await page.mouse.move(h.x, h.y); await page.mouse.down();
    for (let k = 0; k < 4; k++) { await page.mouse.move(h.x, h.bottom, { steps: 12 }); await page.mouse.move(h.x, h.top, { steps: 12 }); }
    await page.mouse.move(h.x, (h.top + h.bottom) / 2, { steps: 6 }); await page.mouse.up();
    await sleep(1500);
    const t1 = await R(() => performance.now());
    const lt = (await R(() => window.__lt)).filter(x => x.s >= t0 && x.s <= t1);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    drag = { ms: Math.round(t1 - t0), longest: +Math.max(0, ...lt.map(x => x.d)).toFixed(0), over100: lt.filter(x => x.d > 100).length, longTasks: lt.length };
    console.log(`      drag at 4×: ${JSON.stringify(drag)}`);
    await R(() => { for (const b of document.querySelectorAll('#radio-steer [data-cancel]')) b.click(); });
  }
  check(!!drag, 'radio-perf: the curve can be dragged');
  check(!errors.length, 'radio-perf: no page error', errors.slice(0, 3).join(' | '));
  await page.click('#stop').catch(() => {});
  await ctx.close();
  const res = { x1, x4, drag, load: load() };
  out.radioPerf = res;
  if (WRITE) {
    let rev = '';
    try { rev = execSync('git rev-parse --short HEAD', { cwd: path.join(__dirname, '..') }).toString().trim(); } catch (e) {}
    const snap = { format: 1, recorded: new Date().toISOString().slice(0, 10), commit: rev, scenario: `Classic radio song, seed radio-perf, berlin-techno, 1440 × 900, ${PERF_SECONDS} s windows at 1× and 4×, a curve drag of four sweeps at 4×`, ...res };
    fs.writeFileSync(SNAP, JSON.stringify(snap, null, 2) + '\n');
    console.log(`      written ${path.relative(process.cwd(), SNAP)}`);
  } else if (fs.existsSync(SNAP)) {
    // against the baseline: rebuilds and time may not grow (a margin for timing noise: 25 % and 2 rebuilds, 25 % and
    // 5 ms of render time); the longest task at 4× within 25 % or under 100 ms, the tasks over 100 ms within one
    const b = JSON.parse(fs.readFileSync(SNAP, 'utf8'));
    const le = (a, base, pct, abs) => a <= base * (1 + pct) + abs;
    check(le(x1.rebuildsNow, b.x1.rebuildsNow, 0.25, 2), 'radio-perf: rebuilds of the on-air card at 1× within the baseline', `${x1.rebuildsNow} vs ${b.x1.rebuildsNow}`);
    check(le(x4.rebuildsNow, b.x4.rebuildsNow, 0.25, 2), 'radio-perf: rebuilds of the on-air card at 4× within the baseline', `${x4.rebuildsNow} vs ${b.x4.rebuildsNow}`);
    check(le(x4.renderNowMs, b.x4.renderNowMs, 0.25, 5), 'radio-perf: time in renderNow at 4× within the baseline', `${x4.renderNowMs} vs ${b.x4.renderNowMs} ms`);
    check(le(x4.renderSteerMs, b.x4.renderSteerMs, 0.25, 5), 'radio-perf: time in renderSteer at 4× within the baseline', `${x4.renderSteerMs} vs ${b.x4.renderSteerMs} ms`);
    check(x4.longest <= Math.max(b.x4.longest * 1.25, 100) && x4.over100 <= b.x4.over100 + 1, 'radio-perf: long tasks at 4× within the baseline', `longest ${x4.longest} vs ${b.x4.longest} ms, over 100 ms ${x4.over100} vs ${b.x4.over100}`);
    if (drag && b.drag) check(drag.longest <= Math.max(b.drag.longest * 1.25, 100) && drag.over100 <= b.drag.over100 + 1, 'radio-perf: curve drag at 4× within the baseline', `longest ${drag.longest} vs ${b.drag.longest} ms, over 100 ms ${drag.over100} vs ${b.drag.over100}`);
    console.log(`      load average now ${load().join(' ')}, at the baseline ${(b.load || []).join(' ')}`);
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  console.log(`load average ${load().join(' ')}`);
  try {
    if (want('radio-perf')) await radioPerf(browser);
  } catch (e) { check(false, 'the run finished', e.stack || e.message); }
  await browser.close();
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(out, null, 2));
  console.log(failed ? `\n${failed} failed` : '\nall ok');
  process.exit(failed ? 1 : 0);
})();
