// Browser checks for the code widgets (code-widgets, #79): off by default; on, the calls in the code and their widgets
// below the lines, scope with its line's instrument, Classic moving at a section boundary without a step, widgets kept
// while the Live coder types, muted lines dimmed, any parameter accepted, the Settings card, frame time; a widget whose kind
// changes on a playing line redraws at once, and settings saved before the app widgets get them once (#79); the one-row
// pianoroll in the editor, on Monitor and in the fast video (pianoroll-one-row, CW_ONLY=onerow, ONE_SHOTS=<dir> pictures).
// Usage: PLAYWRIGHT_CORE=... PORT=5173 node tools/check-code-widgets.cjs [shots-dir]   (dev server on PORT, default 5173)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { follow } = require('./radio-view.cjs'); // Compose's views (layouts-and-navigation D13)
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.argv[2] || null;
const URL = `http://localhost:${process.env.PORT || 5173}/`;
let failed = 0;
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
const CALL = /\._(scope|pianoroll|punchcard|spectrum|spiral|pitchwheel|hitgrid|tonecloud)\(/g;

async function open(browser, { widgets = null, lang = 'it', ui = 'neon', width = 1440, height = 1000, look = null } = {}) {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  follow(page);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(([w, l, u, k]) => {
    if (sessionStorage.getItem('cw-init')) return;
    sessionStorage.setItem('cw-init', '1');
    localStorage.setItem('coding-misk-lang', l); localStorage.setItem('coding-misk-ui', JSON.stringify(u));
    if (k) localStorage.setItem('coding-misk-look', JSON.stringify(k));
    if (w) localStorage.setItem('coding-misk-code-widgets', JSON.stringify(w)); else localStorage.removeItem('coding-misk-code-widgets');
  }, [widgets, lang, ui, look]);
  await page.goto(URL); await page.waitForFunction(() => document.querySelector('strudel-editor') && document.querySelector('strudel-editor').editor, null, { timeout: 30000 }); await sleep(3500);
  return { page, errors };
}
const st = page => page.evaluate(() => {
  const e = document.querySelector('strudel-editor').editor;
  return { code: e.code, active: e.repl.state.activeCode || '', err: String(e.repl.state.evalError || ''), started: e.repl.scheduler.started, cyc: e.repl.scheduler.now(),
    canvases: [...document.querySelectorAll('#edhost [id*="_widget_"]')].map(c => ({ id: c.id, muted: c.classList.contains('cw-muted') })) };
});
const untilBar = async (page, b) => { for (let k = 0; k < 400 && (await st(page)).cyc < b; k++) await sleep(100); };
const calls = code => (code.match(CALL) || []).length;

// 6. #79: a line whose widget changes kind while playing redraws at once (no pause): the line typed first, evaluated a
// moment later, as the Live coder does; the slot below each line holds its own kind's canvas and the pixels move.
// CW_ONLY=churn runs only this; CW_SHOT_TAG names the pictures (churn-<tag>-<step>.png in the shots dir)
async function churn(browser) {
  const { page, errors } = await open(browser, { widgets: { on: true, max: 1 } });
  await page.locator('#track-pick').selectOption('luci-rosse'); await sleep(800);
  await page.click('#play'); await sleep(3500);
  // the widgets below the lines: the kind of the line's call, the canvas's kind, a hash of its pixels
  const dom = () => page.evaluate(() => {
    const view = document.querySelector('strudel-editor').editor.editor;
    return [...document.querySelectorAll('#edhost .cm-content > :not(.cm-line)')].filter(x => x.tagName === 'CANVAS' || x.querySelector('canvas')).map(x => {
      const c = x.tagName === 'CANVAS' ? x : x.querySelector('canvas');
      let line = ''; try { line = view.state.doc.lineAt(view.posAtDOM(x)).text; } catch (e) { line = ''; }
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 53) h = (h * 31 + d[i]) | 0;
      return { line: (line.match(/\._(\w+)\(\)\s*$/) || [])[1] || 'none', canvas: (c.id.match(/_widget__(\w+)_\d+$/) || [])[1] || c.id, h };
    });
  });
  // the calls of the first two section-1 lines set, the code typed now and evaluated after a pause, as the growth does
  const set = (kinds, wait) => page.evaluate(async ([kinds, wait]) => {
    const e = document.querySelector('strudel-editor').editor, view = e.editor, cur = view.state.doc.toString(), L = cur.split('\n');
    let n = 0;
    for (let i = 0; i < L.length; i++) {
      if (!/^\$:/.test(L[i]) || !/mask\(section1\)/.test(L[i])) continue;
      L[i] = L[i].replace(/\._\w+\(\)\s*$/, '');
      if (n < kinds.length && kinds[n]) L[i] += `._${kinds[n]}()`;
      n++;
    }
    const txt = L.join('\n'), m = Math.min(cur.length, txt.length);
    let a = 0; while (a < m && cur.charCodeAt(a) === txt.charCodeAt(a)) a++;
    let b = 0; while (b < m - a && cur.charCodeAt(cur.length - 1 - b) === txt.charCodeAt(txt.length - 1 - b)) b++;
    view.dispatch({ changes: { from: a, to: cur.length - b, insert: txt.slice(a, txt.length - b) } });
    await new Promise(r => setTimeout(r, wait));
    await e.evaluate();
    return n;
  }, [kinds, wait]);
  const steps = [['pianoroll', 'pianoroll'], ['scope', 'pianoroll'], ['scope', 'spectrum'], ['hitgrid', 'spectrum']];
  const shot = async name => { if (!SHOTS) return; await page.evaluate(() => { const c = document.querySelector('#edhost [id*="_widget_"]'), sc = c && c.closest('.cm-scroller'); if (c) c.scrollIntoView({ block: 'center' }); if (sc) sc.scrollLeft = 0; }); await sleep(300); await page.locator('#edhost').screenshot({ path: `${SHOTS}/churn-${process.env.CW_SHOT_TAG || 'after'}-${name}.png` }); };
  // (with the lit notes of Strudel's editor on, the playing lines are redrawn every frame; off, nothing redraws a line
  // whose widget changes: both are tried; each step from bar 1, so the section-1 lines play)
  for (const lit of [true, false]) {
  await page.evaluate(on => document.querySelector('strudel-editor').editor.changeSetting('isPatternHighlightingEnabled', on), lit);
  for (const [k, kinds] of steps.entries()) {
    await page.evaluate(() => globalThis.codingMiskCaptions.seek(0)); await sleep(1500);
    const n = await set(kinds, 900);
    await sleep(1500);
    // (moving: the pixels change between frames, within a second and a half: a scope is flat between two hits)
    const a = await dom(), seen = a.map(x => new Set([x.h]));
    for (let t = 0; t < 5; t++) { await sleep(300); (await dom()).forEach((x, i) => seen[i] && seen[i].add(x.h)); }
    const w = a.map((x, i) => ({ ...x, moving: seen[i].size > 1 })), mine = w.filter(x => kinds.includes(x.line));
    const ok = n >= 2 && mine.length >= kinds.length && w.every(x => x.line === x.canvas) && mine.every(x => x.moving);
    check(ok, `type change while playing, lit notes ${lit ? 'on' : 'off'}, step ${k + 1} (${kinds.join(', ')}): each line shows its own kind and keeps drawing`, JSON.stringify(w.map(x => `${x.line}/${x.canvas}${x.moving ? '' : ' still'}`)));
    await shot(`${lit ? 'lit' : 'unlit'}-${k + 1}-${kinds.join('-')}`);
  }
  }
  // the widgets of the same code given again with their places swapped, no edit (CodeMirror redraws nothing there): each
  // place shows the canvas of the id it holds now (Strudel's own editor kept the old ones, #79)
  const swap = await page.evaluate(async () => {
    const e = document.querySelector('strudel-editor').editor, view = e.editor, W = (e.widgets || []).filter(w => w.type !== 'slider').sort((a, b) => a.to - b.to);
    if (W.length < 2) return { n: W.length };
    const id = w => `${w.id || ''}_widget_${w.type}_${w.index}`, next = W.map((w, i) => ({ ...W[(i + 1) % W.length], to: w.to }));
    const lineOf = el => { try { return view.state.doc.lineAt(view.posAtDOM(el)).number; } catch (err) { return -1; } };
    globalThis.updateWidgets(view, next.map(w => ({ ...w })));
    await new Promise(r => setTimeout(r, 300));
    // (CodeMirror draws only the lines in view)
    const shown = next.filter(w => w.to >= view.viewport.from && w.to <= view.viewport.to).map(w => { const at = view.state.doc.lineAt(w.to).number, el = [...view.contentDOM.querySelectorAll('canvas')].find(c => lineOf(c) === at); return { want: id(w), got: el ? el.id : null }; });
    globalThis.miskSwapBack = () => globalThis.updateWidgets(view, W.map(w => ({ ...w })));
    return { n: W.length, shown };
  });
  await shot('swapped');
  await page.evaluate(() => globalThis.miskSwapBack && globalThis.miskSwapBack());
  check(swap.n >= 2 && swap.shown.length >= 2 && swap.shown.every(x => x.got === x.want), 'a widget id changed with no edit: each line shows the canvas of its new id', JSON.stringify(swap));
  check(!errors.length, 'no page errors (type change)', errors.join('; '));
  await page.close();
}
// 7. #79: code widgets settings saved before the app widgets existed (no mark) get the hit grid and the tone cloud once:
// Settings shows them on the instruments and the code gets them; the stage's own copy too. CW_ONLY=migration
async function migration(browser) {
  const old = { on: true, max: 8, share: 25, instruments: { drums: { on: true, primary: 'scope', secondary: ['pianoroll', 'spectrum'] }, hats: { on: true, primary: 'pianoroll', secondary: ['scope', 'spectrum'] }, bass: { on: true, primary: 'scope', secondary: ['pianoroll', 'spectrum'] }, lead: { on: true, primary: 'pianoroll', secondary: ['scope', 'spectrum'] }, arp: { on: true, primary: 'pianoroll', secondary: ['scope', 'spectrum'] }, pad: { on: true, primary: 'scope', secondary: ['pianoroll'] }, fx: { on: false, primary: 'scope', secondary: ['spectrum'] }, voice: { on: true, primary: 'scope', secondary: ['spectrum'] } } };
  const { page, errors } = await open(browser, { widgets: old });
  await page.evaluate(o => localStorage.setItem('coding-misk-stage-widgets', JSON.stringify({ mapping: 'own', instruments: o.instruments })), old);
  await page.reload(); await page.waitForFunction(() => document.querySelector('strudel-editor') && document.querySelector('strudel-editor').editor, null, { timeout: 30000 }); await sleep(2500);
  const stored = await page.evaluate(() => ({ cw: JSON.parse(localStorage.getItem('coding-misk-code-widgets')), sw: JSON.parse(localStorage.getItem('coding-misk-stage-widgets')) }));
  check(stored.cw.appKinds === 1 && stored.cw.instruments.drums.primary === 'hitgrid' && stored.cw.max === 8 && stored.sw.appKinds === 1 && stored.sw.instruments.pad.primary === 'tonecloud', 'old settings: migrated once and saved with the mark (code widgets and the stage\'s own copy)', JSON.stringify({ cw: stored.cw.instruments.drums, sw: stored.sw.instruments.pad }));
  await page.click('#open-settings'); await sleep(800); await page.click('[data-set-nav="code"]'); await sleep(200);
  const card = await page.evaluate(() => {
    const prim = k => (document.querySelector(`#set-widgets [data-cw-prim="${k}"]`) || {}).value;
    const sec = k => [...document.querySelectorAll(`#set-widgets [data-cw-sec2="${k}"][aria-pressed="true"]`)].map(b => b.dataset.w);
    return { drums: prim('drums'), pad: prim('pad'), voice: prim('voice'), bass: sec('bass'), lead: sec('lead'), arp: sec('arp'), voiceSec: sec('voice'), fx: sec('fx'), drumsSec: sec('drums') };
  });
  check(card.drums === 'hitgrid' && card.pad === 'tonecloud' && card.voice === 'scope' && ['bass', 'lead', 'arp'].every(k => card[k].includes('tonecloud')) && card.voiceSec[card.voiceSec.length - 1] === 'tonecloud' && !card.fx.includes('tonecloud') && card.drumsSec[0] === 'scope', 'Settings shows the hit grid and the tone cloud on the instruments', JSON.stringify(card));
  if (SHOTS) { await page.evaluate(() => { const d = document.querySelector('#set-widgets [data-cw-sec="instruments"]'); if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); } }); await sleep(400); await page.locator('#set-widgets').screenshot({ path: `${SHOTS}/churn-migrated-settings.png` }); }
  await page.click('#open-settings'); await sleep(800);
  await page.locator('#track-pick').selectOption('luci-rosse'); await sleep(800);
  await page.click('#play'); await sleep(3500);
  await untilBar(page, 9.2);
  const s = await st(page);
  check(/\._hitgrid\(\)/.test(s.code) && /\._tonecloud\(\)/.test(s.code) && !s.err, 'the code gets the hit grid and the tone cloud', `${(s.code.match(CALL) || []).join(' ')}`);
  check(!errors.length, 'no page errors (migration)', errors.join('; '));
  await page.close();
}

