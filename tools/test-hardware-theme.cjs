// Requires playwright-core and Google Chrome. Set PLAYWRIGHT_CORE to the playwright-core path (see AGENTS.md).
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.argv[2];
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5173}/`); await sleep(5000);
  await page.click('[data-uitheme="hw"]'); await sleep(500);
  // the faders of the Sound parts (voice-full-controls D17): drag and keyboard move the narrator's value, the same value
  // the track panel's knob shows
  {
    const ok = (c, name, extra = '') => console.log(`${c ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`);
    await page.evaluate(() => localStorage.setItem('coding-misk-voice-folds', JSON.stringify({ 'compose-narrator-sound': true })));
    await page.click('[data-mode="ascolta"]').catch(() => {}); await page.click('[data-tab="componi"]'); await sleep(300);
    await page.selectOption('#track-pick', 'example-voices'); await sleep(1500);
    if ((await page.getAttribute('#live-toggle', 'aria-pressed')) !== 'true') { await page.click('#live-toggle'); await sleep(400); }
    await page.click('#live-profile [data-profile="classic"]'); await sleep(1200);
    const sel = '#live-narrator-parts [data-vs-ctl="pitch"]';
    ok(await page.isVisible(`${sel} .fader`) && !(await page.isVisible(`${sel} .knob`)), 'the Sound part shows faders, not knobs');
    const f = await page.$(`${sel} .fader`); await f.evaluate(el => el.scrollIntoView({ block: 'center' })); await sleep(200);
    const b = await f.boundingBox();
    await page.mouse.move(b.x + 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width * 0.2, b.y + b.height / 2, { steps: 4 }); await page.mouse.up(); await sleep(500);
    const pitch = () => page.evaluate(() => { const v = globalThis.codingMiskPatterns.compose().T.tracks.find(x => x.type === 'voice'); return v && v.settings.pitch; });
    const p1 = await pitch();
    ok(p1 > 0.5 && p1 < 1, 'dragging the fader sets the narrator pitch', String(p1));
    await page.focus(`${sel} input`); await page.keyboard.press('ArrowRight'); await sleep(400);
    const p2 = await pitch();
    ok(Math.abs(p2 - p1 - 0.05) < 1e-9, 'the keyboard moves the same value', `${p1} → ${p2}`);
    const ti = await page.evaluate(() => globalThis.codingMiskPatterns.compose().T.tracks.findIndex(x => x.type === 'voice'));
    await page.click(`#arr-grid [data-trk="${ti}"]`); await sleep(500);
    const panel = await page.evaluate(ti => { const i = document.querySelector(`#track-panel [data-ptrk="${ti}"] [data-set="pitch"]`); return i ? +i.value : null; }, ti);
    ok(panel === null || Math.abs(panel - p2) < 1e-9, 'the track panel knob shows the same value', `${panel} / ${p2}`);
    if (OUT) await (await page.$('#live-voices')).screenshot({ path: OUT + '-voices-faders.png' });
  }
  // hardware-compact: the Volume fader and a knob beside its label in the track panel, the player bar at 52 px
  const ok = (c, name, extra = '') => console.log(`${c ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`);
  await page.locator('#track-pick').selectOption('luci-rosse'); await sleep(1500);
  // the first open track panel with a Volume (the full view shows the tracks of the selected section)
  const ti = await page.evaluate(() => { const h = [...document.querySelectorAll('#track-panel [data-ptrk]')].find(x => x.querySelector('[data-ctl="gain"]') && x.querySelector('[data-ctl] > .knob')); return h ? +h.dataset.ptrk : -1; });
  const host = `#track-panel [data-ptrk="${ti}"]`;
  const gainOf = () => page.evaluate(h => { const i = document.querySelector(`${h} input[data-set="gain"]`), o = document.querySelector(`${h} [data-ctl="gain"] output`); return { v: +i.value, out: o ? o.textContent.trim() : '', song: globalThis.codingMiskPatterns.compose().T.tracks[+document.querySelector(h).dataset.ptrk].settings.gain }; }, host);
  const gf = page.locator(`${host} [data-ctl="gain"] > .fader`);
  ok(await gf.isVisible() && !(await page.locator(`${host} [data-ctl="gain"] > .knob`).count()), 'the Volume is a fader, not a knob');
  await gf.scrollIntoViewIfNeeded(); const fb = await gf.boundingBox();
  await page.mouse.move(fb.x + fb.width * .8, fb.y + fb.height / 2); await page.mouse.down(); await page.mouse.move(fb.x + fb.width * .25, fb.y + fb.height / 2, { steps: 6 }); await page.mouse.up(); await sleep(400);
  const g1 = await gainOf();
  ok(Math.abs(g1.v - .25) < .03 && Math.abs(g1.song - g1.v) < 1e-9, 'dragging the Volume fader sets the track volume', JSON.stringify(g1));
  ok(g1.out.includes(String(Math.round(g1.v * 100))), 'the display shows the dragged volume', g1.out);
  await page.focus(`${host} input[data-set="gain"]`); await page.keyboard.press('ArrowRight'); await sleep(300);
  const g2 = await gainOf();
  ok(g2.v > g1.v && Math.abs(g2.song - g2.v) < 1e-9, 'the keyboard moves the Volume', `${g1.v} → ${g2.v}`);
  // a knob control: the knob on the left of its label, a drag up raises the value
  const kc = await page.evaluate(h => { const c = [...document.querySelectorAll(`${h} [data-ctl]`)].find(c => c.querySelector(':scope > .knob') && c.dataset.ctl !== 'cutoff'); return `${h} [data-ctl="${c.dataset.ctl}"]`; }, host);
  const lay = await page.evaluate(kc => { const c = document.querySelector(kc), k = c.querySelector(':scope > .knob'), l = c.querySelector('.lbl'), o = c.querySelector('output'); const r = e => e.getBoundingClientRect(); return { knobLeft: r(k).right <= r(l).left + 1 && r(k).right <= r(o).left + 1, h: Math.round(r(c).height), knob: Math.round(r(k).width) }; }, kc);
  ok(lay.knobLeft && lay.h <= 70, 'the knob sits beside its label and display', JSON.stringify(lay));
  const knob = page.locator(`${kc} > .knob`); await knob.scrollIntoViewIfNeeded();
  const before = await page.inputValue(`${kc} input`), outBefore = await page.evaluate(kc => document.querySelector(`${kc} output`).textContent.trim(), kc);
  const b = await knob.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 - 40, { steps: 8 }); await page.mouse.up(); await sleep(300);
  const after = await page.inputValue(`${kc} input`);
  const outR = await page.evaluate(kc => document.querySelector(`${kc} output`).textContent.trim(), kc);
  ok(+after > +before && outR !== outBefore, 'dragging a knob up raises its value and the display', `${kc}: ${before} → ${after}, ${outBefore} → ${outR}`);
  await page.focus(`${kc} input`); await page.keyboard.press('ArrowLeft'); await sleep(300);
  ok(+(await page.inputValue(`${kc} input`)) < +after, 'the keyboard moves the knob', await page.inputValue(`${kc} input`));
  const pbar = await page.evaluate(() => Math.round(document.querySelector('#pbar').getBoundingClientRect().height));
  ok(pbar === 52, 'the player bar is 52 px', String(pbar));
  await page.click('#play'); await sleep(2000);
  await page.click('[data-scene-i="3"]').catch(() => {}); await sleep(3000);
  if (OUT) await page.screenshot({ path: OUT + '-top.png' });
  const code = await page.evaluate(() => document.querySelector('strudel-editor').editor.code.includes('analyze("bass")'));
  const leds = await page.evaluate(() => [...document.querySelectorAll('.act')].map(l => l.style.getPropertyValue('--lv')).join(','));
  ok(code, 'the song plays with the bass analysed');
  ok(leds.split(',').some(v => +v > 0), 'an activity LED is lit while playing');
  if (OUT) { await page.evaluate(h => document.querySelector(h).scrollIntoView({ block: 'start' }), host); await sleep(800); await page.screenshot({ path: OUT + '-panel.png' }); }
  console.log(JSON.stringify({ before, after, code, leds, errs, ui: await page.evaluate(() => document.documentElement.dataset.ui) }));
  await browser.close();
})();
