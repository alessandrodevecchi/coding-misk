// Browser checks for the layouts (layouts-and-navigation, #96).
// Usage: PLAYWRIGHT_CORE=... [PORT=5173] node tools/check-layouts.cjs [shots-dir] [--only part,part] [--write] [--json out]
// Parts: data (src/layout/sizes.js, no browser), radio-perf (the on-air card's redraws and long tasks, tests/snapshots/radio-perf.json; --write records it),
// layouts (each layout and the stacked form at 1440, 1280, 1024, 900 and 390 px), handles (drag, keys, limits, double
// click, sizes per layout, reload without a jump), header (one row, Groove Lab, narrow and phone), bar (stage bar forms),
// codemenu (the code column's buttons in a menu when the column is narrow, task 3.1), pin (the stage or the band pinned
// on top, task 5.2), hide (the stage and the code hidden, task 5.2), columns (columns by the tab's width, task 5.3), cap (the stage's
// pixel cap with a render, task 5.4), decode (the Decode strip and its cards in columns, task 6.1; needs ffmpeg), compose (Compose in four views, group 7).
// Without --only every part runs except radio-perf.
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
const { follow, radioView } = require('./radio-view.cjs');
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
// radio-perf (D12): over 15 s of a Classic radio song (seed radio-perf, berlin-techno) at 1440 × 900 with the Console
// view open, the rebuilds of the on-air parts (a childList change of the element itself: its content replaced; since
// group 4 the sum of the strip's song line #radio-strip-now, the curve #radio-curve and the details #radio-now, before
// it the one card #radio-now) and of #radio-steer, the time with renderNow and renderSteer on the stack (CPU profile,
// 200 µs samples), the longest task and the tasks over 100 ms, at 1× and with the CPU slowed 4×; then a curve drag of
// four sweeps up and down at 4× (longest task, tasks over 100 ms). Run in each layout (--layouts l1,l2,l3, the default;
// the baseline was taken in the one layout of the time); --write records the first.
const PERF_SECONDS = 15;
const PERF_LAYOUTS = arg('--layouts', 'l1,l2,l3').split(',');
const ON_AIR = ['radio-strip-now', 'radio-curve', 'radio-now'];
async function radioPerf(browser) {
  for (const lay of PERF_LAYOUTS) { console.log(`      radio-perf in ${lay}`); await radioPerfIn(browser, lay); if (WRITE) break; }
}
async function radioPerfIn(browser, lay) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => {
    window.__lt = [];
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push({ s: e.startTime, d: e.duration }); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  });
  const page = follow(await ctx.newPage());
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  const R = (fn, a) => page.evaluate(fn, a);
  await page.goto(URL); await sleep(2500);
  await R(lay => { localStorage.clear(); localStorage.setItem('coding-misk-lang', 'en'); localStorage.setItem('coding-misk-layout', JSON.stringify(lay)); localStorage.setItem('coding-misk-radio', JSON.stringify({ styles: ['berlin-techno'], chaos: 0.3, energy: 0.6, complexity: 0.5, talk: 0, artist: null, transition: 'cut', harmony: 'compatible', scope: 'song', profile: 'classic', compilation: 'off' })); }, lay);
  await page.reload(); await sleep(3500);
  await page.click('[data-mode="ascolta"]');
  await page.click('[data-tab="radio"]'); await sleep(300);
  await page.fill('#radio-seed', 'radio-perf');
  await page.click('#radio-start');
  await radioView(page, 'console');
  let ready = false;
  for (let k = 0; k < 200 && !ready; k++) { await sleep(250); ready = await R(() => { const r = globalThis.codingMiskRadio, s = r && r.state, it = s && s.stream[s.onAir]; return !!(r && r.on && it && !it.growing && document.querySelector('#radio-curve svg.steer')); }); }
  check(ready, `radio-perf (${lay}): the radio song plays`);
  await sleep(3000);
  const observe = () => R(ids => {
    window.__rb = { now: 0, steer: 0 };
    if (window.__rbObs) window.__rbObs.disconnect();
    const obs = new MutationObserver(list => { const seen = new Set(); for (const m of list) if (m.type === 'childList' && (ids.includes(m.target.id) || m.target.id === 'radio-steer')) seen.add(m.target.id); for (const id of seen) window.__rb[id === 'radio-steer' ? 'steer' : 'now']++; });
    for (const id of [...ids, 'radio-steer']) { const el = document.getElementById(id); if (el) obs.observe(el, { childList: true }); }
    window.__rbObs = obs;
  }, ON_AIR);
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
  await page.$eval('#radio-curve svg.steer', el => el.scrollIntoView({ block: 'center' })); await sleep(400);
  const h = await R(() => { const hs = [...document.querySelectorAll('#radio-curve svg.steer rect.handle')], x = hs[hs.length - 1], sv = document.querySelector('#radio-curve svg.steer'); if (!x || !sv) return null; const r = x.getBoundingClientRect(), q = sv.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, top: q.y + 6, bottom: q.y + q.height - 6 }; });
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
  check(!!drag, `radio-perf (${lay}): the curve can be dragged`);
  check(!errors.length, `radio-perf (${lay}): no page error`, errors.slice(0, 3).join(' | '));
  await page.click('#stop').catch(() => {});
  await ctx.close();
  const res = { x1, x4, drag, load: load() };
  out.radioPerf = { ...(out.radioPerf || {}), [lay]: res };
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
    check(le(x1.rebuildsNow, b.x1.rebuildsNow, 0.25, 2), `radio-perf (${lay}): rebuilds of the on-air card at 1× within the baseline`, `${x1.rebuildsNow} vs ${b.x1.rebuildsNow}`);
    check(le(x4.rebuildsNow, b.x4.rebuildsNow, 0.25, 2), `radio-perf (${lay}): rebuilds of the on-air card at 4× within the baseline`, `${x4.rebuildsNow} vs ${b.x4.rebuildsNow}`);
    check(le(x4.renderNowMs, b.x4.renderNowMs, 0.25, 5), `radio-perf (${lay}): time in renderNow at 4× within the baseline`, `${x4.renderNowMs} vs ${b.x4.renderNowMs} ms`);
    check(le(x4.renderSteerMs, b.x4.renderSteerMs, 0.25, 5), `radio-perf (${lay}): time in renderSteer at 4× within the baseline`, `${x4.renderSteerMs} vs ${b.x4.renderSteerMs} ms`);
    check(x4.longest <= Math.max(b.x4.longest * 1.25, 100) && x4.over100 <= b.x4.over100 + 1, `radio-perf (${lay}): long tasks at 4× within the baseline`, `longest ${x4.longest} vs ${b.x4.longest} ms, over 100 ms ${x4.over100} vs ${b.x4.over100}`);
    if (drag && b.drag) check(drag.longest <= Math.max(b.drag.longest * 1.25, 100) && drag.over100 <= b.drag.over100 + 1, `radio-perf (${lay}): curve drag at 4× within the baseline`, `longest ${drag.longest} vs ${b.drag.longest} ms, over 100 ms ${drag.over100} vs ${b.drag.over100}`);
    console.log(`      load average now ${load().join(' ')}, at the baseline ${(b.load || []).join(' ')}`);
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// data (no browser): src/layout/sizes.js, the limits, the starting sizes, the migration of the old code keys
async function data() {
  const S = await import('../src/layout/sizes.js');
  const win = { w: 1440, h: 900 };
  check(S.layoutOf('x') === 'l1' && S.layoutOf('l3') === 'l3', 'data: L1 is the default, unknown layouts read as L1');
  check(S.effectiveLayout('l2', 800) === 'stack' && S.effectiveLayout('l2', 1300) === 'l2', 'data: the stacked form under 920 px, L2 again at 1300 px');
  check(S.clampSize('codeW', 1000, win) === 720 && S.clampSize('codeW', 100, win) === 320, 'data: the code between 320 px and half the window', `${S.clampSize('codeW', 1000, win)}`);
  check(S.clampSize('codeW', 700, { w: 1100, h: 900 }) === 1100 - 32 - 20 - 560, 'data: on a 1100 px window the tab keeps 560 px and the code narrows', `${S.clampSize('codeW', 700, { w: 1100, h: 900 })}`);
  check(S.clampSize('codeW', 700, { w: 900, h: 900 }) === 320, 'data: the code never below 320 px');
  check(S.clampSize('stageH', 900, win) === 450 && S.clampSize('stageH', 10, win) === 160 && S.clampSize('bandH', 10, win) === 200, 'data: the stage between 160 px and half the height, the band from 200 px');
  check(S.startSize('stageH', win) === 378 && S.startSize('codeW', win) === 591 && S.startSize('sideW', win) === 520 && S.startSize('bandH', win) === 300, 'data: the starting sizes (stage as today, code 42 %, column 520, band 300)', `${S.startSize('stageH', win)} ${S.startSize('codeW', win)}`);
  // the splits between the stage and the code (L2: the stage's height in the column; L3: the stage's width in the band)
  const lh = S.limits('splitH', win), lw = S.limits('splitW', win);
  check(lh[0] === 160 && lh[1] === 450 && S.limits('splitH', { w: 1440, h: 700 })[1] === 700 - S.L2_KEEP, 'data: L2\'s stage in the column from 160 to 450 px high, leaving the code its room on a short window', `${lh} ${S.limits('splitH', { w: 1440, h: 700 })}`);
  check(lw[0] === 564 && lw[1] === 1056, 'data: L3\'s stage from 40 % to 75 % of the band (1408 px at 1440)', `${lw}`);
  check(S.limits('splitW', { w: 1000, h: 800 })[1] === 1000 - 32 - 20 - 320, 'data: on a 1000 px window the code beside L3\'s stage keeps 320 px', `${S.limits('splitW', { w: 1000, h: 800 })}`);
  check(S.startSize('splitH', win, { sideW: 520 }) === 293 && S.startSize('splitW', win, { bandH: 300 }) === 564 && S.startSize('splitW', win, { bandH: 450 }) === 718, 'data: the splits start at 16:9 (L2 of the column\'s width, L3 of the band\'s drawing height, within the limits)', `${S.startSize('splitH', win, { sideW: 520 })} ${S.startSize('splitW', win, { bandH: 300 })} ${S.startSize('splitW', win, { bandH: 450 })}`);
  const sz = S.normalizeSizes({ l2: { sideW: 640, splitH: 300.2 }, l3: { bandH: 450 } });
  check(sz.l2.splitH === 300 && S.sizeNow(S.normalizeSizes({ l2: { sideW: 640 } }), 'l2', 'splitH', win) === 360 && S.sizeNow(sz, 'l3', 'splitW', win) === 718, 'data: the split\'s size in use follows the stored column and band', JSON.stringify(sz));
  check(S.HANDLE_SIZE.l2.splitY === 'splitH' && S.HANDLE_SIZE.l3.splitX === 'splitW' && !S.HANDLE_SIZE.l1.splitY && !S.HANDLE_SIZE.l1.splitX, 'data: L2 and L3 have a split handle, L1 none');
  const store = { 'coding-misk-code-w': 600, 'coding-misk-code-collapsed': true };
  const m = S.migrateSizes(k => (k in store ? store[k] : null));
  check(m.migrated && m.sizes.l1.codeW === 600 && m.sizes.l2.codeHidden && m.sizes.l3.codeHidden && m.sizes.l2.sideW === null, 'data: the old code width becomes L1\'s, the old hidden code every layout\'s', JSON.stringify(m.sizes));
  // hiding and pinning (task 5.2): flags per layout, the pinned size of its own, no pin in L2
  const hp = S.normalizeSizes({ l1: { stageHidden: true, pinned: true, pinStageH: 240.4 }, l2: { pinned: true, stageHidden: 1 }, l3: { pinned: true } });
  check(hp.l1.stageHidden && hp.l1.pinned && hp.l1.pinStageH === 240 && !('pinned' in hp.l2) && hp.l2.stageHidden === false && hp.l3.pinned && hp.l3.pinBandH === null, 'data: hidden and pinned stored per layout (flags only when true, no pin in L2)', JSON.stringify(hp));
  check(S.canPin('l1') && S.canPin('l3') && !S.canPin('l2'), 'data: L1 and L3 can pin, L2 cannot');
  check(S.rowKind(hp, 'l1') === 'pinStageH' && S.rowKind(hp, 'l3') === 'pinBandH' && S.rowKind(S.normalizeSizes({}), 'l1') === 'stageH', 'data: pinned, the row handle sets the pinned size');
  check(S.startSize('pinStageH', win) === 220 && S.startSize('pinBandH', win) === 220 + S.BAR_H && S.clampSize('pinStageH', 900, win) === 450, 'data: a pinned stage starts at 220 px of drawing (the band with its bar), within the stage\'s limits', `${S.startSize('pinStageH', win)} ${S.startSize('pinBandH', win)}`);
  check(S.kindsOf(hp, 'l1').includes('pinStageH') && !S.kindsOf(S.normalizeSizes({}), 'l1').includes('pinStageH'), 'data: the pinned size is a CSS variable only while pinned');
  check(S.sizeNow(S.normalizeSizes({ l3: { pinned: true } }), 'l3', 'splitW', win) === S.startSize('splitW', win, { bandH: 266 }), 'data: L3\'s split starts from the pinned band while pinned');
  const m2 = S.migrateSizes(k => (k === S.SIZES_KEY ? { l1: { codeW: 500.4, junk: 1 }, l9: {} } : 600));
  check(!m2.migrated && m2.sizes.l1.codeW === 500 && !('junk' in m2.sizes.l1) && !('l9' in m2.sizes), 'data: stored sizes win over the old key, unknown fields dropped', JSON.stringify(m2.sizes));
}

