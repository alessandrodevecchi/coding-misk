// Pictures of the app's first screen for the layouts change (layouts-and-navigation, #96): every tab (or the ones
// given) in each theme, size and layout asked, viewport only, a short wait after each tab opens.
// Usage: PLAYWRIGHT_CORE=... [PORT=5173] node tools/layout-shots.cjs <out-dir> [--themes neon,hw,light] [--sizes 1440x900,390x844]
//        [--layouts l1,l2,l3] [--tabs componi,radio,…] [--lang en|it] [--radio]   (dev server on PORT, default 5173)
// --layouts: written as coding-misk-layout before the page loads (an older build ignores it; leave it out for "before").
// --radio: starts a Classic radio song first, so the Radio tab shows a song on air.
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { follow } = require('./radio-view.cjs');
const fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 5173;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const out = argv[0];
if (!out || out.startsWith('--')) { console.error('usage: node tools/layout-shots.cjs <out-dir> [options]'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
const THEMES = arg('--themes', 'neon,hw,light').split(','), SIZES = arg('--sizes', '1440x900,390x844').split(',').map(s => s.split('x').map(Number));
const LAYOUTS = arg('--layouts', '') ? arg('--layouts', '').split(',') : [null], LANG = arg('--lang', 'en'), RADIO = argv.includes('--radio');
const ALL = ['componi', 'brani', 'decode', 'playlist', 'radio', 'artisti', 'stili', 'generi', 'suoni', 'voci', 'pattern', 'guida', 'lezioni', 'riferimenti', 'impostazioni'];
const TABS = arg('--tabs', '') ? arg('--tabs', '').split(',') : ALL;

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  let n = 0;
  for (const [w, h] of SIZES) for (const theme of THEMES) for (const layout of LAYOUTS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await ctx.addInitScript(([theme, layout, lang]) => {
      if (sessionStorage.getItem('shots-init')) return;
      sessionStorage.setItem('shots-init', '1');
      localStorage.clear();
      localStorage.setItem('coding-misk-lang', lang);
      localStorage.setItem('coding-misk-ui', JSON.stringify(theme));
      if (layout) localStorage.setItem('coding-misk-layout', JSON.stringify(layout));
      localStorage.setItem('coding-misk-radio', JSON.stringify({ styles: ['berlin-techno'], chaos: 0.3, energy: 0.6, complexity: 0.5, talk: 0, artist: null, transition: 'cut', harmony: 'compatible', scope: 'song', profile: 'classic', compilation: 'off' }));
    }, [theme, layout, LANG]);
    const page = follow(await ctx.newPage());
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://localhost:${PORT}/`); await sleep(4000);
    const open = tab => page.evaluate(tab => {
      if (tab === 'impostazioni') { document.getElementById('open-settings').click(); return; }
      const b = document.querySelector(`[data-tab="${tab}"]`), mode = b && b.dataset.modeOf;
      const mb = mode && document.querySelector(`.mode-btn[data-mode="${mode}"]`);
      if (mb && mb.getAttribute('aria-pressed') !== 'true') mb.click();
      const b2 = document.querySelector(`[data-tab="${tab}"]`); if (b2) b2.click();
    }, tab);
    if (RADIO) {
      await open('radio'); await sleep(400);
      await page.fill('#radio-seed', 'radio-perf').catch(() => {});
      await page.click('#radio-start').catch(() => {});
      await sleep(5000);
    }
    for (const tab of TABS) {
      await open(tab); await sleep(tab === 'guida' || tab === 'impostazioni' || tab === 'decode' || tab === 'voci' ? 1800 : 900);
      await page.evaluate(() => window.scrollTo(0, 0));
      await sleep(150);
      const name = `${tab}-${w}x${h}-${theme}${layout ? `-${layout}` : ''}.png`;
      await page.screenshot({ path: path.join(out, name) });
      n++;
    }
    if (RADIO) await page.click('#stop').catch(() => {});
    if (errors.length) console.log(`${theme} ${w}x${h} ${layout || ''}: page errors: ${errors.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  await browser.close();
  console.log(`${n} pictures in ${out}`);
})();
