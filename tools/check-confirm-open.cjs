// Opening another song over unsaved changes (fix-32, #96): the toast asks with an "Open anyway" button and stays 8 s; a
// second pick within that time still opens; the radio's Open in Compose asks before the radio stops (it played on and
// the button went grey); the notes of Compose's Voices group in the body font at 12 px (ALU), its link at the far right.
// Requires playwright-core and Google Chrome (PLAYWRIGHT_CORE, see AGENTS.md). Dev server on PORT (default 5173).
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { follow, composeView } = require('./radio-view.cjs');
const { pickUi } = require('./ui-menu.cjs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const ok = (c, name, extra = '') => { if (!c) fails++; console.log(`${c ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); };
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = follow(await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage());
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5173}/`); await sleep(5000);
  const toast = () => page.evaluate(() => { const b = document.querySelector('.toast'); return b && !b.hidden ? { text: b.textContent, btn: !!b.querySelector('.toast-act') } : null; });
  const songId = () => page.evaluate(() => document.getElementById('track-pick').value);
  const dirty = async () => { await page.fill('#track-title', `prova ${Date.now() % 1000}`); await sleep(200); };
  await page.click('[data-tab="componi"]'); await sleep(400);
  await page.selectOption('#track-pick', 'luci-rosse'); await sleep(1500);
  // 1. the dropdown over unsaved changes: toast with the button, nothing opened; the button opens
  await dirty();
  await page.selectOption('#track-pick', 'settimo-cielo'); await sleep(400);
  let tt = await toast();
  ok(tt && tt.btn && (await songId()) === 'luci-rosse', 'a pick over unsaved changes asks with a button and opens nothing', JSON.stringify(tt));
  await sleep(5500);
  ok(!!(await toast()), 'the toast is still there after 5.5 s');
  await page.click('.toast .toast-act'); await sleep(1500);
  ok((await songId()) === 'settimo-cielo', 'Open anyway opens the picked song', await songId());
  // 2. a second pick within 8 s opens too
  await dirty();
  await page.selectOption('#track-pick', 'luci-rosse'); await sleep(2500);
  await page.selectOption('#track-pick', 'luci-rosse'); await sleep(1500);
  ok((await songId()) === 'luci-rosse', 'a second pick within the toast time opens', await songId());
  // 3. the radio's Open in Compose over unsaved changes: the radio plays on until Open anyway
  await dirty();
  await page.click('[data-mode="ascolta"]').catch(() => {}); await page.click('[data-tab="radio"]'); await sleep(800);
  await page.click('#radio-start'); await sleep(7000);
  const on = () => page.evaluate(() => !!(globalThis.codingMiskRadio && globalThis.codingMiskRadio.on));
  ok(await on(), 'the radio plays');
  await page.click('#radio-open'); await sleep(600);
  tt = await toast();
  ok(tt && tt.btn && (await on()), 'Open in Compose asks first and the radio plays on', JSON.stringify(tt));
  ok(!(await page.isDisabled('#radio-open')), 'Open in Compose stays enabled');
  await page.click('.toast .toast-act'); await sleep(2500);
  const tab = await page.evaluate(() => !document.getElementById('tab-componi').hidden);
  ok(tab && !(await on()), 'Open anyway stops the radio and opens the song in Compose', `compose ${tab}`);
  // 4. Compose's Voices group in ALU: notes at 12 px in the body font, the link at the far right of the head
  await pickUi(page, 'alu'); await sleep(600);
  await page.selectOption('#track-pick', 'prova-voce-notte').catch(() => {}); await sleep(1500);
  await composeView(page, 'voices'); await sleep(400);
  await page.evaluate(() => document.querySelectorAll('#live-voices details').forEach(d => { d.open = true; })); await sleep(400);
  const f = await page.evaluate(() => {
    const ps = [...document.querySelectorAll('#live-voices .hint')].filter(e => e.offsetParent).map(e => { const s = getComputedStyle(e); return `${s.fontFamily.split(',')[0]} ${s.fontSize}`; });
    const head = document.querySelector('#live-voices-fold > summary'), link = head.querySelector('.vt-link');
    return { fonts: [...new Set(ps)], gap: Math.round(head.getBoundingClientRect().right - link.getBoundingClientRect().right) };
  });
  ok(f.fonts.length === 1 && / 12px$/.test(f.fonts[0]) && !/Mono/.test(f.fonts[0]), 'the Voices notes share one body font at 12 px', JSON.stringify(f.fonts));
  ok(f.gap <= 8, 'the Voci link sits at the far right of the head', `${f.gap} px from the edge`);
  ok(!errs.length, 'no page errors', errs.join(' | '));
  await browser.close();
  console.log(fails ? `${fails} failed` : 'all ok');
  process.exit(fails ? 1 : 0);
})();
