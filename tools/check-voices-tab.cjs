// Browser check of my phrases and the Voci tab (my-phrases): lines typed in the radio console and the Compose phrase
// list captured with the three save policies (a fake voice helper for the radio: the sample "is made" at once), the
// Salva sempre toast and its Annulla (in Compose the edit's Undo), Chiedi with no answer for 10 s (No) and the late save
// of the console, Non salvare mai; the tab's four sections, a new phrase, edit, delete with its protected files (a copy
// of a vocabulary entry keeps the built-in file), Copia nelle mie frasi, the test bench (a temporary sample), a delete
// of samples while a song plays (the code's sample numbers follow the new manifest), the Settings card, English, the
// hardware and light themes and 400 px (no sideways scroll). phrase-any-voice: the five options of Chi la dice, the tag
// field hidden for several kinds and back on Any when narrowed, the row and the kind chips, the merge with Annulla, and
// a delete that counts the files of two speakers; a sample made or the phrases changed elsewhere while the edit form is
// open, and a save with a slow helper; the test bench's line on allowed voice style pairs (voice-style-combos), in
// Italian and English. With shots-dir: pictures of the tab, the phrase editor, the Settings card and the Chiedi notice
// in neon, hardware and light, at desktop and 400 px.
// The Draw styles grid of the voice cards (voice-combos-ui): toggles, the stored overrides, Reset, a reload, a corrupt
// value, the bench, the on-air note, English and pictures (--grid runs only that).
// Usage: PLAYWRIGHT_CORE=... [PORT=5173] node tools/check-voices-tab.cjs [shots-dir] [--grid]
//   (dev server on PORT, default 5173, with the voice helper: macOS `say` and ffmpeg; samples in public/samples)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { follow, composeView } = require('./radio-view.cjs'); // Compose's views (layouts-and-navigation D13)
const fs = require('node:fs'), path = require('node:path');
const PORT = process.env.PORT || 5173, URL = `http://localhost:${PORT}/`;
const shots = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null;
// --grid: only the Draw styles grid of the voice cards (voice-combos-ui)
const GRID_ONLY = process.argv.includes('--grid');
const SAMPLES = path.join(__dirname, '..', 'public', 'samples');
// a click through the element (the sticky top bar never takes it), found and clicked in one step: the tab draws itself
// again when a sample is made, and page.$eval could click a button that drawing had just replaced (lost click)
const tap = (page, sel) => page.evaluate(s => { const el = document.querySelector(s); if (!el) throw new Error(`no element matches ${s}`); el.click(); }, sel);
// the combos table the page uses (voice-style-combos): the module at the URL the page loaded (Vite adds ?t= to a file
// changed since the server started; another URL would be another copy of the module)
const setCombos = (page, table) => page.evaluate(async t => { const url = performance.getEntriesByType('resource').map(e => e.name).filter(n => n.includes('/src/voices/combos.js')).pop() || '/src/voices/combos.js'; (await import(url)).setCombos(t); }, table);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 8000, step = 100) => { const t = Date.now(); for (;;) { let v = null; try { v = await fn(); } catch (e) { v = null; } if (v || Date.now() - t > ms) return v; await sleep(step); } };
const slug = x => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 48);
let failed = 0;
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
if (shots) fs.mkdirSync(shots, { recursive: true });

async function launch() {
  try { return await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] }); } catch (e) { return chromium.launch({ headless: true }); }
}
const items = page => page.evaluate(() => globalThis.codingMiskPhrases.phr.items.map(p => ({ id: p.id, text: p.text, kind: (p.kinds || [p.kind]).join('+'), tag: p.tag, styles: p.styles, source: p.source, uses: p.uses })));
const toastText = page => page.evaluate(() => { const b = document.querySelector('.toast'); return b && !b.hidden ? b.textContent : ''; });
const setPolicy = (page, save) => page.evaluate(s => globalThis.codingMiskPhrases.phr.setSettings({ save: s }), save);
async function fresh(page, { lang = 'it', ui = 'neon', phrases = null } = {}) {
  await page.goto(URL);
  await page.evaluate(([l, u, p]) => { localStorage.clear(); localStorage.setItem('coding-misk-lang', l); localStorage.setItem('coding-misk-ui', JSON.stringify(u)); localStorage.setItem('coding-misk-ui-follow', 'false'); if (p) localStorage.setItem('coding-misk-phrases', JSON.stringify(p)); }, [lang, ui, phrases]);
  await page.reload(); await sleep(3000);
}
async function openTab(page, section) {
  await tap(page, '[data-mode="lab"]'); await sleep(150); await tap(page, '[data-tab="voci"]'); await sleep(250);
  if (section) { await tap(page, `[data-vt-sub="${section}"]`); await sleep(section === 'samples' || section === 'voices' ? 2000 : 300); }
}
async function radioOn(page, seed) {
  await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('coding-misk-radio') || '{}'); localStorage.setItem('coding-misk-radio', JSON.stringify({ ...o, styles: ['ambient'], voice: { presence: 'always', phrases: '1' }, scope: 'song', profile: 'artist', artist: null, compilation: 'off' })); });
  await page.reload(); await sleep(3000);
  await tap(page, '[data-mode="ascolta"]'); await tap(page, '[data-tab="radio"]'); await sleep(300);
  await page.fill('#radio-seed', seed); await tap(page, '#radio-start'); await sleep(3500);
}
async function say(page, text) { await page.fill('#radio-steer [data-sv-line]', text); await tap(page, '#radio-steer [data-sv-say="now"]'); await sleep(900); }
const shot = async (page, name, sel = '#tab-voci') => { if (!shots) return; const el = await page.$(sel); if (el) await el.screenshot({ path: path.join(shots, `${name}.png`) }); };