// ---------------------------------------------------------------------------------------------------------------------
// the browser parts share a page per viewport; ls: localStorage written before the first load (a fresh store each time)
async function open(browser, vp, ls = {}, lang = 'en') {
  const ctx = await browser.newContext({ viewport: vp });
  await ctx.addInitScript(([ls, lang]) => {
    window.__cls = 0;
    // what the inline script of index.html set before the first paint (the dev server injects the CSS with the module,
    // so its CLS is not the build's: check-light-start measures that on the production build)
    document.addEventListener('DOMContentLoaded', () => { const d = document.documentElement; window.__first = { layout: d.dataset.layout, codeW: d.style.getPropertyValue('--code-w'), bandH: d.style.getPropertyValue('--band-h'), splitH: d.style.getPropertyValue('--split-h'), splitW: d.style.getPropertyValue('--split-w'), stageH: d.style.getPropertyValue('--stage-h'), codeHidden: 'codeHidden' in d.dataset, stageHidden: 'stageHidden' in d.dataset, pinned: 'pinned' in d.dataset, pinH: d.style.getPropertyValue('--pin-h') }; }, { once: true });
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
    if (sessionStorage.getItem('cl-init')) return;
    sessionStorage.setItem('cl-init', '1');
    localStorage.clear();
    localStorage.setItem('coding-misk-lang', lang);
    for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, JSON.stringify(v));
  }, [ls, lang]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(process.env.STACK ? e.stack : e.message));
  await page.goto(URL);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 20000 });
  await sleep(600);
  return { ctx, page, errors };
}
const boxes = page => page.evaluate(() => {
  const b = sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom), vis: !!(r.width && r.height) }; };
  const sec = [...document.querySelectorAll('#main > section')].find(x => !x.hidden);
  const first = sec && [...sec.children].find(c => c.getBoundingClientRect().height > 0);
  return { now: document.documentElement.dataset.layoutNow, layout: document.documentElement.dataset.layout, stage: b('#stagein'), wrap: b('#stagewrap'), bar: b('#stagebar'), code: b('#codecol'), main: b('#main'), header: b('header.bar'), edhost: b('#edhost'),
    first: first ? Math.round(first.getBoundingClientRect().top) : null, sx: document.scrollingElement.scrollWidth, iw: innerWidth };
});

// layouts: each layout and the stacked form at 1440, 1280, 1024, 900 and 390 px
async function layouts(browser) {
  for (const l of ['l1', 'l2', 'l3']) for (const [w, h] of [[1440, 900], [1280, 800], [1024, 768], [900, 900], [390, 844]]) {
    const { ctx, page, errors } = await open(browser, { width: w, height: h }, { 'coding-misk-layout': l });
    const B = await boxes(page), tag = `${l} at ${w}×${h}`;
    const want = w < 920 ? 'stack' : l;
    check(B.now === want && B.layout === l, `layouts: ${tag} shows ${want}`, `${B.now}`);
    check(B.sx <= B.iw, `layouts: ${tag} has no sideways page scroll`, `${B.sx} > ${B.iw}`);
    check(B.stage.vis && B.code.vis && B.main.vis, `layouts: ${tag} shows the stage, the code and the tab`);
    if (want === 'stack') check(B.stage.b <= B.main.y + 2 && B.main.b <= B.code.y + 2 && B.code.w >= w - 40, `layouts: ${tag} stacks stage, tab and code in one column`, JSON.stringify({ s: B.stage, m: B.main.y, c: B.code }));
    else {
      check(B.main.w >= 548 && B.code.w >= 318, `layouts: ${tag} keeps the tab at least about 560 px and the code at least 320 px`, `tab ${B.main.w}, code ${B.code.w}`);
      check(B.bar.b <= B.stage.y + 1, `layouts: ${tag} has the stage bar above the drawing`);
      if (l === 'l1') check(B.wrap.b < B.main.y && B.code.x >= B.main.r && B.stage.w > w - 60, `layouts: ${tag} has the stage on top at full width and the code on the right`, JSON.stringify({ s: B.stage, m: B.main, c: B.code }));
      if (l === 'l2') {
        check(B.wrap.x >= B.main.r && B.code.x >= B.main.r && B.code.y >= B.wrap.b && B.main.y < B.wrap.y + 20, `layouts: ${tag} has the stage over the code on the right, the tab on the left from the top`, JSON.stringify({ s: B.wrap, m: B.main, c: B.code }));
        check(Math.abs(B.stage.h - Math.round(B.stage.w * 9 / 16)) <= 3 || B.stage.h <= h / 2, `layouts: ${tag} draws the stage at 16:9 (or capped)`, `${B.stage.w}×${B.stage.h}`);
        if (w === 1440) check(B.first !== null && B.first <= 120, `layouts: ${tag} starts the tab's first row within about 120 px`, `${B.first}`);
      }
      if (l === 'l3') check(Math.abs(B.wrap.y - B.code.y) <= 2 && B.code.x > B.wrap.r && B.main.y > Math.max(B.wrap.b, B.code.b), `layouts: ${tag} has the stage and the code in a band, the tab below`, JSON.stringify({ s: B.wrap, m: B.main.y, c: B.code }));
    }
    check(!errors.length, `layouts: ${tag} no page error`, errors.slice(0, 2).join(' | '));
    if (shots && (w === 1440 || w === 390)) await page.screenshot({ path: path.join(shots, `layout-${l}-${w}.png`) });
    await ctx.close();
  }
  // switching from the ☰ menu while a song plays, and the stacked form coming and going with the window
  const { ctx, page, errors } = await open(browser, { width: 1440, height: 900 });
  await page.click('#play'); await sleep(2500);
  const ed = () => page.evaluate(() => { const e = document.querySelector('strudel-editor').editor; return { err: String(e.repl.state.evalError || ''), started: e.repl.scheduler.started }; });
  for (const l of ['l2', 'l3', 'l1']) {
    await page.click('#open-menu'); await page.click(`#ui-menu [data-layout-pick="${l}"]`); await sleep(500);
    const B = await boxes(page), e = await ed();
    check(B.now === l && e.started && !e.err, `layouts: ${l} from the ☰ menu while a song plays, the music goes on`, `${B.now} ${JSON.stringify(e)}`);
    check(await page.getAttribute(`#ui-menu [data-layout-pick="${l}"]`, 'aria-pressed') === 'true', `layouts: the ☰ menu marks ${l}`);
    await page.keyboard.press('Escape');
  }
  await page.click('#open-menu'); await page.click('#ui-menu [data-layout-pick="l2"]'); await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 800, height: 900 }); await sleep(400);
  let B = await boxes(page);
  check(B.now === 'stack' && B.layout === 'l2', 'layouts: L2 at 800 px shows the stacked form and keeps L2 stored', B.now);
  await page.setViewportSize({ width: 1300, height: 900 }); await sleep(400);
  B = await boxes(page);
  check(B.now === 'l2', 'layouts: L2 again at 1300 px', B.now);
  check((await ed()).started, 'layouts: the song still plays after the window changes');
  // Settings → Appearance: the layout row
  await page.click('#open-settings'); await sleep(1500);
  await page.click('#tab-impostazioni [data-set-nav="look"]').catch(() => {});
  await sleep(300);
  const row = await page.$('#tab-impostazioni [data-layout-pick="l3"]');
  check(!!row, 'layouts: Settings → Appearance has the layout row');
  if (row) { await row.click(); await sleep(500); B = await boxes(page); check(B.now === 'l3' && await page.getAttribute('#tab-impostazioni [data-layout-pick="l3"]', 'aria-pressed') === 'true', 'layouts: L3 from Settings, the row marks it', B.now); }
  check(await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-layout'))) === 'l3', 'layouts: the choice is stored');
  await page.click('#stop').catch(() => {});
  check(!errors.length, 'layouts: no page error while switching', errors.slice(0, 2).join(' | '));
  await ctx.close();
}

