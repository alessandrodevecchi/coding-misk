// Browser checks for the settings page (#31): gear, theme and language, radio defaults, export format
// (Opus export of a short song), the growth shapes tried and available (shape-search), the chooser on air
// (radio-chooser-versions), backup export and import, reset; the ALU theme and its variant (theme-alu).
// Usage: PLAYWRIGHT_CORE=... PORT=5173 node tools/check-settings.cjs [shots-dir]   (dev server on PORT, default 5173)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { pickUi } = require('./ui-menu.cjs');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
const shots = process.argv[2], URL = `http://localhost:${process.env.PORT || 5173}/`;
if (shots) fs.mkdirSync(shots, { recursive: true });

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 1100 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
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
  // the light theme (light-theme): third button, saved, Follow the system (light or dark preference), a theme button turns it off
  const ui = () => page.evaluate(() => ({ ui: document.documentElement.dataset.ui, scheme: getComputedStyle(document.documentElement).colorScheme, saved: JSON.parse(localStorage.getItem('coding-misk-ui')), follow: JSON.parse(localStorage.getItem('coding-misk-ui-follow')) }));
  await page.click('#tab-impostazioni [data-set-ui="light"]'); await sleep(200);
  let u = await ui();
  check(u.ui === 'light' && u.scheme === 'light' && u.saved === 'light' && (await page.getAttribute('#ui-menu [data-uitheme="light"]', 'aria-pressed')) === 'true', 'light theme from the settings, light colour scheme, the menu\'s button lit', JSON.stringify(u));
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.click('#tab-impostazioni [data-set-ui-follow="1"]'); await sleep(200);
  u = await ui();
  check(u.ui === 'neon' && u.follow === true, 'Follow the system with a dark system: neon', JSON.stringify(u));
  await page.emulateMedia({ colorScheme: 'light' }); await sleep(200);
  check((await ui()).ui === 'light', 'Follow the system: the system turns light, the app follows');
  await page.reload(); await sleep(2500);
  check((await ui()).ui === 'light', 'Follow the system kept after a reload');
  await pickUi(page, 'hw'); await sleep(200);
  u = await ui();
  check(u.ui === 'hw' && u.follow === false, 'a theme button turns Follow the system off', JSON.stringify(u));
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
  // the ALU theme (theme-alu): the fourth button, its variant row only with ALU, Dark and System, a reload with no flash,
  // the Alu code theme with Automatic, the variant row in Settings
  const alu = () => page.evaluate(() => ({ ui: document.documentElement.dataset.ui, alu: document.documentElement.dataset.alu || '', saved: JSON.parse(localStorage.getItem('coding-misk-ui')), tone: JSON.parse(localStorage.getItem('coding-misk-ui-alu')),
    bg: getComputedStyle(document.body).backgroundColor, font: getComputedStyle(document.body).fontFamily, code: getComputedStyle(document.querySelector('.edhost')).backgroundColor }));
  await page.click('#open-menu'); await sleep(150);
  check(await page.isHidden('#ui-menu-alu'), 'the ALU variant row is hidden while another theme is on');
  await page.click('#ui-menu [data-uitheme="alu"]'); await sleep(700);   // the body's background fades in .4 s
  let a = await alu();
  check(a.ui === 'alu' && a.alu === '' && a.saved === 'alu' && a.bg === 'rgb(230, 230, 226)' && /DM Sans/.test(a.font) && a.code === 'rgb(10, 10, 10)' && await page.isVisible('#ui-menu-alu'),
    'ALU from the menu: light grey body, DM Sans, the black Alu code theme, the variant row shown', JSON.stringify(a));
  await page.click('#ui-menu [data-alu-tone="dark"]'); await sleep(700);
  a = await alu();
  check(a.ui === 'alu' && a.alu === 'dark' && a.tone === 'dark' && a.bg === 'rgb(20, 20, 20)' && (await page.getAttribute('#ui-menu [data-alu-tone="dark"]', 'aria-pressed')) === 'true', 'ALU dark: stored, dark body', JSON.stringify(a));
  await page.emulateMedia({ colorScheme: 'light' });
  await page.click('#ui-menu [data-alu-tone="system"]'); await sleep(250);
  check((await alu()).alu === '', 'ALU System with a light system: light');
  await page.emulateMedia({ colorScheme: 'dark' }); await sleep(250);
  check((await alu()).alu === 'dark', 'ALU System: the system turns dark, ALU follows');
  await page.emulateMedia({ colorScheme: null });
  await page.click('#ui-menu [data-alu-tone="dark"]'); await sleep(150);
  await page.addInitScript(() => { document.addEventListener('readystatechange', () => { if (document.readyState === 'interactive') globalThis.__aluAtParse = document.documentElement.dataset.alu || 'none'; }); });
  await page.reload(); await sleep(2500);
  check((await page.evaluate(() => globalThis.__uiAtParse)) === 'alu' && (await page.evaluate(() => globalThis.__aluAtParse)) === 'dark', 'a reload starts in ALU dark before the app runs (no flash)', await page.evaluate(() => `${globalThis.__uiAtParse} ${globalThis.__aluAtParse}`));
  if (!(await page.isVisible('#tab-impostazioni'))) { await page.click('#open-settings'); await sleep(300); }
  check((await page.$$('#tab-impostazioni [data-set-alu-tone]')).length === 3, 'Settings shows the ALU variant row while ALU is on');
  await page.click('#tab-impostazioni [data-set-alu-tone="light"]'); await sleep(250);
  a = await alu();
  check(a.alu === '' && a.tone === 'light', 'ALU light from the Settings row', JSON.stringify(a));
  await page.click('#tab-impostazioni [data-set-ui="light"]'); await sleep(250);
  check((await page.$$('#tab-impostazioni [data-set-alu-tone]')).length === 0 && (await alu()).alu === '', 'another theme hides the variant row and drops data-alu');
  await pickUi(page, 'alu'); await sleep(200);
  if (shots) await page.screenshot({ path: path.join(shots, 'alu-settings.png') });
  await pickUi(page, 'light'); await sleep(200);
  // 390 px: the panel across the bar, inside the window
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(300);
  await page.click('#open-menu'); await sleep(200);
  const ph = await page.evaluate(() => { const r = document.querySelector('#ui-menu').getBoundingClientRect(); return { left: r.left, right: innerWidth - r.right, over: document.documentElement.scrollWidth > innerWidth }; });
  check(ph.left >= 4 && ph.right >= 4 && !ph.over, 'at 390 px the panel fits the window, no sideways scroll', JSON.stringify(ph));
  if (shots) await page.screenshot({ path: path.join(shots, 'menu-390.png'), clip: { x: 0, y: 0, width: 390, height: 360 } });
  await page.keyboard.press('Escape'); await page.setViewportSize({ width: 1300, height: 1100 }); await pickUi(page, 'neon'); await sleep(300);
  if (!(await page.isVisible('#tab-impostazioni'))) { await page.click('#open-settings'); await sleep(300); }

  // radio defaults and export format
  await page.selectOption('#tab-impostazioni [data-radio-opt="transition"]', 'morph'); await sleep(100);
  await page.selectOption('#set-radio-look', 'sonar'); await sleep(100);
  await page.selectOption('#set-format', 'opus'); await sleep(100);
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
  await page.click('#open-settings'); await sleep(300);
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
  await page.click('#tab-impostazioni [data-set-lang="it"]'); await sleep(300);
  check(/forme di crescita provate/i.test(await page.innerText('#set-advanced')) && (await page.inputValue('#set-shape-cap')) === '12', 'in Italian, the value kept');
  await page.click('#tab-impostazioni [data-set-lang="en"]'); await sleep(300);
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
  check((await page.inputValue('#set-air-chooser')) === 'normal-1' && !('chooser' in (await clipRecipe())), 'an unknown stored chooser reads as Normal v1');
  await page.selectOption('#set-air-chooser', 'radio-1'); await sleep(150);
  await page.click('#tab-impostazioni [data-set-lang="it"]'); await sleep(300);
  check((await page.innerText('#set-shape-count')).startsWith(`Forme di crescita disponibili: ${counts.len} (`) && (await page.$$eval('#set-air-chooser option', o => o.map(x => x.textContent))).includes('Normale v1 (attuale)') && /Scelta delle mosse in onda/i.test(await page.innerText('#set-advanced')), 'in Italian: the shapes line and the chooser');
  if (shots) await (await page.$('#set-advanced')).screenshot({ path: path.join(shots, 'advanced-it.png') });
  await page.click('#tab-impostazioni [data-set-lang="en"]'); await sleep(300);
  await page.click('#open-settings'); await sleep(300);

  // Opus export of a short song
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="brani"]'); await sleep(300);
  // the user's song is past page 1 (20 songs a page, #67): a search brings it to page 1
  await page.fill('#sv-q', 'short'); await sleep(400);
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#songs [data-song-id="u-short"] [data-act="export"]')]);
  check(/\.(webm|ogg)$/.test(dl.suggestedFilename()), 'Opus export downloads a small file', dl.suggestedFilename());

  // backup: export, then import into a clean browser (the library is saved a moment after a change: wait for it)
  for (let i = 0; i < 40 && !(await page.evaluate(() => /u-short/.test(localStorage.getItem('coding-misk-library') || ''))); i++) await sleep(250);
  await page.click('#open-settings'); await sleep(300);
  // (the export above also saves its timeline, a JSON file, 400 ms after the audio: the backup is taken by its name)
  const [bk] = await Promise.all([page.waitForEvent('download', { predicate: d => /backup/.test(d.suggestedFilename()), timeout: 30000 }), page.click('#set-export')]);
  const file = path.join(os.tmpdir(), `coding-misk-backup-${Date.now()}.json`);
  await bk.saveAs(file);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  check(data.format === 'coding-misk/backup' && data.data['coding-misk-library'] && !data.data['coding-misk-draft'] && data.data['coding-misk-air-chooser'] === 'radio-1', 'backup holds the library and the chooser on air, not the working state', `${data.format} keys: ${Object.keys(data.data || {}).join(', ')}`);
  const p2 = await (await browser.newContext({ viewport: { width: 1300, height: 1100 } })).newPage();
  p2.on('pageerror', e => errors.push(e.message));
  await p2.goto(URL); await sleep(3000);
  await p2.click('#open-settings'); await sleep(300);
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
    if (!(await page.isVisible('#set-decode-all'))) { await page.click('#open-settings'); await sleep(300); }
    const tip = await page.getAttribute('label.set-dc-all', 'title'), off = !(await page.isChecked('#set-decode-all'));
    await page.check('#set-decode-all');
    await page.reload(); await sleep(2500);
    if (!(await page.isVisible('#set-decode-all'))) { await page.click('#open-settings'); await sleep(300); }
    check(off && /every stored Decode analysis/.test(tip) && /20 kB per minute/.test(tip) && !(await page.isChecked('#set-decode-all')), '"Include all Decode analyses": off by default, its tooltip, off again after a reload', tip);
  }

  // reset: two presses
  await page.click('#set-reset'); await sleep(200);
  check(await page.evaluate(() => !!localStorage.getItem('coding-misk-library')), 'first press does not reset');
  await Promise.all([page.waitForNavigation(), page.click('#set-reset')]); await sleep(2500);
  check(await page.evaluate(() => !localStorage.getItem('coding-misk-library') || !JSON.parse(localStorage.getItem('coding-misk-library')).tracks.some(x => x.id === 'u-short')), 'second press clears the data');

  // help texts (settings-polish D3): every row has a help text as the tooltip of its label, in both languages; the two
  // languages differ; the stage widgets card names the Stage visual "Stage" in English
  {
    if (await page.evaluate(() => document.querySelector('#tab-impostazioni').hidden)) { await page.click('#open-settings'); await sleep(400); }
    const rows = () => page.evaluate(() => [...document.querySelectorAll('#tab-impostazioni .set-row')].map(r => { const l = r.querySelector('.lbl'); return { label: l ? l.textContent.trim() : '', title: l ? (l.getAttribute('title') || '').trim() : '', card: (r.closest('.set-card') || {}).id || (r.closest('.set-card') && r.closest('.set-card').querySelector('h3, h2') ? r.closest('.set-card').querySelector('h3, h2').textContent.trim() : '') }; }));
    await page.click('#tab-impostazioni [data-set-lang="en"]'); await sleep(400);
    const en = await rows();
    await page.click('#tab-impostazioni [data-set-lang="it"]'); await sleep(400);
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
    await page.click('#tab-impostazioni [data-set-lang="en"]'); await sleep(400);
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