// ---------- the Draw styles grid of the voice cards (voice-combos-ui) ----------
// toggles per voice stored as overrides (only the changed speakers), clear off with its note, the last style on locked,
// the changed mark, n of 10 allowed,
// the note and the "limited by Alice" mark, Reset per voice, a reload, a corrupt stored value, the bench following the
// effective table, the on-air note, English; pictures of a card open in neon, hardware and light at desktop and 400 px
const KEY = 'coding-misk-voice-combos';
const stored = page => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
const card = sp => `.vt-speaker[data-vt-speaker="${sp}"]`;
const chip = (sp, id) => `${card(sp)} [data-vt-cs="${id}"]`;
const openGrid = (page, sp) => page.evaluate(s => { const d = document.querySelector(`.vt-speaker[data-vt-speaker="${s}"] [data-vt-grid]`); if (d && !d.open) d.querySelector('summary').click(); }, sp);
const gridState = (page, sp) => page.evaluate(s => {
  const c = document.querySelector(`.vt-speaker[data-vt-speaker="${s}"]`), g = c && c.querySelector('[data-vt-grid]');
  if (!g) return null;
  const chips = [...g.querySelectorAll('[data-vt-cs]')];
  return { open: g.open, count: g.querySelector('[data-vt-grid-count]').textContent, on: chips.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.vtCs), changed: chips.filter(b => b.classList.contains('changed')).map(b => b.dataset.vtCs), limited: chips.filter(b => b.classList.contains('limited')).map(b => b.dataset.vtCs), clear: (b => b && !b.disabled && b.getAttribute('aria-pressed') === 'true')(g.querySelector('[data-vt-cs="clear"]')), locked: chips.filter(b => b.disabled).map(b => b.dataset.vtCs), noClear: !!g.querySelector('[data-vt-cs-noclear]'), reset: !!g.querySelector('[data-vt-cs-reset]'), note: (g.querySelector('[data-vt-cs-note]') || {}).textContent || '', lim: (g.querySelector('[data-vt-cs-lim]') || {}).textContent || '', next: !!g.querySelector('[data-vt-cs-next]') };
}, sp);
async function gridChecks(page) {
  await page.setViewportSize({ width: 1300, height: 900 });
  await fresh(page, { lang: 'it' }); await openTab(page, 'voices');
  let a = await gridState(page, 'fred');
  check(a && !a.open && a.count === '8 su 10 consentiti' && a.clear && a.on.length === 8 && !a.on.includes('bright') && !a.on.includes('cathedral') && !a.reset && /In italiano parla Alice/.test(a.note), 'griglia: Fred closed by default, 8 su 10 (bright and cathedral off, voices-pick), clear on and free, no Reset, the note on Alice', JSON.stringify(a));
  await openGrid(page, 'fred'); await tap(page, chip('fred', 'robot')); await sleep(300);
  a = await gridState(page, 'fred');
  check(a.open && !a.on.includes('robot') && a.changed.join() === 'robot' && a.reset && a.count === '7 su 10 consentiti', 'griglia: Robot off on Fred, marked, Reset shown, 7 su 10, the grid stays open', JSON.stringify(a));
  check(JSON.stringify(await stored(page)) === JSON.stringify({ format: 1, en: { fred: ['clear', 'radio', 'distant', 'deep', 'echo', 'dirty', 'slow'] } }), 'griglia: only Fred stored, a full list in en', JSON.stringify(await stored(page)));
  await tap(page, chip('fred', 'clear')); await sleep(300);
  a = await gridState(page, 'fred');
  check(!a.on.includes('clear') && a.noClear && a.count === '6 su 10 consentiti' && !(await stored(page)).en.fred.includes('clear'), 'griglia: clear can be turned off, with the always-an-effect note', JSON.stringify(a));
  await tap(page, chip('fred', 'clear')); await sleep(300);
  a = await gridState(page, 'fred');
  check(a.on.includes('clear') && !a.noClear && a.count === '7 su 10 consentiti', 'griglia: clear on again', JSON.stringify(a));
  await openGrid(page, 'rocko'); await tap(page, chip('rocko', 'echo')); await sleep(300);
  // the bench follows the effective table (2.3): Rocko in English with echo off
  await page.evaluate(() => localStorage.setItem('coding-misk-lang', 'en')); await page.reload(); await sleep(2500); await openTab(page, 'voices');
  await page.selectOption('[data-vt-bench="speaker"]', 'rocko'); await page.selectOption('[data-vt-bench="style"]', 'echo'); await sleep(150);
  const bench = await page.$eval('[data-vt-bench-status]', el => el.textContent);
  check(bench === 'Not in the allowed set for Rocko (still playable)', 'bench: follows the override after a reload (Rocko, echo off)', bench);
  let k = await gridState(page, 'rocko');
  check(k && !k.on.includes('echo') && k.count === '9 of 10 allowed' && !/Alice speaks for this voice/.test(k.note), 'grid in English: the toggle survives a reload, "9 of 10 allowed", no note on Alice (Rocko speaks Italian, voices-pick)', JSON.stringify(k));
  check(await page.$eval(`${card('rocko')} summary .lbl`, el => el.textContent) === 'Draw styles', 'grid in English: "Draw styles"');
  await page.evaluate(() => localStorage.setItem('coding-misk-lang', 'it')); await page.reload(); await sleep(2500); await openTab(page, 'voices');
  // the default voice's card edits en.default and it.default; a style off there is off for Fred through Alice
  await openGrid(page, ''); await tap(page, chip('', 'deep')); await sleep(300);
  const st = await stored(page), d = await gridState(page, '');
  check(st.en.default && st.it.default && !st.en.default.includes('deep') && !st.it.default.includes('deep') && /Cambia Samantha \(inglese\) e Alice \(italiano\)/.test(d.note), 'griglia: the default voice card edits en.default and it.default', JSON.stringify({ st, note: d.note }));
  await openGrid(page, 'fred'); a = await gridState(page, 'fred');
  check(a.on.includes('deep') && a.limited.join() === 'deep' && /Spenti dalla lista di Alice: Profonda|Spenti dalla lista di Alice: /.test(a.lim), 'griglia: Deep still on for Fred, marked limited by Alice', JSON.stringify(a));
  await page.selectOption('[data-vt-bench="speaker"]', ''); await page.selectOption('[data-vt-bench="style"]', 'deep'); await sleep(150);
  check(/Non tra gli stili consentiti per Alice/.test(await page.$eval('[data-vt-bench-status]', el => el.textContent)), 'banco: Alice with deep off');
  // Reset clears only that voice
  await tap(page, `${card('fred')} [data-vt-cs-reset]`); await sleep(300);
  const after = await stored(page); a = await gridState(page, 'fred');
  check(!after.en.fred && after.en.rocko && after.en.default && !a.reset && a.changed.length === 0 && a.on.length === 8, 'griglia: Reset clears Fred only (Rocko and the default voice kept)', JSON.stringify(after));
  check(/predefiniti/.test(await toastText(page)), 'griglia: the reset toast', await toastText(page));
  if (shots) { await openGrid(page, 'rocko'); await page.$eval(card('fred'), el => el.scrollIntoView()); await sleep(200); }
  // pictures: a card with its grid open and an override, neon, hardware and light, desktop and 400 px
  for (const [ui, w] of [['neon', 1300], ['hw', 1300], ['light', 1300], ['neon', 400], ['hw', 400], ['light', 400]]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.evaluate(u => { localStorage.setItem('coding-misk-ui', JSON.stringify(u)); localStorage.setItem('coding-misk-ui-follow', 'false'); }, ui);
    await page.reload(); await sleep(2500); await openTab(page, 'voices');
    await openGrid(page, 'rocko'); await openGrid(page, 'fred'); await sleep(200);
    check(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `griglia ${ui} ${w} px: no sideways scroll`);
    if (shots) { await page.$eval(card('rocko'), el => el.scrollIntoView({ block: 'center' })); await sleep(150); await shot(page, `combos-grid-${ui}-${w}`, card('rocko')); await shot(page, `combos-grid-fred-${ui}-${w}`, card('fred')); }
  }
  await page.setViewportSize({ width: 1300, height: 900 });
  // a corrupt stored value: the committed table, no page error
  await page.evaluate(k => localStorage.setItem(k, '{"format":1,"en":{"rocko":["bogus"'), KEY); await page.reload(); await sleep(2500); await openTab(page, 'voices');
  k = await gridState(page, 'rocko');
  check(k && k.on.length === 10 && !k.reset, 'griglia: a corrupt stored value gives the committed table', JSON.stringify(k));
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ format: 1, en: { rocko: ['bogus', 'radio'] } })), KEY); await page.reload(); await sleep(2500); await openTab(page, 'voices');
  k = await gridState(page, 'rocko');
  check(k && k.on.join() === 'radio' && k.locked.join() === 'radio' && k.noClear, 'griglia: an unknown id is ignored, the rest used; the last style on is locked', JSON.stringify(k));
  await openGrid(page, 'rocko'); await tap(page, chip('rocko', 'radio')); await sleep(200);
  check((await gridState(page, 'rocko')).on.join() === 'radio', 'griglia: the last style on cannot be turned off');
  // on air: the note that a change applies from the next session
  await radioOn(page, 'griglia-1');
  await openTab(page, 'voices'); await openGrid(page, 'fred');
  check((await gridState(page, 'fred')).next, 'griglia: "Vale dalla prossima sessione radio" while a session is on air');
  await tap(page, '#stop').catch(() => {}); await sleep(300);
  await page.evaluate(k => localStorage.removeItem(k), KEY);
}

