// Browser checks for the layouts (layouts-and-navigation, #96).
// Usage: PLAYWRIGHT_CORE=... [PORT=5173] node tools/check-layouts.cjs [shots-dir] [--only part,part] [--write] [--json out]
// Parts: data (src/layout/sizes.js, no browser), radio-perf (the on-air card's redraws and long tasks, tests/snapshots/radio-perf.json; --write records it),
// layouts (each layout and the stacked form at 1440, 1280, 1024, 900 and 390 px), handles (drag, keys, limits, double
// click, sizes per layout, reload without a jump), header (one row, Groove Lab, narrow and phone), bar (stage bar forms),
// codemenu (the code column's buttons in a menu when the column is narrow, task 3.1).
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
    document.addEventListener('DOMContentLoaded', () => { const d = document.documentElement; window.__first = { layout: d.dataset.layout, codeW: d.style.getPropertyValue('--code-w'), bandH: d.style.getPropertyValue('--band-h'), splitH: d.style.getPropertyValue('--split-h'), splitW: d.style.getPropertyValue('--split-w'), stageH: d.style.getPropertyValue('--stage-h'), codeHidden: 'codeHidden' in d.dataset }; }, { once: true });
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
    if (sessionStorage.getItem('cl-init')) return;
    sessionStorage.setItem('cl-init', '1');
    localStorage.clear();
    localStorage.setItem('coding-misk-lang', lang);
    for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, JSON.stringify(v));
  }, [ls, lang]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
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
    if (want('radio-perf')) await radioPerf(browser);
  } catch (e) { check(false, 'the run finished', e.stack || e.message); }
  await browser.close();
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(out, null, 2));
  console.log(failed ? `\n${failed} failed` : '\nall ok');
  process.exit(failed ? 1 : 0);
})();