// handles: drag, keys, limits, double click, sizes per layout, reload without a jump, the old code width
async function handles(browser) {
  const vp = { width: 1440, height: 900 };
  let { ctx, page, errors } = await open(browser, vp, { 'coding-misk-code-w': 600 });
  const codeW = () => page.evaluate(() => Math.round(document.getElementById('codecol').getBoundingClientRect().width));
  const stageH = () => page.evaluate(() => Math.round(document.getElementById('stagein').getBoundingClientRect().height));
  const sizes = () => page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-layout-sizes')));
  check(await codeW() === 600 && (await sizes()).l1.codeW === 600, 'handles: the old code width becomes L1\'s', `${await codeW()}`);
  const a = await page.evaluate(() => { const h = document.getElementById('code-resize'); return { role: h.getAttribute('role'), label: h.getAttribute('aria-label'), now: h.getAttribute('aria-valuenow'), min: h.getAttribute('aria-valuemin'), max: h.getAttribute('aria-valuemax'), tab: h.tabIndex }; });
  check(a.role === 'separator' && a.label && a.now === '600' && a.min === '320' && a.max === '720' && a.tab === 0, 'handles: the code handle is a focusable separator with a name and its range', JSON.stringify(a));
  await page.focus('#code-resize'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await sleep(200);
  check(await codeW() === 632, 'handles: two Left arrows make the code 32 px wider', `${await codeW()}`);
  await page.keyboard.press('Shift+ArrowRight'); await sleep(200);
  check(await codeW() === 568, 'handles: Shift+Right makes it 64 px narrower', `${await codeW()}`);
  await page.keyboard.press('Shift+ArrowLeft'); await sleep(100);
  await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.ready === '1'); await sleep(500);
  check(await codeW() === 632, 'handles: the width stays after a reload', `${await codeW()}`);
  { const f = await page.evaluate(() => window.__first); check(f && f.layout === 'l1' && f.codeW === '632px', 'handles: the reload sets the stored width before the first paint (no jump)', JSON.stringify(f)); }
  // drag past the limit
  const hb = async id => page.evaluate(id => { const r = document.getElementById(id).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + Math.min(r.height / 2, 200) }; }, id);
  let p = await hb('code-resize');
  await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x - 600, p.y, { steps: 8 }); await page.mouse.up(); await sleep(200);
  check(await codeW() === 720, 'handles: dragging the code to 1000 px stops at 720 px (half the window)', `${await codeW()}`);
  p = await hb('code-resize');
  await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x + 900, p.y, { steps: 8 }); await page.mouse.up(); await sleep(200);
  check(await codeW() === 320, 'handles: dragging it narrow stops at 320 px', `${await codeW()}`);
  await page.dblclick('#code-resize'); await sleep(200);
  check(Math.abs(await codeW() - 591) <= 2 && (await sizes()).l1.codeW === null, 'handles: a double click puts back the starting width', `${await codeW()}`);
  // the stage's height (from the top of the page: the sticky header covers a handle scrolled under it)
  console.log(`      scrolled to ${await page.evaluate(() => scrollY)} px before the stage's handle`);
  await page.evaluate(() => scrollTo(0, 0)); await sleep(100);
  const s0 = await stageH();
  await page.focus('#stage-resize'); await page.keyboard.press('ArrowDown'); await sleep(150);
  check(await stageH() === s0 + 16, 'handles: Down makes the stage 16 px taller', `${s0} → ${await stageH()}`);
  await page.evaluate(() => scrollTo(0, 0)); await sleep(100);
  console.log(`      scrolled to ${await page.evaluate(() => scrollY)} px after a key`);
  p = await hb('stage-resize');
  await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x, Math.min(p.y + 600, 890), { steps: 8 }); await page.mouse.up(); await sleep(200);
  check(await stageH() === 450, 'handles: the stage stops at half the window\'s height', `${await stageH()}`);
  await page.evaluate(() => scrollTo(0, 0)); await sleep(100);
  p = await hb('stage-resize');
  await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x, Math.max(p.y - 600, 70), { steps: 8 }); await page.mouse.up(); await sleep(200);
  check(await stageH() === 160, 'handles: and at 160 px', `${await stageH()}`);
  await page.dblclick('#stage-resize'); await sleep(200);
  check(await stageH() === s0, 'handles: a double click puts back the stage\'s starting height', `${await stageH()} vs ${s0}`);
  // sizes per layout: L1 wider, L2's column untouched, back to L1
  await page.focus('#code-resize'); for (let k = 0; k < 4; k++) await page.keyboard.press('ArrowLeft'); await sleep(150);
  const w1 = await codeW();
  const pick = async l => { await page.click('#open-menu'); await page.click(`#ui-menu [data-layout-pick="${l}"]`); await page.keyboard.press('Escape'); await sleep(400); };
  await pick('l2');
  const side = () => page.evaluate(() => Math.round(document.getElementById('rig').getBoundingClientRect().width));
  check(await side() === 520, 'handles: L2\'s column keeps its own width', `${await side()}`);
  await page.focus('#code-resize'); await page.keyboard.press('ArrowRight'); await sleep(150);
  check(await side() === 504 && (await sizes()).l2.sideW === 504, 'handles: L2\'s column handle works and stores its width', `${await side()}`);
  check(await page.isHidden('#stage-resize') && await page.isHidden('#split-resize-x'), 'handles: L2 has no row handle and no band split');
  // L2's split: the stage's height inside the column, over the code
  const stageW = () => page.evaluate(() => Math.round(document.getElementById('stagein').getBoundingClientRect().width));
  const codeTop = () => page.evaluate(() => { const c = document.getElementById('codecol').getBoundingClientRect(), s = document.getElementById('stagein').getBoundingClientRect(); return { gap: Math.round(c.top - s.bottom), h: Math.round(c.height) }; });
  {
    const a2 = await page.evaluate(() => { const h = document.getElementById('split-resize-y'); return { vis: !h.hidden && h.getBoundingClientRect().height > 0, role: h.getAttribute('role'), label: h.getAttribute('aria-label'), now: +h.getAttribute('aria-valuenow'), min: h.getAttribute('aria-valuemin'), max: h.getAttribute('aria-valuemax'), or: h.getAttribute('aria-orientation') }; });
    const h0 = await stageH(), w0 = await stageW();
    check(a2.vis && a2.role === 'separator' && a2.label && a2.or === 'horizontal' && a2.min === '160' && a2.max === '450' && Math.abs(a2.now - h0) <= 1, 'handles: L2 has the stage and code split, a separator with a name and the range 160-450 px', JSON.stringify(a2) + ` stage ${h0}`);
    check(Math.abs(h0 - Math.round(w0 * 9 / 16)) <= 2, 'handles: L2\'s stage starts at 16:9 of the column', `${w0}×${h0}`);
    const c0 = await codeTop();
    check(c0.gap >= 0 && c0.gap <= 24 && c0.h >= 200, 'handles: the split sits between the stage and the code, the code keeps its room', JSON.stringify(c0));
    await page.focus('#split-resize-y'); await page.keyboard.press('ArrowDown'); await sleep(150);
    check(await stageH() === h0 + 16 && (await sizes()).l2.splitH === h0 + 16, 'handles: Down makes L2\'s stage 16 px taller and stores it', `${h0} → ${await stageH()}`);
    await page.keyboard.press('Shift+ArrowUp'); await sleep(150);
    check(await stageH() === h0 - 48, 'handles: Shift+Up makes it 64 px shorter', `${await stageH()}`);
    p = await hb('split-resize-y');
    await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x, Math.min(p.y + 500, 880), { steps: 8 }); await page.mouse.up(); await sleep(200);
    check(await stageH() === 450 && (await codeTop()).h >= 150, 'handles: dragging L2\'s split down stops the stage at 450 px, the code still below', `${await stageH()} ${JSON.stringify(await codeTop())}`);
    p = await hb('split-resize-y');
    await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x, Math.max(p.y - 500, 10), { steps: 8 }); await page.mouse.up(); await sleep(200);
    check(await stageH() === 160, 'handles: and up stops it at 160 px', `${await stageH()}`);
    await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.ready === '1'); await sleep(500);
    { const f = await page.evaluate(() => window.__first); check(await stageH() === 160 && f && f.layout === 'l2' && f.splitH === '160px', 'handles: a reload in L2 paints the split at its size from the start', `${await stageH()} ${JSON.stringify(f)}`); }
    await page.dblclick('#split-resize-y'); await sleep(200);
    check(Math.abs(await stageH() - Math.round(await stageW() * 9 / 16)) <= 2 && (await sizes()).l2.splitH === null, 'handles: a double click puts L2\'s stage back at 16:9', `${await stageW()}×${await stageH()}`);
    await page.click('#code-collapse'); await sleep(250);
    check(await page.isHidden('#split-resize-y'), 'handles: with the code hidden L2 has no split');
    await page.click('#code-collapse'); await sleep(250);
    check(await page.isVisible('#split-resize-y'), 'handles: the split comes back with the code');
    if (shots) await page.screenshot({ path: path.join(shots, 'handle-split-l2.png') });
  }
  await pick('l3');
  const band = () => page.evaluate(() => Math.round(document.getElementById('rig').getBoundingClientRect().height));
  check(await band() === 300 && await page.isHidden('#code-resize') && await page.isHidden('#split-resize-y'), 'handles: L3\'s band starts at 300 px, no column handle and no column split', `${await band()}`);
  await page.focus('#stage-resize'); await page.keyboard.press('ArrowDown'); await sleep(150);
  check(await band() === 316 && (await sizes()).l3.bandH === 316, 'handles: L3\'s band handle works and stores its height', `${await band()}`);
  // L3's split: the stage's width inside the band, beside the code
  {
    const wrapW = () => page.evaluate(() => Math.round(document.getElementById('stagewrap').getBoundingClientRect().width));
    const cw = () => page.evaluate(() => Math.round(document.getElementById('codecol').getBoundingClientRect().width));
    const a3 = await page.evaluate(() => { const h = document.getElementById('split-resize-x'); return { vis: !h.hidden && h.getBoundingClientRect().width > 0, role: h.getAttribute('role'), label: h.getAttribute('aria-label'), now: +h.getAttribute('aria-valuenow'), min: +h.getAttribute('aria-valuemin'), max: +h.getAttribute('aria-valuemax'), or: h.getAttribute('aria-orientation') }; });
    const x0 = await wrapW();
    // (the band is the page less its padding; a pixel of rounding between the CSS percentage and the window's width)
    check(a3.vis && a3.role === 'separator' && a3.label && a3.or === 'vertical' && a3.min === 564 && a3.max === 1056 && Math.abs(a3.now - x0) <= 2, 'handles: L3 has the stage and code split, a separator with a name and the range 40-75 % of the band', JSON.stringify(a3) + ` stage ${x0}`);
    check(Math.abs(x0 - 564) <= 1, 'handles: L3\'s stage starts at 16:9 of the band, within 40 % of it', `${x0}`);
    await page.focus('#split-resize-x'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await sleep(150);
    check(Math.abs(await wrapW() - 596) <= 1 && (await sizes()).l3.splitW === 596, 'handles: two Right arrows make L3\'s stage 32 px wider and store it', `${x0} → ${await wrapW()}`);
    p = await hb('split-resize-x');
    await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x + 900, p.y, { steps: 8 }); await page.mouse.up(); await sleep(200);
    check(Math.abs(await wrapW() - 1056) <= 1 && await cw() >= 320, 'handles: dragging L3\'s split right stops the stage at 75 % of the band, the code at least 320 px', `stage ${await wrapW()}, code ${await cw()}`);
    if (shots) await page.screenshot({ path: path.join(shots, 'handle-split-l3.png') });
    p = await hb('split-resize-x');
    await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(Math.max(p.x - 1200, 5), p.y, { steps: 8 }); await page.mouse.up(); await sleep(200);
    check(Math.abs(await wrapW() - 564) <= 1, 'handles: and left stops it at 40 %', `${await wrapW()}`);
    await page.focus('#split-resize-x'); await page.keyboard.press('Shift+ArrowRight'); await sleep(150);
    await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.ready === '1'); await sleep(500);
    { const f = await page.evaluate(() => window.__first); check(Math.abs(await wrapW() - 628) <= 1 && f && f.splitW === '628px', 'handles: a reload in L3 paints the split at its size from the start', `${await wrapW()} ${JSON.stringify(f)}`); }
    await page.dblclick('#split-resize-x'); await sleep(200);
    check(Math.abs(await wrapW() - 564) <= 1 && (await sizes()).l3.splitW === null, 'handles: a double click puts L3\'s stage back at its starting width', `${await wrapW()}`);
    await page.setViewportSize({ width: 1100, height: 900 }); await sleep(400);
    check(await cw() >= 320 && Math.abs(await wrapW() - 520) <= 1, 'handles: on a 1100 px window L3\'s stage starts at 520 px (16:9 at least 520, within 40-75 %) and the code beside it', `stage ${await wrapW()}, code ${await cw()}`);
    await page.setViewportSize(vp); await sleep(400);
    await page.click('#code-collapse'); await sleep(250);
    check(await page.isHidden('#split-resize-x'), 'handles: with the code hidden L3 has no split');
    await page.click('#code-collapse'); await sleep(250);
  }
  await pick('l1');
  check(await codeW() === w1, 'handles: back in L1 the code has the width given to it', `${await codeW()} vs ${w1}`);
  await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.ready === '1'); await sleep(400);
  check(await codeW() === w1, 'handles: and after a reload');
  await pick('l3'); await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.ready === '1'); await sleep(800);
  { const f = await page.evaluate(() => window.__first); check(await band() === 316 && f && f.layout === 'l3' && f.bandH === '316px', 'handles: a reload in L3 paints in L3 with the band at its size from the start', `${await band()} ${JSON.stringify(f)}`); }
  await pick('l1');
  check(!errors.length, 'handles: no page error', errors.slice(0, 2).join(' | '));
  await ctx.close();
  // a smaller window: the code stored at 700 px, the window 1100 px wide
  ({ ctx, page, errors } = await open(browser, { width: 1100, height: 800 }, { 'coding-misk-layout-sizes': { l1: { codeW: 700 } } }));
  const B = await boxes(page);
  check(B.main.w >= 548 && B.code.w >= 320 && B.code.w < 700, 'handles: on a 1100 px window the tab keeps about 560 px and the code narrows, not below 320 px', `tab ${B.main.w}, code ${B.code.w}`);
  await ctx.close();
}

