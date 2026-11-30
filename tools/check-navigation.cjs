// Browser checks for the section navigation (layouts-and-navigation D6, D7, group 2), and its rule without a browser.
// Usage: PLAYWRIGHT_CORE=... [PORT=5173] node tools/check-navigation.cjs [shots-dir] [--only rule,forms,setting,memory,keys,phone,italian,help]
// rule: the Automatic rule and the stored values (src/layout/nav.js, no browser); forms: the Groove Lab as an index and as
// tabs at the widths of D7, the parts (icons, grey counters, roles), tabs that scroll sideways, sticky, the navigation
// hidden outside the Groove Lab, the Guide's "Show me"; setting: Settings → Appearance and the quick-switch icon, its
// tooltip, Settings always an index; memory: the last view after a mode switch and a reload, the old remembered tab;
// keys: arrows, Home and End in both forms; phone: 390 px, one row with "All" first; italian: names and tooltip;
// help (ui-polish-help-voices-complexity D1, D2): the help icon at the end of the navigation of Radio, Compose, the
// Groove Lab and Settings, none on the Guide view, the "?" of Songs and Playlists inline in their intro, no "?" left in
// the strips; the popover (texts, the Guide's module loaded on the first click only, Escape with the focus back, a
// click outside, the icon again, a section change, "Open in the Guide"), Italian, 390 px inside the window, the Lessons
// intro in one piece.
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 5173, URL = `http://localhost:${PORT}/`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const ONLY = arg('--only', '') ? arg('--only', '').split(',') : null;
const shots = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--only') || null;
if (shots) fs.mkdirSync(shots, { recursive: true });
const want = p => !ONLY || ONLY.includes(p);
let failed = 0;
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
const LAB = ['artisti', 'stili', 'generi', 'suoni', 'voci', 'pattern', 'guida', 'lezioni', 'riferimenti'];

async function rule() {
  const N = await import('../src/layout/nav.js');
  const f = o => N.pickForm(o).form;
  check(f({ views: 9, width: 800 }) === 'index' && f({ views: 9, width: 759 }) === 'tabs', 'rule: six views or more and the tab at least 760 px wide give the index');
  check(f({ views: 3, width: 1199 }) === 'tabs' && f({ views: 3, width: 1200 }) === 'index', 'rule: fewer views give the index only from 1200 px');
  check(f({ views: 9, width: 1600, phone: true }) === 'tabs' && N.pickForm({ views: 9, width: 1600, phone: true, setting: 'index' }).why === 'phone', 'rule: a phone always has tabs, whatever the setting');
  check(f({ views: 9, width: 400, setting: 'index' }) === 'index' && f({ views: 9, width: 1600, setting: 'tabs' }) === 'tabs', 'rule: Always index and Always tabs win over the width');
  check(f({ views: 9, width: 300, setting: 'tabs', fixed: 'index' }) === 'index', 'rule: Settings (fixed) keeps the index on a desktop whatever the setting');
  check(N.navFormOf('x') === 'auto' && N.nextNavForm('auto') === 'index' && N.nextNavForm('index') === 'tabs' && N.nextNavForm('tabs') === 'auto', 'rule: Automatic by default, the icon cycles Automatic, Always index, Always tabs');
  check(N.viewToOpen({ lab: 'voci' }, 'lab', LAB, 'stili') === 'voci' && N.viewToOpen({}, 'lab', LAB, 'generi') === 'generi' && N.viewToOpen({ lab: 'gone' }, 'lab', LAB) === 'artisti', 'rule: the remembered view, else the old remembered tab, else the first');
  check(JSON.stringify(N.normalizeViews({ lab: 'stili', x: 3, y: '' })) === '{"lab":"stili"}' && JSON.stringify(N.normalizeViews([1])) === '{}', 'rule: stored views keep only section → view names');
}