// 7. pianoroll-one-row: typed lines in Compose (L1 thin at half height, L2 the section's varying look, L3 two rows as
// before), the settings changed while playing, Italian labels; a Classic song with only the hats' pianoroll: one look
// and one height per section, Random as rollLooks, Monitor's hats panel the same look, a fast video's widget the same
// look and height as the editor at each section. ONE_SHOTS=<dir>: pictures of every look in light and dark (editor,
// Monitor, a fast video frame). CW_ONLY=onerow runs only this
const ONE = '$: s("[~ hh]*4").gain(0.1)._pianoroll()\n$: s("hh*8").gain("0.5 0.15 0.3 0.15")._pianoroll()\n$: s("hh*8, [~ oh]*2")._pianoroll()';
const HATS_ONLY = { on: true, max: 4, appKinds: 1, v: 2, instruments: Object.fromEntries(['bass', 'lead', 'drums', 'arp', 'hats', 'pad', 'fx', 'voice'].map(k => [k, { on: k === 'hats', primary: 'pianoroll', secondary: [] }])) };
async function oneRow(browser) {
  const W = await import(require('path').resolve(__dirname, '../src/live/widgets.js'));
  const D = W.widgetSettings(null), oneRows = page => page.evaluate(() => Object.fromEntries([...(globalThis.codingMiskOneRow || new Map())].map(([k, v]) => [k.replace(/^.*_widget__/, ''), v])));
  const typed = async (page, code = ONE) => page.evaluate(async code => {
    const e = document.querySelector('strudel-editor').editor;
    globalThis.codingMiskOneRow = new Map();
    e.setCode(`setcpm(30)\n${code}`); await e.evaluate(); await new Promise(r => setTimeout(r, 2500));
    return { err: String(e.repl.state.evalError || ''), heights: Object.fromEntries([...document.querySelectorAll('#edhost canvas[id*="_widget_"]')].map(c => [c.id.replace(/^.*_widget__/, ''), parseFloat(c.style.height)])) };
  }, code);
  // typed lines
  {
    const { page, errors } = await open(browser, { widgets: { on: true } });
    const r = await typed(page), o = await oneRows(page), L2 = o.pianoroll_1;
    check(!r.err && r.heights.pianoroll_0 === 18 && r.heights.pianoroll_1 === 36 && r.heights.pianoroll_2 === 36, 'one-row: L1 at half the row height (18 px), L2 and L3 at 36 px, no evalError', `${r.err} ${JSON.stringify(r.heights)}`);
    check(o.pianoroll_0 && o.pianoroll_0.look === 'thin' && L2 && W.ROLL_LOOKS.includes(L2.look) && L2.look === W.rollLooks(D, L2.section + 1, L2.seed)[L2.section] && !o.pianoroll_2, 'one-row: L1 Thin, L2 the section\'s Random look (with "Widget notes: Always full"), L3 drawn by Strudel as before', JSON.stringify(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.look]))));
    // the settings changed while it plays: the looks change at once, no reload
    await page.click('#open-settings'); await sleep(600); await page.click('[data-set-nav="code"]'); await sleep(200);
    const gen = page.locator('#set-widgets [data-cw-sec="general"]');
    if (!(await gen.evaluate(e => e.open))) await gen.locator('> summary').click();
    const labels = await page.locator('#set-widgets').textContent();
    check(/Pianoroll a una riga, volume uguale/.test(labels) && /Pianoroll a una riga, volume che varia/.test(labels) && /Sottile/.test(labels) && /Trasparenza/.test(labels) && /A caso/.test(labels), 'one-row settings: both rows in Italian, with their choices');
    await page.locator('#set-widgets [data-cw-roll-varied="height"]').click(); await page.locator('#set-widgets [data-cw-roll-equal="full"]').click(); await sleep(800);
    const o2 = await oneRows(page), S = await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-code-widgets')));
    check(S.rollVaried === 'height' && S.rollEqual === 'full' && o2.pianoroll_1.look === 'height' && o2.pianoroll_0.look === 'full', 'one-row settings: saved, and the editor follows them while playing', `${S.rollVaried} ${S.rollEqual} ${o2.pianoroll_1.look} ${o2.pianoroll_0.look}`);
    check(!errors.length, 'no page errors (one-row typed lines)', errors.join('; '));
    await page.close();
  }
  // a Classic song: per section, editor and Monitor
  const song = 'luci-rosse', bars = [1, 5, 9, 13, 25, 31, 41, 45, 55, 57], editor = {};
  {
    const { page, errors } = await open(browser, { widgets: HATS_ONLY, look: 'monitor' });
    await page.locator('#track-pick').selectOption(song); await sleep(1500);
    // (the Live build on: the code changes at each section, so the fast video's segments carry each section's line)
    if ((await page.getAttribute('#live-toggle', 'aria-pressed')) !== 'true') { await page.click('#live-toggle'); await sleep(1500); }
    // (a song brings its own look: Monitor is chosen after it)
    await page.locator('#looks').selectOption('monitor'); await sleep(300);
    await page.click('#play'); await sleep(3000);
    for (const b of bars) {
      await page.evaluate(b => globalThis.codingMiskCaptions.seek(b - 1), b); await sleep(2600);
      const o = (await oneRows(page)).pianoroll_0, st = await page.evaluate(() => (globalThis.codingMiskStageRoll || {}).hats || null);
      editor[b] = o ? { look: o.look, height: o.height, section: o.section, span: o.span.join('-'), stage: st && st.look, stageRows: st && st.rows } : null;
    }
    const secs = {};
    for (const b of bars) if (editor[b]) (secs[editor[b].section] ||= []).push(editor[b]);
    const stable = Object.values(secs).every(l => l.every(x => x.look === l[0].look && x.height === l[0].height && x.span === l[0].span));
    check(bars.every(b => editor[b]) && stable, 'one-row song: one look and one height per section in the editor', JSON.stringify(editor));
    const varied = Object.entries(secs).filter(([, l]) => !['thin', 'full'].includes(l[0].look));
    check(varied.length > 0 && varied.every(([k, l]) => l[0].look === W.rollLooks(D, +k + 1, song)[+k]), 'one-row song: a varying section takes its look from rollLooks and the song\'s seed', varied.map(([k, l]) => `${k}:${l[0].look}`).join(' '));
    // (the stage draws one panel per instrument: a section with two hats lines of different sounds keeps the roll of before)
    check(bars.every(b => !editor[b] || editor[b].stage === editor[b].look || editor[b].stageRows > 1) && bars.filter(b => editor[b] && editor[b].stage === editor[b].look).length >= 4, 'one-row song: Monitor\'s hats panel shows the editor\'s look in each section (two rows: as before)', bars.map(b => `${b}:${editor[b] && editor[b].stage}/${editor[b] && editor[b].stageRows}`).join(' '));
    check(!errors.length, 'no page errors (one-row song)', errors.join('; '));
    await page.close();
  }
  // the fast video of the same song: the widget's look and height at each section as in the editor
  {
    const { page, errors } = await open(browser, { widgets: HATS_ONLY });
    await page.locator('#track-pick').selectOption(song); await sleep(1500);
    if ((await page.getAttribute('#live-toggle', 'aria-pressed')) !== 'true') { await page.click('#live-toggle'); await sleep(1500); }
    const downloads = []; page.on('download', d => downloads.push(d));
    await page.evaluate(() => {
      localStorage.setItem('coding-misk-export-speed', JSON.stringify('fast')); localStorage.setItem('coding-misk-out-kind', JSON.stringify('video'));
      localStorage.setItem('coding-misk-video', JSON.stringify({ layout: 'code-widgets', quality: '720p30', card: 'never', soulPanel: false, visual: 'fixed:monitor', soul: 'off', realScope: 'auto' }));
      globalThis.codingMiskFastRolls = {};
    });
    await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="brani"]'); await sleep(600);
    const t0 = Date.now();
    await page.click(`#songs [data-song-id="${song}"] [data-act="export"]`); await sleep(1500);
    while (Date.now() - t0 < 600000 && await page.evaluate(() => globalThis.codingMiskExport.job)) await sleep(400);
    await sleep(1500);
    const fast = await page.evaluate(() => globalThis.codingMiskFastRolls || {}), stage = await page.evaluate(() => (globalThis.codingMiskStageRoll || {}).hats || null);
    // (the bars where the video's code shows the widget too: its typing between two steps may differ from the editor's)
    const both = bars.filter(b => editor[b] && fast[b]), diff = both.filter(b => fast[b].look !== editor[b].look || fast[b].height !== editor[b].height);
    check(both.length >= bars.length / 2 && both.some(b => !['thin', 'full'].includes(editor[b].look)) && !diff.length, 'one-row fast video: the same look and height as the editor at each section', diff.map(b => `${b}: ${JSON.stringify(fast[b])} vs ${editor[b].look} ${editor[b].height}`).join('; ') || both.map(b => `${b}:${fast[b].look}`).join(' '));
    check(stage && stage.look === editor[57].look, 'one-row fast video: Monitor\'s hats panel in the video with the last section\'s look', JSON.stringify(stage));
    const d = downloads.find(x => /\.(mp4|webm)$/.test(x.suggestedFilename()));
    if (d && process.env.ONE_SHOTS) {
      const file = require('path').join(require('os').tmpdir(), `onerow-${Date.now()}.mp4`); await d.saveAs(file);
      const dur = +require('child_process').execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim();
      require('child_process').execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(Math.max(0, dur - 5.5)), '-i', file, '-frames:v', '1', `${process.env.ONE_SHOTS}/video-veloce-ultima-sezione.png`]);
      require('child_process').execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '20', '-i', file, '-frames:v', '1', `${process.env.ONE_SHOTS}/video-veloce-sottile.png`]);
    }
    check(!errors.length, 'no page errors (one-row fast video)', errors.join('; '));
    await page.close();
  }
  // pictures of every look, light and dark: the editor (typed lines) and Monitor (the song's hats at a section)
  if (process.env.ONE_SHOTS) {
    const dir = process.env.ONE_SHOTS;
    for (const ui of ['light', 'neon']) for (const [name, eq, va, bar] of [['sottile', 'thin', 'height', 9], ['pieno', 'full', 'height', 9], ['altezza', 'thin', 'height', 54.5], ['trasparenza', 'thin', 'alpha', 54.5], ['entrambe', 'thin', 'both', 54.5]]) {
      let { page } = await open(browser, { widgets: { ...HATS_ONLY, rollEqual: eq, rollVaried: va }, ui, width: 1100, height: 800, look: 'monitor' });
      // (the editor: all three lines, whatever the instruments: typed code keeps its calls)
      await typed(page); await sleep(400);
      await page.evaluate(() => { const c = document.querySelector('#edhost [id*="_widget_"]'); if (c) c.scrollIntoView({ block: 'center' }); }); await sleep(300);
      await page.locator('#edhost').screenshot({ path: `${dir}/editor-${name}-${ui === 'light' ? 'chiaro' : 'scuro'}.png` });
      await page.close();
      ({ page } = await open(browser, { widgets: { ...HATS_ONLY, rollEqual: eq, rollVaried: va }, ui, width: 1100, height: 800, look: 'monitor' }));
      await page.locator('#track-pick').selectOption(song); await sleep(1500);
      await page.locator('#looks').selectOption('monitor'); await sleep(300);
      await page.click('#play'); await sleep(2500);
      // (the last section, bars 55 to 58, is short: the picture a second and a half in)
      await page.evaluate(b => globalThis.codingMiskCaptions.seek(b), bar); await sleep(bar > 50 ? 1500 : 3000);
      await page.locator('#stage').screenshot({ path: `${dir}/monitor-${name}-${ui === 'light' ? 'chiaro' : 'scuro'}.png` });
      await page.close();
    }
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  if (process.env.CW_ONLY === 'onerow') { await oneRow(browser); await browser.close(); console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed'); process.exit(failed ? 1 : 0); }
  if (process.env.CW_ONLY === 'migration') { await migration(browser); await browser.close(); console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed'); process.exit(failed ? 1 : 0); }
  if (process.env.CW_ONLY === 'churn') { await churn(browser); await browser.close(); console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed'); process.exit(failed ? 1 : 0); }

  // 1. off by default: the code of before, no widget
  {
    const { page, errors } = await open(browser);
    await page.locator('#track-pick').selectOption('luci-rosse'); await sleep(800);
    await page.click('#play'); await sleep(3000);
    const s = await st(page);
    check(s.started && !calls(s.code) && !s.canvases.length && !errors.length, 'off by default: no widget call, no widget', errors.join('; '));
    await page.close();
  }

  // 2. on, Classic (luci-rosse): calls and widgets, scope with its instrument, the move at bar 8 (no step there)
  // (the tone cloud off: without a pad the bass holds it, cd5, and this part checks the bass's scope)
  {
    const { page, errors } = await open(browser, { widgets: { on: true, widgets: { tonecloud: false } } });
    await page.locator('#track-pick').selectOption('luci-rosse'); await sleep(800);
    await page.click('#play'); await sleep(3500);
    let s = await st(page);
    const n0 = calls(s.code);
    check(s.started && n0 >= 1 && n0 <= 3 && !s.err, 'on: the code carries 1 to 3 widget calls', `${n0} calls, ${s.err}`);
    check(s.canvases.length >= 1 && s.active.includes('._'), 'on: the widgets are drawn below their lines', `${s.canvases.length} widgets`);
    const link = await page.evaluate(() => {
      const e = document.querySelector('strudel-editor').editor, P = e.repl.scheduler.pattern, t = e.repl.scheduler.now(), out = [];
      const haps = P.queryArc(t, t + 1);
      for (const id of Object.getOwnPropertyNames(window.analysers).filter(k => k.includes('_widget__scope'))) {
        const h = haps.find(x => (x.context.tags || []).includes(id)), inst = h && h.value.analyze;
        out.push({ id, inst, same: !!inst && window.analysers[id] === window.analysers[inst], listed: Object.keys(window.analysers).includes(id) });
      }
      return out;
    });
    check(link.length && link.every(x => x.same && x.inst && !x.inst.includes('_widget_') && !x.listed), 'scope keeps the line\'s analyze and draws that instrument, unseen by the stage', JSON.stringify(link));
    // (CodeMirror draws only the lines in view: the scope's line scrolled into view first)
    await page.evaluate(() => { const v = document.querySelector('strudel-editor').editor.editor, i = v.state.doc.toString().indexOf('._scope()'); if (i >= 0) v.dispatch({ effects: v.constructor.scrollIntoView(i, { y: 'center' }) }); }); await sleep(800);
    const ink = await page.evaluate(() => [...document.querySelectorAll('#edhost canvas[id*="_widget__scope"]')].map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n; }));
    check(ink.some(n => n > 200), 'a scope draws', ink.join(','));
    // bar 8: Pista starts; Classic has no step there, the widgets move with one evaluation
    const before = s.code;
    await untilBar(page, 8.6);
    s = await st(page);
    const lines = s.code.split('\n').filter(l => CALL.test(l) && !(CALL.lastIndex = 0)), bad = lines.filter(l => /mask\(section(\d)\)/.test(l) && !/mask\(section2\)/.test(l));
    check(s.code !== before && lines.length && !bad.length && s.active.includes(lines[0].trim().slice(0, 30)) && !s.err, 'Classic: at a section boundary without a step the widgets move to the new section\'s lines', `${lines.length} lines, ${bad.length} on other sections`);
    check(!errors.length, 'no page errors (Classic)', errors.join('; '));
    if (SHOTS) {
      await page.evaluate(() => { const c = document.querySelector('#edhost [id*="_widget_"]'); if (c) c.scrollIntoView({ block: 'center' }); }); await sleep(400);
      await page.locator('#edhost').screenshot({ path: `${SHOTS}/code-widgets-neon.png` });
    }
    // frame time with widgets drawing
    const ft = await page.evaluate(() => new Promise(res => { const t = []; let last = performance.now(); const f = now => { t.push(now - last); last = now; if (t.length < 120) requestAnimationFrame(f); else { t.sort((a, b) => a - b); res({ median: t[60], p95: t[114] }); } }; requestAnimationFrame(f); }));
    check(ft.median < 34, 'frame time with widgets', `median ${ft.median.toFixed(1)} ms, p95 ${ft.p95.toFixed(1)} ms`);
    await page.close();
  }

  // 3. hand code: muted lines dimmed, any parameter accepted, the dimmed look off
  {
    const { page, errors } = await open(browser, { widgets: { on: true } });
    const code = 'setcpm(30)\n_$: s("bd*4")._scope()\n$: note("c3 e3 g3")._pianoroll({ labels: 1, overscan: 1 })\n_$: note("c4 g4")._pianoroll()\n_$: n("0 2")._punchcard()\n_$: s("hh*8")._spectrum()';
    await page.evaluate(c => { const e = document.querySelector('strudel-editor').editor; e.setCode(c); return e.evaluate(); }, code); await sleep(1500);
    let s = await st(page);
    const muted = s.canvases.filter(c => c.muted).map(c => c.id), plain = s.canvases.filter(c => !c.muted).map(c => c.id);
    check(!s.err && s.canvases.length === 5, 'a line with labels and overscan evaluates; every widget drawn', `${s.err} ${s.canvases.length}`);
    check(muted.length === 4 && plain.length === 1 && plain[0].includes('pianoroll'), 'the widgets of muted lines are dimmed, the playing one is not', `muted ${muted.join(',')}`);
    if (SHOTS) await page.locator('#edhost').screenshot({ path: `${SHOTS}/code-widgets-muted.png` });
    await page.evaluate(() => { localStorage.setItem('coding-misk-code-widgets', JSON.stringify({ on: true, dim: false })); return document.querySelector('strudel-editor').editor.evaluate(); }); await sleep(800);
    s = await st(page);
    check(s.canvases.length === 5 && s.canvases.every(c => !c.muted), 'dimmed look off: the muted widgets look as Strudel draws them');
    // a text change without evaluation keeps the widgets of the other lines (range update, D6)
    const kept = await page.evaluate(() => new Promise(res => {
      const e = document.querySelector('strudel-editor').editor, v = e.editor, ln = v.state.doc.line(1);
      v.dispatch({ changes: { from: ln.from, to: ln.to, insert: 'setcpm(31)' } });
      requestAnimationFrame(() => res(document.querySelectorAll('#edhost [id*="_widget_"]').length));
    }));
    check(kept === 5, 'a range change of one line keeps every widget', `${kept}`);
    await page.evaluate(() => document.querySelector('strudel-editor').editor.stop());
    check(!errors.length, 'no page errors (hand code)', errors.join('; '));
    await page.close();
  }

  // 3b. drawing: the scope in the theme's colour between hits, a new spectrum blank, "always full" notes
  {
    const { page, errors } = await open(browser, { widgets: { on: true } });
    const ev = c => page.evaluate(c => { const e = document.querySelector('strudel-editor').editor; e.setCode(c); return e.evaluate(); }, c);
    await ev('setcpm(30)\n$: s("hh ~ ~ ~").analyze("hats")._scope()\n$: s("white").gain(0.3).analyze("fx")._spectrum()'); await sleep(2500);
    const col = await page.evaluate(() => { const c = [...document.querySelectorAll('#edhost canvas[id*="_widget__scope"]')][0], d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let white = 0, ink = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 100) { ink++; if (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) white++; } return { ink, white }; });
    check(col.ink > 50 && col.white === 0, 'scope: drawn in the theme colour, never white between hits', JSON.stringify(col));
    await ev('setcpm(30)\n$: s("hh ~ ~ ~").analyze("hats")._scope()\n$: s("white").gain(0.3).analyze("fx").lpf(800)._spectrum()'); await sleep(120);
    const blank = await page.evaluate(() => { const c = document.querySelector('#edhost canvas[id*="_widget__spectrum"]'), d = c.getContext('2d').getImageData(0, 0, Math.floor(c.width / 2), c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 10) n++; return n; });
    check(blank === 0, 'a new spectrum starts blank', `${blank} pixels of the old one`);
    const alpha = async notes => {
      await page.evaluate(n => localStorage.setItem('coding-misk-code-widgets', JSON.stringify({ on: true, notes: n, v: 2 })), notes);
      // (v 2: without it a stored "volume" is read as the old default and moves to "full", settings-polish D2)
      await ev('setcpm(60)\n$: note("c3 e3 g3 b3").gain(0.1).analyze("pad")._pianoroll()\n$: note("c3 e3 g3 b3").gain(0.1).analyze("arp")._punchcard()'); await sleep(1500);
      return page.evaluate(() => [...document.querySelectorAll('#edhost canvas[id*="_widget_"]')].map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let a = 0; for (let i = 3; i < d.length; i += 4) a += d[i]; return { id: c.id.replace(/.*_widget__/, ''), a }; }));
    };
    const vol = await alpha('volume'), full = await alpha('full');
    const ratio = k => (full.find(x => x.id.startsWith(k)) || { a: 0 }).a / Math.max(1, (vol.find(x => x.id.startsWith(k)) || { a: 0 }).a);
    check(ratio('pianoroll') > 2 && ratio('punchcard') > 2, '"always full": quiet notes drawn stronger in pianoroll and punchcard', `pianoroll ×${ratio('pianoroll').toFixed(1)}, punchcard ×${ratio('punchcard').toFixed(1)}`);
    await page.evaluate(() => document.querySelector('strudel-editor').editor.stop());
    check(!errors.length, 'no page errors (drawing)', errors.join('; '));
    await page.close();
  }

  // 3c. Widget notes (7.4): a quiet pad and arp as pianoroll, with each value (screenshots for the owner)
  if (SHOTS) for (const notes of ['volume', 'full']) {
    const { page } = await open(browser, { widgets: { on: true, max: 3, share: 0, notes, order: ['pad', 'arp', 'lead', 'hats', 'bass', 'drums', 'fx', 'voice'], instruments: { pad: { primary: 'pianoroll', secondary: ['scope'] } } } });
    await page.locator('#track-pick').selectOption('luci-rosse'); await sleep(800);
    await page.click('#play'); await untilBar(page, 20.5);
    await page.evaluate(() => { const c = document.querySelector('#edhost [id*="_widget__pianoroll"]'); if (c) c.scrollIntoView({ block: 'center' }); }); await sleep(600);
    await page.locator('#edhost').screenshot({ path: `${SHOTS}/note-dei-widget-${notes === 'full' ? 'sempre-piene' : 'come-il-volume'}.png` });
    await page.close();
  }

  // 3d. section boundaries with the widgets on and off: no underrun, the same levels (luci-rosse, bars 6 to 19)
  {
    const run = async on => {
      const { page } = await open(browser, { widgets: on ? { on: true } : null });
      await page.locator('#track-pick').selectOption('luci-rosse'); await sleep(800);
      await page.evaluate(() => { const s = globalThis.getAudioContext().playbackStats; globalThis.cwUnder = s ? s.underrunEvents : null; });
      await page.click('#play');
      const peaks = {};
      for (let k = 0; k < 400; k++) {
        const r = await page.evaluate(() => { const e = document.querySelector('strudel-editor').editor, out = {}; for (const a of Object.keys(window.analysers || {})) { const d = getAnalyzerData('time', a); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); out[a] = m; } return { cyc: e.repl.scheduler.now(), out }; });
        if (r.cyc >= 19) break;
        if (r.cyc >= 6) { const bar = Math.floor(r.cyc); for (const [a, m] of Object.entries(r.out)) { const key = `${bar}:${a}`; peaks[key] = Math.max(peaks[key] || 0, m); } }
        await sleep(60);
      }
      const under = await page.evaluate(() => { const s = globalThis.getAudioContext().playbackStats; return s && globalThis.cwUnder !== null ? s.underrunEvents - globalThis.cwUnder : null; });
      await page.close();
      return { peaks, under };
    };
    const off = await run(false), on = await run(true);
    const near = [7, 8, 9, 15, 16, 17, 18], diffs = [];
    for (const k of Object.keys(off.peaks)) { const bar = +k.split(':')[0]; if (!near.includes(bar) || off.peaks[k] < 0.05) continue; const r = (on.peaks[k] || 0) / off.peaks[k]; if (r < 0.6 || r > 1.6) diffs.push(`${k} ${r.toFixed(2)}`); }
    check((on.under === null || on.under === 0) && diffs.length === 0, 'section boundaries with widgets: no underrun, levels as with the option off', `underruns ${on.under}, off ${off.under}; ${diffs.join(', ') || 'levels match'}`);
  }

  // 3e. the session video and the live output draw the widgets in the new scenes only
  {
    const { page, errors } = await open(browser, { widgets: { on: true } });
    await page.locator('#track-pick').selectOption('luci-rosse'); await sleep(800);
    await page.click('#play'); await sleep(4000);
    // (under load the song can start late: wait until it plays and its widgets have canvases, else both scenes match)
    const ready = () => page.evaluate(() => { const s = document.querySelector('strudel-editor').editor.repl.scheduler, M = globalThis.miskWidgetCanvases; return !!(s && s.started && s.now() > 1 && M && [...M.values()].some(c => c && c.width)); });
    for (let k = 0; k < 40 && !(await ready()); k++) await sleep(500);
    check(await ready(), 'session video: the song plays and its widgets are drawn before the frames are compared');
    const frame = layout => page.evaluate(L => {
      const V = globalThis.codingMiskVideo; V.setOpt('layout', L);
      const c = document.createElement('canvas'); c.width = 960; c.height = 540; document.body.appendChild(c); c.style.position = 'absolute'; c.style.top = '0'; c.style.left = '0';
      V.preview(c); return new Promise(res => setTimeout(() => { const d = c.getContext('2d').getImageData(640, 0, 320, 540).data; let sum = 0; for (let i = 0; i < d.length; i += 16) sum += d[i] + d[i + 1] + d[i + 2]; const url = c.toDataURL(); c.remove(); res({ sum, url }); }, 900));
    }, layout);
    const a = await frame('code'), b = await frame('code-widgets');
    check(a.sum !== b.sum, 'session video: "Visual + code + widgets" draws more than "Visual + code"', `${a.sum} → ${b.sum}`);
    if (SHOTS) for (const [n, f] of [['video-codice', a], ['video-codice-widget', b]]) fs.writeFileSync(`${SHOTS}/${n}.png`, Buffer.from(f.url.split(',')[1], 'base64'));
    await page.evaluate(() => globalThis.codingMiskVideo.setOpt('layout', 'code'));
    check(!errors.length, 'no page errors (video)', errors.join('; '));
    await page.close();
  }

  // 3f. the fast video (5.3, 5.4, 2.5): note widgets from the render page's notes, scope and spectrum from their own
  // instrument's render, the fallback to the whole song's wave in Automatic, Always real
  {
    const { execFileSync } = require('child_process'), os = require('os'), path = require('path');
    const fast = async (layout, realScope, limit) => {
      // (the tone cloud off: without a pad the bass holds it, cd5, and this part needs its scope)
      const { page, errors } = await open(browser, { widgets: { on: true, widgets: { tonecloud: false } } });
      const logs = [], downloads = [];
      page.on('console', m => { if (/\[fast video\]/.test(m.text())) logs.push(m.text()); });
      page.on('download', d => downloads.push(d));
      await page.evaluate(([layout, realScope, limit]) => {
        localStorage.setItem('coding-misk-export-speed', JSON.stringify('fast')); localStorage.setItem('coding-misk-out-kind', JSON.stringify('video'));
        localStorage.setItem('coding-misk-video', JSON.stringify({ layout, quality: '720p30', card: 'always', soulPanel: true, visual: 'fixed:pixel', soul: 'off', realScope }));
        if (limit !== null) globalThis.codingMiskScopeLimit = limit;
      }, [layout, realScope, limit]);
      await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="brani"]'); await sleep(600);
      const t0 = Date.now();
      // (a Live coder song: its code is short, the widgets are in view)
      await page.click('#songs [data-song-id="switch-prima-luce"] [data-act="export"]'); await sleep(1500);
      while (Date.now() - t0 < 600000 && await page.evaluate(() => globalThis.codingMiskExport.job)) await sleep(400);
      await sleep(1500);
      const d = downloads.find(x => /\.(mp4|webm)$/.test(x.suggestedFilename()));
      let file = null;
      if (d) { file = path.join(os.tmpdir(), `cw-${Date.now()}.mp4`); await d.saveAs(file); }
      const notes = await page.evaluate(() => globalThis.codingMiskFastNotes || 0);
      await page.close();
      return { file, logs, errors, notes, seconds: (Date.now() - t0) / 1000 };
    };
    const frame = (file, at, out) => { execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(at), '-i', file, '-frames:v', '1', out]); return fs.readFileSync(out); };
    const own = await fast('code-widgets', 'auto', null), fall = await fast('code-widgets', 'auto', 0.0001), always = await fast('code-widgets', 'always', 0.0001), plain = await fast('code', 'auto', null);
    check(own.notes > 0, 'fast video: note widgets drawn from the notes the render page sends back', `at most ${own.notes} notes in a widget`);
    check(own.file && own.logs.some(l => /own instruments/.test(l)) && !own.errors.length, 'fast video: scope and spectrum from their own instruments (Automatic, in time)', `${own.seconds.toFixed(0)} s; ${own.logs.join(' | ')}`);
    check(fall.file && fall.logs.some(l => /whole song/.test(l)), 'fast video: Automatic falls back to the whole song\'s wave over the limit, and says so', fall.logs.join(' | '));
    check(always.file && always.logs.some(l => /own instruments/.test(l)) && !always.logs.some(l => /whole song/.test(l)), 'fast video: Always real never falls back', always.logs.join(' | '));
    if (own.file && plain.file) {
      // the code panel (the right third) of both files at a few moments: the widgets make it differ
      const tmp = os.tmpdir(), crop = (file, at, out) => { execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(at), '-i', file, '-frames:v', '1', '-vf', 'crop=iw/3:ih:iw*2/3:0', '-f', 'rawvideo', '-pix_fmt', 'gray', out]); return fs.readFileSync(out); };
      let best = null;
      for (const at of [8, 16, 24, 32, 40, 60]) { const a = crop(own.file, at, path.join(tmp, 'cw-a.raw')), b = crop(plain.file, at, path.join(tmp, 'cw-b.raw')); let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]); if (!best || d > best.d) best = { at, d: d / a.length }; }
      check(best.d > 1, 'fast video: "Visual + code + widgets" draws widgets in the code panel', `largest mean difference ${best.d.toFixed(2)} at ${best.at} s`);
      // (Prima luce's bass, with a scope, comes in at 60 s)
      if (SHOTS) { frame(own.file, 64.5, `${SHOTS}/video-veloce-widget.png`); frame(fall.file, 64.5, `${SHOTS}/video-veloce-widget-onda-intera.png`); }
    } else check(false, 'fast videos saved', `${!!own.file} ${!!plain.file}`);
  }

  // 3g. a vertical fragment with "Code + widgets" (rendered like the fast video)
  {
    const { execFileSync } = require('child_process'), os = require('os'), path = require('path');
    const frag = async show => {
      const { page } = await open(browser, { widgets: { on: true } });
      const downloads = []; page.on('download', d => downloads.push(d));
      const r = await page.evaluate(show => globalThis.codingMiskClips.fragments({ source: 'switch-prima-luce', from: 62, to: 70, show, quiet: true, codeMode: 'follow' }), show);
      const t0 = Date.now(); await sleep(1500);
      while (Date.now() - t0 < 300000 && await page.evaluate(() => globalThis.codingMiskClips.job)) await sleep(500);
      await sleep(1500);
      const d = downloads.find(x => /\.(mp4|webm)$/.test(x.suggestedFilename()));
      let file = null; if (d) { file = path.join(os.tmpdir(), `cwf-${show}-${Date.now()}.mp4`); await d.saveAs(file); }
      await page.close();
      return { file, r };
    };
    const w = await frag('code-widgets'), c = await frag('code');
    if (w.file && c.file) {
      const tmp = os.tmpdir(), raw = (f, o) => { execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '4', '-i', f, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', o]); return fs.readFileSync(o); };
      const a = raw(w.file, path.join(tmp, 'cwf-a.raw')), b = raw(c.file, path.join(tmp, 'cwf-b.raw'));
      let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]);
      check(d / a.length > 0.5, 'fragment: "Code + widgets" draws the widgets', `mean difference ${(d / a.length).toFixed(2)}`);
      if (SHOTS) execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '4', '-i', w.file, '-frames:v', '1', '-vf', 'scale=540:-1', `${SHOTS}/frammento-codice-widget.png`]);
    } else check(false, 'fragments saved', JSON.stringify([w.r, c.r]).slice(0, 300));
  }

  // 4. Live coder: the widgets stay while a line is typed
  {
    const { page, errors } = await open(browser, { widgets: { on: true, max: 8 } });
    await page.locator('#track-pick').selectOption('switch-prima-luce'); await sleep(800);
    await page.click('#live-profile [data-profile="switch"]', { timeout: 3000 }).catch(() => {});
    await page.waitForFunction(() => !document.querySelector('#play-growing:not([hidden])'), null, { timeout: 120000 }).catch(() => {});
    await sleep(1500);
    await page.click('#play'); await sleep(2000);
    // sample the panel: a frame whose code differs from the evaluated code (typing) and carries calls kept from before
    const r = await page.evaluate(() => new Promise(res => {
      const e = document.querySelector('strudel-editor').editor, out = { typed: 0, lost: 0, calls: 0 };
      const t0 = performance.now();
      const f = () => {
        // (the block widgets in the editor's state: CodeMirror draws only the lines in view)
        const v = e.editor, code = e.code, act = e.repl.state.activeCode || '';
        let canv = 0;
        for (const set of v.state.facet(v.constructor.decorations)) if (set && typeof set !== 'function') set.between(0, v.state.doc.length, (a, b, d) => { if (d.spec && d.spec.block && d.spec.widget) canv++; });
        // (a line with a widget call, evaluated and still in the typed text as it was: its widget must be there)
        const evaluated = new Set(act.split('\n').filter(l => /\._\w+\(\)/.test(l))), shared = code.split('\n').filter(l => evaluated.has(l)).length;
        if (code !== act.slice(0, code.length) && shared) { out.typed++; if (canv < shared) out.lost++; }
        out.calls = Math.max(out.calls, (code.match(/\._(scope|pianoroll|punchcard|spectrum)\(\)/g) || []).length);
        if (performance.now() - t0 < 40000) requestAnimationFrame(f); else res(out);
      };
      requestAnimationFrame(f);
    }));
    const s = await st(page);
    check(r.calls >= 1 && r.typed > 20 && r.lost === 0 && !s.err, 'Live coder: widgets stay at every typed frame', JSON.stringify(r));
    if (SHOTS) {
      await page.evaluate(() => { const c = document.querySelector('#edhost [id*="_widget_"]'); if (c) c.scrollIntoView({ block: 'center' }); }); await sleep(400);
      await page.locator('#edhost').screenshot({ path: `${SHOTS}/code-widgets-live-coder.png` });
    }
    check(!errors.length, 'no page errors (Live coder)', errors.join('; '));
    await page.close();
  }

  // 5. the Settings card, hardware theme and phone width (screenshots)
  {
    const { page, errors } = await open(browser, { widgets: null });
    await page.click('#open-settings'); await sleep(600); await page.click('[data-set-nav="code"]'); await sleep(200);
    const card = page.locator('#set-widgets');
    check(await card.count() === 1 && (await card.locator('h3').textContent()) === 'Widget nel codice', 'Settings: the card "Widget nel codice"');
    await card.locator('[data-cw-on="1"]').click(); await sleep(200);
    let S = await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-code-widgets')));
    check(S && S.on === true && S.max === 3 && S.window === 16 && S.share === 25 && S.dim === true && S.widgets.spiral === false && S.instruments.fx.on === false, 'Settings: on, with the defaults stored');
    await page.locator('#set-widgets [data-cw-num="max"]').fill('1'); await page.locator('#set-widgets [data-cw-num="max"]').dispatchEvent('change');
    await page.locator('#set-widgets [data-cw-move="drums"][data-dir="-1"]').click(); await sleep(150);
    S = await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-code-widgets')));
    check(S.max === 1 && S.order.indexOf('drums') === 1, 'Settings: maximum and slot order stored', `${S.max} ${S.order.join(',')}`);
    for (const id of ['muted', 'widgets', 'instruments', 'params', 'sizes']) await page.locator(`#set-widgets [data-cw-sec="${id}"] > summary`).click();
    await sleep(200);
    const opened = await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-cw-open')));
    check(opened && opened.length === 6, 'Settings: the open sections are remembered', JSON.stringify(opened));
    await page.locator('#set-widgets [data-cw-widget="spiral"]').check(); await sleep(100);
    S = await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-code-widgets')));
    check(S.widgets.spiral === true, 'Settings: a widget switch stored');
    if (SHOTS) await card.screenshot({ path: `${SHOTS}/settings-card.png` });
    await page.locator('#set-cw-defaults').click(); await sleep(150);
    S = await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-code-widgets')));
    check(S.on === true && S.max === 3 && S.widgets.spiral === false, 'Settings: Defaults keeps the switch and restores the rest');
    check(!errors.length, 'no page errors (Settings)', errors.join('; '));
    await page.close();
  }
  if (SHOTS) {
    // hardware theme and phone width, Classic with widgets
    for (const [name, o] of [['hw', { ui: 'hw' }], ['phone', { width: 390, height: 844 }]]) {
      const { page } = await open(browser, { widgets: { on: true }, ...o });
      await page.locator('#track-pick').selectOption('luci-rosse'); await sleep(800);
      await page.click('#play'); await sleep(4000);
      await page.evaluate(() => { const c = document.querySelector('#edhost [id*="_widget_"]'); if (c) c.scrollIntoView({ block: 'center' }); }); await sleep(500);
      await page.locator('#edhost').screenshot({ path: `${SHOTS}/code-widgets-${name}.png` });
      if (name === 'phone') await page.screenshot({ path: `${SHOTS}/code-widgets-phone-page.png`, fullPage: false });
      await page.close();
    }
    const p2 = await open(browser, { widgets: { on: true }, width: 390, height: 844 });
    await p2.page.click('#open-settings'); await sleep(600); await p2.page.click('[data-set-nav="code"]'); await sleep(200);
    await p2.page.locator('#set-widgets').screenshot({ path: `${SHOTS}/settings-card-phone.png` });
    await p2.page.close();
  }

  await churn(browser);
  await migration(browser);
  await oneRow(browser);

  await browser.close();
  console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