// header: one row, the Groove Lab without header tabs, narrow and phone
async function header(browser) {
  let { ctx, page, errors } = await open(browser, { width: 1440, height: 900 });
  const H = () => page.evaluate(() => {
    const r = e => { const x = typeof e === 'string' ? document.querySelector(e) : e; if (!x) return null; const b = x.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.right), b: Math.round(b.bottom), h: Math.round(b.height), vis: !!(b.width && b.height) }; };
    const nav = document.querySelector('.head-tabs');
    return { bar: r('header.bar'), logo: r('.bar .logo'), listen: r('[data-mode="ascolta"]'), lab: r('[data-mode="lab"]'), nav: r(nav), menu: r('#open-menu'), gear: r('#open-settings'),
      tabs: [...document.querySelectorAll('.head-tabs .tab')].filter(x => !x.hidden && x.getBoundingClientRect().width).map(x => x.dataset.tab),
      lab9: [...document.querySelectorAll('#lab-nav:not([hidden]) .snav-item')].filter(x => !x.hidden && x.getBoundingClientRect().width).map(x => x.dataset.tab),
      scroll: nav ? nav.scrollWidth > nav.clientWidth + 1 : false, iw: innerWidth, sx: document.scrollingElement.scrollWidth };
  });
  let h = await H();
  const row1 = x => [x.logo, x.listen, x.lab, x.menu, x.gear].every(b => b && b.vis && b.y >= x.bar.y && b.b <= x.bar.b);
  check(h.bar.h <= 80 && row1(h) && h.nav.vis && h.nav.y >= h.bar.y && h.nav.b <= h.bar.b, 'header: one row with the logo, the two mode buttons, Listen\'s tabs, the menu and the gear', JSON.stringify(h.bar));
  check(h.tabs.join() === 'componi,brani,decode,playlist,radio' && !h.lab9.length, 'header: Listen\'s five tabs, no Groove Lab row', h.tabs.join());
  check(h.listen.r <= h.nav.x && h.nav.r <= h.menu.x, 'header: the order logo, buttons, tabs, menu and gear', JSON.stringify([h.listen.r, h.nav.x, h.nav.r, h.menu.x]));
  await page.click('[data-tab="radio"]'); await sleep(300);
  await page.click('[data-mode="lab"]'); await sleep(500);
  h = await H();
  check(!h.tabs.length && !h.nav.vis && h.lab9.length === 9, 'header: the Groove Lab shows no header tabs, its nine sections in the section navigation', `${h.tabs.join()} / ${h.lab9.join()}`);
  check(await page.getAttribute('[data-mode="lab"]', 'aria-pressed') === 'true', 'header: the Groove Lab button is pressed');
  await page.click('[data-mode="ascolta"]'); await sleep(400);
  h = await H();
  check(h.tabs.length === 5 && await page.getAttribute('[data-tab="radio"]', 'aria-selected') === 'true' && !(await page.isHidden('#tab-radio')), 'header: Listen brings back its tabs with Radio chosen');
  check(JSON.parse(await page.evaluate(() => localStorage.getItem('coding-misk-mode-tabs'))).ascolta === 'radio' && JSON.parse(await page.evaluate(() => localStorage.getItem('coding-misk-tab'))) === 'radio', 'header: coding-misk-mode-tabs and coding-misk-tab kept');
  // keys on the header's tabs
  await page.focus('[data-tab="radio"]'); await page.keyboard.press('Home'); await sleep(200);
  check(await page.getAttribute('[data-tab="componi"]', 'aria-selected') === 'true', 'header: Home on the tabs opens the first tab');
  if (shots) await page.screenshot({ path: path.join(shots, 'header-1440.png'), clip: { x: 0, y: 0, width: 1440, height: 90 } });
  // narrow: the tabs scroll in place
  await page.setViewportSize({ width: 760, height: 800 }); await sleep(400);
  h = await H();
  check(row1(h) && h.gear.r <= h.iw && h.sx <= h.iw && h.bar.h <= 80, 'header: at 760 px the logo, the buttons, the menu and the gear stay in the row', JSON.stringify({ gear: h.gear, bar: h.bar.h, sx: h.sx }));
  check(h.scroll, 'header: at 760 px Listen\'s tabs scroll sideways in place');
  check(!errors.length, 'header: no page error', errors.slice(0, 2).join(' | '));
  await ctx.close();
  // phone: two rows
  for (const lang of ['en', 'it']) {
    ({ ctx, page, errors } = await open(browser, { width: 390, height: 844 }, {}, lang));
    h = await H();
    const sameRow = [h.listen, h.lab, h.menu, h.gear].every(b => Math.abs((b.y + b.b) / 2 - (h.listen.y + h.listen.b) / 2) <= 6);
    check(sameRow && h.gear.r <= 390 && h.logo.vis, `header (${lang}): on a phone the first row has the logo, Listen, Groove Lab, the menu and the gear`, JSON.stringify([h.logo, h.listen, h.lab, h.menu, h.gear]));
    check(h.nav.y >= h.listen.b - 2 && h.tabs.length === 5 && h.sx <= 390, `header (${lang}): the second row holds the five tabs, scrolling sideways`, `${h.tabs.join()} scroll ${h.scroll}`);
    if (shots) await page.screenshot({ path: path.join(shots, `header-390-${lang}.png`), clip: { x: 0, y: 0, width: 390, height: 140 } });
    await ctx.close();
  }
}