async function open(browser, vp, ls = {}, lang = 'en', extra = {}) {
  const ctx = await browser.newContext({ viewport: vp, ...extra });
  await ctx.addInitScript(([ls, lang]) => {
    if (sessionStorage.getItem('nav-init')) return;
    sessionStorage.setItem('nav-init', '1');
    localStorage.clear();
    localStorage.setItem('coding-misk-lang', lang);
    for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, JSON.stringify(v));
  }, [ls, lang]);
  const page = await ctx.newPage();
  const errors = [], reqs = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => reqs.push(r.url()));
  await page.goto(URL);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 20000 });
  await sleep(500);
  return { ctx, page, errors, reqs };
}
const lab = async (page, tab) => { await page.click('[data-mode="lab"]'); await sleep(250); if (tab) { await page.click(`#lab-nav [data-tab="${tab}"]`); await sleep(300); } };
const navState = page => page.evaluate(() => {
  const n = document.getElementById('lab-nav'), list = n.querySelector('.snav-list'), r = el => { const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
  const open = [...document.querySelectorAll('#main > section')].find(s => !s.hidden);
  const sel = n.querySelector('.snav-item[aria-selected="true"]');
  return { hidden: n.hidden, form: n.dataset.form, why: n.dataset.why, main: Math.round(document.getElementById('main').getBoundingClientRect().width), nav: r(n), open: open && open.id, openBox: open && r(open),
    items: [...n.querySelectorAll('.snav-item')].map(b => ({ id: b.dataset.view, sel: b.getAttribute('aria-selected'), ctl: b.getAttribute('aria-controls'), ico: !!b.querySelector('svg.ico'), count: (b.querySelector('.snav-count') || {}).textContent || null, name: b.querySelector('.snav-name').textContent, tab: b.tabIndex, label: b.getAttribute('aria-label'), title: b.title })),
    sel: sel && sel.dataset.view, selBox: sel && r(sel), listBox: list && r(list), scrolls: list ? list.scrollWidth > list.clientWidth + 1 : false, role: list && list.getAttribute('role'), orient: list && list.getAttribute('aria-orientation'),
    sw: (() => { const s = n.querySelector('.snav-switch'); return s ? { title: s.title, label: s.getAttribute('aria-label'), set: s.dataset.navSetting } : null; })(),
    panelRole: open && open.getAttribute('role'), panelBy: open && open.getAttribute('aria-labelledby'), sx: document.scrollingElement.scrollWidth, iw: innerWidth, pos: getComputedStyle(n).position };
});

// forms: the Groove Lab at the widths of D7 (L2: the tab is the window less 572 px)
async function forms(browser) {
  for (const [w, form] of [[1372, 'index'], [1272, 'tabs']]) {
    const { ctx, page, errors } = await open(browser, { width: w, height: 900 }, { 'coding-misk-layout': 'l2' });
    await lab(page, 'stili');
    const s = await navState(page);
    check(Math.abs(s.main - (w - 572)) <= 2, `forms: L2 at ${w} px gives the Groove Lab a ${w - 572} px tab`, `${s.main}`);
    check(s.form === form && s.why === (form === 'index' ? 'many' : 'narrow'), `forms: Automatic shows the ${form === 'index' ? 'side index' : 'tabs'} with the tab ${s.main} px wide`, `${s.form} ${s.why}`);
    check(s.items.length === 9 && s.items.every((x, i) => x.id === LAB[i] && x.ico && x.ctl === `tab-${x.id}`) && s.role === 'tablist', `forms (${form}): nine views in order, each a tab with its drawn icon and its panel`, JSON.stringify(s.items.map(x => x.id)));
    check(s.sel === 'stili' && s.items.filter(x => x.tab === 0).length === 1 && s.panelRole === 'tabpanel' && s.panelBy === 'snav-lab-stili', `forms (${form}): the open view is chosen, the one focus stop, its panel labelled by it`, `${s.sel} ${s.panelRole} ${s.panelBy}`);
    const counts = Object.fromEntries(s.items.map(x => [x.id, x.count]));
    check(+counts.artisti >= 7 && +counts.stili >= 15 && +counts.generi >= 8 && +counts.lezioni > 0 && +counts.riferimenti > 0 && counts.voci === null, `forms (${form}): grey counters where the app knows how many (artists, styles, genres, lessons, references), none for zero`, JSON.stringify(counts));
    check(/\d+ styles/.test(s.items[1].label), `forms (${form}): the counter is in the tab's accessible name`, s.items[1].label);
    check(s.sx <= s.iw, `forms (${form}): no sideways page scroll`, `${s.sx} > ${s.iw}`);
    if (form === 'index') {
      check(Math.abs(s.nav.w - 208) <= 2 && s.openBox.x >= s.nav.r + 12 && s.orient === 'vertical', 'forms (index): a 208 px list on the left, the view beside it', JSON.stringify([s.nav, s.openBox]));
      await page.evaluate(() => scrollTo(0, 1200)); await sleep(250);
      const t = await navState(page);
      check(t.nav.y >= 50 && t.nav.y <= 90 && t.pos === 'sticky', 'forms (index): the index stays on top under the header while the tab scrolls', `${t.nav.y} ${t.pos}`);
      await page.evaluate(() => scrollTo(0, 0));
      if (shots) await page.screenshot({ path: path.join(shots, 'lab-l2-index.png') });
    } else {
      check(s.nav.y < s.openBox.y && s.orient === 'horizontal' && s.nav.h <= 60, 'forms (tabs): one row above the view', JSON.stringify([s.nav, s.openBox]));
      check(s.scrolls, 'forms (tabs): the nine tabs do not fit and scroll sideways in their row');
      await page.click('#lab-nav .snav-list', { position: { x: 5, y: 5 } }).catch(() => {});
      await page.evaluate(() => { const l = document.querySelector('#lab-nav .snav-list'); l.scrollLeft = l.scrollWidth; }); await sleep(150);
      await page.click('#lab-nav [data-tab="riferimenti"]'); await sleep(400);
      let t = await navState(page);
      check(t.open === 'tab-riferimenti' && t.selBox.x >= t.listBox.x - 1 && t.selBox.r <= t.listBox.r + 1, 'forms (tabs): the last tab opens and stays in view', JSON.stringify([t.selBox, t.listBox]));
      await page.evaluate(() => scrollTo(0, 1500)); await sleep(250);
      t = await navState(page);
      check(t.nav.y >= 50 && t.nav.y <= 80 && t.pos === 'sticky', 'forms (tabs): the row stays on top under the header while the tab scrolls', `${t.nav.y} ${t.pos}`);
      await page.evaluate(() => scrollTo(0, 0));
      if (shots) { await page.click('#lab-nav [data-tab="stili"]'); await sleep(300); await page.screenshot({ path: path.join(shots, 'lab-l2-tabs.png') }); }
    }
    // the navigation belongs to the Groove Lab
    await page.click('[data-mode="ascolta"]'); await sleep(250);
    const a = await navState(page);
    await page.click('#open-settings'); await sleep(600);
    const b = await navState(page);
    check(a.hidden && b.hidden, `forms (${form}): no Groove Lab navigation in Listen or in Settings`);
    await page.click('#open-settings'); await sleep(300);
    check(!errors.length, `forms (${form}): no page error`, errors.slice(0, 2).join(' | '));
    await ctx.close();
  }
  // L1 and L3 at 1440 px; the Guide's "Show me" opens the right view
  for (const [l, form] of [['l1', 'index'], ['l3', 'index']]) {
    const { ctx, page } = await open(browser, { width: 1440, height: 900 }, { 'coding-misk-layout': l });
    await lab(page, 'guida');
    const s = await navState(page);
    check(s.form === form, `forms: ${l.toUpperCase()} at 1440 px gives the Groove Lab the ${form}`, `${s.form}, tab ${s.main} px`);
    if (l === 'l1') {
      await page.waitForSelector('[data-g-show="styles"]', { timeout: 8000 }).catch(() => {});
      const btn = await page.$('[data-g-show="styles"]') || await page.$('[data-g-show="artists"]');
      const id = btn ? await btn.getAttribute('data-g-show') : null;
      if (btn) { await btn.click(); await sleep(700); }
      const t = await navState(page), want = id === 'styles' ? 'tab-stili' : 'tab-artisti';
      check(!!btn && t.open === want && t.sel === want.slice(4), 'forms: the Guide\'s "Show me" on a Groove Lab card opens that view, marked in the navigation', `${id} ${t.open} ${t.sel}`);
    }
    if (shots) await page.screenshot({ path: path.join(shots, `lab-${l}-index.png`) });
    await ctx.close();
  }
}

// setting: Settings → Appearance and the quick-switch icon; Settings always an index
async function setting(browser) {
  const { ctx, page, errors } = await open(browser, { width: 1280, height: 800 });
  await lab(page, 'stili');
  let s = await navState(page);
  check(s.form === 'tabs' && s.sw && s.sw.set === 'auto' && /Automatic: tabs, the tab is \d+ px wide/.test(s.sw.title), 'setting: L1 at 1280 px, Automatic gives tabs; the icon says why', s.sw && s.sw.title);
  await page.click('#lab-nav .snav-switch'); await sleep(300);
  s = await navState(page);
  check(s.form === 'index' && s.sw.set === 'index' && /Always index/.test(s.sw.title), 'setting: one press, Always index: the Groove Lab shows the index on the narrower tab', `${s.form} ${s.sw.title}`);
  check(await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-nav-form'))) === 'index', 'setting: the icon writes the setting');
  check(await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('snav-switch')), 'setting: the focus stays on the icon');
  if (shots) await page.screenshot({ path: path.join(shots, 'lab-l1-1280-always-index.png') });
  await page.click('#open-settings'); await sleep(700);
  await page.click('[data-set-nav="look"]'); await sleep(250);
  const pressed = () => page.evaluate(() => (document.querySelector('[data-set-nav-form][aria-pressed="true"]') || {}).dataset?.setNavForm);
  check(await pressed() === 'index' && await page.evaluate(() => document.getElementById('set-nav').dataset.form) === 'index', 'setting: Settings → Appearance shows Always index; Settings is an index');
  await page.click('[data-set-nav-form="tabs"]'); await sleep(300);
  check(await page.evaluate(() => document.getElementById('set-nav').dataset.form) === 'index' && !(await page.$('#set-nav .snav-switch')), 'setting: with Always tabs Settings still shows the index on a desktop, with no icon');
  const mark = await page.evaluate(() => { const r = document.querySelector('[data-set-nav-form]').closest('.set-row'); return r.dataset.mod; });
  check(mark === '1', 'setting: the row is marked changed');
  await page.click('#open-settings'); await sleep(300);
  s = await navState(page);
  check(s.form === 'tabs' && s.sw.set === 'tabs', 'setting: and the Groove Lab shows tabs', `${s.form}`);
  await page.setViewportSize({ width: 1600, height: 900 }); await sleep(400);
  s = await navState(page);
  check(s.form === 'tabs', 'setting: Always tabs also on a wide tab', `${s.form} ${s.main}`);
  await page.click('#lab-nav .snav-switch'); await sleep(300);
  s = await navState(page);
  check(s.sw.set === 'auto' && s.form === 'index' && /Automatic: index, 9 views and the tab is \d+ px wide/.test(s.sw.title), 'setting: the icon back to Automatic, the index on the wide tab', s.sw.title);
  // Reset this section puts Automatic back
  await page.click('#lab-nav .snav-switch'); await sleep(200);
  await page.click('#open-settings'); await sleep(600); await page.click('[data-set-nav="look"]'); await sleep(200);
  await page.click('#set-reset-sec'); await page.click('#set-reset-sec'); await sleep(400);
  check(await page.evaluate(() => localStorage.getItem('coding-misk-nav-form')) === null && await pressed() === 'auto', 'setting: Reset this section in Appearance puts Automatic back');
  check(!errors.length, 'setting: no page error', errors.slice(0, 2).join(' | '));
  await ctx.close();
}

// memory: the last view after a mode switch and a reload; the old remembered Groove Lab tab
async function memory(browser) {
  let { ctx, page, errors } = await open(browser, { width: 1440, height: 900 }, { 'coding-misk-mode-tabs': { ascolta: 'radio', lab: 'generi' }, 'coding-misk-tab': 'componi' });
  await lab(page);
  let s = await navState(page);
  check(s.open === 'tab-generi' && s.sel === 'generi', 'memory: the old remembered Groove Lab tab is the first view', `${s.open}`);
  await page.click('#lab-nav [data-tab="voci"]'); await sleep(400);
  await page.click('[data-mode="ascolta"]'); await sleep(300);
  await lab(page);
  s = await navState(page);
  check(s.open === 'tab-voci' && s.sel === 'voci', 'memory: Voices again after Listen and back', s.open);
  check(JSON.parse(await page.evaluate(() => localStorage.getItem('coding-misk-section-views'))).lab === 'voci', 'memory: stored in coding-misk-section-views');
  await page.click('[data-mode="ascolta"]'); await sleep(300);
  await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.ready === '1'); await sleep(500);
  await lab(page);
  s = await navState(page);
  check(s.open === 'tab-voci', 'memory: and after a reload', s.open);
  check(!errors.length, 'memory: no page error', errors.slice(0, 2).join(' | '));
  await ctx.close();
}

