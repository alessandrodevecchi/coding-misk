// Browser checks for the Styles and Artists tabs (#35).
// Usage: PLAYWRIGHT_CORE=... node tools/check-library.cjs [shots-dir]   (dev server on PORT, default 5173)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { follow } = require('./radio-view.cjs');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
const shots = process.argv[2];

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 }, acceptDownloads: true });
  const page = follow(await ctx.newPage());
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5173}/`); await sleep(4000);
  await page.evaluate(() => { localStorage.removeItem('coding-misk-styles'); localStorage.removeItem('coding-misk-artists'); });
  await page.reload(); await sleep(4000);

  // Styles tab: every style opens with tempo, progressions and instruments
  await page.click('[data-mode="lab"]'); await page.click('[data-tab="stili"]'); await sleep(300);
  const ids = await page.$$eval('#tab-stili [data-open]', xs => xs.map(x => x.dataset.open));
  check(ids.length >= 16, `the Styles tab lists the styles (${ids.length})`);
  let bad = [];
  for (const id of ids) {
    await page.click(`#tab-stili [data-open="${id}"]`);
    const txt = await page.innerText('#tab-stili .lib-sheet');
    if (!/BPM/.test(txt) || !/drums|bass|pad|hook/i.test(txt) || !(await page.$('#tab-stili .progs div'))) bad.push(id);
  }
  check(!bad.length, 'every style sheet shows tempo, progressions and instruments', bad.join(', '));
  await page.click('#tab-stili [data-open="synthwave"]');
  if (shots) await (await page.$('#tab-stili')).screenshot({ path: path.join(shots, 'styles-sheet.png') });

  // duplicate and edit
  await page.click('#st-dup'); await sleep(200);
  const dupId = await page.$eval('#tab-stili [data-text="id"]', x => x.value);
  await page.fill('#tab-stili [data-text="name.en"]', 'Night Drive'); await page.press('#tab-stili [data-text="name.en"]', 'Tab');
  await page.fill('#tab-stili [data-num="tempo.1"]', '124'); await page.press('#tab-stili [data-num="tempo.1"]', 'Tab'); await sleep(200);
  if (shots) await (await page.$('#tab-stili')).screenshot({ path: path.join(shots, 'styles-form.png') });
  await page.click('#st-save'); await sleep(300);
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await sleep(300);
  check(await page.$(`#tab-radio [data-style="${dupId}"]`) !== null && (await page.innerText(`#tab-radio [data-style="${dupId}"]`)) === 'Night Drive', 'a duplicated and edited style appears in the radio chips', dupId);
  const builtinTempo = await page.evaluate(() => fetch('/styles/synthwave.json').then(r => r.ok ? r.json() : null).catch(() => null));

  // invalid edit: reversed tempo
  await page.click('[data-mode="lab"]'); await page.click('[data-tab="stili"]'); await page.click(`#tab-stili [data-open="${dupId}"]`); await page.click('#st-edit'); await sleep(200);
  await page.fill('#tab-stili [data-num="tempo.0"]', '150'); await page.press('#tab-stili [data-num="tempo.0"]', 'Tab'); await sleep(200);
  const err = await page.innerText('#tab-stili .lib-sheet');
  check(/reversed range/.test(err) && await page.isDisabled('#st-save'), 'a reversed tempo shows its error and blocks saving');
  await page.click('#st-cancel');

  // export, then import in a clean browser
  await page.click(`#tab-stili [data-open="${dupId}"]`);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#st-export')]);
  const file = path.join(os.tmpdir(), `style-${Date.now()}.json`); await dl.saveAs(file);
  const exported = JSON.parse(fs.readFileSync(file, 'utf8'));
  const page2 = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
  await page2.goto(`http://localhost:${process.env.PORT || 5173}/`); await sleep(4000); await page2.click('[data-mode="lab"]'); await page2.click('[data-tab="stili"]');
  const [chooser] = await Promise.all([page2.waitForEvent('filechooser'), page2.click('#st-import')]);
  await chooser.setFiles(file); await sleep(500);
  const imported = await page2.evaluate(id => (JSON.parse(localStorage.getItem('coding-misk-styles') || '[]')).find(x => x.id === id), exported.id);
  check(imported && JSON.stringify(imported) === JSON.stringify(exported), 'export then import gives the same style');

  // Artists tab: cards, character sheet, duplicate and edit, new face
  await page.click('[data-mode="lab"]'); await page.click('[data-tab="artisti"]'); await sleep(300);
  const arts = await page.$$eval('#tab-artisti [data-open]', xs => xs.map(x => x.dataset.open));
  check(arts.length >= 6 && await page.$$eval('#tab-artisti .art-card img.portrait', xs => xs.every(i => i.naturalWidth > 0)), `the Artists tab shows the artists with portraits (${arts.length})`);
  await page.click('#tab-artisti [data-open="horizon"]'); await sleep(200);
  const sheetTxt = await page.innerText('#tab-artisti .lib-sheet');
  check(/Wake Horizon/.test(sheetTxt) && /Avicii/.test(sheetTxt) && /Progressive house/i.test(sheetTxt), 'the character sheet shows name, inspired by and favourite style');
  if (shots) await (await page.$('#tab-artisti')).screenshot({ path: path.join(shots, 'artist-sheet.png') });
  await page.click('#ar-dup'); await sleep(200);
  const before = await page.getAttribute('#tab-artisti .lib-sheet img.portrait', 'src');
  await page.click('#ar-face'); await sleep(200);
  check(await page.getAttribute('#tab-artisti .lib-sheet img.portrait', 'src') !== before, 'new face changes the portrait');
  await page.fill('#tab-artisti [data-text="name"]', 'Sunrise Test'); await page.press('#tab-artisti [data-text="name"]', 'Tab');
  await page.fill('#tab-artisti [data-num="quirks.no-guitars"]', '1'); await page.press('#tab-artisti [data-num="quirks.no-guitars"]', 'Tab'); await sleep(200);
  if (shots) await (await page.$('#tab-artisti')).screenshot({ path: path.join(shots, 'artist-form.png') });
  await page.click('#ar-save'); await sleep(300);
  const savedArt = await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-artists') || '[]').find(a => a.name === 'Sunrise Test'));
  check(savedArt && savedArt.quirks && savedArt.quirks['no-guitars'] === 1, 'a duplicated artist is saved with its changes');

  // radio: picking an artist sets styles and sliders, the song names the artist, a slider makes it custom
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await sleep(300);
  await page.click('#tab-radio [data-artist="night-owl"]'); await sleep(200);
  const picked = await page.$$eval('#tab-radio [data-style][aria-pressed="true"]', xs => xs.map(x => x.dataset.style).sort().join(','));
  check(picked === 'berlin-techno,dark-cyberpunk,industrial', 'picking an artist selects its favourite styles', picked);
  await page.fill('#radio-seed', 'artist'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(5000);
  const card = await page.innerText('#radio-now');
  const rec = await page.evaluate(() => codingMiskRadio.state.recipe);
  check(/Night Owl/.test(card) && rec.options.artist && rec.options.artist.id === 'night-owl', 'the song on air names the artist and the session records it');
  if (shots) await (await page.$('#tab-radio')).screenshot({ path: path.join(shots, 'radio-artist.png') });
  await page.evaluate(() => { const el = document.getElementById('radio-energy'); el.value = 0.9; el.dispatchEvent(new Event('input', { bubbles: true })); });
  check(await page.getAttribute('#tab-radio [data-artist=""]', 'aria-pressed') === 'true', 'moving a slider makes the session custom');
  await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(300);

  // Compose: a new song from an artist opens unsaved, plays as a live build, and can be saved
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="componi"]'); await sleep(300);
  // (new-song-panel: Nuovo brano opens the panel; the artist in its quick row, then Genera)
  if ((await page.getAttribute('#tr-new', 'aria-expanded')) !== 'true') { await page.click('#tr-new'); await sleep(300); }
  await page.selectOption('#ns-artist', 'dreamer'); await sleep(200); await page.click('#ns-generate'); await sleep(1200);
  const title = await page.inputValue('#track-title'), dirtyTxt = await page.innerText('#dirty');
  check(title && dirtyTxt.trim().length > 0, 'a new song from an artist opens in Compose, unsaved', `${title} · ${dirtyTxt}`);
  await page.click('#play'); await sleep(5000);
  const ev = await page.evaluate(() => { const e = document.querySelector('strudel-editor').editor; return { err: String(e.repl.state.evalError || ''), started: e.repl.scheduler.started }; });
  check(ev.started && !ev.err, 'it plays as a live build without errors');
  await page.click('#stop');
  const libN = await page.evaluate(() => (JSON.parse(localStorage.getItem('coding-misk-library') || '{"tracks":[]}').tracks || []).length);
  await page.click('#tr-save'); await sleep(300);
  check(await page.evaluate(() => (JSON.parse(localStorage.getItem('coding-misk-library') || '{"tracks":[]}').tracks || []).length) === libN + 1, 'it can be saved to the library');

  check(!errors.length, 'no page errors', errors.slice(0, 3).join(' | '));
  await browser.close();
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})();