// the stage bar: the three forms, measured on its own width, never over the drawing
async function bar(browser) {
  const form = page => page.evaluate(() => document.getElementById('stagebar').dataset.form);
  const tips = page => page.evaluate(() => [...document.querySelectorAll('#stagebar .hud-row > *')].filter(x => !x.hidden && x.getBoundingClientRect().width).map(x => ({ id: x.id || x.className, name: x.getAttribute('aria-label') || x.title || '' })).filter(x => !x.name));
  let { ctx, page, errors } = await open(browser, { width: 1440, height: 900 });
  check(await form(page) === 'full', 'bar: L1 at 1440 px shows the controls with labels', await form(page));
  const over = await page.evaluate(() => { const b = document.getElementById('stagebar').getBoundingClientRect(), s = document.getElementById('stagein').getBoundingClientRect(); return { b: b.bottom, s: s.top, say: !!document.querySelector('#stagein #say') }; });
  check(over.b <= over.s + 1 && over.say, 'bar: above the drawing, the captions stay on the stage', JSON.stringify(over));
  if (shots) await (await page.$('#stagebar')).screenshot({ path: path.join(shots, 'stagebar-full.png') });
  // L2 with the column at 520 px (the stage about 520 px wide): icons
  await page.evaluate(() => { localStorage.setItem('coding-misk-layout', '"l2"'); });
  await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.ready === '1'); await sleep(600);
  const sw = await page.evaluate(() => Math.round(document.getElementById('stagewrap').getBoundingClientRect().width));
  check(await form(page) === 'ico', 'bar: a 520 px stage in L2 shows the controls as icons', `${await form(page)} at ${sw} px`);
  check(!(await tips(page)).length, 'bar: every icon has a tooltip or a name', JSON.stringify(await tips(page)));
  if (shots) await (await page.$('#stagebar')).screenshot({ path: path.join(shots, 'stagebar-icons.png') });
  // narrower: "Show controls"
  await page.focus('#code-resize'); for (let k = 0; k < 14; k++) await page.keyboard.press('ArrowRight'); await sleep(400);
  const sw2 = await page.evaluate(() => Math.round(document.getElementById('stagewrap').getBoundingClientRect().width));
  check(await form(page) === 'more' && await page.isVisible('#stagebar-more') && await page.isHidden('#looks'), 'bar: a stage too narrow for the icons shows "Show controls"', `${await form(page)} at ${sw2} px`);
  await page.click('#stagebar-more'); await sleep(200);
  check(await page.isVisible('#looks') && await page.isVisible('#fs') && await page.getAttribute('#stagebar-more', 'aria-expanded') === 'true', 'bar: "Show controls" opens every control under the bar');
  if (shots) await (await page.$('#stagebar')).screenshot({ path: path.join(shots, 'stagebar-more.png') });
  await page.keyboard.press('Escape'); await sleep(150);
  check(await page.isHidden('#looks'), 'bar: Escape closes them');
  await page.dblclick('#code-resize'); await sleep(400);
  check(await form(page) === 'ico', 'bar: back to icons when the column widens', await form(page));
  // a look with more controls (the Oscilloscope's button) refits the bar
  await page.selectOption('#looks', 'oscilloscope').catch(() => {}); await sleep(600);
  check(['ico', 'more'].includes(await form(page)) && !(await tips(page)).length, 'bar: a look that adds a control keeps one row with names', await form(page));
  await page.selectOption('#looks', 'palco').catch(() => {}); await sleep(300);
  check(!errors.length, 'bar: no page error', errors.slice(0, 2).join(' | '));
  await ctx.close();
  // phone: "Show controls" in the stacked form; Italian labels
  ({ ctx, page, errors } = await open(browser, { width: 390, height: 844 }, {}, 'it'));
  check(await form(page) === 'more' && /comandi/i.test(await page.innerText('#stagebar-more')), 'bar: a phone shows "Mostra i comandi"', `${await form(page)} ${await page.innerText('#stagebar-more')}`);
  await ctx.close();
}

// codemenu: the code column's buttons in a menu under 440 px of column (task 3.1), measured on the column's width
async function codemenu(browser) {
  const ITEMS = ['code-follow', 'code-full', 'hand-save', 'hand-from-wrap', 'share', 'copy', 'save-code'];
  const st = page => page.evaluate(ids => { const m = document.getElementById('code-menu'), c = document.getElementById('codecol'), a = c.querySelector(':scope > .actions');
    return { w: c.clientWidth, more: !document.getElementById('code-more').hidden && !!document.getElementById('code-more').getBoundingClientRect().width, open: !m.hidden, inMenu: ids.filter(id => m.contains(document.getElementById(id))),
      actions: !!(a && a.getBoundingClientRect().height), expanded: document.getElementById('code-more').getAttribute('aria-expanded') }; }, ITEMS);
  let { ctx, page, errors } = await open(browser, { width: 1440, height: 900 }, { 'coding-misk-layout': 'l2', 'coding-misk-layout-sizes': { l2: { sideW: 320 } } });
  let S = await st(page);
  check(S.w === 320 && S.more && S.inMenu.length === ITEMS.length && !S.actions && !S.open, 'codemenu: L2 with a 320 px column puts the code\'s buttons in a menu', JSON.stringify(S));
  check(await page.isVisible('#code-collapse') && await page.isVisible('#edhost'), 'codemenu: the collapse button and the code stay in view');
  await page.click('#code-more'); await sleep(200); S = await st(page);
  check(S.open && S.expanded === 'true' && await page.isVisible('#copy') && await page.isVisible('#share') && await page.isVisible('#code-full'), 'codemenu: "⋯" opens the menu with Open, Copy, full screen', JSON.stringify(S));
  const lab = await page.evaluate(() => getComputedStyle(document.getElementById('code-full'), '::after').content);
  check(/full screen/i.test(lab), 'codemenu: an icon button shows its name in the menu', lab);
  const inside = await page.evaluate(() => { const m = document.getElementById('code-menu').getBoundingClientRect(), c = document.getElementById('codecol').getBoundingClientRect(), b = document.getElementById('code-more').getBoundingClientRect(); return m.left >= c.left - 1 && m.right <= c.right + 1 && m.top >= b.bottom; });
  check(inside, 'codemenu: the menu opens under "⋯" inside the column');
  const f0 = await page.getAttribute('#code-follow', 'aria-pressed');
  await page.click('#code-follow'); await sleep(200);
  check(await page.getAttribute('#code-follow', 'aria-pressed') !== f0 && !(await st(page)).open, 'codemenu: Follow edits works from the menu and closes it');
  await page.click('#code-more'); await sleep(100); await page.click('#code-follow'); await sleep(100);
  await page.click('#code-more'); await sleep(100); await page.keyboard.press('Escape'); await sleep(100);
  check(!(await st(page)).open && await page.evaluate(() => document.activeElement && document.activeElement.id) === 'code-more', 'codemenu: Escape closes it and gives the focus back to "⋯"');
  await page.click('#code-more'); await sleep(100); await page.mouse.click(200, 600); await sleep(100);
  check(!(await st(page)).open, 'codemenu: a click outside closes it');
  // full screen from the menu: the wide form while in full screen, the menu again after
  await page.click('#code-more'); await sleep(100); await page.click('#code-full'); await sleep(400); S = await st(page);
  check(!S.more && !S.inMenu.length && S.actions, 'codemenu: the full-screen code shows its buttons in the head', JSON.stringify(S));
  await page.keyboard.press('Escape'); await sleep(400); S = await st(page);
  check(S.more && S.inMenu.length === ITEMS.length, 'codemenu: back from full screen, the menu again', JSON.stringify(S));
  // widening the column with the handle's keys: the buttons go back to their places
  await page.focus('#code-resize'); for (let k = 0; k < 10; k++) await page.keyboard.press('ArrowLeft'); await sleep(400); S = await st(page);
  const order = await page.evaluate(() => [...document.querySelectorAll('#codecol .code-tools > button')].map(b => b.id).join(','));
  check(S.w >= 440 && !S.more && !S.inMenu.length && S.actions && order === 'code-follow,code-full,code-more,code-collapse', 'codemenu: a wider column puts the buttons back in their places', `${S.w} px, ${order}`);
  // the hidden code shows only its button
  await page.click('#code-collapse'); await sleep(300);
  check(!(await page.isVisible('#code-more')), 'codemenu: no "⋯" while the code is hidden');
  await page.click('#code-collapse'); await sleep(300);
  check(!errors.length, 'codemenu: no page error', errors.slice(0, 2).join(' | '));
  if (shots) await page.screenshot({ path: path.join(shots, 'codemenu-l2-wide.png') });
  await ctx.close();
  // the same rule in L1 (the code at 320 px) and in Italian
  ({ ctx, page, errors } = await open(browser, { width: 1440, height: 900 }, { 'coding-misk-layout-sizes': { l1: { codeW: 320 } } }, 'it'));
  S = await st(page);
  check(S.more && S.inMenu.length === ITEMS.length, 'codemenu: L1 with the code at 320 px uses the menu too', JSON.stringify(S));
  check(/comandi del codice/i.test(await page.getAttribute('#code-more', 'aria-label')), 'codemenu: Italian name of "⋯"', await page.getAttribute('#code-more', 'aria-label'));
  await ctx.close();
  // the stacked form: the code at the page's width, no menu
  ({ ctx, page, errors } = await open(browser, { width: 390, height: 844 }, { 'coding-misk-layout': 'l2' }));
  S = await st(page);
  check(!S.more && S.actions, 'codemenu: the stacked form keeps the buttons in place', JSON.stringify(S));
  await ctx.close();
}