// keys: arrows, Home and End in both forms; the view opens as the focus moves
async function keys(browser) {
  for (const [w, form] of [[1440, 'index'], [1280, 'tabs']]) {
    const { ctx, page, errors } = await open(browser, { width: w, height: 900 });
    await lab(page, 'stili');
    const fwd = form === 'index' ? 'ArrowDown' : 'ArrowRight', back = form === 'index' ? 'ArrowUp' : 'ArrowLeft', other = form === 'index' ? 'ArrowRight' : 'ArrowDown';
    await page.focus('#lab-nav [data-tab="stili"]');
    await page.keyboard.press(fwd); await sleep(300);
    const act = () => page.evaluate(() => document.activeElement && document.activeElement.dataset.view);
    let s = await navState(page);
    check(s.open === 'tab-generi' && await act() === 'generi', `keys (${form}): ${fwd} opens Genres and gives it the focus`, `${s.open} ${await act()}`);
    await page.keyboard.press('End'); await sleep(300);
    s = await navState(page);
    check(s.open === 'tab-riferimenti' && await act() === 'riferimenti', `keys (${form}): End opens the last view`, s.open);
    await page.keyboard.press(fwd); await sleep(300);
    check((await navState(page)).open === 'tab-artisti' && await act() === 'artisti', `keys (${form}): ${fwd} on the last wraps to the first`);
    await page.keyboard.press(back); await sleep(300);
    await page.keyboard.press('Home'); await sleep(300);
    check((await navState(page)).open === 'tab-artisti', `keys (${form}): Home opens the first view`);
    const y0 = await page.evaluate(() => { document.body.style.minHeight = '4000px'; scrollTo(0, 200); return scrollY; });
    await page.keyboard.press(other); await sleep(200);
    check((await navState(page)).open === 'tab-artisti', `keys (${form}): ${other} does not move the ${form}`);
    // (and does not scroll the page either: only the Radio lets Up and Down through to its energy shortcuts, D6)
    check(await page.evaluate(() => scrollY) === y0, `keys (${form}): ${other} does not scroll the page`, `${y0} → ${await page.evaluate(() => scrollY)}`);
    check(!errors.length, `keys (${form}): no page error`, errors.slice(0, 2).join(' | '));
    await ctx.close();
  }
}

