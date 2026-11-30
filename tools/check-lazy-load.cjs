// Browser check of the tabs loaded on first open (lazy-load): a fresh load asks for none of the lazy chunks (Guide,
// Decode, Settings, Voci) and builds no Guide card, lesson or reference; then every tab, clicked once from its mode
// (and Settings from the gear), shows its contents within 4 s with no page error, the lazy chunk of a lazy tab is
// requested then and only once, the "?" of each tab is there and opens the Guide on its card, and a language change
// rebuilds the Guide already open.
// Usage: PLAYWRIGHT_CORE=... [PORT=5430] node tools/check-lazy-load.cjs [--dev]
// On the production build (npm run build && npx vite preview --port 5430 --strictPort); with --dev on the dev server,
// where the chunks are the modules themselves (src/guide.js, src/decode/tab.js, ...).
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { follow } = require('./radio-view.cjs');
// (the theme and language buttons live in the top bar's menu, header-menu D5)
const { pickLang } = require('./ui-menu.cjs');
const PORT = process.env.PORT || 5430, APP = `http://localhost:${PORT}/`, DEV = process.argv.includes('--dev');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
// the lazy tabs and the chunk each loads (build: the chunk's name; dev: the module)
const LAZY = DEV
  ? { guida: /\/src\/guide\.js/, decode: /\/src\/decode\/tab\.js/, impostazioni: /\/src\/settings\/settings\.js/, voci: /\/src\/voices\/voices-tab\.js/ }
  : { guida: /\/assets\/guide-[\w-]+\.js$/, decode: /\/assets\/tab-[\w-]+\.js$/, impostazioni: /\/assets\/settings-[\w-]+\.js$/, voci: /\/assets\/voices-tab-[\w-]+\.js$/ };
const MODES = { ascolta: ['componi', 'brani', 'decode', 'playlist', 'radio'], lab: ['artisti', 'stili', 'generi', 'suoni', 'voci', 'pattern', 'guida', 'lezioni', 'riferimenti'] };

(async () => {
  let browser;
  try { browser = await chromium.launch({ channel: 'chrome', headless: true }); } catch (e) { browser = await chromium.launch({ headless: true }); }
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = follow(await ctx.newPage());
  const errors = [], reqs = [];
  page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  page.on('request', r => reqs.push(r.url()));
  await page.goto(APP);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 20000 });
  await sleep(3000);
  const asked = tab => reqs.filter(u => LAZY[tab].test(new URL(u).pathname)).length;
  for (const tab of Object.keys(LAZY)) check(asked(tab) === 0, `no ${tab} chunk at startup`);
  const start = await page.evaluate(() => ({ cards: document.querySelectorAll('#guide .g-card').length, lessons: document.querySelectorAll('#lessons > *').length, refs: document.querySelectorAll('#refs > *').length }));
  check(!start.cards && !start.lessons && !start.refs, 'no Guide card, lesson or reference built at startup', JSON.stringify(start));
  const helpAtStart = await page.$$eval('.sec-help, .snav-help', l => l.length);
  check(helpAtStart > 0, 'the help buttons are there before the Guide loads', `${helpAtStart}`);
  // a tab's help (ui-polish-help-voices-complexity D1): the icon at the end of its navigation (Radio, Compose, the
  // Groove Lab), or the "?" in its intro or strip (Songs, Playlists, Decode)
  const hasHelp = tab => page.evaluate(id => {
    const nav = { radio: '#radio-nav', componi: '#cp-nav' }[id] || (document.getElementById('lab-nav').hidden ? null : '#lab-nav');
    const b = (nav && document.querySelector(`${nav} .snav-help`)) || document.querySelector(`#tab-${id} .sec-help`);
    return !!b && !!b.offsetParent;
  }, tab);

  const filled = tab => page.evaluate(id => {
    const sec = document.getElementById('tab-' + id);
    return !!sec && !sec.hidden && !sec.querySelector('[aria-busy="true"]') && sec.innerText.trim().length > 80;
  }, tab);
  for (const [mode, tabs] of Object.entries(MODES)) {
    await page.click(`.mode-btn[data-mode="${mode}"]`); await sleep(200);
    for (const tab of tabs) {
      const t0 = Date.now();
      await page.click(`.tab[data-tab="${tab}"], #lab-nav [data-tab="${tab}"]`);
      let ok = false;
      while (Date.now() - t0 < 4000) { if (await filled(tab)) { ok = true; break; } await sleep(25); }
      check(ok, `${tab} shows its contents on the first click`, ok ? `${Date.now() - t0} ms` : 'empty after 4 s');
      if (tab !== 'guida') check(await hasHelp(tab), `${tab} has its help button`);
      if (LAZY[tab]) check(asked(tab) === 1, `${tab} chunk asked once, on open`, `${asked(tab)}`);
    }
  }
  // Settings from the gear
  {
    const t0 = Date.now();
    await page.click('#open-settings');
    let ok = false;
    while (Date.now() - t0 < 4000) { if (await filled('impostazioni')) { ok = true; break; } await sleep(25); }
    check(ok, 'Settings shows its page on the first press of the gear', ok ? `${Date.now() - t0} ms` : 'empty after 4 s');
    check(asked('impostazioni') === 1, 'Settings chunk asked once, on open', `${asked('impostazioni')}`);
    await page.click('#open-settings'); await sleep(200);
  }
  // the Radio's help opens its popover, whose "Open in the Guide" opens the Guide on its card
  await page.click('.mode-btn[data-mode="ascolta"]'); await page.click('.tab[data-tab="radio"]'); await sleep(200);
  await page.click('#radio-nav .snav-help'); await sleep(900);
  await page.click('#help-pop [data-hp-guide]'); await sleep(1200);
  const g = await page.evaluate(() => ({ shown: !document.getElementById('tab-guida').hidden, flash: !!document.querySelector('#g-radio.g-flash'), cards: document.querySelectorAll('#guide .g-card').length }));
  check(g.shown && g.flash && g.cards > 30, 'the Radio\'s help → Open in the Guide opens the Guide on the Radio card', JSON.stringify(g));
  // a language change rebuilds the Guide already built
  const label = () => page.$eval('#g-radio dt', el => el.textContent);
  await pickLang(page, 'it'); await sleep(400);
  const it = await label();
  await pickLang(page, 'en'); await sleep(400);
  const en = await label();
  check(it !== en, 'a language change rebuilds the Guide', `${it} / ${en}`);
  check(!errors.length, 'no page errors', errors.join(' | '));
  await browser.close();
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})();