// ---------------------------------------------------------------------------------------------------------------------
// pin (task 5.2, D2): L1 pins the stage, L3 the band; pinned, it starts at about 220 px of drawing, keeps its handle and
// stays on top while the tab scrolls; what sticks in the tab (the Radio's strip) goes under it; L2 has no pin
const rectOf = (page, sel) => page.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom), vis: !!(r.width && r.height) }; }, sel);
const reloadReady = async page => { await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.ready === '1'); await sleep(600); };
async function pin(browser) {
  for (const l of ['l1', 'l3']) {
    const { ctx, page, errors } = await open(browser, { width: 1440, height: 900 }, { 'coding-misk-layout': l });
    const tag = `pin (${l})`;
    check(await page.isVisible('#stage-pin') && await page.getAttribute('#stage-pin', 'aria-pressed') === 'false' && /pin/i.test(await page.getAttribute('#stage-pin', 'aria-label')), `${tag}: the stage bar has a pin with its name`);
    const before = await rectOf(page, l === 'l1' ? '#stagein' : '#rig');
    await page.click('#stage-pin'); await sleep(400);
    const box = await rectOf(page, l === 'l1' ? '#stagein' : '#rig'), drawing = await rectOf(page, '#stagein');
    check(await page.getAttribute('#stage-pin', 'aria-pressed') === 'true' && 'pinned' in (await page.evaluate(() => ({ ...document.documentElement.dataset }))), `${tag}: pressed, the page is pinned`);
    check(Math.abs(drawing.h - 220) <= 4, `${tag}: the pinned stage draws at about 220 px`, `${drawing.h} (was ${before.h})`);
    // Compose scrolled to its end: the stage stays on top, under the header, and keeps drawing
    await page.click('[data-tab="componi"]'); await sleep(300);
    await page.evaluate(() => scrollTo(0, document.scrollingElement.scrollHeight)); await sleep(500);
    const hdr = await rectOf(page, 'header.bar'), now = await rectOf(page, '#stagein');
    const drawn = await page.evaluate(() => { const c = document.getElementById('stage'); return c.width > 0 && c.height > 0; });
    check(await page.evaluate(() => scrollY) > 300 && now.vis && Math.abs((l === 'l1' ? now.y - 45 : now.y - 45) - hdr.b) <= 30 && now.b <= 900 && drawn, `${tag}: scrolled to the end of Compose, the stage stays on top under the header and keeps drawing`, JSON.stringify({ y: await page.evaluate(() => scrollY), hdr: hdr.b, stage: now }));
    // the handle stays under it and sets the pinned size
    const hnd = await rectOf(page, '#stage-resize');
    check(hnd.vis && hnd.y >= now.b - 2 && hnd.y <= now.b + 60, `${tag}: its handle stays under it`, JSON.stringify({ hnd, stage: now.b }));
    await page.focus('#stage-resize'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await sleep(300);
    const after = await rectOf(page, '#stagein'), sz = await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-layout-sizes')));
    const key = l === 'l1' ? 'pinStageH' : 'pinBandH';
    check(Math.abs(after.h - drawing.h - 32) <= 2 && sz[l][key] > 0 && sz[l].pinned === true, `${tag}: two Down arrows make the pinned stage 32 px taller, stored apart`, `${drawing.h} → ${after.h}, ${JSON.stringify(sz[l])}`);
    // the Radio's strip sticks under the pinned stage
    await page.click('[data-tab="radio"]'); await sleep(500);
    await page.evaluate(() => scrollTo(0, 600)); await sleep(400);
    const strip = await rectOf(page, '#radio-strip'), bottom = await page.evaluate(() => Math.round(document.getElementById('stage-resize').getBoundingClientRect().bottom));
    check(strip && strip.vis && Math.abs(strip.y - bottom) <= 4, `${tag}: the Radio's strip sticks under the pinned stage and its handle`, JSON.stringify({ strip: strip && strip.y, bottom }));
    // a reload: pinned from the first paint at the stored size
    await reloadReady(page);
    const f = await page.evaluate(() => window.__first);
    check(f && f.pinned && f.pinH === `${sz[l][key]}px`, `${tag}: a reload pins before the first paint at the stored size`, JSON.stringify(f));
    if (shots) { await page.click('[data-tab="componi"]'); await page.evaluate(() => scrollTo(0, 900)); await sleep(400); await page.screenshot({ path: path.join(shots, `pin-${l}.png`) }); await page.evaluate(() => scrollTo(0, 0)); }
    // unpinned: back to the layout's own size, scrolling with the page
    await page.click('#stage-pin'); await sleep(400);
    const back = await rectOf(page, l === 'l1' ? '#stagein' : '#rig');
    check(Math.abs(back.h - before.h) <= 2 && !(await page.evaluate(() => 'pinned' in document.documentElement.dataset)), `${tag}: unpinned, the stage goes back to its own size`, `${back.h} vs ${before.h}`);
    check(!errors.length, `${tag}: no page error`, errors.slice(0, 2).join(' | '));
    await ctx.close();
  }
  const { ctx, page } = await open(browser, { width: 1440, height: 900 }, { 'coding-misk-layout': 'l2', 'coding-misk-layout-sizes': { l2: { pinned: true } } });
  check(!(await page.isVisible('#stage-pin')) && !(await page.evaluate(() => 'pinned' in document.documentElement.dataset)), 'pin: L2 has no pin');
  await ctx.close();
}

// hide (task 5.2, D2): the stage hides to a strip with the title, the time and the bar; the code to its button; stored
// per layout; the music goes on
async function hide(browser) {
  let { ctx, page, errors } = await open(browser, { width: 1440, height: 900 });
  await page.click('#play'); await sleep(2500);
  const main0 = await rectOf(page, '#main');
  await page.click('#stage-hide'); await sleep(500);
  const strip = await page.evaluate(() => ({ title: document.getElementById('ss-title').textContent, time: document.getElementById('ss-time').textContent, bar: document.getElementById('ss-bar').textContent }));
  const st = await rectOf(page, '#stagein'), bar = await rectOf(page, '#stagebar'), main1 = await rectOf(page, '#main');
  check(!st.vis && bar.vis && bar.h <= 56, 'hide: the stage hides to a thin strip', JSON.stringify({ st, bar: bar.h }));
  check(strip.title && /\d:\d\d/.test(strip.time) && /\d/.test(strip.bar), 'hide: the strip shows the title, the time and the bar', JSON.stringify(strip));
  check(main1.y < main0.y - 150, 'hide: the tab moves up', `${main0.y} → ${main1.y}`);
  check(await page.isVisible('#stage-show') && !(await page.isVisible('#stage-hide')) && await page.evaluate(() => document.activeElement && document.activeElement.id) === 'stage-show', 'hide: "Show the stage" takes the hide button\'s place and the focus');
  check(await page.isHidden('#stage-resize'), 'hide: the stage\'s height handle rests while it is hidden');
  const c0 = await page.evaluate(() => document.getElementById('ss-bar').textContent); await sleep(2500);
  check(await page.evaluate(() => document.getElementById('ss-bar').textContent) !== c0, 'hide: the song goes on (the strip\'s bar moves)', c0);
  if (shots) await page.screenshot({ path: path.join(shots, 'hide-l1.png') });
  // per layout: L2 shows its stage, back in L1 it is hidden again; a reload keeps it from the first paint
  const pick = async l => { await page.click('#open-menu'); await page.click(`#ui-menu [data-layout-pick="${l}"]`); await page.keyboard.press('Escape'); await sleep(400); };
  await pick('l2');
  check((await rectOf(page, '#stagein')).vis, 'hide: L2 keeps its own stage shown');
  await page.click('#stage-hide'); await sleep(400);
  const col = await rectOf(page, '#codecol'), rig = await rectOf(page, '#rig');
  check(!(await rectOf(page, '#stagein')).vis && col.y < rig.y + 70 && await page.isHidden('#split-resize-y'), 'hide: L2 with the stage hidden gives the column to the code', JSON.stringify({ col: col.y, rig: rig.y }));
  if (shots) await page.screenshot({ path: path.join(shots, 'hide-l2.png') });
  await page.click('#stage-show'); await sleep(300);
  await pick('l3');
  await page.click('#stage-hide'); await sleep(400);
  {
    const c = await rectOf(page, '#codecol'), b = await rectOf(page, '#stagebar');
    check(c.vis && c.y >= b.b - 2 && c.w > 1300, 'hide: L3 with the stage hidden puts the code under the strip at the band\'s width', JSON.stringify({ c, b: b.b }));
    await page.click('#code-collapse'); await sleep(400);
    const c2 = await rectOf(page, '#codecol'), b2 = await rectOf(page, '#stagebar'), m = await rectOf(page, '#main');
    check(Math.abs(c2.y - b2.y) <= 12 && c2.x > b2.x + b2.w - 10 && m.y < 260, 'hide: L3 with both hidden: the strip and the code\'s button in one row, the tab under them', JSON.stringify({ c2, b2, m: m.y }));
    if (shots) await page.screenshot({ path: path.join(shots, 'hide-l3-both.png') });
    await page.click('#code-collapse'); await sleep(200); await page.click('#stage-show'); await sleep(200);
  }
  await pick('l1');
  check(!(await rectOf(page, '#stagein')).vis, 'hide: back in L1 the stage is still hidden');
  await reloadReady(page);
  const f = await page.evaluate(() => window.__first);
  check(f && f.stageHidden && !(await rectOf(page, '#stagein')).vis, 'hide: a reload hides it before the first paint', JSON.stringify(f));
  await page.click('#stage-show'); await sleep(400);
  check((await rectOf(page, '#stagein')).vis && await page.evaluate(() => document.activeElement && document.activeElement.id) === 'stage-hide', '"Show the stage" brings it back and gives the focus to the hide button');
  check(!errors.length, 'hide: no page error', errors.slice(0, 2).join(' | '));
  await ctx.close();
  // Italian names
  ({ ctx, page, errors } = await open(browser, { width: 1440, height: 900 }, {}, 'it'));
  check(/nascondi il palco/i.test(await page.getAttribute('#stage-hide', 'aria-label')) && /fissa il palco/i.test(await page.getAttribute('#stage-pin', 'aria-label')), 'hide: Italian names of hide and pin', `${await page.getAttribute('#stage-hide', 'aria-label')}`);
  await ctx.close();
}

// columns (task 5.3, D1): content in columns by the tab's width, never by the layout's name; the D7 index in L3
async function columns(browser) {
  const radio = async page => {
    follow(page);
    await page.click('[data-tab="radio"]'); await sleep(300);
    await page.fill('#radio-seed', 'columns'); await page.click('#radio-start');
    for (let k = 0; k < 120; k++) { await sleep(250); if (await page.evaluate(() => !!document.querySelector('#radio-steer .steer-console'))) break; }
    await radioView(page, 'console'); await sleep(400);
  };
  const steer = page => page.evaluate(() => { const c = document.querySelector('#radio-steer .steer-console'), a = c && c.querySelector('.steer-group.arr'); return c ? { w: Math.round(c.getBoundingClientRect().width), cols: getComputedStyle(c).gridTemplateColumns.split(' ').length, arr: getComputedStyle(a).gridColumnStart, aw: Math.round(a.getBoundingClientRect().width) } : null; });
  const settings = async page => { await page.click('#open-settings'); await sleep(500); const ids = await page.evaluate(() => [...document.querySelectorAll('#tab-impostazioni .snav-item')].map(x => x.dataset.view)); await page.click(`#tab-impostazioni .snav-item[data-view="${ids.find(i => /stage/.test(i)) || ids[2]}"]`); await sleep(400);
    return page.evaluate(() => { const g = document.querySelector('#tab-impostazioni .set-sec:not([hidden]) .set-grid') || document.querySelector('#tab-impostazioni .set-grid'); const cs = getComputedStyle(g); return { display: cs.display, columns: cs.columnWidth, tab: Math.round(document.getElementById('tab-impostazioni').getBoundingClientRect().width) }; }); };
  for (const [l, w, h, wide] of [['l3', 1440, 900, true], ['l1', 1440, 900, false], ['l1', 2560, 1440, true]]) {
    const tag = `columns (${l} at ${w})`;
    const { ctx, page, errors } = await open(browser, { width: w, height: h }, { 'coding-misk-layout': l });
    await radio(page);
    const nav = await page.getAttribute('#radio-nav', 'data-form'), S = await steer(page);
    check(nav === (wide ? 'index' : 'tabs'), `${tag}: the Radio's navigation is ${wide ? 'the index (a tab of 1200 px or more, D7)' : 'tabs'}`, nav);
    check(S && (wide ? S.cols >= 4 && /span 3/.test(S.arr) && S.aw < S.w - 200 : S.aw >= S.w - 4), `${tag}: the console ${wide ? 'in four columns or more, the arrangement over three' : 'keeps the arrangement over its whole width'}`, JSON.stringify(S));
    if (shots) await page.screenshot({ path: path.join(shots, `columns-${l}-${w}-console.png`), fullPage: true });
    await page.click('#stop').catch(() => {});
    const G = await settings(page);
    check(wide ? G.display === 'block' && G.columns === '360px' : G.display === 'grid', `${tag}: Settings' cards ${wide ? 'flow in columns at their own heights' : 'stay in their grid'}`, JSON.stringify(G));
    if (shots && wide) await page.screenshot({ path: path.join(shots, `columns-${l}-${w}-settings.png`) });
    check(!errors.length, `${tag}: no page error`, errors.slice(0, 2).join(' | '));
    await ctx.close();
  }
}

// cap (task 5.4): with a render other than Normal the stage's backing store holds at most 2.6 megapixels (a lower pixel
// ratio, never below 1); Normal and a laptop's stage keep the full ratio
async function cap(browser) {
  const backing = page => page.evaluate(() => { const c = document.getElementById('stage'), r = c.getBoundingClientRect(); return { cw: c.width, ch: c.height, w: Math.round(r.width), h: Math.round(r.height), cap: globalThis.codingMiskVisuals && globalThis.codingMiskVisuals.cap }; });
  for (const [w, h, dsf, big] of [[2560, 1440, 2, true], [1440, 900, 2, false]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf });
    await ctx.addInitScript(() => { if (sessionStorage.getItem('cap')) return; sessionStorage.setItem('cap', 1); localStorage.clear(); localStorage.setItem('coding-misk-lang', '"en"'); localStorage.setItem('coding-misk-layout-sizes', JSON.stringify({ l1: { stageH: 99999 } })); });
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL); await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 20000 }); await sleep(800);
    const tag = `cap (${w}×${h} @${dsf})`;
    let B = await backing(page);
    check(B.cw === Math.round(B.w * dsf), `${tag}: Normal keeps the full pixel ratio`, JSON.stringify(B));
    await page.selectOption('#renders', 'led'); await sleep(600);
    B = await backing(page);
    if (big) check(B.cw * B.ch <= 2.6e6 * 1.01 && B.cw >= B.w && B.cap && B.cap.capped, `${tag}: LED on the largest stage holds at most 2.6 megapixels, at a ratio of 1 or more`, JSON.stringify(B));
    else check(B.cw === Math.round(B.w * dsf), `${tag}: LED on a laptop's largest stage keeps ratio 2`, JSON.stringify(B));
    await page.selectOption('#renders', 'normal'); await sleep(600);
    B = await backing(page);
    check(B.cw === Math.round(B.w * dsf), `${tag}: back to Normal, the full ratio again`, JSON.stringify(B));
    check(!errors.length, `${tag}: no page error`, errors.slice(0, 2).join(' | '));
    await ctx.close();
  }
}