// phone: tabs in one row with "All" first, sticky; "All" opens the whole list
async function phone(browser) {
  const { ctx, page, errors } = await open(browser, { width: 390, height: 844 }, { 'coding-misk-nav-form': 'index' }, 'en', { isMobile: true, hasTouch: true });
  await page.tap('[data-mode="lab"]'); await sleep(400);
  let s = await navState(page);
  const all = () => page.evaluate(() => { const a = document.querySelector('#lab-nav .snav-all'), b = a && a.getBoundingClientRect(), l = document.querySelector('#lab-nav .snav-list').getBoundingClientRect(); return a ? { x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.right), exp: a.getAttribute('aria-expanded'), listX: Math.round(l.x), listY: Math.round(l.y) } : null; });
  let A = await all();
  check(s.form === 'tabs' && s.why === 'phone' && !s.sw, 'phone: tabs whatever the setting, no icon', `${s.form} ${s.why}`);
  check(A && A.exp === 'false' && A.r <= A.listX + 1 && Math.abs(A.y - A.listY) <= 12 && s.scrolls && s.sx <= s.iw, 'phone: "All" first, then one row of tabs that scrolls, no sideways page scroll', JSON.stringify(A));
  check(s.pos === 'sticky', 'phone: the row stays on top', s.pos);
  if (shots) await page.screenshot({ path: path.join(shots, 'lab-phone-tabs.png') });
  await page.tap('#lab-nav .snav-all'); await sleep(300);
  s = await navState(page); A = await all();
  const tall = await page.evaluate(() => [...document.querySelectorAll('#lab-nav .snav-item')].every(b => b.getBoundingClientRect().height >= 44));
  check(A.exp === 'true' && s.orient === 'vertical' && tall && s.nav.h > 9 * 44, '"All" opens the whole list, entries at least 44 px', JSON.stringify(s.nav));
  if (shots) await page.screenshot({ path: path.join(shots, 'lab-phone-all.png') });
  await page.tap('#lab-nav [data-tab="pattern"]'); await sleep(400);
  s = await navState(page); A = await all();
  check(s.open === 'tab-pattern' && A.exp === 'false' && s.orient === 'horizontal', 'phone: a view from the list opens it and closes the list', `${s.open} ${A.exp}`);
  check(!errors.length, 'phone: no page error', errors.slice(0, 2).join(' | '));
  await ctx.close();
}