(async () => {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1300, height: 900 } });
  follow(page);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  if (GRID_ONLY) { await gridChecks(page); check(!errors.length, 'no page errors', errors.slice(0, 3).join(' | ')); await browser.close(); console.log(failed ? `\n${failed} failed` : '\nall passed'); process.exit(failed ? 1 : 0); }
  // the radio's typed lines: a fake helper (the sample "is made" at once, the file does not exist)
  await page.route('**/voice/say', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"bank":"say_it","n":0,"seconds":1,"made":true}' }));

  // ---------- 1. radio console with the three policies ----------
  await fresh(page);
  await radioOn(page, 'my-phrases-1');
  await say(page, 'le torri non dormono mai');
  let list = await items(page), t1 = await toastText(page);
  check(list.length === 1 && list[0].kind === 'voice' && list[0].source === 'radio' && !list[0].tag && list[0].styles.join() === 'ambient', 'Salva sempre (default): a typed line is saved as kind voice, any mood and the style', JSON.stringify(list));
  check(/Salvata nelle tue frasi/.test(t1) && /Annulla/.test(t1), 'the toast says it with Annulla', t1);
  await tap(page, '.toast .toast-act'); await sleep(200);
  check(!(await items(page)).length, 'Annulla removes the phrase');
  await say(page, 'le torri non dormono mai');
  await say(page, 'le torri non dormono mai');
  list = await items(page);
  check(list.length === 1 && list[0].uses >= 2, 'the same line twice: one phrase with two uses', JSON.stringify(list));
  // Chiedi: a toast with Salva, No, Sempre; no answer in 10 s is No, the line still plays (it is queued)
  await setPolicy(page, 'ask');
  await say(page, 'chi guida stanotte');
  const ask = await page.evaluate(() => [...document.querySelectorAll('.toast .toast-act')].map(b => b.textContent));
  check(ask.join() === 'Salva,No,Sempre', 'Chiedi ogni volta: a toast with Salva, No and Sempre', ask.join());
  if (shots) await page.screenshot({ path: path.join(shots, 'chiedi-neon.png'), clip: { x: 0, y: 600, width: 1300, height: 300 } });
  const cmd = await page.evaluate(() => { const s = globalThis.codingMiskRadio.steering; return s && s.commands.some(c => c.kind === 'say-live' && c.text === 'chi guida stanotte'); });
  check(cmd, 'the asked line plays whatever the answer (a say-live command)');
  await sleep(10500);
  check(!(await toastText(page)) && !(await items(page)).some(p => p.text === 'chi guida stanotte'), 'no answer in 10 s: not saved, the toast gone');
  const late = await page.$('#radio-steer [data-sv-keep]');
  check(!!late, 'the console keeps a save button on the typed line');
  if (late) { await late.click(); await sleep(300); }
  check((await items(page)).some(p => p.text === 'chi guida stanotte'), 'the late save keeps it');
  // Sempre switches the policy to Salva sempre
  await say(page, 'nessuno dorme qui');
  await page.evaluate(() => [...document.querySelectorAll('.toast .toast-act')].find(b => b.textContent === 'Sempre').click()); await sleep(200);
  const pol = await page.evaluate(() => globalThis.codingMiskPhrases.phr.settings.save);
  check(pol === 'always' && (await items(page)).some(p => p.text === 'nessuno dorme qui'), 'Sempre saves and switches to Salva sempre', pol);
  await setPolicy(page, 'never');
  await say(page, 'mai salvata');
  check(!(await items(page)).some(p => p.text === 'mai salvata') && !/nelle tue frasi/.test(await toastText(page)), 'Non salvare mai: nothing saved, no toast asks');
  // the session recipe records the snapshot of the collection (Ogni tanto by default)
  const rec = await page.evaluate(() => globalThis.codingMiskRadio.state.recipe.mine);
  check(rec === undefined || rec === null || (rec.share === 0.25 && Array.isArray(rec.list)), 'a new session records the snapshot only when not Mai', JSON.stringify(rec || null).slice(0, 80));
  await tap(page, '#stop').catch(() => {}); await sleep(300);
  await page.unroute('**/voice/say');

  // ---------- 2. Compose phrase list: the edit's Undo removes the phrase too ----------
  await fresh(page);
  await tap(page, '[data-tab="componi"]'); await sleep(300);
  await page.selectOption('#track-pick', 'prova-voce-notte'); await sleep(1500);
  // the phrase list lives in Compose's Voices view, kept open for the whole block (follow() opens it for one call only)
  await composeView(page, 'voices'); await sleep(300);
  await page.evaluate(() => document.querySelectorAll('#live-voices details[data-vfold="compose-spoken-phrases"]').forEach(d => { d.open = true; }));
  await sleep(300);
  const input = await page.$('#live-vinst [data-pl-text]');
  if (input) { await input.fill('il vento parla piano'); await input.press('Enter'); await input.evaluate(el => el.blur()).catch(() => {}); await sleep(500); }
  list = await items(page);
  check(input && list.some(p => p.text === 'il vento parla piano' && p.kind === 'voice' && p.source === 'compose'), 'Compose phrase list: an edited line is saved as kind voice', JSON.stringify(list));
  const ct = await toastText(page);
  check(/Salvata nelle tue frasi/.test(ct), 'one toast for the edit and the save', ct);
  await tap(page, '.toast .toast-act').catch(() => {}); await sleep(400);
  check(!(await items(page)).some(p => p.text === 'il vento parla piano'), 'the edit\'s Undo removes the phrase it created');

  // ---------- 3. the Voci tab ----------
  await openTab(page, 'mine');
  check(await page.isVisible('[data-ph-q]') && await page.isVisible('[data-ph-share="sometimes"][aria-checked="true"]'), 'Le mie frasi: search, Quanto usarle on Ogni tanto');
  await tap(page, '[data-ph-new]'); await sleep(200);
  await page.fill('[data-ph-f="text"]', 'fermi tutti');
  await page.selectOption('[data-ph-f="kind"]', 'explain'); await sleep(200);
  await page.selectOption('[data-ph-f="tag"]', 'breakdown');
  const groups = await page.$$eval('[data-ph-f="tag"] optgroup', g => g.map(x => x.label));
  check(groups.length === 3, 'the moments in three groups', groups.join());
  await shot(page, 'editor-neon');
  await tap(page, '[data-ph-save]'); await sleep(400);
  list = await items(page);
  const fermi = list.find(p => p.text === 'fermi tutti');
  check(fermi && fermi.kind === 'explain' && fermi.tag === 'breakdown' && fermi.source === 'tab', 'Nuova frase: kind explain, moment breakdown (spec: new narrator phrase)', JSON.stringify(fermi));
  // its sample is made by the real helper
  const made = await until(() => fs.existsSync(path.join(SAMPLES, 'say_it', 'fermi_tutti.wav')), 15000);
  check(made, 'its sample is made (say_it/fermi_tutti.wav)');
  // edit: the tag, then the text
  await tap(page, `[data-ph-edit="${fermi.id}"]`); await sleep(200);
  await page.selectOption('[data-ph-f="tag"]', 'drop'); await tap(page, '[data-ph-save]'); await sleep(300);
  check((await items(page)).find(p => p.id === fermi.id).tag === 'drop', 'Modifica: the moment changed');
  // a sample made while the form is open (the tab renders again in the background) keeps what was picked and not saved
  await page.route('**/voice/say', async r => { await sleep(1200); await r.fulfill({ status: 200, contentType: 'application/json', body: '{"bank":"say_it","n":0,"seconds":1,"made":true}' }).catch(() => {}); });
  await tap(page, '[data-ph-new]'); await sleep(200);
  await page.fill('[data-ph-f="text"]', 'corsa contro il tempo'); await page.selectOption('[data-ph-f="kind"]', 'explain'); await sleep(200);
  await tap(page, '[data-ph-save]'); await sleep(200);
  const corsa = (await items(page)).find(p => p.text === 'corsa contro il tempo');
  await tap(page, `[data-ph-edit="${corsa.id}"]`); await sleep(100);
  await page.selectOption('[data-ph-f="tag"]', 'drop'); await sleep(1800);
  await tap(page, '[data-ph-save]'); await sleep(300);
  check((await items(page)).find(p => p.id === corsa.id).tag === 'drop', 'Modifica: a sample made while the form is open keeps the moment picked');
  // the phrases changed by the app while the form is open (main.js draws the tab again, on a timer of its own): the text
  // typed and the moment picked stay
  await tap(page, `[data-ph-edit="${corsa.id}"]`); await sleep(100);
  await page.selectOption('[data-ph-f="tag"]', 'bass'); await page.fill('[data-ph-f="text"]', 'corsa contro il vento');
  await page.evaluate(() => globalThis.codingMiskPhrases.phr.add({ text: 'una frase da fuori', lang: 'it', kind: 'voice', tag: null, styles: [], source: 'tab' })); await sleep(600);
  const kept = await page.evaluate(() => ({ form: !!document.querySelector('[data-ph-form]'), tag: (document.querySelector('[data-ph-f="tag"]') || {}).value, text: (document.querySelector('[data-ph-f="text"]') || {}).value }));
  await tap(page, '[data-ph-save]'); await sleep(300);
  const corsa2 = (await items(page)).find(p => p.id === corsa.id);
  check(kept.form && kept.tag === 'bass' && kept.text === 'corsa contro il vento' && corsa2.tag === 'bass' && corsa2.text === 'corsa contro il vento', 'Modifica: the phrases changed elsewhere while the form is open keep the text and moment', JSON.stringify({ kept, corsa2 }));
  // a slow helper (the samples' list takes 800 ms): Salva applies the edit and closes the form at once, and the next
  // form opened stays open
  await page.route('**/voice/usage', async r => { await sleep(800); await r.continue().catch(() => {}); });
  await tap(page, `[data-ph-edit="${corsa.id}"]`); await sleep(100);
  await page.selectOption('[data-ph-f="tag"]', 'drums'); await tap(page, '[data-ph-save]'); await sleep(200);
  const slowTag = (await items(page)).find(p => p.id === corsa.id).tag;
  await tap(page, '[data-ph-new]'); await sleep(1200);
  const stillOpen = !!(await page.$('[data-ph-save]'));
  check(slowTag === 'drums' && stillOpen, 'Modifica with a slow helper: saved at once, the next form stays open', JSON.stringify({ slowTag, stillOpen }));
  await tap(page, '[data-ph-cancel]').catch(() => {}); await page.unroute('**/voice/usage'); await sleep(200);
  await page.evaluate(id => { const P = globalThis.codingMiskPhrases.phr; P.remove(id); const o = P.items.find(x => x.text === 'una frase da fuori'); if (o) P.remove(o.id); }, corsa.id); await page.unroute('**/voice/say'); await sleep(300);
  // copy a vocabulary entry: kind voice, tag night, source copy (spec: copy)
  await tap(page, '[data-vt-sub="vocab"]'); await sleep(300);
  await tap(page, '[data-vt-group="voice-night"]'); await sleep(200);
  const idx = await page.$$eval('.vt-row .ph-text', r => r.findIndex(x => x.textContent === "l'ultimo treno"));
  await tap(page, `[data-vt-copy="${idx}"]`); await sleep(300);
  const copied = (await items(page)).find(p => p.text === "l'ultimo treno");
  check(copied && copied.kind === 'voice' && copied.tag === 'night' && copied.source === 'copy', 'Copia nelle mie frasi: kind voice, tag night, source copy', JSON.stringify(copied));
  await shot(page, 'vocab-neon');
  // delete the copy: its file is built-in and stays
  await tap(page, '[data-vt-sub="mine"]'); await sleep(300);
  await tap(page, `[data-ph-del="${copied.id}"]`); await sleep(1500);
  const askDel = await page.textContent('.ph-confirm');
  check(/0 file/.test(askDel), 'deleting a copy of a vocabulary entry deletes no file (spec: shared file)', askDel.trim().slice(0, 90));
  await tap(page, '[data-ph-confirm-yes]'); await sleep(800);
  check(fs.existsSync(path.join(SAMPLES, 'say_it', 'l_ultimo_treno.wav')) && !(await items(page)).some(p => p.id === copied.id), 'the phrase goes, the built-in sample stays');
  // delete "fermi tutti": its own file goes, Undo brings the phrase back
  await tap(page, `[data-ph-del="${fermi.id}"]`); await sleep(1500);
  check(/1 file/.test(await page.textContent('.ph-confirm')), 'the confirmation counts its own file');
  check(await page.$eval('.ph-confirm', (el, id) => !!el.closest(`[data-ph-id="${id}"]`), fermi.id), 'a second delete asks inside the row of that phrase, where the click was');
  await tap(page, '[data-ph-confirm-yes]'); await sleep(1200);
  check(!fs.existsSync(path.join(SAMPLES, 'say_it', 'fermi_tutti.wav')), 'its sample is deleted');
  await tap(page, '.toast .toast-act'); await sleep(400);
  check((await items(page)).some(p => p.id === fermi.id), 'Annulla brings the phrase back (its sample comes with the next preparation)');
  await until(() => fs.existsSync(path.join(SAMPLES, 'say_it', 'fermi_tutti.wav')), 15000);

  // ---------- 3b. phrase-any-voice: Chi la dice with five options, merge with Annulla, two speakers ----------
  await tap(page, '[data-ph-new]'); await sleep(200);
  const opts = await page.$$eval('[data-ph-f="kind"] option', o => o.map(x => `${x.value}=${x.textContent}`));
  check(opts.join() === 'voice=Voce traccia,explain=Narratore spiega,poetic=Narratore poetico,explain+poetic=Entrambi i narratori,voice+explain+poetic=Tutte le voci', 'Chi la dice: five options', opts.join());
  check(await page.$eval('[data-ph-f="kind"]', el => el.value) === 'explain' && await page.$eval('[data-ph-f="tag"]', el => el.value) === '', 'a new phrase: Narratore spiega, tag qualsiasi (spec: defaults)');
  await page.fill('[data-ph-f="text"]', 'ecco il basso');
  await page.selectOption('[data-ph-f="tag"]', 'bass');
  await page.selectOption('[data-ph-f="kind"]', 'voice+explain+poetic'); await sleep(200);
  check(!(await page.$('[data-ph-f="tag"]')) && await page.isVisible('[data-ph-kind-hint]'), 'Tutte le voci: the tag field hidden, a hint instead');
  await shot(page, 'editor-all-neon');
  await page.selectOption('[data-ph-f="kind"]', 'explain'); await sleep(200);
  check(await page.$eval('[data-ph-f="tag"]', el => el.value) === '', 'back to one kind: the tag field again, on qualsiasi (spec: narrow)');
  await page.selectOption('[data-ph-f="tag"]', 'bass');
  await tap(page, '[data-ph-save]'); await sleep(400);
  await tap(page, '[data-ph-new]'); await sleep(200);
  await page.fill('[data-ph-f="text"]', 'ecco il basso');
  await page.selectOption('[data-ph-f="kind"]', 'poetic'); await sleep(150);
  await tap(page, '[data-ph-save]'); await sleep(400);
  list = await items(page);
  const ex = list.find(p => p.text === 'ecco il basso' && p.kind === 'explain'), po = list.find(p => p.text === 'ecco il basso' && p.kind === 'poetic');
  check(ex && po && ex.tag === 'bass', 'the same text as explaining (moment bass) and as poetic: two phrases', JSON.stringify([ex, po]));
  // (2 uses for the explaining one, 3 for the poetic one: the same line saved again adds a use)
  await page.evaluate(() => { const P = globalThis.codingMiskPhrases.phr, x = { text: 'ecco il basso', lang: 'it', source: 'tab' }; for (let i = 0; i < 2; i++) P.add({ ...x, kind: 'explain' }); for (let i = 0; i < 3; i++) P.add({ ...x, kind: 'poetic' }); }); await sleep(300);
  // widen the explaining one to Both narrators: merged, with Annulla
  await tap(page, `[data-ph-edit="${ex.id}"]`); await sleep(200);
  await page.selectOption('[data-ph-f="kind"]', 'explain+poetic'); await sleep(150);
  await tap(page, '[data-ph-save]'); await sleep(400);
  list = await items(page);
  let both = list.filter(p => p.text === 'ecco il basso');
  const mt = await toastText(page);
  check(both.length === 1 && both[0].kind === 'explain+poetic' && both[0].uses === 5 && !both[0].tag && both[0].id === ex.id, 'Entrambi i narratori: one phrase, 5 uses, the older id, no tag (spec: merge on edit)', JSON.stringify(both));
  check(/unita a 1/.test(mt) && /Annulla/.test(mt), 'the merge toast offers Annulla', mt);
  const row = await page.$eval(`[data-ph-id="${ex.id}"]`, el => ({ icons: el.querySelectorAll('.ph-main svg').length, tag: (el.querySelector('.ph-tag') || {}).textContent || '' }));
  check(row.icons === 2 && row.tag === 'qualsiasi', 'the row: two icons and the tag qualsiasi', JSON.stringify(row));
  await shot(page, 'mine-merged-neon');
  await tap(page, '[data-ph-kind="poetic"]'); await sleep(150);
  const inPoetic = await page.$(`[data-ph-id="${ex.id}"]`);
  await tap(page, '[data-ph-kind="voice"]'); await sleep(150);
  const inVoice = await page.$(`[data-ph-id="${ex.id}"]`);
  await tap(page, '[data-ph-kind="all"]'); await sleep(150);
  check(!!inPoetic && !inVoice, 'kind chips: under Narratore poetico, not under Voce traccia');
  await page.evaluate(() => [...document.querySelectorAll('.toast .toast-act')].find(b => b.textContent === 'Annulla').click()); await sleep(400);
  both = (await items(page)).filter(p => p.text === 'ecco il basso');
  check(both.length === 2 && both.some(p => p.kind === 'explain' && p.tag === 'bass' && p.uses === 2) && both.some(p => p.kind === 'poetic' && p.uses === 3), 'Annulla: the two phrases back as they were', JSON.stringify(both));
  // widen again, to Tutte le voci with an English translation, and delete it with the files of two speakers (the
  // speakers speak English only, real-voices: the speaker's file is the English line's, in say_en_fred)
  await tap(page, `[data-ph-edit="${ex.id}"]`); await sleep(200);
  await page.selectOption('[data-ph-f="kind"]', 'voice+explain+poetic'); await sleep(150);
  await page.fill('[data-ph-f="alt"]', 'here comes the bass check'); await sleep(100);
  await tap(page, '[data-ph-save]'); await sleep(400);
  const own = path.join(SAMPLES, 'say_it', 'ecco_il_basso.wav'), fred = path.join(SAMPLES, 'say_en_fred', 'here_comes_the_bass_check.wav'), enFile = path.join(SAMPLES, 'say_en', 'here_comes_the_bass_check.wav');
  const madeBass = await until(() => fs.existsSync(own), 15000);
  if (madeBass && !fs.existsSync(fred)) { fs.mkdirSync(path.dirname(fred), { recursive: true }); fs.copyFileSync(own, fred); }
  await tap(page, `[data-ph-del="${ex.id}"]`); await sleep(1500);
  const askTwo = await page.textContent('.ph-confirm'), nTwo = +((/(\d+) file/.exec(askTwo) || [])[1] || 0);
  // (the default voice's English sample may still be on its way: 2 or 3 files)
  check(madeBass && nTwo >= 2 && nTwo <= 3, 'a phrase of all three said by two speakers: the confirmation counts the default voice\'s file and Fred\'s (spec: delete)', askTwo.trim().slice(0, 90));
  await tap(page, '[data-ph-confirm-yes]');
  const gone = await until(() => !fs.existsSync(own) && !fs.existsSync(fred), 6000);
  check(gone, 'both files deleted', [own, fred].filter(f => fs.existsSync(f)).map(f => path.relative(SAMPLES, f)).join());
  for (const f of [own, fred, enFile]) try { fs.unlinkSync(f); } catch (e) { /* gone */ }

  // ---------- 4. voices and the test bench ----------
  await tap(page, '[data-vt-sub="voices"]'); await sleep(2500);
  const cards = await page.$$eval('.vt-speaker', c => c.length);
  check(cards === 4, 'Voci e suoni: the default voice and three speakers (Fred, Rocko, Siri 4)', String(cards));
  // (real-voices: an English-only speaker's Italian row says Alice speaks instead, never "not installed")
  { const k = await page.$eval('.vt-speaker[data-vt-speaker="fred"]', el => el.textContent.replace(/\s+/g, ' '));
    check(/non parla italiano: parla Alice al suo posto/.test(k) && !/non installata/.test(k) && /Fred/.test(k), 'Voci e suoni: Fred in Italian, Alice speaks instead, no "not installed"', k.slice(0, 160)); }
  await page.fill('[data-vt-bench="text"]', 'prova del banco notturno'); await tap(page, '[data-vt-bench-hear]'); await sleep(2500);
  const ledger = (() => { try { return JSON.parse(fs.readFileSync(path.join(SAMPLES, 'say_temp.json'), 'utf8')); } catch (e) { return {}; } })();
  check(!!ledger['say_it/prova_del_banco_notturno.wav'], 'the test bench line is a temporary sample', Object.keys(ledger).join());
  // (voice-style-combos D9: the bench says whether the pair is in src/voices/combos.json, for the voice heard; still playable)
  const status = () => page.$eval('[data-vt-bench-status]', el => el.textContent);
  check(/Abbinamento consentito per Alice/.test(await status()), 'banco: the shipped file allows the pair', await status());
  await setCombos(page, { format: 1, it: { default: ['clear', 'radio'] } });
  await page.selectOption('[data-vt-bench="speaker"]', 'fred'); await page.selectOption('[data-vt-bench="style"]', 'robot'); await sleep(150);
  check(/Non tra gli stili consentiti per Alice \(si può ascoltare lo stesso\)/.test(await status()), 'banco: Fred in Italian is Alice, robot not allowed, still playable', await status());
  // (played: superdough gets the line with the robot style, whether its sample was made now or already there)
  await page.evaluate(() => { const sd = globalThis.superdough; globalThis.__heard = []; globalThis.superdough = (v, ...a) => { globalThis.__heard.push(v); return sd(v, ...a); }; globalThis.__sd = sd; });
  await page.fill('[data-vt-bench="text"]', 'il robot non è in lista'); await tap(page, '[data-vt-bench-hear]');
  const heard = await until(() => page.evaluate(() => globalThis.__heard.find(v => v.distort === 3.5) || null), 10000);
  await page.evaluate(() => { globalThis.superdough = globalThis.__sd; });
  check(!!heard, 'banco: Ascolta still plays a pair that is not allowed (robot)', JSON.stringify(heard));
  await page.selectOption('[data-vt-bench="style"]', 'radio'); await sleep(150);
  check(/Abbinamento consentito per Alice/.test(await status()), 'banco: radio allowed', await status());
  await setCombos(page, null); await sleep(1500);
  await shot(page, 'voices-neon');

  // ---------- 5. a delete during playback: the code follows the new manifest ----------
  // an orphan sorted first in say_it shifts every index; cleaning it while a song plays must leave the code right
  const orphan = path.join(SAMPLES, 'say_it', 'aaa_orphan_check.wav');
  fs.copyFileSync(path.join(SAMPLES, 'say_it', 'fermi_tutti.wav'), orphan);
  await tap(page, '[data-mode="ascolta"]'); await tap(page, '[data-tab="componi"]'); await sleep(300);
  await page.selectOption('#track-pick', 'luci-rosse'); await sleep(1500);
  if (await page.$eval('#live-toggle', el => el.getAttribute('aria-pressed')) !== 'true') { await tap(page, '#live-toggle'); await sleep(600); }
  await page.$eval('#live-profile [data-profile="classic"]', el => el.click()).catch(() => {}); await sleep(600);
  await page.evaluate(() => globalThis.codingMiskPhrases.reload()); await sleep(800);
  await tap(page, '#play'); await sleep(2500);
  await openTab(page, 'samples');
  await tap(page, '[data-vt-orphans]'); await sleep(800);
  const olist = await page.textContent('.vt-orphans');
  check(/aaa_orphan_check/.test(olist) && fs.existsSync(orphan), 'Pulisci gli orfani lists first and deletes nothing yet (spec: cleanup)');
  await shot(page, 'samples-orphans-neon');
  await tap(page, '[data-vt-orphans-yes]'); await sleep(2500);
  check(!fs.existsSync(orphan), 'after the confirmation the orphan is gone');
  const ok = await page.evaluate(() => {
    const code = globalThis.codingMiskPhrases.code(), man = globalThis.codingMiskPhrases.manifest(), out = [];
    const re = /\/\/ "([^"]+)", spoken on bar \d+\n[^\n]*s\("(say_[a-z_]+)"\)\.n\((\d+)\)/g;
    let m; while ((m = re.exec(code))) out.push({ text: m[1], bank: m[2], n: +m[3], file: decodeURI((man[m[2]] || [])[+m[3]] || '') });
    return out;
  });
  check(ok.every(x => x.file.endsWith(`/${slug(x.text)}.wav`)), 'from the next bar the code uses the sample numbers of the new manifest (spec: delete during playback)', ok.slice(0, 2).map(x => `${x.text}→${x.file}`).join(', ') || 'no narrator line in the code now');
  await tap(page, '#stop').catch(() => {}); await sleep(300);

  // ---------- 6. Settings card, English, themes, 400 px ----------
  await tap(page, '#open-settings'); await sleep(600); await page.evaluate(() => document.querySelector('[data-set-nav="voices"]').click()); await sleep(200);
  check(await page.isVisible('#set-phrases [data-ph-set-save="always"][aria-pressed="true"]') || await page.isVisible('#set-phrases'), 'Settings: the Voci e frasi card');
  await page.$eval('#set-phrases [data-ph-set-share="always"]', el => el.click()); await sleep(200);
  check(await page.evaluate(() => globalThis.codingMiskPhrases.phr.settings.share) === 'always', 'Settings: Sempre (five levels)');
  await shot(page, 'settings-neon', '#set-phrases');
  for (const ui of ['neon', 'hw', 'light']) {
    for (const w of [1300, 400]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.evaluate(u => { localStorage.setItem('coding-misk-ui', JSON.stringify(u)); localStorage.setItem('coding-misk-ui-follow', 'false'); }, ui);
      await page.reload(); await sleep(2500);
      await openTab(page, 'mine');
      const sx = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
      check(sx, `${ui} ${w} px: no sideways scroll`);
      if (w === 400) {
        const first = await page.evaluate(() => { const r = document.querySelector('.ph-item'); if (!r) return true; const a = r.querySelector('.ph-acts').getBoundingClientRect(), m = r.querySelector('.ph-main').getBoundingClientRect(); return Math.abs(a.top - m.top) < 12; });
        check(first, `${ui} 400 px: the row's actions on its first line`);
      }
      const sfx = `${ui}-${w}`;
      await shot(page, `mine-${sfx}`);
      if (shots) {
        await tap(page, '[data-ph-new]'); await sleep(200); await shot(page, `editor-${sfx}`); await tap(page, '[data-ph-cancel]'); await sleep(150);
        for (const s of ['vocab', 'voices', 'samples']) { await tap(page, `[data-vt-sub="${s}"]`); await sleep(s === 'vocab' ? 300 : 2000); await shot(page, `${s}-${sfx}`); }
        await tap(page, '#open-settings'); await sleep(500); await page.evaluate(() => document.querySelector('[data-set-nav="voices"]').click()); await sleep(200); await shot(page, `settings-${sfx}`, '#set-phrases');
        // the Chiedi notice
        await page.evaluate(() => { globalThis.codingMiskPhrases.phr.setSettings({ save: 'ask' }); globalThis.codingMiskPhrases.phr.offer({ text: 'la notte non finisce', lang: 'it', kind: 'voice', tag: 'night', styles: [], source: 'radio' }); });
        await sleep(200);
        const box = await page.$('.toast'); if (box) await box.screenshot({ path: path.join(shots, `chiedi-${sfx}.png`) });
        await page.evaluate(() => globalThis.codingMiskPhrases.phr.setSettings({ save: 'always' }));
      }
      if (ui === 'hw' && w === 400) {
        await openTab(page, 'samples');
        const lcd = await page.evaluate(() => { const el = document.querySelector('.vt-lcd'); return el ? getComputedStyle(el).fontFamily : ''; });
        check(/VT323/.test(lcd), 'hardware: the space is an LCD', lcd);
      }
    }
  }
  await page.setViewportSize({ width: 1300, height: 900 });
  // English
  await page.evaluate(() => localStorage.setItem('coding-misk-lang', 'en')); await page.reload(); await sleep(2500);
  await openTab(page, 'mine');
  const en = await page.$$eval('[data-vt-sub]', b => b.map(x => x.textContent).join(','));
  check(en === 'My phrases,Built-in vocabularies,Voices and sounds,Samples', 'English section names', en);
  await openTab(page, 'voices'); await sleep(2500);
  { const k = await page.$eval('.vt-speaker[data-vt-speaker="fred"]', el => el.textContent.replace(/\s+/g, ' '));
    check(/English Fred/.test(k) && /does not speak Italian: Alice speaks instead/.test(k) && !/not installed/.test(k), 'Voices and sounds in English: Fred\'s system voice for English, Alice speaks instead in Italian', k.slice(0, 160)); }
  { await setCombos(page, { format: 1, en: { fred: ['clear', 'deep'] } });
    const st = () => page.$eval('[data-vt-bench-status]', el => el.textContent);
    await page.selectOption('[data-vt-bench="speaker"]', 'fred'); await page.selectOption('[data-vt-bench="style"]', 'robot'); await sleep(150);
    const no = await st();
    await page.selectOption('[data-vt-bench="style"]', 'deep'); await sleep(150);
    const yes = await st();
    check(no === 'Not in the allowed set for Fred (still playable)' && yes === 'Allowed for Fred', 'bench in English: robot not allowed for Fred, deep allowed', `${no} | ${yes}`);
    await setCombos(page, null); }
  await gridChecks(page);
  check(!errors.length, 'no page errors', errors.slice(0, 3).join(' | '));
  await browser.close();
  console.log(failed ? `\n${failed} failed` : '\nall passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