// decode (task 6.1, D8, D14): with a file open, the strip shows the file, the tempo, "Play this" and "Open in Compose" and
// sticks under the header while the tab scrolls; the cards go into three columns in L3 at 1440 × 900 and the tracks,
// the options and the export show without scrolling the page; one column in L1 at 1440; three on a 2560 px L1; no
// sideways scroll at 390 px; "Another file" opens the library panel under the strip
async function decode(browser) {
  const wav = path.join(os.tmpdir(), 'coding-misk-layouts-pulse.wav');
  if (!fs.existsSync(wav)) execSync(`ffmpeg -v error -y -f lavfi -i "aevalsrc='0.8*sin(2*PI*60*t)*exp(-20*mod(t,0.5))+0.2*sin(2*PI*220*t)':s=44100:d=30" -c:a pcm_s16le "${wav}"`);
  const geo = page => page.evaluate(() => {
    const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), b: Math.round(b.bottom), vis: !!(b.width && b.height) }; };
    const body = document.querySelector('#tab-decode .dc-body');
    return { strip: r('#dc-strip'), name: (document.querySelector('#dc-strip .dc-fname') || {}).textContent || '', bpm: !!document.querySelector('#dc-strip #dc-bpm'), play: r('#dc-strip .play-here[data-ph="decode"]'), compose: r('#dc-strip #dc-compose'),
      tracks: r('#dc-tracks'), opts: r('#dc-options'), exp: r('#dc-export-card'), cols: body ? getComputedStyle(body).gridTemplateColumns.split(' ').length : 0, intro: !!document.querySelector('#tab-decode .dc-intro'),
      pbar: Math.round(document.querySelector('.pbar').getBoundingClientRect().top), hdr: Math.round(document.querySelector('header.bar').getBoundingClientRect().bottom), sx: document.scrollingElement.scrollWidth, iw: innerWidth };
  });
  for (const [l, w, h, cols] of [['l3', 1440, 900, 3], ['l1', 1440, 900, 1], ['l2', 1440, 900, 1], ['l1', 2560, 1440, 3], ['l1', 390, 844, 1]]) {
    const tag = `decode (${l} at ${w})`;
    const { ctx, page, errors } = await open(browser, { width: w, height: h }, { 'coding-misk-layout': l });
    await page.click('[data-tab="decode"]'); await sleep(400);
    await page.setInputFiles('#dc-file', wav);
    for (let k = 0; k < 80; k++) { await sleep(250); if (await page.evaluate(() => { const s = globalThis.codingMiskDecode.state(); return !!(s.title && !(s.status && s.status.kind === 'busy') && document.querySelector('#dc-bpm')); })) break; }
    await sleep(400);
    const G = await geo(page);
    check(G.strip && G.strip.vis && /pulse/.test(G.name) && G.bpm && G.play && G.play.vis && G.compose && G.compose.vis && !G.intro, `${tag}: the strip shows the file, the tempo, "Play this" and "Open in Compose", no intro`, JSON.stringify({ s: G.strip, n: G.name, bpm: G.bpm, intro: G.intro }));
    check(G.cols === cols, `${tag}: the cards in ${cols} column${cols > 1 ? 's' : ''}`, `${G.cols}`);
    check(G.sx <= G.iw, `${tag}: no sideways page scroll`, `${G.sx} > ${G.iw}`);
    if (l === 'l3' && w === 1440) check(Math.max(G.tracks.b, G.opts.b, G.exp.b) <= G.pbar && G.strip.y >= 0, `${tag}: the tracks, the options and the export show without scrolling the page`, `bottom ${Math.max(G.tracks.b, G.opts.b, G.exp.b)}, player bar at ${G.pbar}`);
    if (shots && w !== 2560) await page.screenshot({ path: path.join(shots, `decode-${l}-${w}.png`) });
    if (w > 640) {
      // the strip sticks under the header while the tab scrolls
      await page.evaluate(() => window.scrollTo(0, document.scrollingElement.scrollHeight)); await sleep(300);
      const S = await geo(page);
      const scrolled = await page.evaluate(() => scrollY);
      if (scrolled > G.strip.y - G.hdr + 10) check(Math.abs(S.strip.y - S.hdr) <= 2, `${tag}: the strip sticks under the header while the tab scrolls`, `strip ${S.strip.y}, header ${S.hdr}`);
      await page.evaluate(() => window.scrollTo(0, 0)); await sleep(200);
      if (w === 1440 && l === 'l1') {
        await page.click('#dc-another'); await sleep(500);
        const P = await page.evaluate(() => { const p = document.querySelector('#dcl'), s = document.querySelector('#dc-strip'); if (!p) return null; const a = p.getBoundingClientRect(), b = s.getBoundingClientRect(); return { top: Math.round(a.top), strip: Math.round(b.bottom), h: Math.round(a.height) }; });
        check(P && P.h > 40 && P.top >= P.strip - 14, `${tag}: "Another file" opens the library panel under the strip`, JSON.stringify(P));
        if (shots) await page.screenshot({ path: path.join(shots, `decode-${l}-${w}-another.png`) });
      }
    }
    check(!errors.length, `${tag}: no page error`, errors.slice(0, 2).join(' | '));
    await ctx.close();
  }
}