// italian: names and the icon's tooltip
async function italian(browser) {
  const { ctx, page, errors } = await open(browser, { width: 1280, height: 800 }, {}, 'it');
  await lab(page, 'stili');
  const s = await navState(page);
  check(s.items.map(x => x.name.toLowerCase()).join() === 'artisti,stili,generi,suoni,voci,pattern,guida,lezioni strudel,riferimenti', 'italian: the nine names', s.items.map(x => x.name).join());
  check(/Automatica: tab, la scheda è larga \d+ px/.test(s.sw.title) && /stili/.test(s.items[1].label), 'italian: the icon\'s tooltip and the counter', `${s.sw.title} / ${s.items[1].label}`);
  check(await page.evaluate(() => document.querySelector('#lab-nav .snav-list').getAttribute('aria-label')) === 'Sezioni del Groove Lab', 'italian: the list\'s name');
  check(!errors.length, 'italian: no page error', errors.slice(0, 2).join(' | '));
  await ctx.close();
}

// help: the section's help icon and its popover (ui-polish-help-voices-complexity D1, D2)
const popState = page => page.evaluate(() => {
  const p = document.getElementById('help-pop'), b = p && p.getBoundingClientRect(), a = document.activeElement;
  return { open: !!p && !p.hidden, card: p && p.dataset.card, text: p ? p.innerText : '', box: b ? { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom) } : null,
    iw: document.documentElement.clientWidth, sx: document.scrollingElement.scrollWidth, focus: a ? (a.className || a.tagName) : '' };
});
const helpOf = (page, host) => page.evaluate(h => {
  const n = document.querySelector(h), b = n && n.querySelector('.snav-help');
  if (!b || !b.offsetParent) return null;
  const items = [...n.querySelectorAll('.snav-row > *')].filter(x => x.offsetParent), last = items[items.length - 1];
  const r = b.getBoundingClientRect(), maxR = Math.max(...[...n.querySelectorAll('.snav-item')].filter(x => x.offsetParent).map(x => x.getBoundingClientRect().right));
  return { card: b.dataset.gHelp, label: b.getAttribute('aria-label'), ico: !!b.querySelector('svg.ico'), lastInRow: !!last && last.contains(b), form: n.dataset.form, right: r.right >= maxR - 1 || n.dataset.form === 'index', w: Math.round(r.width) };
}, host);
async function help(browser) {
  const { ctx, page, errors, reqs } = await open(browser, { width: 1440, height: 900 }, { 'coding-misk-layout': 'l1' });
  const guideLoaded = () => reqs.some(u => /\/src\/guide\.js/.test(u));
  check(!guideLoaded(), 'help: no Guide module at startup');
  await page.click('.tab[data-tab="radio"]'); await sleep(500);
  let h = await helpOf(page, '#radio-nav');
  check(!!h && h.card === 'radio' && h.ico && h.lastInRow && h.right, 'help: Radio has the drawn help icon as the last item of its navigation row', JSON.stringify(h));
  check(await page.evaluate(() => !document.querySelector('#radio-strip .g-help, #cp-strip .g-help, #tab-componi .g-help')), 'help: no "?" left in the ON AIR strip or in Compose');
  await page.click('#radio-nav .snav-help'); await sleep(700);
  let p = await popState(page);
  check(p.open && p.card === 'radio' && /What it does/i.test(p.text) && /How to use it/i.test(p.text) && /Open in the Guide/.test(p.text), 'help: the Radio popover with What it does, How to use it and Open in the Guide', p.text.slice(0, 80));
  check(guideLoaded(), 'help: the Guide\'s module loaded on the first click');
  check(p.box && p.box.l >= 0 && p.box.r <= p.iw, 'help: the popover inside the window', JSON.stringify(p.box));
  check(await page.evaluate(() => !document.getElementById('tab-radio').hidden && document.querySelector('#radio-nav .snav-help').getAttribute('aria-expanded') === 'true'), 'help: the Radio stays open, the icon says expanded');
  await page.keyboard.press('Escape'); await sleep(200);
  p = await popState(page);
  check(!p.open && /snav-help/.test(p.focus), 'help: Escape closes it and gives the focus back to the icon', p.focus);
  await page.click('#radio-nav .snav-help'); await sleep(300);
  await page.mouse.click(700, 880); await sleep(200);
  check(!(await popState(page)).open, 'help: a click outside closes it');
  await page.click('#radio-nav .snav-help'); await sleep(300);
  await page.click('#radio-nav .snav-help'); await sleep(200);
  check(!(await popState(page)).open, 'help: the icon again closes it');
  await page.click('#radio-nav .snav-help'); await sleep(300);
  await page.click('.tab[data-tab="componi"]'); await sleep(400);
  check(!(await popState(page)).open, 'help: a section change closes it');
  h = await helpOf(page, '#cp-nav');
  check(!!h && h.card === 'compose' && h.lastInRow, 'help: Compose has the icon at the end of its navigation', JSON.stringify(h));
  await page.click('#cp-nav .snav-help'); await sleep(400);
  await page.click('#help-pop [data-hp-guide]'); await sleep(900);
  check(await page.evaluate(() => document.getElementById('help-pop').hidden && !document.getElementById('tab-guida').hidden && !!document.getElementById('g-compose')), 'help: Open in the Guide closes it and opens the Guide on the Compose card');
  // the Groove Lab follows its view; none on the Guide
  await page.click('#lab-nav [data-tab="stili"]'); await sleep(300);
  h = await helpOf(page, '#lab-nav');
  check(!!h && h.card === 'styles', 'help: the Groove Lab\'s icon opens the open view\'s card (Styles)', JSON.stringify(h));
  await page.click('#lab-nav [data-tab="guida"]'); await sleep(300);
  check(!(await helpOf(page, '#lab-nav')), 'help: no icon on the Guide view');
  check(await page.evaluate(() => !document.querySelector('#main > section:not([hidden]) .intro .g-help') && !document.querySelector('#tab-stili .g-help, #tab-artisti .g-help')), 'help: no "?" next to the Groove Lab intros');
  // Settings: the index with the icon on top
  await page.click('#open-settings'); await sleep(900);
  h = await helpOf(page, '#set-nav');
  check(!!h && h.card === 'settings', 'help: Settings has the icon on its index', JSON.stringify(h));
  check(await page.evaluate(() => !document.querySelector('#tab-impostazioni .intro .g-help')), 'help: no "?" next to the Settings intro');
  // sections without views (fix-30, un1): the same icon as the navigation's, at the top right of the head row, never in
  // the intro's text
  await page.click('[data-mode="ascolta"]'); await sleep(300);
  await page.click('.tab[data-tab="radio"]'); await sleep(400);
  const radioIco = await page.evaluate(() => { const b = document.querySelector('#radio-nav .snav-help'); if (!b) return null; const cs = getComputedStyle(b); return { w: Math.round(b.getBoundingClientRect().width), h: Math.round(b.getBoundingClientRect().height), r: cs.borderTopLeftRadius, bd: cs.borderTopColor }; });
  for (const tab of ['brani', 'playlist', 'decode']) {
    await page.click(`.tab[data-tab="${tab}"]`); await sleep(tab === 'decode' ? 1500 : 500);
    const q = await page.evaluate(t => {
      const s = document.getElementById(`tab-${t}`), b = s.querySelector('.sec-help'); if (!b || !b.offsetParent) return null;
      const r = b.getBoundingClientRect(), sr = s.getBoundingClientRect(), i = s.querySelector(':scope > .intro'), ir = i && i.getBoundingClientRect(), cs = getComputedStyle(b);
      return { card: b.dataset.gHelp, ico: !!b.querySelector('svg.ico'), cls: b.classList.contains('snav-help'), inIntro: !!b.closest('.intro'), oldQ: !!s.querySelector('.g-help'), right: Math.abs(r.right - sr.right) <= 1, top: Math.abs(r.top - sr.top) <= 1, clear: !ir || r.left >= ir.left + ir.width - parseFloat(getComputedStyle(i).paddingRight) - 1, w: Math.round(r.width), h: Math.round(r.height), rad: cs.borderTopLeftRadius, bd: cs.borderTopColor };
    }, tab);
    check(!!q && q.ico && q.cls && !q.inIntro && !q.oldQ && q.right && q.top && q.clear, `help: ${tab} has the navigation's help icon at the top right of its head row, outside the intro's text`, JSON.stringify(q));
    check(!!q && !!radioIco && q.w === radioIco.w && q.h === radioIco.h && q.rad === radioIco.r && q.bd === radioIco.bd, `help: ${tab}'s icon looks like the Radio's`, JSON.stringify({ q, radioIco }));
  }
  await page.click('.tab[data-tab="brani"]'); await sleep(400);
  await page.click('#tab-brani .sec-help'); await sleep(400);
  p = await popState(page);
  check(p.open && p.card === 'songs' && !(await page.evaluate(() => document.getElementById('tab-brani').hidden)), 'help: the Songs "?" opens the popover and stays in Songs');
  await page.keyboard.press('Escape');
  if (shots) { await page.click('.tab[data-tab="radio"]'); await sleep(400); await page.click('#radio-nav .snav-help'); await sleep(500); await page.screenshot({ path: path.join(shots, 'help-radio-1440.png') }); await page.keyboard.press('Escape'); }
  check(!errors.length, 'help: no page error', errors.slice(0, 2).join(' | '));
  await ctx.close();
  // Italian: Settings
  {
    const { ctx, page, errors } = await open(browser, { width: 1280, height: 800 }, {}, 'it');
    await page.click('#open-settings'); await sleep(900);
    await page.click('#set-nav .snav-help'); await sleep(700);
    const p = await popState(page);
    check(p.open && /Cosa fa/i.test(p.text) && /Come si usa/i.test(p.text) && /Apri nella Guida/.test(p.text) && /sezione|opzioni/i.test(p.text), 'help: Italian popover in Settings', p.text.slice(0, 80));
    check(!errors.length, 'help: no page error in Italian', errors.slice(0, 2).join(' | '));
    await ctx.close();
  }
  // phone: inside the window, no sideways scroll; the Lessons intro in one piece
  {
    const { ctx, page, errors } = await open(browser, { width: 390, height: 844 }, {}, 'en', { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await lab(page, 'stili');
    await page.click('#lab-nav .snav-help'); await sleep(700);
    const p = await popState(page);
    check(p.open && p.box.l >= 0 && p.box.r <= p.iw && p.sx <= p.iw, 'help: 390 px, the popover inside the window, no sideways scroll', JSON.stringify(p.box));
    if (shots) await page.screenshot({ path: path.join(shots, 'help-390.png') });
    await page.keyboard.press('Escape');
    await page.click('#lab-nav [data-tab="lezioni"]'); await sleep(400);
    const li = await page.evaluate(() => { const i = document.querySelector('#tab-lezioni .intro'), r = i.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), disp: getComputedStyle(i).display }; });
    check(li.h <= 110 && li.disp !== 'flex', 'help: 390 px, the Lessons intro in one piece', JSON.stringify(li));
    check(!errors.length, 'help: no page error at 390 px', errors.slice(0, 2).join(' | '));
    await ctx.close();
  }
}

(async () => {
  if (want('rule')) await rule();
  const browserParts = ['forms', 'setting', 'memory', 'keys', 'phone', 'italian', 'help'].filter(want);
  if (browserParts.length) {
    const browser = await chromium.launch({ channel: 'chrome' });
    for (const p of browserParts) await ({ forms, setting, memory, keys, phone, italian, help })[p](browser);
    await browser.close();
  }
  console.log(failed ? `\n${failed} failed` : '\nall ok');
  process.exit(failed ? 1 : 0);
})();
