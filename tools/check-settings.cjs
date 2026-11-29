// Browser checks for the settings page (#31): gear, theme and language, radio defaults, export format
// (Opus export of a short song), the growth shapes tried and available (shape-search), the chooser on air
// (radio-chooser-versions), backup export and import, reset; the index of sections (settings-index): sections and
// counts, one section at a time, changed marks, search, Only changed, Reset this section, the section remembered, the
// phone list, the keyboard, a Guide link, every option's control found and every control row an option or an action;
// the ALU and GRAFITE themes and the one-time move of the old follow and variant settings (theme-alu D8).
// Usage: PLAYWRIGHT_CORE=... PORT=5173 node tools/check-settings.cjs [shots-dir]   (dev server on PORT, default 5173)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { follow } = require('./radio-view.cjs');
const { pickUi } = require('./ui-menu.cjs');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
const shots = process.argv[2], URL = `http://localhost:${process.env.PORT || 5173}/`;
if (shots) fs.mkdirSync(shots, { recursive: true });

// the sections and their options (settings-index D1), the rows with a control that are actions or information
const COUNTS = { look: 6, code: 49, stage: 53, listen: 9, voices: 3, video: 30, decode: 1, data: 0, advanced: 6 };
const NOT_OPTIONS = ['set-phrases/Space of the samples', 'set-video/Texts on stage', 'set-video/Direction presets', 'set-fragments/Next number'];

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 1100 }, acceptDownloads: true });
  const page = follow(await ctx.newPage());
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // Settings open on a section (settings-index): the page's gear first when it is closed
  // the language from Settings' own keys, whatever section is open
  const setLang = l => page.evaluate(x => document.querySelector(`#tab-impostazioni [data-set-lang="${x}"]`).click(), l);
  const nav = async (id, pg = page) => { if (await pg.evaluate(() => document.querySelector('#tab-impostazioni').hidden)) { await pg.click('#open-settings'); await sleep(400); } await pg.click(`[data-set-nav="${id}"]`); await sleep(200); };
  await page.goto(URL); await sleep(2500);
  await page.evaluate(async () => {
    localStorage.clear();
    const base = await (await fetch('/songs/examples/01-first-beat.json')).json();
    localStorage.setItem('coding-misk-library', JSON.stringify({ tracks: [{ ...base, id: 'u-short', title: 'Short', sections: [{ ...base.sections[0], bars: 2, bpm: 200 }] }], code: {} }));
  });
  await page.reload(); await sleep(3500);
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="brani"]'); await sleep(300);

  // the gear opens the page; a second press goes back
  await page.click('#open-settings'); await sleep(300);
  check(await page.isVisible('#tab-impostazioni .set-grid') && (await page.getAttribute('#open-settings', 'aria-pressed')) === 'true', 'the gear opens the settings');
  if (shots) await page.screenshot({ path: path.join(shots, 'settings.png') });
  await page.click('#open-settings'); await sleep(300);
  check(await page.isVisible('#tab-brani') && !(await page.isVisible('#tab-impostazioni')), 'a second press goes back to the tab before');
  await page.click('#open-settings'); await sleep(300);

  // theme and language
  await page.click('#tab-impostazioni [data-set-ui="hw"]'); await sleep(200);
  check((await page.evaluate(() => document.documentElement.dataset.ui)) === 'hw', 'theme from the settings');
  // the light theme (light-theme): third button, saved; theme-alu D8: no «Follow the system» any more
  const ui = () => page.evaluate(() => ({ ui: document.documentElement.dataset.ui, alu: document.documentElement.dataset.alu || '', scheme: getComputedStyle(document.documentElement).colorScheme, saved: JSON.parse(localStorage.getItem('coding-misk-ui')), follow: localStorage.getItem('coding-misk-ui-follow'), tone: localStorage.getItem('coding-misk-ui-alu') }));
  await page.click('#tab-impostazioni [data-set-ui="light"]'); await sleep(200);
  let u = await ui();
  check(u.ui === 'light' && u.scheme === 'light' && u.saved === 'light' && (await page.getAttribute('#ui-menu [data-uitheme="light"]', 'aria-pressed')) === 'true', 'light theme from the settings, light colour scheme, the menu\'s button lit', JSON.stringify(u));
  check((await page.$$('[data-set-ui-follow], [data-set-alu-tone], #ui-menu-alu, [data-alu-tone]')).length === 0, 'no Follow the system and no ALU variant row, in Settings or in the menu');
  // the one-time move (D8): an old «Follow the system» or ALU variant becomes the theme the system shows, the old keys go
  await page.addInitScript(() => { document.addEventListener('readystatechange', () => { if (document.readyState === 'interactive') globalThis.__mv = `${document.documentElement.dataset.ui || 'none'} ${document.documentElement.dataset.alu || ''}`.trim(); }); });
  const moved = async (stored, scheme) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.evaluate(st => { for (const [k, v] of Object.entries(st)) localStorage.setItem(k, JSON.stringify(v)); }, stored);
    await page.reload(); await sleep(2500);
    const r = await ui(); r.atParse = await page.evaluate(() => globalThis.__mv); return r;
  };
  for (const [stored, scheme, want, parse] of [
    [{ 'coding-misk-ui': 'hw', 'coding-misk-ui-follow': true }, 'dark', ['neon', ''], 'none'],
    [{ 'coding-misk-ui': 'neon', 'coding-misk-ui-follow': true }, 'light', ['light', ''], 'light'],
    [{ 'coding-misk-ui': 'alu', 'coding-misk-ui-alu': 'system' }, 'dark', ['grafite', 'dark'], 'alu dark'],
    [{ 'coding-misk-ui': 'alu', 'coding-misk-ui-alu': 'system' }, 'light', ['alu', ''], 'alu'],
    [{ 'coding-misk-ui': 'alu', 'coding-misk-ui-alu': 'dark' }, 'light', ['grafite', 'dark'], 'alu dark'],
    [{ 'coding-misk-ui': 'alu', 'coding-misk-ui-alu': 'light', 'coding-misk-ui-follow': false }, 'dark', ['alu', ''], 'alu'],
  ]) {
    u = await moved(stored, scheme);
    check(u.saved === want[0] && u.alu === want[1] && u.follow === null && u.tone === null && u.atParse === parse, `old ${JSON.stringify(stored)} with a ${scheme} system: ${want[0]}, stored, old keys gone, no flash`, JSON.stringify(u));
  }
  await page.emulateMedia({ colorScheme: 'light' }); await sleep(200);
  check((await ui()).saved === 'alu', 'the moved theme stays put when the system changes');
  await page.emulateMedia({ colorScheme: null });
  if (!(await page.isVisible('#tab-impostazioni'))) { await page.click('#open-settings'); await sleep(300); }
  await page.click('#tab-impostazioni [data-set-ui="neon"]'); await sleep(200);
  const lang0 = await page.evaluate(() => document.documentElement.lang || '');
  await page.click('#tab-impostazioni [data-set-lang="it"]'); await sleep(300);
  check(/Impostazioni|Aspetto/.test(await page.innerText('#tab-impostazioni')), 'language from the settings', lang0);
  await page.click('#tab-impostazioni [data-set-lang="en"]'); await sleep(300);

  // the theme and language menu (header-menu): no segments in the top bar, a button with a drawn icon opens a panel
  check(!(await page.isVisible('.bar .transport .langs')), 'no theme or language segment left in the top bar');
  const btn = await page.evaluate(() => { const b = document.querySelector('#open-menu'), g = document.querySelector('#open-settings').getBoundingClientRect(), r = b.getBoundingClientRect();
    return { svg: !!b.querySelector('svg'), emoji: /\p{Extended_Pictographic}/u.test(b.textContent), name: b.getAttribute('aria-label'), exp: b.getAttribute('aria-expanded'), beforeGear: r.right <= g.left, sameHeight: Math.abs(r.height - g.height) < 1 }; });
  check(btn.svg && !btn.emoji && btn.name === 'Theme and language' && btn.exp === 'false' && btn.beforeGear && btn.sameHeight && await page.isHidden('#ui-menu'), 'the menu button: drawn icon, named, before the gear, as tall as it, closed', JSON.stringify(btn));
  await page.click('#open-menu'); await sleep(200);
  const box = await page.evaluate(() => { const r = document.querySelector('#ui-menu').getBoundingClientRect(), bar = document.querySelector('.bar').getBoundingClientRect();
    return { inside: r.left >= 0 && r.right <= innerWidth, under: r.top >= bar.bottom - 8, focus: !!document.activeElement.closest('#ui-menu'), exp: document.querySelector('#open-menu').getAttribute('aria-expanded') }; });
  check(await page.isVisible('#ui-menu [data-uitheme="light"]') && await page.isVisible('#ui-menu [data-lang="it"]') && box.inside && box.under && box.focus && box.exp === 'true', 'the button opens the panel with Theme and Language under the bar, focus inside', JSON.stringify(box));
  await page.click('#ui-menu [data-uitheme="light"]'); await sleep(200);
  u = await ui();
  check(u.ui === 'light' && u.saved === 'light' && await page.isVisible('#ui-menu') && (await page.getAttribute('#ui-menu [data-uitheme="light"]', 'aria-pressed')) === 'true', 'LIGHT from the menu: applied at once, stored, the panel stays open', JSON.stringify(u));
  if (shots) await page.screenshot({ path: path.join(shots, 'menu-light.png'), clip: { x: 0, y: 0, width: 1300, height: 340 } });
  await page.click('#ui-menu [data-lang="it"]'); await sleep(300);
  check((await page.innerText('#ui-menu')).includes('Tema e lingua') && (await page.evaluate(() => localStorage.getItem('coding-misk-lang'))) === 'it' && await page.isVisible('#ui-menu'), 'IT from the menu: the page in Italian at once, stored');
  await page.click('#ui-menu [data-lang="en"]'); await sleep(300);
  await page.keyboard.press('Escape'); await sleep(150);
  check(await page.isHidden('#ui-menu') && (await page.evaluate(() => document.activeElement.id)) === 'open-menu' && (await page.getAttribute('#open-menu', 'aria-expanded')) === 'false', 'Escape closes the panel, focus back on the button');
  await page.click('#open-menu'); await sleep(150); await page.mouse.click(600, 700); await sleep(150);
  check(await page.isHidden('#ui-menu'), 'a click outside closes the panel');
  await page.click('#open-menu'); await sleep(150); await page.click('#ui-menu-close'); await sleep(150);
  check(await page.isHidden('#ui-menu'), 'Close closes the panel');
  // the keyboard alone: Enter opens, Tab moves inside, Enter picks; the app's focus ring
  await page.focus('#open-menu'); await page.keyboard.press('Enter'); await sleep(150);
  const k1 = await page.evaluate(() => document.activeElement.dataset.uitheme);
  await page.keyboard.press('Shift+Tab'); await sleep(50);
  const ring = await page.evaluate(() => { const a = document.activeElement, cs = getComputedStyle(a); return { ui: a.dataset.uitheme, outline: cs.outlineStyle, color: cs.outlineColor, a2: getComputedStyle(document.documentElement).getPropertyValue('--a2').trim() }; });
  await page.keyboard.press('Enter'); await sleep(200);
  u = await ui();
  check(k1 === 'light' && ring.ui === 'hw' && ring.outline === 'solid' && u.ui === 'hw', 'keyboard: Enter opens on the pressed theme, Shift+Tab moves, Enter picks HW, focus ring shown', JSON.stringify({ k1, ring, ui: u.ui }));
  await page.keyboard.press('Escape'); await sleep(100);
  // a reload starts light with no dark flash: the theme is set before the app's scripts run
  await pickUi(page, 'light');
  await page.addInitScript(() => { document.addEventListener('readystatechange', () => { if (document.readyState === 'interactive') globalThis.__uiAtParse = document.documentElement.dataset.ui || 'none'; }); });
  await page.reload(); await sleep(2500);
  check((await page.evaluate(() => globalThis.__uiAtParse)) === 'light', 'a reload starts light before the app runs (no flash)', await page.evaluate(() => globalThis.__uiAtParse));
  // ALU and GRAFITE (theme-alu D8): two entries, each stored, a reload with no flash, the Alu code theme with Automatic
  const alu = () => page.evaluate(() => ({ ui: document.documentElement.dataset.ui, alu: document.documentElement.dataset.alu || '', saved: JSON.parse(localStorage.getItem('coding-misk-ui')),
    bg: getComputedStyle(document.body).backgroundColor, font: getComputedStyle(document.body).fontFamily, code: getComputedStyle(document.querySelector('.edhost')).backgroundColor }));
  await page.click('#open-menu'); await sleep(150);
  const names = await page.$$eval('#ui-menu [data-uitheme]', b => b.map(x => x.textContent.trim()));
  check(names.join() === 'NEON,HW,LIGHT,ALU,GRAPHITE', 'the menu lists five themes', names.join());
  await page.click('#ui-menu [data-uitheme="alu"]'); await sleep(700);   // the body's background fades in .4 s
  let a = await alu();
  check(a.ui === 'alu' && a.alu === '' && a.saved === 'alu' && a.bg === 'rgb(230, 230, 226)' && /DM Sans/.test(a.font) && a.code === 'rgb(10, 10, 10)',
    'ALU from the menu: light grey body, DM Sans, the black Alu code theme', JSON.stringify(a));
  await page.click('#ui-menu [data-uitheme="grafite"]'); await sleep(700);
  a = await alu();
  check(a.ui === 'alu' && a.alu === 'dark' && a.saved === 'grafite' && a.bg === 'rgb(20, 20, 20)' && a.code === 'rgb(10, 10, 10)' && (await page.getAttribute('#ui-menu [data-uitheme="grafite"]', 'aria-pressed')) === 'true' && (await page.getAttribute('#ui-menu [data-uitheme="alu"]', 'aria-pressed')) === 'false', 'GRAPHITE from the menu: stored, dark body, only its button lit', JSON.stringify(a));
  await page.keyboard.press('Escape');
  await page.addInitScript(() => { document.addEventListener('readystatechange', () => { if (document.readyState === 'interactive') globalThis.__aluAtParse = document.documentElement.dataset.alu || 'none'; }); });
  await page.reload(); await sleep(2500);
  check((await page.evaluate(() => globalThis.__uiAtParse)) === 'alu' && (await page.evaluate(() => globalThis.__aluAtParse)) === 'dark', 'a reload starts in GRAPHITE before the app runs (no flash)', await page.evaluate(() => `${globalThis.__uiAtParse} ${globalThis.__aluAtParse}`));
  if (!(await page.isVisible('#tab-impostazioni'))) { await page.click('#open-settings'); await sleep(300); }
  check((await page.$$eval('#tab-impostazioni [data-set-ui]', b => b.map(x => x.dataset.setUi))).join() === 'neon,hw,light,alu,grafite', 'Settings lists the same five themes');
  await page.click('#tab-impostazioni [data-set-ui="alu"]'); await sleep(250);
  a = await alu();
  check(a.alu === '' && a.saved === 'alu', 'ALU from Settings', JSON.stringify(a));
  await page.click('#tab-impostazioni [data-set-ui="light"]'); await sleep(250);
  check((await alu()).alu === '', 'another theme drops data-alu');
  // hw-checks D5: Checks (keys or levers) and All amber, two rows of Appearance only in HW, stored, on <html> before the app
  // runs, the page's accent amber while :root keeps the visual's, Reset of the section back to Keys and No
  {
    const hw = () => page.evaluate(() => { const d = document.documentElement, g = k => JSON.parse(localStorage.getItem(k)); return { checks: d.dataset.hwChecks || '', amber: 'hwAmber' in d.dataset, sChecks: g('coding-misk-hw-checks'), sAmber: g('coding-misk-hw-amber'), rows: document.querySelectorAll('#tab-impostazioni [data-set-hw-checks], #tab-impostazioni [data-set-hw-amber]').length, root: getComputedStyle(d).getPropertyValue('--a1').trim(), body: getComputedStyle(document.body).getPropertyValue('--a1').trim(), w: (() => { const c = [...document.querySelectorAll('#tab-impostazioni input[type=checkbox]:not(.dcl-sel)')].find(x => x.offsetParent); return c ? c.getBoundingClientRect().width : 0; })() }; });
    check((await hw()).rows === 0, 'HW checks: no Checks or All amber row while LIGHT is on');
    await page.click('#tab-impostazioni [data-set-ui="hw"]'); await sleep(300);
    let h = await hw();
    check(h.rows === 4 && h.checks === '' && !h.amber, 'HW checks: the two rows show in HW, Keys and No by default', JSON.stringify(h));
    await page.click('#tab-impostazioni [data-set-hw-checks="levers"]'); await sleep(150);
    await page.click('#tab-impostazioni [data-set-hw-amber="1"]'); await sleep(250);
    h = await hw();
    check(h.checks === 'levers' && h.amber && h.sChecks === 'levers' && h.sAmber === true, 'HW checks: Levers and All amber stored and on <html>', JSON.stringify(h));
    check(h.body === '#ffb347' && h.root !== '#ffb347', "HW checks: All amber turns the page accent amber, :root keeps the visual's", `${h.body} ${h.root}`);
    const lever = await page.evaluate(() => { const c = document.createElement('input'); c.type = 'checkbox'; document.querySelector('#set-look').appendChild(c); const w = c.getBoundingClientRect().width; c.remove(); return w; });
    check(lever === 30, 'HW checks: a check box is a 30 px lever', String(lever));
    await page.addInitScript(() => { document.addEventListener('readystatechange', () => { if (document.readyState === 'interactive') globalThis.__hwAtParse = `${document.documentElement.dataset.hwChecks || ''} ${'hwAmber' in document.documentElement.dataset}`; }); });
    await page.reload(); await sleep(2500);
    check((await page.evaluate(() => globalThis.__hwAtParse)) === 'levers true', 'HW checks: a reload sets both before the app runs', await page.evaluate(() => globalThis.__hwAtParse));
    await nav('look');
    const marked = await page.evaluate(() => ['[data-set-hw-checks]', '[data-set-hw-amber]'].map(s => { const r = document.querySelector(`#tab-impostazioni ${s}`).closest('[data-opt]'); return !!r && r.dataset.mod === '1'; }));
    check(marked.every(Boolean), 'HW checks: both rows marked as changed', marked.join());
    await page.click('#set-reset-sec'); await sleep(300);
    h = await hw();
    if (h.checks) { await page.click('#set-reset-sec').catch(() => {}); await sleep(300); h = await hw(); }
    check(h.checks === '' && !h.amber && h.sChecks === 'keys' && h.sAmber === false, 'HW checks: Reset of Appearance brings back Keys and No', JSON.stringify(h));
    await page.click('#tab-impostazioni [data-set-ui="light"]').catch(() => {}); await sleep(250);
  }
  await pickUi(page, 'alu'); await sleep(200);
  if (shots) await page.screenshot({ path: path.join(shots, 'alu-settings.png') });
  await pickUi(page, 'light'); await sleep(200);
  // 390 px: the panel across the bar, inside the window
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(300);
  await page.click('#open-menu'); await sleep(200);
  const ph = await page.evaluate(() => { const r = document.querySelector('#ui-menu').getBoundingClientRect(); return { left: r.left, right: innerWidth - r.right, over: document.documentElement.scrollWidth > innerWidth }; });
  check(ph.left >= 4 && ph.right >= 4 && !ph.over, 'at 390 px the panel fits the window, no sideways scroll', JSON.stringify(ph));
  const five = await page.evaluate(() => { const g = document.querySelector('#ui-menu [data-uitheme]').parentElement.getBoundingClientRect(), bs = [...document.querySelectorAll('#ui-menu [data-uitheme]')].map(b => b.getBoundingClientRect()); return { inside: bs.every(r => r.left >= g.left - 1 && r.right <= g.right + 1), rows: new Set(bs.map(r => Math.round(r.top))).size, minW: Math.min(...bs.map(r => r.width)), fits: bs.every(r => r.right <= innerWidth - 4) }; });
  check(five.inside && five.fits && five.minW >= 36, 'at 390 px the five theme tiles fit the panel', JSON.stringify(five));
  // theme-alu D14: tiles, three per row, swatches in each theme's own colours, the pressed tile marked by more than colour
  const tiles = async () => page.evaluate(() => {
    const g = document.querySelector('#ui-menu .theme-tiles'), bs = [...g.querySelectorAll('[data-uitheme]')], p = document.querySelector('#ui-menu').getBoundingClientRect();
    const rows = new Map(); for (const b of bs) { const y = Math.round(b.getBoundingClientRect().top); rows.set(y, (rows.get(y) || 0) + 1); }
    const sw = bs.map(b => getComputedStyle(b.querySelector('.tt-sw')).getPropertyValue('--tt-bg').trim());
    const on = bs.find(b => b.getAttribute('aria-pressed') === 'true'), off = bs.find(b => b.getAttribute('aria-pressed') === 'false');
    const look = b => ({ border: getComputedStyle(b).borderTopWidth, check: getComputedStyle(b.querySelector('.tt-check')).display });
    return { role: g.getAttribute('role'), label: g.getAttribute('aria-labelledby'), perRow: [...rows.values()].join(), sw: sw.join(), on: on && on.dataset.uitheme, onLook: on && look(on), offLook: off && look(off),
      inside: bs.every(b => { const r = b.getBoundingClientRect(); return r.left >= p.left && r.right <= p.right; }), over: document.documentElement.scrollWidth > innerWidth };
  });
  const SW = '#0d0818,#141416,#f5f3f8,#e6e6e2,#141414';
  let tt = await tiles();
  check(tt.role === 'group' && tt.label === 'ui-menu-theme' && tt.perRow === '3,2' && tt.inside && !tt.over, 'at 390 px the theme tiles: a labelled group, three per row, inside the panel', JSON.stringify(tt));
  check(tt.sw === SW, "each tile's swatch in its own theme's ground, not the active theme's", tt.sw);
  check(tt.on === 'light' && tt.onLook.border === '2px' && tt.onLook.check === 'block' && tt.offLook.border === '1px' && tt.offLook.check === 'none', 'the pressed tile alone has the 2 px border and the check mark', JSON.stringify(tt));
  // twelve themes: the grid adds rows, no tile cut, no sideways scroll
  const twelve = await page.evaluate(() => { const g = document.querySelector('#ui-menu .theme-tiles'), extra = [];
    for (let i = 0; i < 7; i++) { const c = g.children[i % 5].cloneNode(true); c.removeAttribute('data-uitheme'); g.appendChild(c); extra.push(c); }
    const p = document.querySelector('#ui-menu').getBoundingClientRect(), bs = [...g.children].map(b => b.getBoundingClientRect());
    const out = { rows: new Set(bs.map(r => Math.round(r.top))).size, inside: bs.every(r => r.left >= p.left && r.right <= p.right), over: document.documentElement.scrollWidth > innerWidth };
    extra.forEach(c => c.remove()); return out; });
  check(twelve.rows === 4 && twelve.inside && !twelve.over, 'twelve tiles at 390 px: four rows, inside the panel, no sideways scroll', JSON.stringify(twelve));
  if (shots) await page.screenshot({ path: path.join(shots, 'menu-390.png'), clip: { x: 0, y: 0, width: 390, height: 360 } });
  await page.keyboard.press('Escape'); await page.setViewportSize({ width: 1300, height: 1100 }); await pickUi(page, 'neon'); await sleep(300);
  // keyboard: Tab from the pressed tile to the next, Enter applies it, the focus ring shows (theme-alu D14)
  {
    await page.click('#open-menu'); await sleep(200);
    const f0 = await page.evaluate(() => document.activeElement.dataset.uitheme);
    await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); await sleep(300);
    const k = await page.evaluate(() => { const a = document.activeElement; return { now: a.dataset.uitheme, ring: getComputedStyle(a).outlineStyle, pressed: a.getAttribute('aria-pressed'), saved: JSON.parse(localStorage.getItem('coding-misk-ui')), n: document.querySelectorAll('#ui-menu [data-uitheme][aria-pressed="true"]').length }; });
    check(f0 === 'neon' && k.now === 'hw' && k.ring !== 'none' && k.pressed === 'true' && k.saved === 'hw' && k.n === 1, 'keyboard on the tiles: focus on the pressed tile, Tab, Enter applies HW, focus ring shown', JSON.stringify({ f0, ...k }));
    await page.keyboard.press('Escape'); await pickUi(page, 'neon'); await sleep(300);
  }
  if (!(await page.isVisible('#tab-impostazioni'))) { await page.click('#open-settings'); await sleep(300); }

  // radio defaults and export format
  await nav('listen');
  await page.selectOption('#tab-impostazioni [data-radio-opt="transition"]', 'morph'); await sleep(100);
  await page.selectOption('#set-radio-look', 'sonar'); await sleep(100);
  await nav('video');
  await page.selectOption('#set-format', 'opus'); await sleep(100);
  await nav('listen');
  // the material source (material-generator, radio-variation 6.1): Settings keeps the default the radio starts from (6.2)
  await page.selectOption('#tab-impostazioni [data-radio-opt="material"]', 'varied'); await sleep(100);
  check((await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-radio') || '{}').materialDefault)) === 'varied', 'the default material source is saved from the settings');
  const saved = await page.evaluate(() => ({ radio: JSON.parse(localStorage.getItem('coding-misk-radio') || '{}').transition, look: JSON.parse(localStorage.getItem('coding-misk-radio-look')), fmt: JSON.parse(localStorage.getItem('coding-misk-export-format')) }));
  check(saved.radio === 'morph' && saved.look === 'sonar' && saved.fmt === 'opus', 'radio defaults and export format saved', JSON.stringify(saved));
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await sleep(300);
  check((await page.inputValue('#radio-transition')) === 'morph', 'the radio shows the default from the settings');
  check((await page.evaluate(() => globalThis.codingMiskRadio && globalThis.codingMiskRadio.settings.material)) === 'varied', 'the radio takes the material source from the settings');
  check((await page.getAttribute('.radio-ctrls .mat-source [data-material="varied"]', 'aria-pressed')) === 'true', 'the console starts from the default of the settings');

  // the growth shapes tried (shape-search D3): Advanced card, kept within 4 and 32, the default 8 not stored
  await nav('advanced');
  check(await page.isVisible('#set-advanced #set-shape-cap') && (await page.inputValue('#set-shape-cap')) === '8', 'Growth shapes tried in Advanced, 8 by default');
  check(/growth shapes a Live coder song tries/.test(await page.innerText('#set-advanced')), 'its hint');
  const capOf = () => page.evaluate(() => localStorage.getItem('coding-misk-shape-cap'));
  await page.fill('#set-shape-cap', '40'); await page.press('#set-shape-cap', 'Tab'); await sleep(150);
  check((await capOf()) === '32' && (await page.inputValue('#set-shape-cap')) === '32', 'a value over 32 is kept at 32', await capOf());
  await page.fill('#set-shape-cap', '2'); await page.press('#set-shape-cap', 'Tab'); await sleep(150);
  check((await capOf()) === '4', 'a value under 4 is kept at 4', await capOf());
  await page.fill('#set-shape-cap', '8'); await page.press('#set-shape-cap', 'Tab'); await sleep(150);
  check((await capOf()) === null, 'the default is not stored', String(await capOf()));
  await page.fill('#set-shape-cap', '12'); await page.press('#set-shape-cap', 'Tab'); await sleep(150);
  await setLang('it'); await sleep(300);
  check(/forme di crescita provate/i.test(await page.innerText('#set-advanced')) && (await page.inputValue('#set-shape-cap')) === '12', 'in Italian, the value kept');
  await setLang('en'); await sleep(300);
  // Try all, Keep, Random order, Long song from (shape-search D6, D7): defaults not stored, Keep and the cap follow Try all
  const ls = k => page.evaluate(x => localStorage.getItem(x), k);
  check(!(await page.isChecked('#set-shape-all')) && (await page.isDisabled('#set-shape-keep')) && (await page.inputValue('#set-shape-keep')) === 'first', 'Try all off by default, Keep first good one and disabled');
  check((await page.isChecked('#set-shape-random')) && (await page.inputValue('#set-long-song')) === '15', 'Random order on, Long song from 15 minutes by default');
  await page.check('#set-shape-all'); await sleep(200);
  check((await ls('coding-misk-shape-all')) === 'true' && !(await page.isDisabled('#set-shape-keep')) && (await page.isDisabled('#set-shape-cap')), 'Try all on: stored, Keep enabled, the cap disabled');
  await page.selectOption('#set-shape-keep', 'best'); await sleep(150);
  check((await ls('coding-misk-shape-keep')) === '"best"', 'Keep best one stored', String(await ls('coding-misk-shape-keep')));
  await page.selectOption('#set-shape-keep', 'first'); await sleep(150);
  await page.uncheck('#set-shape-all'); await sleep(200);
  check((await ls('coding-misk-shape-all')) === null && (await ls('coding-misk-shape-keep')) === null, 'the defaults of Try all and Keep are not stored');
  await page.uncheck('#set-shape-random'); await sleep(150);
  check((await ls('coding-misk-shape-random')) === 'false', 'Random order off stored', String(await ls('coding-misk-shape-random')));
  await page.check('#set-shape-random'); await sleep(150);
  check((await ls('coding-misk-shape-random')) === null, 'Random order on not stored');
  await page.fill('#set-long-song', '90'); await page.press('#set-long-song', 'Tab'); await sleep(150);
  check((await ls('coding-misk-long-song')) === '3600' && (await page.inputValue('#set-long-song')) === '60', 'Long song from kept at 60 minutes, stored in seconds', String(await ls('coding-misk-long-song')));
  await page.fill('#set-long-song', '15'); await page.press('#set-long-song', 'Tab'); await sleep(150);
  check((await ls('coding-misk-long-song')) === null, 'Long song from: the default is not stored');
  check(/shortest song/.test(await page.innerText('#set-advanced')), 'the hints of the new settings');
  // the growth shapes available: an informative line counted from the shape list (src/song/shapes.js), never written by hand
  const counts = await page.evaluate(async () => { const m = await import('/src/song/shapes.js'); return { len: m.GROWTH_SHAPES.length, ...m.shapeCounts() }; });
  const countLine = await page.innerText('#set-shape-count');
  check(counts.shapes === counts.len && (await page.getAttribute('#set-shape-count', 'data-shapes')) === String(counts.len) && countLine.startsWith(`Growth shapes available: ${counts.len} (${counts.developments} developments × ${counts.paces} paces)`) && countLine.includes(`at most ${counts.most}`), 'the shapes line shows the length of the shape list', countLine);
  check((await page.innerText('#set-advanced')).includes(`at most ${counts.most} today`), 'the Try all hint counts the candidates from the code');
  // the chooser on air (radio-chooser-versions): every version by name, Normal v1 by default and not stored, a choice
  // stored and written in a new radio recipe, an unknown stored id read as the default
  const versions = await page.evaluate(async () => Object.keys((await import('/src/endless/waypoints.js')).AIR_CHOOSERS));
  const shown = await page.$$eval('#set-air-chooser option', o => o.map(x => [x.value, x.textContent]));
  check(JSON.stringify(shown.map(x => x[0])) === JSON.stringify(versions) && (await page.inputValue('#set-air-chooser')) === 'normal-1' && shown[0][1] === 'Normal v1 (current)' && shown.some(x => x[1] === 'Radio chooser v1 (previous on air)'), 'Chooser on air lists every version, Normal v1 by default', JSON.stringify(shown));
  check(/steer a grown song on the radio/.test(await page.innerText('#set-advanced')), 'its hint');
  const clipRecipe = () => page.evaluate(() => globalThis.codingMiskRadio.exportItems({ kind: 'clip', seconds: 8 }).recipe);
  check(!('chooser' in (await clipRecipe())), 'a new recipe with the default records no chooser');
  await page.selectOption('#set-air-chooser', 'radio-1'); await sleep(150);
  check((await ls('coding-misk-air-chooser')) === '"radio-1"', 'Radio chooser v1 stored', String(await ls('coding-misk-air-chooser')));
  check((await clipRecipe()).chooser === 'radio-1', 'a new radio recipe records the chooser chosen');
  await page.selectOption('#set-air-chooser', 'normal-1'); await sleep(150);
  check((await ls('coding-misk-air-chooser')) === null, 'Chooser on air: the default is not stored');
  await page.evaluate(() => localStorage.setItem('coding-misk-air-chooser', '"radio-9"'));
  await page.click('#open-settings'); await sleep(300); await page.click('#open-settings'); await sleep(300);
  check(await page.isVisible('#set-advanced'), 'the section last open shows again when Settings opens');
  check((await page.inputValue('#set-air-chooser')) === 'normal-1' && !('chooser' in (await clipRecipe())), 'an unknown stored chooser reads as Normal v1');
  await page.selectOption('#set-air-chooser', 'radio-1'); await sleep(150);
  await setLang('it'); await sleep(300);
  check((await page.innerText('#set-shape-count')).startsWith(`Forme di crescita disponibili: ${counts.len} (`) && (await page.$$eval('#set-air-chooser option', o => o.map(x => x.textContent))).includes('Normale v1 (attuale)') && /Scelta delle mosse in onda/i.test(await page.innerText('#set-advanced')), 'in Italian: the shapes line and the chooser');
  if (shots) await (await page.$('#set-advanced')).screenshot({ path: path.join(shots, 'advanced-it.png') });
  await setLang('en'); await sleep(300);
  await page.click('#open-settings'); await sleep(300);

  // Opus export of a short song
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="brani"]'); await sleep(300);
  // the user's song is past page 1 (20 songs a page, #67): a search brings it to page 1
  await page.fill('#sv-q', 'short'); await sleep(400);
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#songs [data-song-id="u-short"] [data-act="export"]')]);
  check(/\.(webm|ogg)$/.test(dl.suggestedFilename()), 'Opus export downloads a small file', dl.suggestedFilename());

  // backup: export, then import into a clean browser (the library is saved a moment after a change: wait for it)
  for (let i = 0; i < 40 && !(await page.evaluate(() => /u-short/.test(localStorage.getItem('coding-misk-library') || ''))); i++) await sleep(250);
  await nav('data');
  // (the export above also saves its timeline, a JSON file, 400 ms after the audio: the backup is taken by its name)
  const [bk] = await Promise.all([page.waitForEvent('download', { predicate: d => /backup/.test(d.suggestedFilename()), timeout: 30000 }), page.click('#set-export')]);
  const file = path.join(os.tmpdir(), `coding-misk-backup-${Date.now()}.json`);
  await bk.saveAs(file);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  check(data.format === 'coding-misk/backup' && data.data['coding-misk-library'] && !data.data['coding-misk-draft'] && data.data['coding-misk-air-chooser'] === 'radio-1', 'backup holds the library and the chooser on air, not the working state', `${data.format} keys: ${Object.keys(data.data || {}).join(', ')}`);
  const p2 = await (await browser.newContext({ viewport: { width: 1300, height: 1100 } })).newPage();
  p2.on('pageerror', e => errors.push(e.message));
  await p2.goto(URL); await sleep(3000);
  await nav('data', p2);
  const [chooser] = await Promise.all([p2.waitForEvent('filechooser'), p2.click('#set-import')]);
  await chooser.setFiles(file);
  // the import writes the storage, then reloads the page: read it until the songs are there (a read during the reload
  // throws and is tried again)
  let lib2 = {};
  for (let i = 0; i < 60 && !(lib2.tracks && lib2.tracks.some(x => x.id === 'u-short')); i++) { await sleep(250); lib2 = await p2.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-library') || '{}')).catch(() => ({})); }
  check(lib2.tracks && lib2.tracks.some(x => x.id === 'u-short'), 'import brings the songs into another browser');
  await p2.context().close();

  // "Include all Decode analyses" (decode-library D14): off, its tooltip, off again after a reload
  {
    await nav('data');
    const tip = await page.getAttribute('label.set-dc-all', 'title'), off = !(await page.isChecked('#set-decode-all'));
    await page.check('#set-decode-all');
    await page.reload(); await sleep(2500);
    await nav('data');
    check(off && /every stored Decode analysis/.test(tip) && /20 kB per minute/.test(tip) && !(await page.isChecked('#set-decode-all')), '"Include all Decode analyses": off by default, its tooltip, off again after a reload', tip);
  }

  // reset: two presses
  await page.click('#set-reset'); await sleep(200);
  check(await page.evaluate(() => !!localStorage.getItem('coding-misk-library')), 'first press does not reset');
  await Promise.all([page.waitForNavigation(), page.click('#set-reset')]); await sleep(2500);
  check(await page.evaluate(() => !localStorage.getItem('coding-misk-library') || !JSON.parse(localStorage.getItem('coding-misk-library')).tracks.some(x => x.id === 'u-short')), 'second press clears the data');

  // the index of sections (settings-index), after the reset: every value at its default
  {
    await nav('look');
    const idx = () => page.evaluate(() => ({ ids: [...document.querySelectorAll('[data-set-nav]')].map(b => b.dataset.setNav), counts: Object.fromEntries([...document.querySelectorAll('[data-set-nav]')].map(b => [b.dataset.setNav, [+b.dataset.count, +b.dataset.changed]])), missing: document.querySelector('.set-shell').dataset.missing, shown: [...document.querySelectorAll('[data-set-sec]')].filter(s => !s.hidden).map(s => s.dataset.setSec), current: (document.querySelector('[data-set-nav][aria-current="true"]') || {}).dataset?.setNav, unmarked: [...document.querySelectorAll('#tab-impostazioni .set-row')].filter(r => !r.dataset.opt && r.querySelector('input,select,button')).map(r => `${r.closest('.set-card').id}/${r.querySelector('.lbl').textContent}`) }));
    await setLang('en'); await sleep(300);
    let x = await idx();
    check(x.ids.join() === Object.keys(COUNTS).join(), 'index: nine sections in order', x.ids.join());
    check(Object.entries(COUNTS).every(([k, n]) => x.counts[k][0] === n && x.counts[k][1] === 0), 'index: options per section, none changed after a reset', JSON.stringify(x.counts));
    check(!x.missing, 'every option finds its control in its section', x.missing);
    check(JSON.stringify(x.unmarked) === JSON.stringify(NOT_OPTIONS), 'every row with a control is an option or a known action', x.unmarked.join('; '));
    check(x.shown.join() === 'look' && x.current === 'look', 'one section shown, its index entry current', `${x.shown} ${x.current}`);
    // a section from the index: the others hide, the focus on its heading
    await page.click('[data-set-nav="code"]'); await sleep(250);
    x = await idx();
    check(x.shown.join() === 'code' && x.current === 'code' && (await page.evaluate(() => document.activeElement.id)) === 'set-title' && (await page.innerText('#set-title')) === 'Code', 'Code opens alone, its heading focused', x.shown.join());
    check(await page.isVisible('#set-code-theme') && await page.isVisible('#set-widgets') && await page.isVisible('#set-typing') && !(await page.isVisible('#set-render')), 'Code holds the code theme, the typing and the code widgets, not the render');
    if (shots) await page.screenshot({ path: path.join(shots, 'index-code.png') });
    // a changed option: the counter, the mark, the header
    await page.selectOption('#set-code-font', 'vt323'); await sleep(250);
    x = await idx();
    const fontRow = await page.evaluate(() => { const r = document.querySelector('#set-code-font').closest('.set-row'); return { mod: r.dataset.mod, label: r.querySelector('.lbl').textContent, after: getComputedStyle(r.querySelector('.lbl'), '::after').content }; });
    check(x.counts.code[1] === 1 && await page.isVisible('[data-set-nav="code"] .snav-changed') && (await page.innerText('[data-set-nav="code"] .snav-changed')) === '1', 'the Code entry counts one changed option', JSON.stringify(x.counts.code));
    check(fontRow.mod === '1' && fontRow.label === 'Code font' && /changed/.test(fontRow.after), 'the Code font row is marked changed, its label text unchanged', JSON.stringify(fontRow));
    check(/49 options · 1 changed/.test(await page.innerText('#set-count')), 'the header counts options and changes', await page.innerText('#set-count'));
    // remembered after a reload
    await page.reload(); await sleep(2500);
    if (await page.evaluate(() => document.querySelector('#tab-impostazioni').hidden)) { await page.click('#open-settings'); await sleep(400); }
    x = await idx();
    check(x.shown.join() === 'code' && x.current === 'code', 'the open section is remembered after a reload', x.shown.join());
    // keyboard: arrows move along the index, Enter opens
    await page.focus('[data-set-nav="code"]'); await page.keyboard.press('ArrowDown');
    const f1 = await page.evaluate(() => document.activeElement.dataset.setNav);
    await page.keyboard.press('End'); const f2 = await page.evaluate(() => document.activeElement.dataset.setNav);
    await page.keyboard.press('ArrowDown'); const f3 = await page.evaluate(() => document.activeElement.dataset.setNav);
    await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter'); await sleep(200);
    x = await idx();
    check(f1 === 'stage' && f2 === 'advanced' && f3 === 'look' && x.current === 'advanced', 'keyboard: arrows, End and Enter on the index', `${f1} ${f2} ${f3} ${x.current}`);
    const ring = await page.evaluate(() => { const b = document.querySelector('[data-set-nav="look"]'); b.focus(); return getComputedStyle(b).outlineStyle; });
    // (focus() from a script does not always count as keyboard focus: Tab into it instead)
    await page.focus('#set-q'); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
    const ring2 = await page.evaluate(() => ({ on: document.activeElement.dataset.setNav || document.activeElement.id, style: getComputedStyle(document.activeElement).outlineStyle, colour: getComputedStyle(document.activeElement).outlineColor }));
    check(ring2.style === 'solid', 'a key of the index shows the focus ring', JSON.stringify({ ring, ring2 }));
    // search across sections
    await page.fill('#set-q', 'opus'); await sleep(250);
    const res = await page.evaluate(() => ({ secs: [...document.querySelectorAll('[data-set-sec]')].filter(s => !s.hidden).map(s => s.dataset.setSec), rows: [...document.querySelectorAll('#tab-impostazioni .set-row')].filter(r => r.offsetParent).map(r => r.querySelector('.lbl').textContent), found: document.querySelector('#set-found').textContent, head: document.querySelector('.set-sec-h:not([hidden])') && [...document.querySelectorAll('[data-set-sec]')].filter(s => !s.hidden).map(s => s.querySelector('.set-sec-h').offsetParent ? s.querySelector('.set-sec-h').textContent : '') }));
    check(res.secs.join() === 'video' && res.rows.includes('Export format') && res.head.join() === 'Video and export', 'search "opus" finds Export format under Video and export', JSON.stringify(res));
    if (shots) await page.screenshot({ path: path.join(shots, 'index-search.png') });
    await page.fill('#set-q', 'zzqqxx'); await sleep(200);
    check(await page.isVisible('#set-empty'), 'a search with no match says so');
    await page.fill('#set-q', 'widget'); await sleep(250);
    const wid = await page.evaluate(() => ({ secs: [...document.querySelectorAll('[data-set-sec]')].filter(s => !s.hidden).map(s => s.dataset.setSec), openDet: [...document.querySelectorAll('details[data-search-open]')].length, stored: localStorage.getItem('coding-misk-cw-open') }));
    check(wid.secs.includes('code') && wid.secs.includes('stage'), 'search "widget" finds code and stage widgets', JSON.stringify(wid));
    await page.press('#set-q', 'Escape'); await sleep(250);
    x = await idx();
    const after = await page.evaluate(() => localStorage.getItem('coding-misk-cw-open'));
    check(x.shown.join() === 'advanced' && x.current === 'advanced' && (await page.inputValue('#set-q')) === '', 'Escape clears the search and shows the open section again', x.shown.join());
    check(after === wid.stored, 'folded parts opened by the search leave the remembered ones alone', `${wid.stored} → ${after}`);
    // Only changed: the code font and a changed oscilloscope screen, nothing else
    await nav('stage');
    await page.selectOption('#set-oscilloscope [data-osc-opt="overlay"]', 'vector'); await sleep(250);
    await page.selectOption('#set-render', 'led'); await sleep(200);
    await page.click('#set-only-mod'); await sleep(250);
    const only = await page.evaluate(() => [...document.querySelectorAll('#tab-impostazioni .set-row, #tab-impostazioni .cw-inst, #tab-impostazioni .cw-checks')].filter(r => r.offsetParent && !r.parentElement.closest('.set-row')).map(r => (r.querySelector('.lbl') || r).textContent.trim()));
    check(JSON.stringify(only.sort()) === JSON.stringify(['Code font', 'Render', 'Screen']), 'Only changed: the code font, the render and the screen', JSON.stringify(only));
    if (shots) await page.screenshot({ path: path.join(shots, 'index-only-changed.png') });
    await page.click('#set-only-mod'); await sleep(200);
    // Reset this section: two presses, the stage's options back, the code font and the language kept
    check(!(await page.isDisabled('#set-reset-sec')), 'Reset this section enabled with changes');
    await page.click('#set-reset-sec'); await sleep(200);
    check((await page.evaluate(() => localStorage.getItem('coding-misk-oscilloscope'))) !== null, 'the first press resets nothing');
    await page.click('#set-reset-sec'); await sleep(400);
    const rs = await page.evaluate(() => ({ osc: localStorage.getItem('coding-misk-oscilloscope'), render: JSON.parse(localStorage.getItem('coding-misk-render') || '"normal"'), font: JSON.parse(localStorage.getItem('coding-misk-code-theme') || '{}').font, lang: document.documentElement.lang, stage: document.querySelector('[data-set-nav="stage"]').dataset.changed }));
    check(rs.osc === null && rs.render === 'normal' && rs.font === 'vt323' && rs.lang === 'en' && rs.stage === '0' && (await page.isDisabled('#set-reset-sec')), 'two presses reset Stage only: the code font and the language kept', JSON.stringify(rs));
    check((await page.inputValue('#set-render')) === 'normal' && (await page.inputValue('#set-oscilloscope [data-osc-opt="overlay"]')) === 'real', 'the Stage controls show their defaults');
    await nav('data');
    check(await page.isHidden('#set-reset-sec'), 'Data and backup has no Reset this section');
    await nav('code'); await page.click('#set-reset-sec'); await page.click('#set-reset-sec'); await sleep(300);
    check((await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-code-theme') || '{}').font || 'jetbrains')) === 'jetbrains', 'Reset this section in Code: the font back to JetBrains Mono');
    // Italian names
    await setLang('it'); await sleep(300);
    const itNames = await page.$$eval('[data-set-nav] .snav-name', b => b.map(x => x.textContent));
    check(itNames.join('|') === 'Aspetto|Codice|Palco|Ascolto e radio|Voci|Video ed export|Decodifica|Dati e backup|Avanzate' && /Ripristina questa scheda/.test(await page.innerText('#set-reset-sec')) && (await page.getAttribute('#set-q', 'placeholder')) === 'Cerca un\'opzione…', 'the index in Italian', itNames.join('|'));
    await setLang('en'); await sleep(300);
    // the Guide's "Show me" opens the card's section
    await page.click('[data-mode="lab"]'); await page.click('[data-tab="guida"]'); await sleep(400);
    await page.click('[data-g-show="code-over"]'); await sleep(900);
    x = await idx();
    check(!(await page.evaluate(() => document.querySelector('#tab-impostazioni').hidden)) && x.current === 'stage' && await page.isVisible('#set-code-over'), 'the Guide\'s Show me opens Settings on the Stage section', `${x.current}`);
    // the language changed from outside while Settings show (the top bar, or wherever the app's language keys are):
    // every text of the page changes without reopening, the section, the search and the scroll stay
    {
      await nav('stage');
      await page.evaluate(() => window.scrollTo(0, document.querySelector('#set-stage-widgets').getBoundingClientRect().top + window.scrollY - 200)); await sleep(200);
      const y0 = await page.evaluate(() => window.scrollY);
      const pick = l => page.evaluate(x => { const b = [...document.querySelectorAll(`[data-lang="${x}"]`)][0]; if (b) b.click(); return !!b; }, l);
      const txt = () => page.evaluate(() => ({ nav: document.querySelector('[data-set-nav="stage"] .snav-name').textContent, title: document.querySelector('#set-title').textContent, count: document.querySelector('#set-count').textContent, hint: document.querySelector('#set-sec-hint').textContent, ph: document.querySelector('#set-q').placeholder, card: document.querySelector('#set-stage-render h3').textContent, cur: document.querySelector('[data-set-nav][aria-current="true"]')?.dataset.setNav, open: !document.querySelector('#tab-impostazioni').hidden, y: window.scrollY }));
      const had = await pick('it'); await sleep(500);
      let L = await txt();
      check(had && L.open && L.nav === 'Palco' && L.title === 'Palco' && /opzioni/.test(L.count) && /palco/i.test(L.hint) && L.ph === 'Cerca un\'opzione…' && L.card === 'Render del palco' && L.cur === 'stage', 'the language changed while Settings show: index, heading, counts, hint, search and cards in Italian at once', JSON.stringify(L));
      check(Math.abs(L.y - y0) < 4, 'the scroll stays where it was', `${y0} → ${L.y}`);
      await page.fill('#set-q', 'oscill'); await sleep(250);
      const res0 = await page.evaluate(() => [...document.querySelectorAll('[data-set-sec]')].filter(s => !s.hidden).map(s => s.dataset.setSec).join());
      await pick('en'); await sleep(500);
      L = await txt();
      const q = await page.inputValue('#set-q'), res = await page.evaluate(() => [...document.querySelectorAll('[data-set-sec]')].filter(s => !s.hidden).map(s => s.dataset.setSec).join());
      check(L.title === 'Results' && q === 'oscill' && res.includes('stage') && res === res0 && L.ph === 'Search an option…', 'with a search open, the language change keeps the search and its results', `${L.title} ${q} ${res0} → ${res}`);
      await page.press('#set-q', 'Escape'); await sleep(200);
    }
    // a phone (layouts-and-navigation D6, D7): the whole list first ("All" open), a section in its place with the
    // sections as a row of tabs and "All" first, "All" again for the list
    const ph = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
    ph.on('pageerror', e => errors.push(e.message));
    await ph.goto(URL); await sleep(3000);
    await ph.evaluate(() => localStorage.removeItem('coding-misk-settings-sec'));
    await ph.click('#open-settings'); await sleep(400);
    const vis = () => ph.evaluate(() => ({ list: !!document.querySelector('.set-nav').offsetParent, all: document.querySelector('.set-nav').classList.contains('snav-all-open'), form: document.querySelector('.set-nav').dataset.form, allKey: !!document.querySelector('.set-nav .snav-all'), main: !!document.querySelector('.set-main').offsetParent, back: !!document.querySelector('#set-back').offsetParent, h: document.querySelector('[data-set-nav="voices"]').getBoundingClientRect().height, wide: document.documentElement.scrollWidth <= innerWidth }));
    let v = await vis();
    check(v.list && v.all && v.form === 'tabs' && v.allKey && !v.main && v.h >= 44 && v.wide, 'phone: the list of sections first ("All" open), entries at least 44 px, no sideways scroll', JSON.stringify(v));
    if (shots) await ph.screenshot({ path: path.join(shots, 'index-phone-list.png') });
    await ph.click('[data-set-nav="voices"]'); await sleep(300);
    v = await vis();
    check(v.list && !v.all && v.form === 'tabs' && v.main && !v.back && await ph.isVisible('#set-phrases') && v.wide && (await ph.getAttribute('[data-set-nav="voices"]', 'aria-selected')) === 'true', 'phone: Voices in place of the list, the sections a row of tabs with "All" first', JSON.stringify(v));
    if (shots) await ph.screenshot({ path: path.join(shots, 'index-phone-voices.png') });
    await ph.click('.set-nav .snav-all'); await sleep(250);
    v = await vis();
    check(v.list && v.all && !v.main && (await ph.evaluate(() => document.activeElement.classList.contains('snav-all'))), 'phone: "All" brings the whole list back, the focus on it', JSON.stringify(v));
    await ph.fill('#set-q', 'tagline'); await sleep(250);
    check(await ph.isVisible('#set-fragments') && !(await ph.evaluate(() => !!document.querySelector('.set-nav').offsetParent)), 'phone: search results under the field');
    await ph.context().close();
  }

  // help texts (settings-polish D3): every row has a help text as the tooltip of its label, in both languages; the two
  // languages differ; the stage widgets card names the Stage visual "Stage" in English
  {
    if (await page.evaluate(() => document.querySelector('#tab-impostazioni').hidden)) { await page.click('#open-settings'); await sleep(400); }
    const rows = () => page.evaluate(() => [...document.querySelectorAll('#tab-impostazioni .set-row')].map(r => { const l = r.querySelector('.lbl'); return { label: l ? l.textContent.trim() : '', title: l ? (l.getAttribute('title') || '').trim() : '', card: (r.closest('.set-card') || {}).id || (r.closest('.set-card') && r.closest('.set-card').querySelector('h3, h2') ? r.closest('.set-card').querySelector('h3, h2').textContent.trim() : '') }; }));
    await setLang('en'); await sleep(400);
    const en = await rows();
    await setLang('it'); await sleep(400);
    const it = await rows();
    const bare = r => !r.title || r.title === r.label;
    check(en.length > 60, 'help texts: the settings page has its rows', String(en.length));
    check(!en.some(bare), 'help texts: every row has a tooltip on its label (English)', en.filter(bare).map(r => `${r.card}/${r.label}`).join('; '));
    check(!it.some(bare), 'help texts: every row has a tooltip on its label (Italian)', it.filter(bare).map(r => `${r.card}/${r.label}`).join('; '));
    check(en.length === it.length && en.every((r, i) => r.title && r.title !== it[i].title), 'help texts: the Italian and English texts differ on every row', en.filter((r, i) => !it[i] || r.title === it[i].title).map(r => r.label).join('; '));
    // no two rows of one card share an Italian label (Lit notes and Lit tokens of Code over)
    const dup = []; const seen = new Map();
    for (const r of it) { const k = `${r.card}|${r.label}`; if (seen.has(k) && /Note accese|Stringhe/.test(r.label)) dup.push(r.label); seen.set(k, 1); }
    check(it.filter(r => r.label === 'Note accese').length === 1 && it.some(r => r.label === 'Stringhe accese'), 'help texts: Lit notes and Lit tokens have different Italian labels');
    const hg = en.find(r => r.label === 'Variants apart');
    check(hg && /hi-hat/.test(hg.title) && /own row/.test(hg.title), 'help texts: "Variants apart" says what it does', hg && hg.title);
    await setLang('en'); await sleep(400);
    const stage = await page.evaluate(() => { const c = [...document.querySelectorAll('#tab-impostazioni .set-card')].find(x => x.querySelector('[data-sw-layer]')); return c ? { text: c.textContent, titles: [...c.querySelectorAll('[title]')].map(x => x.getAttribute('title')).join(' '), layers: [...c.querySelectorAll('[data-sw-layer]')].map(x => x.textContent.trim()) } : null; });
    check(stage && !/Palco/.test(stage.text + stage.titles) && stage.layers.join() === 'Off,Side panels,Big screen', 'English stage widgets card: Off, Side panels, Big screen (stage-app-widgets D6) and no "Palco"', stage && stage.layers.join());
    const kind = await page.evaluate(() => (document.querySelector('[data-out-kind]') || {}).title || '');
    check(!kind || (!/Video runs in real time/.test(kind) && /faster than real time/.test(kind)), 'the audio/video switch says how a video renders', kind);
  }
  check(!errors.length, 'no page errors', errors.slice(0, 3).join(' | '));
  await browser.close();
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})();