// compose (group 7, D13): the strip in every view; Arrangement first with the timeline and one open track in the tab's
// first screen; Growth, Voices and Song hold their parts; Save from the strip in another view; New song opens the Song
// view; the Guide's "Show me" opens the view of its part; the view remembered after a reload; "Every track" on two
// columns from a 1200 px tab; each layout and the phone without sideways scroll
async function compose(browser) {
  const vis = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return !!(r.width && r.height) && !e.closest('[hidden]'); }, sel);
  const view = page => page.evaluate(() => globalThis.codingMiskComposeViews && globalThis.codingMiskComposeViews.view);
  for (const [l, w, h] of [['l1', 1440, 900], ['l2', 1440, 900], ['l3', 1440, 900], ['l1', 390, 844]]) {
    const tag = `compose (${l} at ${w})`;
    const { ctx, page, errors } = await open(browser, { width: w, height: h }, { 'coding-misk-layout': l });
    await page.click('[data-tab="componi"]'); await sleep(600);
    const S = await page.evaluate(() => { const ids = ['#track-pick', '#track-title', '#tr-save', '#sc-here', '#tr-new']; const st = document.querySelector('#cp-strip'); return { all: ids.every(i => st.contains(document.querySelector(i))), views: [...document.querySelectorAll('#cp-nav .snav-item')].map(b => b.dataset.view), form: document.querySelector('#cp-nav').dataset.form, sx: document.scrollingElement.scrollWidth, iw: innerWidth }; });
    check(S.all && S.views.join() === 'arrangement,growth,voices,song', `${tag}: the strip holds the song picker, the title, Save, New song and "Play this"; four views in order`, JSON.stringify(S));
    check(await view(page) === 'arrangement' && await vis(page, '#arr-grid') && await vis(page, '#track-panel') && !(await vis(page, '#live-style')) && !(await vis(page, '#live-narrator')), `${tag}: Arrangement first, the timeline and the track panel, no growth or voice control`);
    check(S.sx <= S.iw, `${tag}: no sideways page scroll`, `${S.sx} > ${S.iw}`);
    check(S.form === (w <= 640 ? 'tabs' : l === 'l3' ? 'index' : 'tabs'), `${tag}: the navigation is ${w <= 640 || l !== 'l3' ? 'tabs' : 'the index (a 1408 px tab)'}`, S.form);
    if (l === 'l1' && w === 1440) {
      // the first screen of the tab: the strip at the top, the timeline and the open track's head in view
      await page.evaluate(() => { const s = document.querySelector('#cp-strip'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - document.querySelector('header.bar').offsetHeight); }); await sleep(300);
      const F = await page.evaluate(() => { const g = document.querySelector('#arr-grid').getBoundingClientRect(), tp = document.querySelector('#track-panel').getBoundingClientRect(), pb = document.querySelector('.pbar').getBoundingClientRect().top; return { grid: Math.round(g.top), tp: Math.round(tp.top), pb: Math.round(pb), hosts: document.querySelectorAll('#track-panel .tp-host').length }; });
      check(F.grid < F.pb && F.tp + 60 < F.pb, `${tag}: the timeline and one open track in the tab's first screen`, JSON.stringify(F));
      check(F.hosts === 1 && await page.getAttribute('#track-panel [data-view="one"]', 'aria-pressed') === 'true', `${tag}: one track open (the selected track) on the first visit`, `${F.hosts}`);
      if (shots) await page.screenshot({ path: path.join(shots, 'compose-l1-arrangement.png') });
      // Growth: the options, not the timeline; Save in the strip saves a change made there
      await page.click('#cp-nav .snav-item[data-view="growth"]'); await sleep(300);
      check(await vis(page, '#live-style-wrap') && await vis(page, '#live-toggle') && !(await vis(page, '#arr-grid')), `${tag}: Growth shows the growth options and the Live build switch, not the timeline`);
      // (a growth option is a configuration trial, not an unsaved change: the title marks the song changed)
      const before = await page.$eval('#live-comments', e => e.value);
      await page.selectOption('#live-comments', before === 'none' ? 'all' : 'none'); await page.fill('#track-title', 'Layout check'); await sleep(300);
      const dirty = await page.textContent('#dirty');
      await page.click('#tr-save'); await sleep(500);
      check(!!dirty && !(await page.textContent('#dirty')) && await view(page) === 'growth', `${tag}: a change in Growth saved from the strip, the view kept`, `dirty "${dirty}"`);
      if (shots) await page.screenshot({ path: path.join(shots, 'compose-l1-growth.png') });
      await page.click('#cp-nav .snav-item[data-view="voices"]'); await sleep(300);
      check(await vis(page, '#live-voices') && await vis(page, '#live-narrator') && !(await vis(page, '#live-style')), `${tag}: Voices holds the voice blocks and the narrator`);
      await page.click('#cp-nav .snav-item[data-view="song"]'); await sleep(300);
      check(await vis(page, '#tr-saveas') && await vis(page, '#tr-radio') && await vis(page, '#tr-del') && await vis(page, '#cfg-reset') && await vis(page, '#tr-export'), `${tag}: Song holds Save as, Export, Continue in radio, Delete and the original configuration`);
      // New song from Arrangement: the Song view with the panel open
      await page.click('#cp-nav .snav-item[data-view="arrangement"]'); await sleep(300);
      await page.click('#tr-new'); await sleep(400);
      check(await view(page) === 'song' && await vis(page, '#new-song'), `${tag}: New song in the strip opens the Song view with the panel`);
      await page.click('#tr-new'); await sleep(200);
      // the view remembered after a reload
      await page.click('#cp-nav .snav-item[data-view="voices"]'); await sleep(200);
      await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 20000 }); await sleep(600);
      await page.click('[data-tab="componi"]'); await sleep(400);
      check(await view(page) === 'voices', `${tag}: the last view remembered after a reload`, await view(page));
      // the Guide's "Show me" on the growth shapes: Compose on Growth
      await page.click('[data-tab="componi"]');
      await page.evaluate(() => { const b = document.querySelector('.mode-btn[data-mode="lab"]'); if (b) b.click(); }); await sleep(300);
      await page.click('[data-tab="guida"]').catch(() => {}); await sleep(1500);
      const g = await page.$('[data-g-show="growth-shapes"]');
      if (g) { await g.click(); await sleep(800); check(await view(page) === 'growth' && !(await page.evaluate(() => document.getElementById('tab-componi').hidden)), `${tag}: "Show me" on the growth shapes opens Compose on Growth`, await view(page)); }
      else check(false, `${tag}: the Guide's growth shapes card has "Show me"`);
    }
    if (l === 'l3') {
      await page.click('#track-panel [data-view="full"]'); await sleep(500);
      const C = await page.evaluate(() => { const hs = [...document.querySelectorAll('#track-panel .tp-host')].map(x => Math.round(x.getBoundingClientRect().left)); return { n: hs.length, cols: new Set(hs).size }; });
      check(C.n < 2 || C.cols === 2, `${tag}: every track of the section on two columns`, JSON.stringify(C));
      if (shots) await page.screenshot({ path: path.join(shots, 'compose-l3-every-track.png') });
      await page.click('#track-panel [data-view="one"]'); await sleep(300);
    }
    if (shots && !(l === 'l1' && w === 1440) && l !== 'l3') await page.screenshot({ path: path.join(shots, `compose-${l}-${w}.png`) });
    check(!errors.length, `${tag}: no page error`, errors.slice(0, 2).join(' | '));
    await ctx.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  console.log(`load average ${load().join(' ')}`);
  try {
    if (want('data')) await data();
    if (want('layouts')) await layouts(browser);
    if (want('handles')) await handles(browser);
    if (want('header')) await header(browser);
    if (want('bar')) await bar(browser);
    if (want('codemenu')) await codemenu(browser);
    if (want('pin')) await pin(browser);
    if (want('hide')) await hide(browser);
    if (want('columns')) await columns(browser);
    if (want('cap')) await cap(browser);
    if (want('decode')) await decode(browser);
    if (want('compose')) await compose(browser);
    if (want('radio-perf')) await radioPerf(browser);
  } catch (e) { check(false, 'the run finished', e.stack || e.message); }
  await browser.close();
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(out, null, 2));
  console.log(failed ? `\n${failed} failed` : '\nall ok');
  process.exit(failed ? 1 : 0);
})();
