// Browser checks for radio steering (#24): console commands queue and apply at their bar, cancel, the energy
// curve drag, the mixer, the scope switch, shortcuts, length commands and replay with steering; Vary and Swap with the
// part picker, and the material source next to the knobs (radio-variation); commands as waypoints on a Live coder song
// (radio-profiles stage 5).
// The console's Voice group (voice-full-controls): Apply on this song and on the whole session, typed lines (Say now, At
// the right moment, Cancel, Replay) with a fake voice helper, the line field disabled without the helper.
// The saved patterns among many (saved-patterns-list): 10, 40 and 120 seeded patterns, the toolbar, groups, search
// kept across the console's rebuilds, scroll kept, filters, sorts, use counts, P and Escape, 400 px, hardware theme.
// Usage of the many-patterns part alone: ... node tools/check-steering.cjs [shots-dir] --many
// Usage: PLAYWRIGHT_CORE=... [PORT=5173] node tools/check-steering.cjs [shots-dir] [--typed]   (dev server on PORT, default 5173;
// --typed runs only the typed lines with the real voice helper, --lock only the locked kick)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { follow } = require('./radio-view.cjs');
const { pickUi } = require('./ui-menu.cjs');
const fs = require('node:fs'), path = require('node:path');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
// wait for a condition, not a fixed pause: polls fn until it returns something truthy or ms pass (the page can be
// slow under load); returns the last value
// (#82: a console command is steered away from the page, Classic songs too: the song, its plan and the queue's names
// change when the answer comes. The reads below wait for it, at most 5 s)
let settled = async () => {};
let queueText = async () => '';
const until = async (fn, ms = 8000, step = 50) => { const t = Date.now(); for (;;) { let v = null; try { v = await fn(); } catch (e) {} if (v || Date.now() - t > ms) return v; await sleep(step); } };
// "+" and "−" of an instrument are prepared ahead and enter on a phrase start (console-add-ahead): wait until no batch
// is pending
const settle = () => until(async () => ((await page.evaluate(() => (globalThis.codingMiskRadio.pendingAdds || []).length)) === 0 ? true : null), 60000, 40);
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
const shots = process.argv.slice(2).find(a => !a.startsWith('--'));
const typedOnly = process.argv.includes('--typed'), manyOnly = process.argv.includes('--many');
if (shots) fs.mkdirSync(shots, { recursive: true });

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = follow(await (await browser.newContext({ viewport: { width: 1300, height: 1300 } })).newPage());
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5173}/`); await sleep(2500);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('coding-misk-radio', JSON.stringify({ styles: ['berlin-techno'], chaos: 0.3, energy: 0.5, complexity: 0.5, talk: 0.5, artist: null, transition: 'cut', harmony: 'compatible', scope: 'song' })); });
  await page.reload(); await sleep(3500);
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await sleep(300);
  await page.fill('#radio-seed', 'steer-check');
  await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(2500);
  queueText = async () => { await settled(); return page.innerText('#radio-steer .steer-queue'); };
  settled = () => until(() => page.evaluate(() => { const r = globalThis.codingMiskRadio.state; return !r || !r.stream[r.onAir].growing; }), 5000).then(() => sleep(60));
  const ST = () => settled().then(() => page.evaluate(() => { const s = globalThis.codingMiskRadio.steering; return s && { n: s.n, commands: s.commands, plan: s.plan, recipe: s.recipe, build: s.song.build.filter(x => x.by).map(x => ({ at: x.at, add: x.add, remove: x.remove, set: x.set, pattern: x.pattern })), patterns: Object.fromEntries(s.song.tracks.map(t => [t.id, t.patterns])) }; }));
  const now = () => page.evaluate(() => { const r = globalThis.codingMiskRadio.state, it = r.stream[r.onAir]; return document.querySelector('strudel-editor').editor.repl.scheduler.now() - it.start; });
  const err = () => page.evaluate(() => String(document.querySelector('strudel-editor').editor.repl.state.evalError || ''));

  // typed lines with the real voice helper (after-tests-oct28 D4): on a song whose voice track already plays, Say now
  // and At the right moment are evaluated on their bar (an evaluation on that bar whose code holds the line) and the
  // fx analyser peaks there, with no seek after the command
  async function typedLines() {
    await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('coding-misk-lang', 'en'); localStorage.setItem('coding-misk-radio', JSON.stringify({ styles: ['pure-trance'], chaos: 0.3, energy: 0.5, complexity: 0.5, talk: 0.5, artist: null, transition: 'cut', harmony: 'compatible', scope: 'song', profile: 'classic', compilation: 'off', voice: { presence: 'always' } })); });
    await page.reload(); await sleep(3500);
    const helper = await page.evaluate(() => fetch('/voice/status').then(r => r.ok).catch(() => false));
    if (!helper) { check(false, 'typed lines: the real voice helper of the dev server answers'); return; }
    await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await sleep(300);
    await page.fill('#radio-seed', 'typed-b'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(3000);
    // two bars after the voice track's first line, where it plays
    const first = await page.evaluate(() => { const s = globalThis.codingMiskRadio.steering, sp = s.song.tracks.find(t => t.type === 'spoken'); return sp && sp.clips.length ? Math.min(...sp.clips.map(c => c.start)) : null; });
    if (first === null) { check(false, 'typed lines: the song has a voice track'); return; }
    await page.evaluate(b => globalThis.codingMiskRadio.seek(b), first + 2); await sleep(1500);
    await page.evaluate(() => {
      const repl = document.querySelector('strudel-editor').editor.repl, orig = repl.evaluate.bind(repl);
      const rel = () => { const r = globalThis.codingMiskRadio.state, it = r.stream[r.onAir]; return repl.scheduler.now() - it.start; };
      window.__evals = []; window.__fx = {};
      repl.evaluate = (code, ...a) => { window.__evals.push({ bar: rel(), code }); return orig(code, ...a); };
      setInterval(() => { try { const d = getAnalyzerData('time', 'fx'); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); const b = Math.floor(rel()); window.__fx[b] = Math.max(window.__fx[b] || 0, m); } catch (e) {} }, 40);
    });
    const lineOf = text => page.evaluate(t => { const s = globalThis.codingMiskRadio.steering, sp = s.song.tracks.find(x => x.type === 'spoken'), k = sp && Object.keys(sp.patterns).find(q => sp.patterns[q].text && Object.values(sp.patterns[q].text).includes(t)); return k ? sp.clips.find(c => c.pattern === k) : null; }, text);
    const waitBar = async b => { for (let k = 0; k < 400 && (await now()) < b; k++) await sleep(250); };
    for (const [mode, text] of [['now', 'the lamps are low tonight'], ['moment', 'we keep on walking slowly']]) {
      if (mode === 'moment') {
        // (the next free part where the voice track may speak, reached in a few bars: the seek comes before the command)
        const p = await page.evaluate(async () => { const { sayBar } = await import('/src/endless/steering.js'); const r = globalThis.codingMiskRadio.state, it = r.stream[r.onAir]; const s = globalThis.codingMiskRadio.steering; return sayBar(s.song, Math.ceil(document.querySelector('strudel-editor').editor.repl.scheduler.now() - it.start + 0.5)); });
        if (p === null) { check(false, 'At the right moment: a free part is left'); continue; }
        if (p - (await now()) > 6) { await page.evaluate(b => globalThis.codingMiskRadio.seek(b), p - 4); await sleep(1500); }
      }
      await page.evaluate(() => { window.__evals = []; window.__fx = {}; });
      await page.fill('#radio-steer [data-sv-line]', text); await page.click(`#radio-steer [data-sv-say="${mode}"]`);
      let clip = null;
      for (let k = 0; k < 80 && !clip; k++) { await sleep(250); clip = await lineOf(text); }
      if (!clip) { check(false, `${mode}: the line reached the song`); continue; }
      await waitBar(clip.start + 2.5);
      const r = await page.evaluate(() => ({ evals: window.__evals.map(e => ({ bar: e.bar, has: e.code })), fx: window.__fx }));
      const onBar = r.evals.filter(e => e.bar >= clip.start - 0.25 && e.bar < clip.start + 0.75 && e.has.includes(text.replace(/"/g, "'")));
      // (the fx analyser also hears the narrator and the voice track's other lines, and it holds a level for bars after a
      // sound: its peak is printed, not judged; the evaluation on the bar is what the radio missed, vo15)
      const peak = Math.max(r.fx[clip.start] || 0, r.fx[clip.start + 1] || 0);
      check(onBar.length > 0, `${mode}: the code is evaluated on the line's bar ${clip.start + 1} with the line in it`, r.evals.map(e => e.bar.toFixed(2)).join(' '));
      console.log(`      ${mode}: fx on the line's bar ${clip.start + 1}: ${peak.toFixed(2)}; ${Object.entries(r.fx).filter(([, v]) => v > 0.02).map(([b, v]) => `${+b + 1}=${v.toFixed(2)}`).join(' ')}`);
    }
    check(!(await err()), 'typed lines: no evaluation error', (await err()).slice(0, 120));
    await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(300);
  }

  // a locked kick sits out the break and comes back at the drop (after-tests-oct28 D7): a Classic dark-cyberpunk song
  // with a break and a drop; the song's steps, then the code on air in the break and at the drop
  async function lockedKick() {
    await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('coding-misk-lang', 'en'); localStorage.setItem('coding-misk-radio', JSON.stringify({ styles: ['dark-cyberpunk'], chaos: 0.3, energy: 0.5, complexity: 0.5, talk: 0.5, artist: null, transition: 'cut', harmony: 'compatible', scope: 'song', profile: 'classic', compilation: 'off' })); });
    await page.reload(); await sleep(3500);
    await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await sleep(300);
    await page.fill('#radio-seed', 'lock-a'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(3000);
    const S = () => page.evaluate(() => globalThis.codingMiskRadio.steering);
    const on = b => page.evaluate(async b => { const { stateAt } = await import('/src/song/build.js'), s = globalThis.codingMiskRadio.steering; return stateAt(s.song, b).song.tracks.filter(t => !t.mute && !['voice', 'spoken'].includes(t.type)).map(t => t.id); }, b);
    await page.evaluate(b => globalThis.codingMiskRadio.seek(b), (await S()).plan.phrase + 0.3); await sleep(1200);
    // (a lock waits for its boundary like "+" and "−", console-add-ahead D8)
    await page.click('#radio-steer [data-lock-part="kick"]'); await sleep(400); await settle(); await sleep(400);
    const st = await S(), P = st.plan, ph = P.phrase, R = P.roles, cur = await now();
    const d = R.findIndex((x, i) => i > 0 && x === 'break' && R[i - 1] !== 'break' && i * 2 * ph > cur + ph);
    const dr = d > 0 ? R.findIndex((x, i) => i > d && x === 'drop' && R[i - 1] !== 'drop') : -1;
    if (!(d > 0 && dr > 0)) { check(false, 'locked kick: the song has a break and a drop ahead', JSON.stringify(R)); return; }
    const brk = d * 2 * ph, drop = dr * 2 * ph, before = (await on(brk - 1)).filter(id => /^kick/.test(id));
    const inBreak = (await on(brk)).filter(id => /^kick/.test(id)), atDrop = (await on(drop)).filter(id => /^kick/.test(id));
    check(P.lockedParts.includes('kick') && before.length && !inBreak.length && before.every(id => atDrop.includes(id)), 'a locked kick sits out the break and comes back at the drop', `before ${before}, break ${inBreak}, drop ${atDrop}`);
    const names = await page.evaluate(ids => ids.map(id => { const t = globalThis.codingMiskRadio.steering.song.tracks.find(x => x.id === id); return (t && t.name) || id; }), before);
    // (headers read "// ========== 1 Kick · drums ==========")
    const has = (c, i) => new RegExp(`========== (\\d+ )?${names[i]} ·`).test(c);
    const codeAt = async b => { await page.evaluate(x => globalThis.codingMiskRadio.seek(x), b); await sleep(1500); return page.evaluate(() => document.querySelector('strudel-editor').editor.code); };
    const cb = await codeAt(brk + 0.3), cd = await codeAt(drop + 0.3);
    check(before.every((_, i) => !has(cb, i) && has(cd, i)), 'the code on air: no kick in the break, the kick again at the drop', before.map((id, i) => `${id}: break ${has(cb, i)}, drop ${has(cd, i)}`).join('; '));
    check(!(await err()), 'no evaluation error around the break and the drop', (await err()).slice(0, 120));
    await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(300);
  }
  // ---------- the saved patterns among many (saved-patterns-list, #83) ----------
  // seeded from the built-in catalogue: mixed instruments, tempos and styles, one in 12 in 7/8
  async function seedMany(n, lang = 'en') {
    await page.evaluate(async ({ n, lang }) => {
      const { builtinPatterns } = await import('/src/library/patterns.js');
      // (the catalogue as it was before kick-variety: its new grooves and presets would move the seeded lists, and
      // with them the counts this check reads)
      const later = new Set(['technoPickup', 'technoRolling', 'technoBroken', 'trancePush', 'trancePickup', 'housePickup', 'houseRolling', 'drift', 'heartbeat', 'phonkRoll', 'phonkHalf', 'rockPush'].map(id => `grooves/${id}`).concat(['riffs/twoFeel', 'riffs/strum', 'chords/swell']));
      const all = builtinPatterns().filter(b => !later.has(b.key)), word =['notturno', 'scuro', 'teso', 'lento', 'rotto', 'acido', 'pieno', 'vuoto', 'storto'];
      const head = { hook: 'Melodia', bass: 'Basso', arp: 'Arpeggio', pad: 'Pad', drums: 'Groove', guitar: 'Riff' };
      const list = Array.from({ length: n }, (_, i) => { const b = all[(i * 7) % all.length]; return { id: `p-m${i}`, name: `${head[b.type] || b.type} ${word[i % 9]} ${i + 1}`, kind: b.kind, type: b.type, pattern: JSON.parse(JSON.stringify(b.pattern)), sound: null, settings: {}, context: { key: ['A', 'C#', 'F#', 'D'][i % 4], chords: 'notturna', meter: i % 12 === 5 ? '7/8' : (b.defaults.meter || '4/4'), bpm: [70, 90, 110, 124, 128, 140][i % 6], mode: 'minor' }, styles: i % 3 === 0 ? ['berlin-techno'] : i % 3 === 1 ? [] : ['jazz'], source: 'compose', created: `2026-10-${String(1 + (i % 28)).padStart(2, '0')}` }; });
      localStorage.setItem('coding-misk-patterns', JSON.stringify(list)); localStorage.setItem('coding-misk-lang', lang);
      localStorage.removeItem('coding-misk-radio-saved-open'); localStorage.removeItem('coding-misk-radio-saved-view');
      // (the saved patterns are hidden by default since 24/11: this check reads the shown panel)
      localStorage.setItem('coding-misk-radio-saved-hidden', 'false');
    }, { n, lang });
    await page.reload(); await sleep(3500);
    await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await sleep(300);
    await page.fill('#radio-seed', 'steer-many'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(2500);
    await openSaved();
  }
  // the saved patterns panel is closed by default (under the Mixer since console-track-card): open it with its title button, as a user does
  async function openSaved() { if ((await page.getAttribute('#sp-toggle', 'aria-expanded')) === 'false') { await page.click('#sp-toggle'); await sleep(250); } }
  const spBox = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { h: Math.round(r.height), top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY) }; }, sel);
  // a phrase change: the console is rebuilt
  const nextPhrase = async () => { const s0 = await ST(), k0 = await page.evaluate(() => document.querySelector('#radio-steer .steer-head') && document.querySelector('#radio-steer .steer-console')); const b = (Math.floor((await now()) / s0.plan.phrase) + 1) * s0.plan.phrase; await page.evaluate(x => globalThis.codingMiskRadio.seek(x), b + 0.2); await sleep(900); return k0; };
  const rebuilt = () => page.evaluate(() => { const c = document.querySelector('#radio-steer .steer-console'); const was = window.__spConsole; window.__spConsole = c; return !!was && was !== c; });
  async function manyPatterns() {
    for (const n of [10, 40]) {
      await seedMany(n);
      const fit = +(/\((\d+)\)/.exec(await page.innerText('#sp-toggle')) || [])[1];
      const t0 = await page.evaluate(() => { const t = performance.now(); document.querySelector('#sp-view').click(); return performance.now() - t; });
      const open = await spBox('#radio-steer .sp');
      check(fit > 8 && await page.isVisible('#radio-steer .sp-tools') && (await page.$$('#radio-steer .sp-group')).length >= 2 && open.h < 760, `${n} saved: toolbar and groups, open panel ${open.h} px, render ${t0.toFixed(0)} ms`, `fit ${fit}`);
      await page.click('#sp-view'); await sleep(200);
    }
    await seedMany(120);
    const fit = +(/\((\d+)\)/.exec(await page.innerText('#sp-toggle')) || [])[1];
    const closed = await spBox('#radio-steer .sp');
    const groups = await page.$$eval('#radio-steer .sp-group', gs => gs.map(g => ({ n: +g.querySelector('.sp-ghead small').textContent, rows: g.querySelectorAll('.sp-row').length, all: !!g.querySelector('.sp-all') })));
    check(fit > 60 && closed.h < 560 && groups.length >= 3 && groups.every(g => g.rows === Math.min(4, g.n) && g.all === g.n > 4), `120 saved (${fit} fit): closed panel ${closed.h} px, groups of at most 4 with Show all`, JSON.stringify(groups));
    check(/As in Patterns/.test(await page.$eval('#radio-steer [data-sp-sort]', s => s.selectedOptions[0].textContent)), 'the default sort is As in Patterns (the order they were saved)');
    const order = await page.$$eval('#radio-steer .sp-group .sp-row [data-sp-listen]', bs => bs.map(b => +b.dataset.spListen.slice(3)));
    const byGroup = await page.$$eval('#radio-steer .sp-group', gs => gs.map(g => [...g.querySelectorAll('[data-sp-listen]')].map(b => +b.dataset.spListen.slice(3))));
    check(byGroup.every(g => g.every((x, i) => !i || x > g[i - 1])) && order.length, 'each group in the order the patterns were saved, as the Patterns tab', JSON.stringify(byGroup));
    // (the whole console's rebuild, measured on the toggle 8 times: the median of the open and of the folded panel)
    const times = await page.evaluate(async () => { const out = [[], []]; for (let k = 0; k < 8; k++) { const t = performance.now(); document.querySelector('#sp-view').click(); out[k % 2].push(performance.now() - t); await new Promise(r => setTimeout(r, 250)); } return out.map(l => l.sort((a, b) => a - b)[l.length >> 1]); });
    console.log(`      console render with 120 saved (median): open ${times[0].toFixed(0)} ms, folded ${times[1].toFixed(0)} ms (205 ms before)`);
    check(Math.max(...times) < 60, 'console render with 120 saved patterns below 60 ms', times.map(x => x.toFixed(0)).join(' / '));
    await page.click('#sp-view'); await sleep(300);
    const openBox = await spBox('#radio-steer .sp'), area = await spBox('#radio-steer .sp-scroll');
    check(area.h <= 442 && openBox.h < 700, `open as cards: scroll area ${area.h} px, panel ${openBox.h} px`);
    const painted = await page.$$eval('#radio-steer canvas[data-sp-pv]', cs => ({ all: cs.length, done: cs.filter(c => c.dataset.painted).length }));
    check(painted.done > 0 && painted.done < painted.all, 'only the drawings in view are painted', JSON.stringify(painted));
    // scroll kept across a phrase change
    await page.$eval('#radio-steer .sp-scroll', e => { e.scrollTop = 260; e.dispatchEvent(new Event('scroll')); }); await sleep(100);
    await rebuilt(); await nextPhrase();
    check(await rebuilt(), 'the console was rebuilt at the phrase change');
    const top = await page.$eval('#radio-steer .sp-scroll', e => e.scrollTop);
    check(Math.abs(top - 260) < 3, 'the scroll position is kept across the rebuild', String(top));
    // hidden, P shows the panel and puts the focus in the search
    await page.click('#sp-toggle'); await sleep(250);
    check(!(await page.$('#radio-steer .sp-tools')) && !(await page.$('#radio-steer .sp-scroll')) && await page.isVisible('#sp-view'), 'many saved: hidden leaves only the title row and the view button');
    await page.click('#radio-steer .steer-head .lbl'); await page.keyboard.press('p'); await sleep(300);
    check(await page.isVisible('#radio-steer .sp-scroll') && await page.evaluate(() => document.activeElement && document.activeElement.matches('[data-sp-q]')), 'P on a hidden panel shows it and focuses the search');
    // P, typing, focus and caret across a rebuild
    await page.click('#radio-steer .steer-head .lbl'); await page.keyboard.press('p'); await sleep(100);
    check(await page.evaluate(() => document.activeElement && document.activeElement.matches('[data-sp-q]')), 'P moves the focus to the search');
    await page.keyboard.type('bas'); await sleep(200);
    const names = await page.$$eval('#radio-steer .sp-scroll .sp-card b', bs => bs.map(b => b.textContent));
    check(names.length > 0 && names.every(x => /bas/i.test(x)) && !(await page.$('#radio-steer .sp-group')), 'the search lists only the matching patterns, one list', `${names.length}: ${names.slice(0, 4).join(', ')}`);
    await page.keyboard.press('ArrowLeft'); await rebuilt(); await nextPhrase();
    const kept = await page.evaluate(() => { const a = document.activeElement; return { q: a && a.matches('[data-sp-q]'), v: a && a.value, c: a && a.selectionStart }; });
    check(await rebuilt() && kept.q && kept.v === 'bas' && kept.c === 2, 'the search keeps its text, its caret and the focus across the rebuild', JSON.stringify(kept));
    check(/of \d+ · “bas”/.test(await page.innerText('#radio-steer .sp-sum')), 'a line says how many are shown and what is applied', await page.innerText('#radio-steer .sp-sum'));
    // Escape clears, a second Escape leaves
    await page.keyboard.press('Escape'); await sleep(150);
    const esc1 = await page.evaluate(() => ({ v: document.querySelector('#radio-steer [data-sp-q]').value, f: document.activeElement.matches('[data-sp-q]') }));
    await page.keyboard.press('Escape'); await sleep(150);
    const esc2 = await page.evaluate(() => document.activeElement.matches('[data-sp-q]'));
    check(esc1.v === '' && esc1.f && !esc2 && !!(await page.$('#radio-steer .sp-group')), 'Escape clears the search, a second Escape leaves it, the groups come back');
    // Show all: the instrument's chip and its patterns
    const g0 = await page.$eval('#radio-steer .sp-group:has(.sp-all)', g => ({ inst: g.querySelector('.sp-all').dataset.spInst, n: +g.querySelector('.sp-ghead small').textContent }));
    await page.click(`#radio-steer .sp-all[data-sp-inst="${g0.inst}"]`); await sleep(200);
    check((await page.getAttribute(`#radio-steer .sp-insts [data-sp-inst="${g0.inst}"]`, 'aria-pressed')) === 'true' && (await page.$$('#radio-steer .sp-scroll .sp-card')).length === g0.n, `Show all (${g0.n}) picks the ${g0.inst} chip and shows them all`);
    // a group collapsed and remembered
    await page.click('#radio-steer .sp-insts [data-sp-inst="all"]'); await sleep(150);
    await page.click(`#radio-steer [data-sp-group="${g0.inst}"]`); await sleep(150);
    check((await page.getAttribute(`#radio-steer [data-sp-group="${g0.inst}"]`, 'aria-expanded')) === 'false' && await page.evaluate(i => JSON.parse(localStorage.getItem('coding-misk-radio-saved-view')).closed.includes(i), g0.inst), 'a group collapses and is remembered');
    await page.click(`#radio-steer [data-sp-group="${g0.inst}"]`); await sleep(150);
    // use counts: two adds of one pattern and one of another, then Most used
    const two = await page.$$eval('#radio-steer .sp-scroll [data-sp-new]:not([disabled])', bs => bs.slice(0, 2).map(b => b.dataset.spNew));
    if (two.length === 2) {
      await page.click(`#radio-steer [data-sp-new="${two[1]}"]`); await sleep(400);
      await page.click(`#radio-steer [data-sp-new="${two[1]}"]`); await sleep(400);
      await page.click(`#radio-steer [data-sp-new="${two[0]}"]`); await sleep(400);
      await page.click(`#radio-steer [data-sp-listen="${two[0]}"]`); await sleep(300); await page.click(`#radio-steer [data-sp-listen="${two[0]}"]`); await sleep(200);
      const u = await page.evaluate(ids => { const l = JSON.parse(localStorage.getItem('coding-misk-patterns')); return ids.map(id => l.find(p => p.id === id).uses || 0); }, two);
      await page.selectOption('#radio-steer [data-sp-sort]', 'used'); await sleep(200);
      const first = await page.$$eval('#radio-steer .sp-scroll .sp-card', cs => cs.slice(0, 2).map(c => ({ id: c.querySelector('[data-sp-listen]').dataset.spListen, uses: c.querySelector('.sp-uses').textContent })));
      check(u[0] === 1 && u[1] === 2 && first[0].id === two[1] && first[1].id === two[0] && /used 2 times · today/.test(first[0].uses), 'two adds and one add, a listen not counted; Most used puts them first with "used 2 times · today"', JSON.stringify({ u, first }));
    } else check(false, 'two patterns can be added');
    // no match and Clear filters; Fit this song
    await page.click('#radio-steer [data-sp-fit]'); await sleep(150);
    const fitN = (await page.$$('#radio-steer .sp-scroll .sp-card')).length;
    check(fitN > 0 && fitN < fit && /fit this song/.test(await page.innerText('#radio-steer .sp-sum')), `Fit this song narrows to ${fitN}`);
    await page.fill('#radio-steer [data-sp-q]', 'zzzz'); await sleep(200);
    check(/No pattern matches/.test(await page.innerText('#radio-steer .sp-scroll')), 'no match: says so and offers Clear filters');
    await page.click('#radio-steer [data-sp-clear]'); await sleep(300);
    check((await page.inputValue('#radio-steer [data-sp-q]')) === '' && (await page.getAttribute('#radio-steer [data-sp-fit]', 'aria-pressed')) === 'false' && (await page.$$('#radio-steer .sp-scroll .sp-card')).length === fit, 'Clear filters clears the search and the filters, the sort stays');
    // keyboard only: P, a name, the down arrow, Enter plays the preview
    await page.selectOption('#radio-steer [data-sp-sort]', 'saved'); await sleep(150);
    const target = await page.$eval('#radio-steer .sp-scroll [data-sp-listen]', b => ({ id: b.dataset.spListen, name: b.closest('.sp-card').querySelector('b').textContent }));
    await page.click('#radio-steer .steer-head .lbl'); await page.keyboard.press('p'); await page.keyboard.type(target.name); await sleep(200);
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await sleep(900);
    const pv = await page.evaluate(() => globalThis.codingMiskRadioPreview.state);
    check(pv && (await page.getAttribute(`#radio-steer [data-sp-listen="${target.id}"]`, 'aria-pressed')) === 'true', 'P, the name, the down arrow and Enter play the pattern in preview');
    await page.click(`#radio-steer [data-sp-listen="${target.id}"]`); await sleep(200);
    await page.keyboard.press('Escape');
    check(!(await err()), 'no evaluation error with 120 saved patterns', (await err()).slice(0, 120));
    // Italian, the shots: neon desktop (groups and a search sorted by Most used), the hardware theme, a phone
    await page.evaluate(() => { localStorage.setItem('coding-misk-lang', 'it'); localStorage.setItem('coding-misk-radio-saved-view', JSON.stringify({ inst: 'all', fit: false, style: 'all', sort: 'saved', closed: [] })); localStorage.setItem('coding-misk-radio-saved-open', 'false'); localStorage.setItem('coding-misk-radio-saved-hidden', 'false'); });
    await page.reload(); await sleep(3500);
    await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await sleep(300);
    await page.fill('#radio-seed', 'steer-many'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(2500);
    await openSaved();
    // (the panel brought near the top of the window, clear of the sticky header and the player bar)
    const shot = async (name, full = false) => { if (!shots) return; await page.evaluate(() => { const e = document.querySelector('#radio-steer .sp'); const hd = [...document.querySelectorAll('header, .topbar, .app-head')].filter(h => ['sticky', 'fixed'].includes(getComputedStyle(h).position)).reduce((m, h) => Math.max(m, h.getBoundingClientRect().bottom), 0); scrollTo(0, e.getBoundingClientRect().top + scrollY - Math.max(hd, innerWidth < 500 ? 300 : 140) - 10); }); await sleep(500); if (full) await page.screenshot({ path: path.join(shots, name) }); else await (await page.$('#radio-steer .sp')).screenshot({ path: path.join(shots, name) }); };
    check(/Cerca tra \d+ pattern/.test(await page.getAttribute('#radio-steer [data-sp-q]', 'placeholder')) && /Come nei Pattern/.test(await page.$eval('#radio-steer [data-sp-sort]', s => s.selectedOptions[0].textContent)), 'Italian: "Cerca tra n pattern", "Come nei Pattern"');
    await shot('fatto-gruppi.png');
    await page.click('#sp-view'); await sleep(200);
    await page.fill('#radio-steer [data-sp-q]', 'basso'); await page.selectOption('#radio-steer [data-sp-sort]', 'used'); await sleep(300);
    await shot('fatto-cerca-piu-usati.png');
    await pickUi(page, 'hw'); await sleep(600);
    const hwPainted = await page.$$eval('#radio-steer canvas[data-sp-pv][data-painted]', cs => cs.length);
    await shot('fatto-hw.png');
    await page.setViewportSize({ width: 400, height: 860 }); await sleep(800);
    const phone = await page.evaluate(() => { const a = document.querySelector('#radio-steer .sp-scroll').getBoundingClientRect(), snd = [...document.querySelectorAll('#radio-steer .steer-group')].find(g => /Suono/.test(g.querySelector('.lbl') ? g.querySelector('.lbl').textContent : '')); return { over: document.scrollingElement.scrollWidth - innerWidth, h: a.height, gap: snd ? a.top - snd.getBoundingClientRect().bottom : null }; });
    check(phone.over <= 0 && phone.h <= 0.6 * 860 + 1 && phone.gap !== null && phone.gap >= 0 && phone.gap < 1500, `400 px: no horizontal scroll, scroll area ${Math.round(phone.h)} px, Sound group ${Math.round(phone.gap)} px above it`, JSON.stringify(phone));
    await shot('fatto-telefono-hw.png', true);
    await page.click('#sp-toggle'); await sleep(300);
    const hid = await page.evaluate(() => { const h = document.querySelector('#radio-steer .sp-head').getBoundingClientRect(), v = document.querySelector('#sp-view').getBoundingClientRect(); return { over: document.scrollingElement.scrollWidth - innerWidth, h: Math.round(h.height), right: Math.round(v.right), w: innerWidth, body: !!document.querySelector('#radio-steer .sp-scroll') }; });
    check(hid.over <= 0 && hid.h <= 44 && hid.right <= hid.w && !hid.body, '400 px, hardware: the hidden panel is one row, the view button inside the screen', JSON.stringify(hid));
    await shot('fatto-telefono-hw-nascosto.png', true);
    await page.click('#sp-toggle'); await sleep(300);
    await pickUi(page, 'neon'); await sleep(300);
    await shot('fatto-telefono.png', true);
    await page.setViewportSize({ width: 1300, height: 1300 });
    check(hwPainted > 0, 'the hardware theme paints the drawings again in its colours');
    await page.evaluate(() => { localStorage.removeItem('coding-misk-patterns'); localStorage.setItem('coding-misk-lang', 'en'); localStorage.removeItem('coding-misk-radio-saved-view'); });
    await page.reload(); await sleep(3500);
    await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await sleep(300);
  }
  if (manyOnly) { await manyPatterns(); await browser.close(); console.log(failed ? `${failed} failed` : 'all ok'); process.exit(failed ? 1 : 0); }

  const lockOnly = process.argv.includes('--lock');
  if (lockOnly) {
    await lockedKick();
    check(!errors.length, 'no page errors', errors.slice(0, 3).join(' | '));
    await browser.close();
    console.log(failed ? `${failed} failed` : 'all passed');
    process.exit(failed ? 1 : 0);
  }
  if (typedOnly) {
    await typedLines();
    check(!errors.length, 'no page errors', errors.slice(0, 3).join(' | '));
    await browser.close();
    console.log(failed ? `${failed} failed` : 'all passed');
    process.exit(failed ? 1 : 0);
  }

  check(await page.isVisible('#radio-steer .steer-console'), 'console shown while the radio plays');
  const tips = await page.$$eval('#radio-steer .steer-btn[disabled]', xs => xs.map(x => x.title));
  check(tips.every(x => x.includes(' · ')), 'disabled buttons say why', tips.slice(0, 3).join(' | '));
  if (shots) await (await page.$('#radio-steer')).screenshot({ path: path.join(shots, 'console.png') });

  // energy up queues at the next phrase and raises the targets; cancel brings them back
  const t0 = (await ST()).plan.targets;
  await page.click('[data-cmd="energy-up"]'); await sleep(300);
  let st = await ST(), n0 = await now();
  check(st.commands.length === 1 && st.commands[0].at > n0 && st.commands[0].at % st.plan.phrase === 0, 'energy up queued at the next phrase', JSON.stringify(st.commands[0]));
  const cur = Math.floor(n0 / (2 * st.plan.phrase));
  check(st.plan.targets.slice(cur + 1).every((x, i) => x >= t0[cur + 1 + i]) && st.plan.targets.slice(cur + 1).some((x, i) => x > t0[cur + 1 + i]), 'targets of the rest of the song rise');
  check((await page.$$('#radio-steer .steer-queue [data-cancel]')).length === 1, 'queue lists the command');
  await page.click('#radio-steer [data-cancel]'); await sleep(300);
  st = await ST();
  check(st.commands.length === 0 && JSON.stringify(st.plan.targets) === JSON.stringify(t0), 'cancel restores the song');

  // an arrangement command applies at its bar, marked as the listener's, shown in the code
  const typeBtn = await page.$('#radio-steer [data-cmd="less"]:not([disabled])') || await page.$('#radio-steer [data-cmd="more"]:not([disabled])');
  const kind = await typeBtn.getAttribute('data-cmd'), type = await typeBtn.getAttribute('data-inst');
  await page.click(`#radio-steer [data-cmd="${kind}"]${type ? `[data-inst="${type}"]` : ''}:not([disabled])`);
  await settle();
  st = await until(async () => { const x = await ST(); return x.commands.length ? x : null; }) || await ST();
  const cmd = st.commands[0];
  check(cmd && cmd.kind === kind && st.build.some(x => x.at === cmd.at && (x.add || x.remove)), `${kind} ${type} written as the listener's step`, JSON.stringify(st.build));
  await page.evaluate(b => globalThis.codingMiskRadio.seek(b), cmd.at - 1); await sleep(300);
  let sawYou = false;
  for (let k = 0; k < 40 && !sawYou; k++) { await sleep(150); sawYou = (await page.evaluate(() => document.querySelector('strudel-editor').editor.code)).includes('// you:'); }
  check(sawYou, 'the code marks the change with "you:"');
  for (let k = 0; k < 40 && (await now()) < cmd.at + 0.3; k++) await sleep(150);
  await sleep(400);
  check((await page.$$('#radio-steer .steer-queue [data-cancel]')).length === 0, 'applied commands leave the queue', `${await queueText()} now ${(await now()).toFixed(1)}`);

  // the curve: drag the last handle down
  // (the curve itself in view: the card is as tall as the controls column, taller than the window with the Voices group)
  await page.$eval('#radio-curve svg.steer', el => el.scrollIntoView({ block: 'center' })); await sleep(300);
  // the card redraws four times a second: take the handle and its box in one go, retrying until both are there
  const lastHandle = sel => until(() => page.evaluate(sel => {
    const hs = [...document.querySelectorAll(`${sel} rect.handle`)], h = hs[hs.length - 1], sv = document.querySelector(`${sel}`);
    if (!h || !sv) return null;
    const r = h.getBoundingClientRect(), q = (sv.tagName.toLowerCase() === 'svg' ? sv : sv.querySelector('svg')).getBoundingClientRect();
    if (!r.width || !q.width) return null;
    return { d: +h.dataset.d, box: { x: r.x, y: r.y, width: r.width, height: r.height }, svg: { x: q.x, y: q.y, width: q.width, height: q.height } };
  }, sel), 10000);
  const lh0 = await lastHandle('#radio-curve svg.steer');
  const d = lh0 ? lh0.d : -1, box = lh0 && lh0.box, svg = lh0 && lh0.svg;
  if (box && svg) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, svg.y + svg.height - 6, { steps: 5 }); await page.mouse.up();
    st = await until(async () => { const x = await ST(); return x.commands.some(c => c.kind === 'curve') ? x : null; }) || await ST();
    const c = st.commands.find(x => x.kind === 'curve');
    check(c && c.d === d && c.value <= 0.15 && st.plan.targets[d] === c.value, 'dragging a curve handle queues a curve command', `${JSON.stringify(c)} d=${d} targets=${JSON.stringify(st.plan.targets)} cmds=${JSON.stringify(st.commands.map(x => x.kind))}`);
    if (shots) await (await page.$('#radio-curve')).screenshot({ path: path.join(shots, 'curve.png') });
  } else check(false, 'curve handles shown');

  // the other curves (#40): folded by default under a summary (#47); the toggle opens four lanes and is remembered
  check(!(await page.isVisible('#radio-curve .radio-lanes')) && /density/i.test(await page.innerText('#curves-toggle')), 'details folded by default with a summary');
  await page.click('#curves-toggle'); await sleep(300);
  check(await page.isVisible('#radio-curve .radio-lanes') && await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-radio-details')) === true), 'the toggle opens the details and is remembered');
  // hover: a line in every curve and the values box
  { await page.$eval('#radio-curve svg.steer', el => el.scrollIntoView({ block: 'center' })); await sleep(200);
    const sv = await page.$('#radio-curve svg.steer'), bb = sv && await sv.boundingBox();
    if (bb) { await page.mouse.move(bb.x + bb.width * 0.7, bb.y + bb.height * 0.4); await sleep(400); }
    const tip = await page.evaluate(() => { const el = document.querySelector('.curve-tip'); return el && !el.hidden ? el.querySelectorAll('[data-lane]').length : 0; });
    check(tip === 5 && (await page.$$('#radio-curve line.hover')).length === 5, 'hover shows a line in every curve and the values of the part', `${tip}`);
    await page.mouse.move(5, 5); await sleep(300); }
  check((await page.$$eval('#radio-curve .radio-lanes .radio-lane', xs => xs.map(x => x.dataset.lane).join())) === 'density,brightness,tension,voice', 'four curve lanes under the energy curve');
  check(await page.$$eval('#radio-curve .radio-lanes .radio-lane', xs => xs.every(x => x.title.length > 40)) && /main|principale/i.test(await page.$eval('#radio-curve svg.steer > title', x => x.textContent)), 'tooltips explain the curves, energy first');
  await page.$eval('#radio-curve [data-lane="density"]', el => el.scrollIntoView({ block: 'center' })).catch(() => {}); await sleep(200);
  const lh1 = await lastHandle('#radio-curve [data-lane="density"]');
  const ld = lh1 ? lh1.d : -1, lbox = lh1 && lh1.box, lsvg = lh1 && lh1.svg;
  if (lbox && lsvg) {
    await page.mouse.move(lbox.x + lbox.width / 2, lbox.y + lbox.height / 2); await page.mouse.down();
    await page.mouse.move(lbox.x + lbox.width / 2, lsvg.y + lsvg.height - 2, { steps: 5 }); await page.mouse.up();
    st = await until(async () => { const x = await ST(); return x.commands.some(c => c.kind === 'curve' && c.curve === 'density') ? x : null; }) || await ST();
    const c = st.commands.find(x => x.kind === 'curve' && x.curve === 'density');
    check(c && c.d === ld && c.value === 1 && st.plan.curves[ld].density === 1, 'dragging a density handle sets a track count', JSON.stringify(c));
    check(await page.isVisible(`#radio-curve [data-lane="density"] rect.handle.set[data-d="${ld}"]`), 'a set part is drawn solid');
    if (shots) await (await page.$('#radio-curve')).screenshot({ path: path.join(shots, 'lanes.png') });
    await page.click('#radio-curve [data-curve-reset="density"]'); await sleep(300);
    st = await ST();
    check(st.commands.some(x => x.kind === 'curve-reset' && x.curve === 'density') && st.plan.curves.every(x => x.density === undefined), 'reset makes the lane automatic again');
    check(/density|densità/i.test(await queueText()), 'curve commands in the queue');
  } else check(false, 'density handles shown');
  // phone width: the lanes fit the card
  if (await page.evaluate(() => !!globalThis.codingMiskRadio.on)) {
    await page.setViewportSize({ width: 390, height: 900 }); await sleep(600);
    const fit = await page.evaluate(() => { const card = document.querySelector('#radio-curve'), lanes = [...document.querySelectorAll('#radio-curve .curves .radio-lane')]; return lanes.length === 5 && lanes.every(l => l.getBoundingClientRect().right <= card.getBoundingClientRect().right + 1) && document.documentElement.scrollWidth <= 392; });
    check(fit, 'phone: the lanes fit without horizontal scroll');
    if (shots) await (await page.$('#radio-curve')).screenshot({ path: path.join(shots, 'lanes-phone.png') });
    await page.setViewportSize({ width: 1300, height: 1300 }); await sleep(400);
    // HW theme: the curves become oscilloscope screens
    await pickUi(page, 'hw'); await sleep(500);
    const hw = await page.evaluate(() => { const sc = document.querySelector('#radio-curve .curves .screen'); return sc && getComputedStyle(sc).backgroundColor; });
    check(hw === 'rgb(11, 10, 6)', 'HW theme draws the curves on dark screens', hw);
    if (shots) await (await page.$('#radio-curve')).screenshot({ path: path.join(shots, 'lanes-hw.png') });
    await pickUi(page, 'neon'); await sleep(300);
  }

  // extend (#45): the button says how long, a press makes the song longer and shows the total; cancelling it also
  // drops a curve edit made after it on the added part
  { const b0 = (await ST()).plan.bars, label = await page.innerText('#radio-steer [data-cmd="extend"]');
    check(/\+\d+ s/.test(label) && /\+\d+ s/.test(await page.getAttribute('#radio-steer [data-cmd="extend"]', 'title')), 'extend says how long one press adds', label);
    await page.click('#radio-steer [data-cmd="extend"]'); await sleep(300);
    let x = await ST();
    const ext = x.commands.find(c => c.kind === 'extend');
    check(ext && x.plan.bars === b0 + 2 * x.plan.phrase && /extended|esteso/.test(await page.innerText('#radio-curve .curves-where')), 'extend makes the song longer and shows the total', `${b0} → ${x.plan.bars}`);
    await page.evaluate(d => globalThis.codingMiskRadio.command({ kind: 'curve', curve: 'tension', d, value: 0.8 }), ext.ins); await sleep(200);
    await page.evaluate(id => globalThis.codingMiskRadio.cancel(id), ext.id); await sleep(300);
    x = await ST();
    check(x.plan.bars === b0 && !x.commands.some(c => c.kind === 'extend' || (c.kind === 'curve' && c.curve === 'tension')), 'cancelling an extension drops the later curve edit');
  }
  // mixer: volume and lock
  const vol = await page.$('#radio-steer [data-mix-vol]');
  const tr = await vol.getAttribute('data-mix-vol');
  await vol.evaluate(el => { el.value = 0.2; el.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(300);
  st = await ST();
  check(st.commands.some(c => c.kind === 'volume' && c.track === tr && c.value === 0.2), 'mixer volume queued for the next bar');
  await page.click(`#radio-steer [data-mix-lock="${tr}"]`); await sleep(300);
  check(!!(await page.getAttribute(`#radio-steer [data-mix-lock="${tr}"]`, 'data-pend-s')) && /^(Locks on bar \d+ · in|Si chiude alla battuta \d+ · tra) \d+ s$/.test(await page.getAttribute(`#radio-steer [data-mix-lock="${tr}"]`, 'title')), 'the mixer lock shows its pending ring and its bar until it enters');
  await settle(); await sleep(400);
  st = await ST();
  check(st.plan.locked.includes(tr), 'lock keeps the director off the track', tr);

  // scope: the whole session moves the slider
  const e0 = +(await page.inputValue('#radio-energy'));
  await page.click('#steer-scope'); await sleep(150);
  await page.click('[data-cmd="energy-up"]'); await sleep(300);
  const e1 = +(await page.inputValue('#radio-energy'));
  check(Math.abs(e1 - e0 - 0.1) < 0.001, 'session scope moves the energy slider', `${e0} → ${e1}`);
  await page.click('#steer-scope'); await sleep(150);

  // keyboard shortcut
  const before = (await ST()).commands.length;
  await page.mouse.click(5, 5); await page.keyboard.press('ArrowDown'); await sleep(300);
  st = await ST();
  check(st.commands.length === before + 1 && st.commands[st.commands.length - 1].kind === 'energy-down', 'shortcut ↓ queues energy down');

  // Vary and Swap (radio-variation): the part picker (lead by default), the queue label, one per part and boundary,
  // cancel, the shortcut, the disabled state with its reason
  { const parts = await page.$$eval('#radio-steer [data-vary-part]', xs => xs.map(x => `${x.dataset.varyPart}:${x.getAttribute('aria-pressed')}`).join());
    check(parts === 'lead:true,bass:false,arp:false,pad:false,guitar:false', 'part picker with the lead picked', parts);
    check(await page.isVisible('#radio-steer [data-cmd="vary"] svg') && await page.isVisible('#radio-steer [data-cmd="swap"] svg'), 'Vary and Swap buttons with drawn icons');
    // a part that plays at the next phrase, and one that does not (its buttons say why); the middle of the song, where
    // more parts play
    { const x = await ST(); await page.evaluate(b => globalThis.codingMiskRadio.seek(b), Math.floor(x.plan.bars / 2) - 2); await sleep(600);
      // the mixer check locked a track: unlock it, so its part can be varied
      for (const id of x.plan.locked) await page.evaluate(track => globalThis.codingMiskRadio.command({ kind: 'unlock', track }), id);
      await sleep(300); }
    let on = null, off = null;
    for (const p of ['lead', 'bass', 'arp', 'pad', 'guitar']) {
      await page.click(`#radio-steer [data-vary-part="${p}"]`); await sleep(150);
      const d = await page.$eval('#radio-steer [data-cmd="vary"]', b => ({ dis: b.disabled, why: b.dataset.why || '', title: b.title, part: b.dataset.part }));
      if (!d.dis && !on) on = { p, ...d };
      if (d.dis && !off) off = { p, ...d };
    }
    if (off) check(off.why && off.title.includes(' · ') && /\(N\)/.test(off.title), `a disabled Vary says why (${off.p})`, off.title);
    else check(true, 'every part plays: no disabled Vary to show');
    check(!!on, 'some part can be varied', JSON.stringify(off));
    if (on) {
      await page.click(`#radio-steer [data-vary-part="${on.p}"]`); await sleep(150);
      const n0 = (await ST()).commands.length;
      await page.click('#radio-steer [data-cmd="vary"]');
      await until(async () => (await ST()).commands.some(c => c.kind === 'vary'));
      await page.click('#radio-steer [data-cmd="vary"]');
      // the queue read as soon as it names the part (the command leaves it at its boundary)
      const qv = await until(async () => { const t = await queueText(); return /(Vary|Varia) \S+/.test(t) ? t : null; });
      await sleep(300);
      let x = await ST();
      const vs = x.commands.filter(c => c.kind === 'vary');
      check(vs.length === 1 && vs[0].type === on.p && x.commands.length === n0 + 1, 'two Vary of the same part for the same boundary count as one', JSON.stringify(vs));
      const v = vs[0];
      check(x.build.some(s => s.at === v.at && s.pattern && /^V\d+$/.test(s.pattern.to)), 'Vary writes a listener\'s pattern step', JSON.stringify(x.build.filter(s => s.pattern)));
      const q = qv || await queueText();
      check(new RegExp(`(Vary|Varia) \\S+`).test(q), 'the queue says "Vary <part>"', q.replace(/\n/g, ' | '));
      await page.click(`#radio-steer [data-cancel="${v.id}"]`);
      x = await until(async () => { const y = await ST(); return y.commands.some(c => c.kind === 'vary') ? null : y; }) || await ST();
      check(!x.commands.some(c => c.kind === 'vary') && !Object.values(x.patterns).some(ps => Object.keys(ps).some(k => /^V\d+$/.test(k))), 'cancel leaves the part as it was');
      await page.mouse.click(5, 5); await page.keyboard.press('n');
      x = await until(async () => { const y = await ST(); return y.commands.some(c => c.kind === 'vary') ? y : null; }) || await ST();
      check(x.commands.some(c => c.kind === 'vary' && c.type === on.p), 'shortcut N varies the picked part');
      const sw = await page.$eval('#radio-steer [data-cmd="swap"]', b => ({ dis: b.disabled, title: b.title }));
      check(/\(W\)/.test(sw.title), 'Swap shows its shortcut W', sw.title);
      if (!sw.dis) {
        await page.keyboard.press('w'); await sleep(300);
        x = await ST();
        const s1 = x.commands.find(c => c.kind === 'swap');
        const step = s1 && x.build.find(s => s.at === s1.at && s.pattern && /^S\d+$/.test(s.pattern.to));
        const pat = step && x.patterns[step.pattern.track][step.pattern.to];
        check(step && pat && !pat.idea, 'Swap puts another ready part, not a composed one', JSON.stringify(pat));
      } else check(/ · /.test(sw.title), 'a disabled Swap says why', sw.title);
      check(!(await err()), 'no evaluation error after Vary and Swap', (await err()).slice(0, 120));
    }
    await page.click('#radio-steer [data-vary-part="lead"]'); await sleep(150);
  }

  // end the song: it gets shorter, the stream follows
  const bars0 = st.plan.bars;
  await page.click('[data-cmd="end"]'); await sleep(400);
  st = await ST();
  const stream = await page.evaluate(() => globalThis.codingMiskRadio.state.stream.map(x => ({ start: x.start, bars: x.bars })));
  check(st.plan.bars < bars0 && (stream.length < 2 || stream[1].start === stream[0].start + stream[0].bars), 'end shortens the song and the next song follows it', `${bars0} → ${st.plan.bars}`);
  check(!(await err()), 'no evaluation error', (await err()).slice(0, 120));

  // replay: the same steering again
  const recorded = st.recipe.steering.filter(x => x.song === st.n).map(x => x.kind).join();
  const listenerParts = x => JSON.stringify(Object.entries(x.patterns).map(([id, ps]) => [id, Object.fromEntries(Object.entries(ps).filter(([k]) => /^[VS]\d+$/.test(k)))]));
  const heard = listenerParts(st);
  await page.click('#radio-replay'); await sleep(3000);
  st = await ST();
  check(st.commands.map(x => x.kind).join() === recorded, 'replay applies the same steering', `${st.commands.map(x => x.kind).join()} / ${recorded}`);
  check(st.plan.bars < bars0, 'replayed song has the same length change');
  check(listenerParts(st) === heard && /[VS]1/.test(heard), 'replay gives the varied and swapped parts the same notes');

  // the material source next to the knobs (radio-variation 6.2): the song on air stays, the next song takes it, the
  // recipe records it; Settings keeps the default
  // (a new session: a replay plays its recipe and records no changes)
  await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(300); await page.fill('#radio-seed', 'steer-material'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(2500);
  { const def0 = await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-radio') || '{}').materialDefault);
    check(await page.isVisible('.radio-ctrls .mat-source [data-material="mix"]') && (await page.$$('.radio-ctrls .mat-source [data-material]')).length === 4, 'material source in the console, next to the knobs');
    const before = await page.evaluate(() => { const r = globalThis.codingMiskRadio.state; return { id: r.stream[r.onAir].id, n: r.onAir }; });
    await page.click('.radio-ctrls .mat-source [data-material="patterns"]'); await sleep(300);
    const after = await page.evaluate(() => { const r = globalThis.codingMiskRadio.state; return { id: r.stream[r.onAir].id, n: r.onAir }; });
    check(after.id === before.id && (await page.getAttribute('.radio-ctrls .mat-source [data-material="patterns"]', 'aria-pressed')) === 'true', 'the song on air plays on when the source changes');
    for (let k = 0; k < 2; k++) { await page.evaluate(() => globalThis.codingMiskRadio.skip()); await sleep(1500); }
    const rec = await page.evaluate(() => globalThis.codingMiskRadio.state.recipe);
    const ch = (rec.changes || []).find(c => c.options && c.options.material === 'patterns');
    check(!!ch && ch.song > before.n, 'the recipe records the source from a later song', JSON.stringify((rec.changes || []).map(c => [c.song, c.options.material])));
    check((await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-radio') || '{}').materialDefault)) === def0, 'the console leaves the default of the settings alone');
    await page.click('.radio-ctrls .mat-source [data-material="mix"]'); await sleep(200);
  }

  // the Profile control next to Transitions and Harmony (radio-profiles 4.5): the song on air plays on, the next
  // song takes it, the recipe records it for the replay, and a replay grows the same songs
  await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(300); await page.fill('#radio-seed', 'steer-profile'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(2500);
  {
    check(await page.isVisible('.radio-how #radio-profile') && (await page.$$('#radio-profile option')).length === 5, 'Profile control in the console, with Custom');
    const before = await page.evaluate(() => { const r = globalThis.codingMiskRadio.state; return { id: r.stream[r.onAir].id, n: r.onAir, profile: r.stream[r.onAir].profile }; });
    await page.selectOption('#radio-profile', 'switch'); await sleep(300);
    const after = await page.evaluate(() => { const r = globalThis.codingMiskRadio.state; return { id: r.stream[r.onAir].id, profile: r.stream[r.onAir].profile }; });
    check(after.id === before.id && after.profile === before.profile, 'the song on air plays on when the profile changes', JSON.stringify([before, after]));
    for (let k = 0; k < 2; k++) { await page.evaluate(() => globalThis.codingMiskRadio.skip()); await sleep(2500); }
    const r = await page.evaluate(() => globalThis.codingMiskRadio.state), cur = r.stream[r.onAir];
    const ch = (r.recipe.changes || []).find(c => c.options && c.options.profile === 'switch');
    check(cur.profile === 'switch' && cur.grown, 'the next song takes the profile and grows', JSON.stringify({ profile: cur.profile, grown: cur.grown }));
    check(!!ch && ch.song > before.n, 'the recipe records the profile from a later song', JSON.stringify((r.recipe.changes || []).map(c => [c.song, c.options.profile])));
    check(/Live coder/.test(await page.innerText('.radio-profile-now')), 'now playing shows the profile of the song on air');
    await page.click('#radio-replay'); await sleep(2500);
    for (let k = 0; k < r.onAir; k++) { await page.evaluate(() => globalThis.codingMiskRadio.skip()); await sleep(2500); }
    // (the songs skipped are cut where the skip came: their bars are left out, the song on air keeps its own)
    const re = await page.evaluate(() => { const s = globalThis.codingMiskRadio.state; return s.stream.slice(0, s.onAir + 1).map((x, i) => [x.id, x.profile, i === s.onAir ? x.bars : 0, x.shape && x.shape.opening]); });
    check(JSON.stringify(re) === JSON.stringify(r.stream.slice(0, r.onAir + 1).map((x, i) => [x.id, x.profile, i === r.onAir ? x.bars : 0, x.shape && x.shape.opening])), 'replay gives the same profiles and grown songs', JSON.stringify(re));
    check(!(await err()), 'no evaluation error with the grown songs');
    await page.selectOption('#radio-profile', 'artist'); await sleep(200);
  }

  // commands as waypoints on a Live coder song (radio-profiles stage 5): the boundary leaves time to type, the steps
  // before it stay, the moves are the listener's, mute is typed as "_$:", a volume as ".gain()" on the line, Vary as
  // notes edits, End takes the lines out one at a time, and a replay gives the same song
  await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(300);
  // (the Live coder shows only the title as comments, radio-profiles 9.2: Custom from the Live coder with the track
  // names, so the lines of a track can be found; the same growth, and the steering measures the typing the same way)
  await page.selectOption('#radio-profile', 'custom'); await sleep(200);
  if (await page.getAttribute('#custom-toggle', 'aria-expanded') !== 'true') await page.click('#custom-toggle');
  await page.click('[data-custom-base="switch"]'); await sleep(100);
  await page.selectOption('[data-custom="comments"]', 'essential'); await sleep(100);
  await page.fill('#radio-seed', 'steer-air'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(3000);
  {
    const AIR = () => page.evaluate(() => { const r = globalThis.codingMiskRadio, s = r.steering, st = r.state; if (!s || !st) return null; const it = st.stream[st.onAir]; return { n: s.n, commands: s.commands, song: s.song, grown: it.grown, growing: it.growing, start: it.start, bars: it.bars, stream: st.stream.map(x => ({ start: x.start, bars: x.bars })) }; });
    const settled = async () => { let x = null; for (let k = 0; k < 80; k++) { x = await AIR(); if (x && !x.growing && x.commands.every(c => !c.pend)) return x; await sleep(250); } return x; };
    const code = () => page.evaluate(() => document.querySelector('strudel-editor').editor.code);
    const mineOf = (song, from) => song.build.filter(x => x.by === 'listener' && x.at >= from);
    const pastOf = (song, B) => JSON.stringify(song.build.filter(x => x.at < B));
    const lastWp = song => ((song.onAir && song.onAir.waypoints) || []).slice(-1)[0];
    const seekTo = async b => { await page.evaluate(x => globalThis.codingMiskRadio.seek(x), b); await sleep(700); };
    const waitCode = async (bar, test) => { for (let k = 0; k < 60 && (await now()) < bar + 0.2; k++) await sleep(150); for (let k = 0; k < 20; k++) { if (test(await code())) return true; await sleep(150); } return false; };
    let a = await settled();
    check(a && a.grown && a.song.onAir && a.song.crescendo, 'a Live coder song grows on air', JSON.stringify(a && { grown: a.grown }));
    if (a && a.song.crescendo) {
      const G = a.song.crescendo.growth, total = a.song.sections.reduce((x, y) => x + y.bars, 0);
      await seekTo(G + Math.floor((total - G) * 0.12));
      // energy up: the boundary is a phrase of the plan, later than the bar it came; the steps before it stay
      const before = a.song;
      await page.click('[data-cmd="energy-up"]'); await sleep(300);
      a = await settled();
      const c = a.commands[a.commands.length - 1], wp = lastWp(a.song);
      check(c && c.kind === 'energy-up' && c.at > c.q && wp && wp.at === c.at && wp.to > c.at, 'energy up on a grown song: a waypoint from its boundary', JSON.stringify({ c, wp }));
      { const x = before.build.filter(k => k.at < c.at), y = a.song.build.filter(k => k.at < c.at), i = x.findIndex((k, j) => JSON.stringify(k) !== JSON.stringify(y[j]));
        check(pastOf(a.song, c.at) === pastOf(before, c.at), 'the steps before the boundary stay', i < 0 ? `${x.length} / ${y.length}` : `${JSON.stringify(x[i])} / ${JSON.stringify(y[i])}`); }
      check(mineOf(a.song, 0).every(x => x.at >= c.at && x.at < wp.to), 'the moves are the listener\'s, between the boundary and the arrival', JSON.stringify(mineOf(a.song, 0).map(x => x.at)));
      check((await queueText()).includes(String(c.at + 1)), 'the queue shows the boundary the typing needs', await queueText());
      if (shots) await (await page.$('#radio-steer')).screenshot({ path: path.join(shots, 'air-queue.png') });
      // Vary: the new part reached by notes edits of the line
      await seekTo(wp.to + 1);
      let varied = null;
      for (const p of ['bass', 'lead', 'pad', 'arp']) { if (await page.evaluate(type => globalThis.codingMiskRadio.command({ kind: 'vary', type }), p)) { varied = p; break; } }
      a = await settled();
      const vc = a.commands.find(x => x.kind === 'vary'), vwp = lastWp(a.song);
      const edits = vc ? a.song.build.filter(x => x.by === 'listener' && x.notes && x.at >= vc.at && x.at < vwp.to) : [];
      check(!!varied && edits.length >= 1, 'Vary on a grown song: notes edits of the line', JSON.stringify({ varied, edits: edits.map(x => x.at), vc }));
      check(!(await err()), 'no evaluation error after Vary', (await err()).slice(0, 120));
      // End: the lines go one at a time, the song still ends with its outro, the next song follows it
      const b0 = a.bars, n0 = a.n;
      await page.click('[data-cmd="end"]'); await sleep(300);
      a = await settled();
      const ec = a.commands.find(x => x.kind === 'end'), ewp = lastWp(a.song), gone = ec ? a.song.build.filter(x => x.by === 'listener' && x.at >= ec.at && (x.remove !== undefined || x.mute !== undefined)) : [];
      check(a.n === n0 && ec && ewp && ewp.kind === 'end' && a.bars <= b0 && a.song.sections.reduce((x, y) => x + y.bars, 0) > ewp.to, 'End on a grown song: a last waypoint before the outro, no cut', JSON.stringify({ ec, ewp, b0, bars: a.bars }));
      check(new Set(gone.map(x => x.at)).size === gone.length, 'End takes the lines out one at a time', JSON.stringify(gone.map(x => x.at)));
      check(a.stream.length < 2 || a.stream[1].start === a.stream[0].start + a.stream[0].bars, 'the next song follows the steered song', JSON.stringify(a.stream));
      if (shots) await (await page.$('#radio-steer')).screenshot({ path: path.join(shots, 'air-end.png') });
      // mute and volume on the next bars: typed in the code
      const at = Math.floor(await now()) + 2;
      // (tracks End keeps: a line End takes out may be gone by the time the command lands, and the growth decides which)
      const outByEnd = new Set(a.song.build.filter(x => x.by === 'listener' && ec && x.at >= ec.at).flatMap(x => [x.remove, x.mute]).filter(x => x !== undefined));
      const on0 = a.song.tracks.filter(t => t.type !== 'voice' && t.type !== 'spoken' && !t.mute && t.clips.some(k => k.start <= at && at < k.start + k.bars));
      // (the volume goes to a kept line: on a line End takes out it has no arrival to turn toward; the mute to another)
      const kept = on0.filter(t => !outByEnd.has(t.id)), on = kept.length ? kept : on0;
      const t1 = (on.find(t => t.type !== 'drums') || on[0] || {}).id, t2 = (kept.find(t => t.id !== t1) || on0.find(t => t.id !== t1) || {}).id;
      const nameOf = id => { const t = a.song.tracks.find(x => x.id === id); return (t && (t.name || t.id)) || id; };
      // the lines of a track's block in the code shown (its header holds its name)
      const block = (cd, id) => { const ls = cd.split('\n'), i = ls.findIndex(l => l.startsWith('// ==========') && l.includes(` ${nameOf(id)} `)); if (i < 0) return []; const j = ls.findIndex((l, k) => k > i && l.startsWith('// ==========')); return ls.slice(i + 1, j < 0 ? undefined : j); };
      if (t1) await page.evaluate(track => globalThis.codingMiskRadio.command({ kind: 'volume', track, value: 0.3 }), t1);
      if (t2) await page.evaluate(track => globalThis.codingMiskRadio.command({ kind: 'mute', track }), t2);
      await sleep(300);
      a = await settled();
      const m = t2 && a.song.build.find(x => x.by === 'listener' && x.mute === t2), v = t1 && a.song.build.find(x => x.by === 'listener' && x.set && x.set.track === t1 && x.set.gain === 0.3);
      check(!!m && !!v, 'mute and volume on a grown song: steps on the lines', `volume ${t1}, mute ${t2}: ${JSON.stringify(mineOf(a.song, 0).slice(-5))}`);
      if (v) { await seekTo(v.at - 1); check(await waitCode(v.at, cd => block(cd, t1).some(l => l.includes('.gain(0.3)'))), 'the volume shows as .gain(0.3) on the line', block(await code(), t1).join(' | ').slice(0, 200)); }
      if (m) { await seekTo(m.at - 1); check(await waitCode(m.at, cd => block(cd, t2).some(l => /^_(?:\$|[a-z][A-Za-z0-9]*):/.test(l))), 'the muted line shows "_$:"', block(await code(), t2).join(' | ').slice(0, 200)); }
      check(!(await err()), 'no evaluation error after the mixer commands', (await err()).slice(0, 120));
      // replay: the same commands give the same song
      const heard = JSON.stringify(a.song.build), kinds = a.commands.map(x => x.kind).join();
      await page.click('#radio-replay'); await sleep(3000);
      const r = await settled();
      check(r && r.n === n0 && r.commands.map(x => x.kind).join() === kinds && JSON.stringify(r.song.build) === heard, 'replay gives the same waypoints', r && `${r.n} ${r.commands.map(x => x.kind).join()} / ${kinds}`);
      check(!(await err()), 'no evaluation error with commands as waypoints', (await err()).slice(0, 120));
    }
    await page.selectOption('#radio-profile', 'artist'); await sleep(200);
  }


  // ---------- arrangement by instrument (radio-arrangement phase 2) ----------
  // (a fresh session in berlin-techno; the plan and the song from the page's own modules)
  await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(300); await page.fill('#radio-seed', 'steer-arr'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(2500);
  {
    const A = async () => { await settled(); return page.evaluate(async () => {
      const R = globalThis.codingMiskRadio, s = R.steering, { stateAt } = await import('/src/song/build.js'), S = await import('/src/endless/steering.js');
      const st = R.state, it = st.stream[st.onAir], rel = document.querySelector('strudel-editor').editor.repl.scheduler.now() - it.start;
      const at = Math.min(s.plan.bars - 1, S.applyBar('more', rel, s.plan));
      const on = b => stateAt(s.song, b).song.tracks.filter(t => !t.mute && !['voice', 'spoken'].includes(t.type)).map(t => t.id);
      return { s, at, rel, on: on(at), commands: s.commands };
    }); };
    const onAt = (b) => page.evaluate(async b => { const { stateAt } = await import('/src/song/build.js'), s = globalThis.codingMiskRadio.steering; return stateAt(s.song, b).song.tracks.filter(t => !t.mute && !['voice', 'spoken'].includes(t.type)).map(t => t.id); }, b);
    const shownParts = await page.$$eval('#radio-steer .arr-inst', xs => xs.map(x => x.dataset.arr));
    check(shownParts.length >= 5 && shownParts.every(p => ['kick', 'beat', 'bass', 'texture', 'arp', 'hook', 'guitar', 'pad'].includes(p)) && !shownParts.includes('guitar'), 'one − and + per instrument of the style, no guitar in berlin-techno', shownParts.join());
    check((await page.$$('#radio-steer .arr-row')).length === 2 && await page.isVisible('#radio-steer .arr-riser [data-cmd="riser"]'), 'two rows of instruments and the riser row');
    // (ui8 option B: each group named; the line between them only when they wrap)
    const grp = await page.evaluate(() => { const r = document.querySelector('#radio-steer .arr-rows'), g = [...r.querySelectorAll('.arr-grp')]; return { lbls: g.map(x => x.querySelector('.arr-grp-lbl').textContent), wrapped: r.hasAttribute('data-wrapped'), line: g[1] ? getComputedStyle(g[1]).borderTopWidth : null, first: g[0] ? getComputedStyle(g[0]).borderTopWidth : null, build: g[2] ? getComputedStyle(g[2]).borderTopWidth : null, buildHas: g[2] ? !!g[2].querySelector('.arr-cx') && !!g[2].querySelector('.arr-riser') : false }; });
    check(grp.lbls.join('|') === 'Rhythm and low end|Melodic|Build' && grp.first === '0px' && (grp.wrapped ? grp.line === '1px' : grp.line === '0px') && grp.build === '0px' && grp.buildHas, 'the two instrument groups named, a line between them only when they wrap; «Build» over complexity and riser, no line (fix-30b)', JSON.stringify(grp));
    check(!(await page.$('#radio-steer [data-cmd="add"]')) && !(await page.$('#radio-steer [data-cmd="remove"]')), 'the coarse drums and lead buttons are gone');
    check((await page.$$('#radio-steer .arr-lock svg')).length === shownParts.length + 1 && !(await page.innerText('#radio-steer')).match(/🔒|🔓/), 'drawn lock icons, no emoji');
    // + pad twice: two pads more, the queue names the tracks; − takes the last one added
    const p0 = (await A()).on.filter(id => /^pad/.test(id)).length;
    await page.click('#radio-steer [data-cmd="more"][data-inst="pad"]'); await sleep(250);
    await page.click('#radio-steer [data-cmd="more"][data-inst="pad"]'); await sleep(300);
    const qp = await queueText();
    // (a kick in the same batch: two kicks from the same phrase; the queue's text kept as it changes)
    await page.click('#radio-steer [data-cmd="more"][data-inst="kick"]'); await sleep(100);
    await page.evaluate(() => { window.__q = []; new MutationObserver(() => { const q = document.querySelector('#radio-steer .steer-queue'); if (q) window.__q.push(q.innerText); }).observe(document.querySelector('#radio-steer'), { subtree: true, childList: true, characterData: true }); });
    check(/\+2 pad · \d+ s/i.test(qp) && /\+2 · Enters in \d+ s/.test(await page.innerText('#radio-steer [data-arr="pad"] .arr-pend')), 'two quick + pad: one pending row and badge "+2"', qp.replace(/\n/g, ' | '));
    await settle();
    // (the batch is handed over a third of a bar before its bar: the queue names its tracks until they enter)
    const q = (await page.evaluate(() => window.__q.find(x => /\+ pad \(Pad/.test(x)) || window.__q.join(' / ')));
    let a = await A();
    const at = a.commands[a.commands.length - 1].at, pads = (await onAt(at)).filter(id => /^pad/.test(id));
    check(pads.length === p0 + 2, '+ pad twice: two more pads from the next phrase', `${p0} → ${pads}`);
    check(/\+ pad \(Pad( \d)?\)/.test(q), 'the queue names the track: "+ pad (Pad 2)"', q.replace(/\n/g, ' | '));
    // (a pending − cancelled from its queue row changes nothing; the steering of "−" itself is checked through command)
    await page.click('#radio-steer [data-cmd="less"][data-inst="pad"]'); await sleep(300);
    await page.click('#radio-steer [data-pend-cancel$=":pad"]'); await sleep(300);
    check(!(await page.evaluate(() => globalThis.codingMiskRadio.pendingAdds.length)) && (await onAt(at)).filter(id => /^pad/.test(id)).length === p0 + 2, 'a pending − pad cancelled from the queue changes nothing');
    await page.evaluate(() => globalThis.codingMiskRadio.command({ kind: 'less', part: 'pad' })); await sleep(300);
    a = await A();
    const lessAt = a.commands.find(c => c.kind === 'less').at;
    const left = (await onAt(lessAt)).filter(id => /^pad/.test(id));
    check(left.length === p0 + 1 && !left.includes(a.s.plan.added[a.s.plan.added.length - 1] && a.s.plan.added.slice(-1)[0].id === pads[pads.length - 1] ? 'x' : pads[pads.length - 1]), '− pad takes the last one added', `${pads} → ${left}`);
    // cancel the −: both pads again
    const lessId = a.commands.find(c => c.kind === 'less').id;
    await page.click(`#radio-steer [data-cancel="${lessId}"]`); await sleep(300);
    check((await onAt(lessAt)).filter(id => /^pad/.test(id)).length === p0 + 2, 'cancel brings the pad back');
    // two kicks: the badge and the warning line
    a = await A();
    const kickAt = at;
    const kicks = (await onAt(kickAt)).filter(id => /^kick/.test(id)).length;
    const badge = await page.$eval('#radio-steer [data-arr="kick"]', x => ({ over: x.classList.contains('over'), n: (x.querySelector('.arr-count') || {}).textContent || '' })).catch(() => ({}));
    const warn = await page.isVisible('#radio-steer .arr-warn') ? await page.innerText('#radio-steer .arr-warn') : '';
    // (the badge counts the next phrase; the + applies there)
    check(kicks >= 2, 'a second kick plays', `${kicks}`);
    // the owner's test in the browser: seek two phrases past the + pad, the pads still play and have mixer rows
    const at2 = Math.max(at + 2 * a.s.plan.phrase, kickAt);
    await page.evaluate(b => globalThis.codingMiskRadio.seek(b), at2 + 0.3); await sleep(1500);
    const later = (await onAt(at2)).filter(id => /^pad/.test(id));
    const rows = await page.$$eval('#radio-steer [data-mix-vol]', xs => xs.map(x => x.dataset.mixVol));
    check(later.length === p0 + 2 && later.every(id => rows.includes(id)), "owner's test: two phrases later the added pads still play, with their mixer rows", `${later} / ${rows}`);
    const b2 = await page.$eval('#radio-steer [data-arr="kick"]', x => ({ over: x.classList.contains('over'), n: (x.querySelector('.arr-count') || {}).textContent || '' })).catch(() => ({}));
    const w2 = await page.isVisible('#radio-steer .arr-warn') ? await page.innerText('#radio-steer .arr-warn') : '';
    check(b2.over && /×2/.test(b2.n) && /1/.test(w2) && /kick|cassa/i.test(w2), 'two kicks: the badge in the warning colour and a line with the recommended values', JSON.stringify({ badge, warn, b2, w2 }));
    const tipPlus = await page.getAttribute('#radio-steer [data-cmd="more"][data-inst="kick"]', 'title');
    check(/×3/.test(tipPlus), 'the + tooltip warns before the press', tipPlus);
    // lock the pad: the mixer rows of the pads lock too; unlocking one row gives the half state
    // (each lock waits for its boundary, console-add-ahead D8: the queue row first, then the lock once it entered)
    await page.click('#radio-steer [data-lock-part="pad"]'); await sleep(300);
    check(/pad: (locked|bloccato) · \d+ s/.test(await queueText()), 'the queue says "pad: locked" with the seconds left');
    await settle(); await sleep(600);
    a = await A();
    const padRows = await page.$$eval('#radio-steer [data-mix-lock]', xs => xs.filter(x => /^pad/.test(x.dataset.mixLock)).map(x => [x.dataset.mixLock, x.getAttribute('aria-pressed')]));
    check(a.s.plan.lockedParts.includes('pad') && padRows.length >= 2 && padRows.every(([, p]) => p === 'true') && (await page.getAttribute('#radio-steer [data-lock-part="pad"]', 'data-state')) === 'closed', 'locking the pad locks its mixer rows', JSON.stringify(padRows));
    await page.click(`#radio-steer [data-mix-lock="${padRows[padRows.length - 1][0]}"]`); await sleep(300); await settle(); await sleep(600);
    check((await page.getAttribute('#radio-steer [data-lock-part="pad"]', 'data-state')) === 'half' && /1|2/.test(await page.getAttribute('#radio-steer [data-lock-part="pad"]', 'title')), 'unlocking one row in the mixer shows the half state', await page.getAttribute('#radio-steer [data-lock-part="pad"]', 'title'));
    await page.click('#radio-steer [data-lock-part="pad"]'); await sleep(300); await settle(); await sleep(600);
    check((await page.getAttribute('#radio-steer [data-lock-part="pad"]', 'data-state')) === 'closed', 'a click on the half lock locks them all');
    await page.click('#radio-steer [data-lock-part="pad"]'); await sleep(300); await settle(); await sleep(600);
    check((await page.getAttribute('#radio-steer [data-lock-part="pad"]', 'data-state')) === 'open', 'the lock opens again');
    // (the four locks above each waited for a phrase start: back to the bar of the owner's test, so the riser below
    // still has a part change ahead)
    await page.evaluate(b => globalThis.codingMiskRadio.seek(b), at2 + 0.3); await sleep(1500);
    // the riser row: 4 bars, up; placed on the next part change
    await page.selectOption('#radio-steer [data-riser="bars"]', '4'); await sleep(200);
    check((await page.$$eval('#radio-steer [data-riser="sound"] option', xs => xs.length)) === 1, 'the Sound dropdown shows its one option');
    await page.click('#radio-steer [data-cmd="riser"]'); await sleep(300);
    a = await A();
    const r = a.s.plan.risers[0];
    check(r && r.bars === 4 && r.dir === 'up' && r.end === r.change && r.start === r.change - 4, 'a riser of 4 bars ends on the next part change', JSON.stringify(r));
    check(/riser 4 (bars|battute), (up|sale)/.test(await queueText()), 'the queue says "riser 4 bars, up"');
    // the target of Vary and Swap (radio-arrangement phase 3): Auto and the pads by name; a named pad varies alone, the
    // queue names it; the target goes back to Auto when its track stops
    await page.click('#radio-steer [data-vary-part="pad"]'); await sleep(250);
    const opts3 = await page.$$eval('#radio-steer [data-vary-target] option', xs => xs.map(x => [x.value, x.textContent]));
    check(opts3[0][0] === 'auto' && opts3.filter(([v]) => /^pad/.test(v)).length >= 2, 'the target lists Auto and the pads by name', JSON.stringify(opts3));
    const lastPad = opts3[opts3.length - 1][0];
    await page.selectOption('#radio-steer [data-vary-target]', lastPad); await sleep(250);
    await page.click('#radio-steer [data-cmd="vary"]'); await sleep(400);
    a = await A();
    const vc = a.commands.filter(c => c.kind === 'vary').pop();
    const vsteps = a.s.song.build.filter(x => x.at === vc.at && x.by === 'listener' && x.pattern && /^V\d+$/.test(x.pattern.to)).map(x => x.pattern.track);
    check(vc.target === lastPad && vsteps.length === 1 && vsteps[0] === lastPad, 'a named target varies that track only', JSON.stringify({ vc, vsteps }));
    check(new RegExp(`(Vary|Varia) pad \\(${opts3[opts3.length - 1][1]}\\)`).test(await queueText()), 'the queue names the target', await queueText());
    await page.selectOption('#radio-steer [data-vary-target]', 'auto'); await sleep(200);
    await page.click('#radio-steer [data-cmd="swap"]').catch(() => {}); await sleep(400);
    a = await A();
    const sc = a.commands.filter(c => c.kind === 'swap').pop();
    if (sc) check(sc.target === 'auto' && /(Swap|Scambia) pad \(/.test(await queueText()), 'Auto swaps one pad and the queue says which', JSON.stringify(sc));
    await page.selectOption('#radio-steer [data-vary-target]', lastPad); await sleep(200);
    await page.evaluate(p => globalThis.codingMiskRadio.command({ kind: 'less', part: 'pad' }), 'pad'); await sleep(400);
    const tg = await page.$eval('#radio-steer [data-vary-target]', x => x.value);
    check(tg === 'auto' || (await A()).on.includes(lastPad), 'the target goes back to Auto when its track stops', tg);
    await page.click('#radio-steer [data-vary-part="lead"]'); await sleep(200);
    // shortcuts: a digit adds, Shift and the digit removes
    const order = await page.$$eval('#radio-steer .arr-inst', xs => xs.map(x => x.dataset.arr));
    const n0 = (await A()).commands.length;
    await page.mouse.click(5, 5); await page.keyboard.press('Digit3'); await sleep(300); await settle();
    a = await A();
    const last = a.commands[a.commands.length - 1];
    check(a.commands.length === n0 + 1 && last.kind === 'more' && last.part === order[2], 'shortcut 3 adds the third instrument', JSON.stringify(last));
    await page.keyboard.press('Shift+Digit3'); await sleep(300); await settle();
    a = await A();
    check(a.commands[a.commands.length - 1].kind === 'less' && a.commands[a.commands.length - 1].part === order[2], 'Shift+3 removes one', JSON.stringify(a.commands.slice(-1)));
    // the cap: 12 tracks, then every + is off with its reason
    // (the bar a + applies to moves on while the song plays: count and buttons are read together, waited for)
    let k12 = 0;
    const capped = await until(async () => {
      const s2 = await A(), n = s2.on.filter(id => !/riser/.test(id)).length;
      if (n < 12 && k12 < 24) { await page.evaluate(p => globalThis.codingMiskRadio.command({ kind: 'more', part: p }), order[k12++ % order.length]); return null; }
      const plus = await page.$$eval('#radio-steer [data-cmd="more"]', xs => xs.map(x => [x.disabled, x.dataset.why]));
      const n2 = (await A()).on.filter(id => !/riser/.test(id)).length;
      return n2 === 12 && plus.every(([d, w]) => d && w === 'cap') ? { plus, n12: n2 } : null;
    }, 15000, 150);
    const plus = capped ? capped.plus : await page.$$eval('#radio-steer [data-cmd="more"]', xs => xs.map(x => [x.disabled, x.dataset.why]));
    const n12 = capped ? capped.n12 : (await A()).on.filter(id => !/riser/.test(id)).length;
    check(n12 === 12 && plus.every(([d, w]) => d && w === 'cap'), 'at 12 tracks every + is off: cap', `${n12} ${JSON.stringify(plus)}`);
    check(/12/.test(await page.innerText('#radio-steer .arr-info')), 'the count line shows the cap');
    // the complexity row (ui-polish-help-voices-complexity D5): − Simpler then + More complex with their keys, the count
    // beside them, under the instruments and before the Riser
    const cx = await page.evaluate(() => { const r = document.querySelector('#radio-steer .arr-cx'); if (!r) return null; const b = [...r.querySelectorAll('[data-cmd]')]; const y = el => Math.round(el.getBoundingClientRect().top);
      return { order: b.map(x => x.dataset.cmd).join(), kbd: b.map(x => (x.querySelector('kbd') || {}).textContent).join(''), keys: b.map(x => x.getAttribute('aria-keyshortcuts')).join(), info: !!r.querySelector('.arr-info'), sameRow: b.length === 2 && y(b[0]) === y(b[1]), next: (r.nextElementSibling || {}).className, inRows: !!document.querySelector('#radio-steer .arr-row [data-cmd$="-complex"]') }; });
    check(cx && cx.order === 'less-complex,more-complex' && cx.kbd === '−+' && cx.keys === '-,Plus' && cx.info && cx.sameRow && cx.next === 'arr-riser' && !cx.inRows, 'the complexity row: − Simpler then + More complex with their keys, the count beside, before the Riser', JSON.stringify(cx));
    check(!(await err()), 'no evaluation error with 12 tracks', (await err()).slice(0, 120));
    if (shots) await (await page.$('#radio-steer')).screenshot({ path: path.join(shots, 'arrangement-en.png') });
    // labels in Italian
    await page.evaluate(() => localStorage.setItem('coding-misk-lang', 'it')); await page.reload(); await sleep(3500);
    await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await sleep(300);
    await page.fill('#radio-seed', 'steer-arr'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(2500);
    const labels = await page.$$eval('#radio-steer .arr-pm', xs => xs.map(x => x.getAttribute('aria-label')));
    check(['+ cassa', '− cassa', '+ ritmica', '+ basso'].every(x => labels.includes(x)) && /Riser al prossimo cambio/.test(await page.innerText('#radio-steer .arr-riser')), 'Italian labels: "+ cassa", "− cassa", "+ ritmica", "+ basso", riser row', labels.join(', '));
    if (shots) await (await page.$('#radio-steer')).screenshot({ path: path.join(shots, 'arrangement-it.png') });
    await page.evaluate(() => localStorage.setItem('coding-misk-lang', 'en'));
  }

  // ---------- Add a saved pattern (radio-arrangement phase 4) ----------
  {
    const mine = [
      { id: 'p-bass', name: 'Basso mio', kind: 'basslines', type: 'bass', pattern: { preset: 'rolling' }, sound: 'sawtooth', settings: { wave: 'sawtooth', gain: 0.7 }, context: { key: 'A', chords: 'notturna', meter: '4/4', bpm: 128, mode: 'minor' }, styles: ['jazz'], source: 'compose', created: '2026-10-26' },
      { id: 'p-hook', name: 'Melodia mia', kind: 'melodies', type: 'hook', pattern: { idea: { degrees: '<0 2 4 ~ 3 1>' } }, sound: 'square', settings: { wave: 'square', gain: 0.3 }, context: { key: 'A', chords: 'notturna', meter: '4/4', bpm: 60, mode: 'minor' }, styles: [], source: 'compose', created: '2026-10-26' },
      { id: 'p-odd', name: 'Dispari', kind: 'basslines', type: 'bass', pattern: { preset: 'rolling' }, sound: 'sawtooth', settings: {}, context: { key: 'A', chords: 'notturna', meter: '7/8', bpm: 120, mode: 'minor' }, styles: [], source: 'compose', created: '2026-10-26' },
    ];
    await page.evaluate(list => { localStorage.setItem('coding-misk-patterns', JSON.stringify(list)); localStorage.setItem('coding-misk-lang', 'en'); localStorage.removeItem('coding-misk-radio-saved-open'); localStorage.removeItem('coding-misk-radio-saved-hidden'); }, mine);
    await page.reload(); await sleep(3500);
    await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await sleep(300);
    await page.fill('#radio-seed', 'steer-saved'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(2500);
    await openSaved();
    const head = await page.innerText('#sp-toggle');
    check(/\(2\)/.test(head) && (await page.$$('#radio-steer .sp-list .sp-row')).length === 2 && /1 in another meter/.test(await page.innerText('#radio-steer .sp')), 'the panel lists the 2 patterns that fit, as rows, and counts the 7/8 one', `${head} | ${await page.innerText('#radio-steer .sp')}`);
    const painted = await page.$$eval('#radio-steer canvas[data-sp-pv]', cs => cs.map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; }));
    check(painted.length === 2 && painted.every(n => n > 20), 'each row has a preview drawing', JSON.stringify(painted));
    // a row adds as a new track with its + (saved-list-add)
    check((await page.$$('#radio-steer .sp-list .sp-row [data-sp-new]:not([disabled])')).length === 2, 'each row has an enabled + (Add as new track)');
    // (the row + waits in the console's batch like a "+" since the batch entries of #82: a pending "+1" on the bass and
    // its queue line first, the pattern recorded when it enters, within about three phrases)
    const pressBar = await now();
    await page.click('#radio-steer .sp-list [data-sp-new="p-bass"]'); await sleep(400);
    const rowBadge = await page.evaluate(() => { const b = document.querySelector('#radio-steer .arr-inst[data-arr="bass"] .arr-pend-t'); return b ? b.textContent : ''; }), rowQueue = await page.innerText('#radio-steer .steer-queue');
    check(/^\+1 · Enters in \d+ s$/.test(rowBadge) && /\+1 bass/.test(rowQueue), 'the row + queues the pattern in the batch: a pending "+1" on the bass and its queue line', `${rowBadge} | ${rowQueue}`);
    for (let k = 0; k < 150 && (await page.evaluate(() => globalThis.codingMiskRadio.pendingAdds.length)); k++) await sleep(200);
    const rowState = await ST(), rowCmd = rowState.commands.find(c => c.kind === 'pattern' && c.mode === 'new');
    check(rowCmd && rowCmd.item.name === 'Basso mio' && rowCmd.at - pressBar <= 3 * rowState.plan.phrase && /\+ Basso mio \(/.test(await page.innerText('#radio-steer .steer-queue')), 'the row + enters within three phrases and the queue says "+ Basso mio (…)"', JSON.stringify({ press: pressBar, at: rowCmd && rowCmd.at, phrase: rowState.plan.phrase }));
    await page.click('#sp-view'); await sleep(300);
    check((await page.$$('#radio-steer .sp-card')).length === 2 && await page.isVisible('#radio-steer [data-sp-new="p-bass"]') && await page.isVisible('#radio-steer [data-sp-replace="p-bass"]'), 'open: cards with Add as new track and Replace');
    check(/feel different/.test(await page.innerText('#radio-steer .sp-cards')), 'a pattern saved at 60 BPM warns about the tempo');
    check(await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-radio-saved-open')) === true), 'the cards view is remembered');
    check((await page.getAttribute('#sp-view', 'aria-label')) === 'Show as rows' && await page.isVisible('#sp-view svg'), 'the view button names the next view (Show as rows) and shows its icon');
    // the chevron hides the whole body; the title row keeps the count and the view button (saved-patterns-hide)
    const hiddenState = async () => ({ n: await page.evaluate(() => ['.sp-tools', '.sp-scroll', '.sp-note', '.sp-list', '.sp-cards', '.sp-body', '.sp-insts'].filter(q => document.querySelector(`#radio-steer ${q}`)).length), head: await page.innerText('#sp-toggle'), exp: await page.getAttribute('#sp-toggle', 'aria-expanded'), view: await page.isVisible('#sp-view') });
    await page.click('#sp-toggle'); await sleep(300);
    let hs = await hiddenState();
    check(hs.n === 0 && /\(2\)/.test(hs.head) && hs.exp === 'false' && hs.view && JSON.parse(await page.evaluate(() => localStorage.getItem('coding-misk-radio-saved-hidden'))) === true, 'the chevron hides the body: no toolbar, list, cards or note, the count and the view button stay', JSON.stringify(hs));
    await page.click('#sp-view'); await sleep(300);
    hs = await hiddenState();
    check(hs.n === 0 && (await page.getAttribute('#sp-view', 'aria-label')) === 'Show as cards' && await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-radio-saved-open')) === false), 'the view button works while hidden: the panel stays hidden, the view changes for later', JSON.stringify(hs));
    await page.click('#pb-next'); await sleep(2500);
    check((await hiddenState()).n === 0, 'the panel stays hidden on the next song');
    await page.reload(); await sleep(3500);
    await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await sleep(300);
    await page.fill('#radio-seed', 'steer-saved'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(2500);
    hs = await hiddenState();
    check(hs.n === 0 && hs.exp === 'false', 'the hidden panel is remembered across a reload', JSON.stringify(hs));
    await page.click('#radio-steer .steer-head .lbl'); await page.keyboard.press('p'); await sleep(300);
    check(await page.isVisible('#radio-steer .sp-list') && (await page.getAttribute('#sp-toggle', 'aria-expanded')) === 'true' && await page.evaluate(() => document.activeElement && document.activeElement.id === 'sp-toggle'), 'P on a hidden panel (no search, 2 patterns) shows it as rows and focuses the chevron');
    await page.click('#sp-view'); await sleep(300);
    // a panel left open as cards before this change: the old key alone gives cards (the panel itself opened, as it is closed by default now)
    await page.evaluate(() => { localStorage.setItem('coding-misk-radio-saved-open', 'true'); localStorage.setItem('coding-misk-radio-saved-hidden', 'false'); });
    await page.reload(); await sleep(3500);
    await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await sleep(300);
    await page.fill('#radio-seed', 'steer-saved'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(2500);
    check((await page.$$('#radio-steer .sp-card')).length === 2 && (await page.getAttribute('#sp-toggle', 'aria-expanded')) === 'true', 'the old coding-misk-radio-saved-open = true shows the panel as cards');
    // the preview: rides the radio, which goes on (not paused, its bars run), with the radio lower; a second press stops
    const t0 = await now();
    await page.click('#radio-steer [data-sp-listen="p-bass"]'); await sleep(1500);
    const pv = await page.evaluate(() => globalThis.codingMiskRadioPreview.state);
    const t1 = await now();
    check(pv && pv.riding && /note|n\(/.test(pv.expr) && t1 > t0 + 0.5 && !(await page.evaluate(() => globalThis.codingMiskRadio.paused)), 'listen: the pattern rides the radio, which keeps playing', JSON.stringify({ pv: pv && { riding: pv.riding }, t0, t1 }));
    check((await page.getAttribute('#radio-steer [data-sp-listen="p-bass"]', 'aria-pressed')) === 'true', 'the listen button shows it plays');
    const ducked = await page.evaluate(() => { const s = document.querySelector('strudel-editor').editor.repl.scheduler, hs = s.pattern.queryArc(s.lastEnd, s.lastEnd + 1); return hs.some(h => h.value && h.value.velocity !== undefined && h.value.velocity <= 0.26 && h.value.orbit !== 40) && hs.some(h => h.value && h.value.orbit === 40); });
    check(ducked, 'the radio plays 12 dB lower under the preview (velocity a quarter), the preview on its own bus');
    await page.click('#radio-steer [data-sp-listen="p-hook"]'); await sleep(800);
    check((await page.evaluate(() => globalThis.codingMiskRadioPreview.state && globalThis.codingMiskRadioPreview.state.riding)) && (await page.getAttribute('#radio-steer [data-sp-listen="p-bass"]', 'aria-pressed')) === 'false', 'another preview takes over');
    await page.click('#radio-steer [data-sp-listen="p-hook"]'); await sleep(500);
    check(!(await page.evaluate(() => globalThis.codingMiskRadioPreview.state)), 'a second press stops the preview');
    // add as a new track: a bass track with the pattern; the queue names it (it waits for its boundary with the "+" and
    // "−" pressed for it, #82: a badge first, recorded when it enters)
    await page.click('#radio-steer [data-sp-new="p-bass"]'); await sleep(400);
    check(/^\+1 · Enters in \d+ s$/.test(await page.evaluate(() => { const b = document.querySelector('#radio-steer .arr-inst[data-arr="bass"] .arr-pend-t'); return b ? b.textContent : ''; })), 'Add as new track: a pending "+1" on the bass until it enters');
    for (let k = 0; k < 150 && (await page.evaluate(() => globalThis.codingMiskRadio.pendingAdds.length)); k++) await sleep(200);
    let x = await ST();
    const pc = x.commands.find(c => c.kind === 'pattern');
    const added = await page.evaluate(() => globalThis.codingMiskRadio.steering.plan.added.slice(-1)[0]);
    check(pc && pc.mode === 'new' && pc.item.name === 'Basso mio' && added && JSON.stringify(x.patterns[added.id].A) === JSON.stringify({ preset: 'rolling' }), 'Add as new track: a new bass with the saved bassline', JSON.stringify({ pc: pc && pc.mode, added }));
    check(/\+ Basso mio \(/.test(await queueText()), 'the queue says "+ Basso mio (…)"', await queueText());
    // replace: the saved melody in place of a playing track of its type, when one plays
    const rep = await page.$('#radio-steer [data-sp-replace="p-hook"]:not([disabled])');
    if (rep) {
      await page.click('#radio-steer [data-sp-replace="p-hook"]:not([disabled])'); await sleep(400);
      x = await ST();
      const rc = x.commands.find(c => c.kind === 'pattern' && c.mode === 'replace');
      check(rc && x.build.some(s => s.at === rc.at && s.pattern && s.pattern.track === rc.target && /^P\d+$/.test(s.pattern.to)), 'Replace: the saved melody as a P pattern on the chosen track', JSON.stringify(rc && { target: rc.target }));
    } else check(/ · /.test(await page.getAttribute('#radio-steer [data-sp-replace="p-hook"]', 'title')), 'Replace off with its reason when no melody plays');
    check(!(await err()), 'no evaluation error with saved patterns', (await err()).slice(0, 120));
    check(!(await page.$('#radio-steer .sp-tools')) && !(await page.$('#radio-steer .sp-group')) && !(await page.$('#radio-steer .sp-uses')), 'few saved patterns: no toolbar, no groups, no use line, as before (saved-patterns-list D3)');
    const uses = await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-patterns')).map(p => `${p.id}:${p.uses || 0}`).join());
    check(/p-bass:2/.test(uses) && /p-odd:0/.test(uses), 'Add as new track counts one use each (the row + and the card), the preview listen none (saved-patterns-list D5)', uses);
    if (shots) await (await page.$('#radio-steer')).screenshot({ path: path.join(shots, 'saved-en.png') });
    await page.evaluate(() => localStorage.removeItem('coding-misk-patterns'));
  }
  await manyPatterns();
  await page.fill('#radio-seed', 'steer-check'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(2500);

  // ---------- Part harmony and the Song harmony menu (radio-arrangement phase 5) ----------
  await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(300); await page.fill('#radio-seed', 'steer-harm'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(2500);
  {
    const s0 = await ST(); await page.evaluate(b => globalThis.codingMiskRadio.seek(b), 2 * s0.plan.phrase + 1); await sleep(800);
    check(await page.isVisible('#radio-steer [data-cmd="voicing"]') && (await page.$$('#radio-steer [data-voicing-treat] option')).length === 5, 'Part harmony in the Parts group with Auto and four treatments');
    let done = null;
    for (const p of ['pad', 'bass', 'arp', 'lead', 'guitar']) {
      await page.click(`#radio-steer [data-vary-part="${p}"]`); await sleep(200);
      if (!(await page.$('#radio-steer [data-cmd="voicing"]:not([disabled])'))) continue;
      await page.click('#radio-steer [data-cmd="voicing"]'); await sleep(400);
      done = p; break;
    }
    const x = await ST(), vc = x.commands.find(c => c.kind === 'voicing');
    const q = await queueText();
    check(!!done && vc && vc.treatment === 'auto' && x.build.some(b => b.at === vc.at && b.pattern && /^H\d+$/.test(b.pattern.to)) && /(Harmony|Armonia) \S+: (In thirds|Octave|Chord colour|Inversion)/.test(q), 'Part harmony Auto: an H pattern, the queue names the treatment', `${done} ${q.replace(/\n/g, ' | ')}`);
    // colour on a melody is off with its reason
    await page.click('#radio-steer [data-vary-part="lead"]'); await sleep(200);
    await page.selectOption('#radio-steer [data-voicing-treat]', 'colour'); await sleep(250);
    const lb = await page.$eval('#radio-steer [data-cmd="voicing"]', b => ({ dis: b.disabled, title: b.title }));
    check(lb.dis && / · /.test(lb.title), 'chord colour on the melody is off, with the reason', lb.title);
    await page.selectOption('#radio-steer [data-voicing-treat]', 'auto'); await sleep(200);
    // the Song harmony menu: a progression by name and a key a fifth up
    const progs = await page.$$eval('#radio-steer [data-harm-chords] option', xs => xs.map(o => o.value));
    check(progs[0] === 'auto' && progs.length >= 2, 'the Chords menu: Auto and the style\'s progressions', progs.join());
    const n0 = (await ST()).commands.length;
    await page.selectOption('#radio-steer [data-harm-chords]', progs[progs.length - 1]); await sleep(250);
    const chBtn = await page.$('#radio-steer [data-cmd="progression"]:not([disabled])');
    if (chBtn) { await page.click('#radio-steer [data-cmd="progression"]:not([disabled])'); await sleep(400); const c = (await ST()).commands.slice(-1)[0]; check(c.kind === 'progression' && c.chords === progs[progs.length - 1] && /(Change chords|Cambia accordi): /.test(await queueText()), 'a chosen progression is recorded and named in the queue', JSON.stringify(c)); }
    else check(/ · /.test(await page.getAttribute('#radio-steer [data-cmd="progression"]', 'title')), 'Change chords off with its reason (already playing those chords)');
    await page.selectOption('#radio-steer [data-harm-key]', 'up'); await sleep(250);
    const kb = await page.$('#radio-steer [data-cmd="key"]:not([disabled])');
    if (kb) { await page.click('#radio-steer [data-cmd="key"]:not([disabled])'); await sleep(400); const c = (await ST()).commands.slice(-1)[0]; check(c.kind === 'key' && c.to === 'up' && /(a fifth up|una quinta sopra)/.test(await queueText()), 'a key a fifth up from the menu', JSON.stringify(c)); }
    check((await ST()).commands.length > n0 && !(await err()), 'no evaluation error with the harmony menu', (await err()).slice(0, 120));
    if (shots) await (await page.$('#radio-steer')).screenshot({ path: path.join(shots, 'harmony-en.png') });
  }

  // ---------- the whole session (radio-arrangement phase 6) ----------
  await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(300); await page.fill('#radio-seed', 'steer-session'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(2500);
  {
    if ((await page.getAttribute('#steer-scope', 'aria-pressed')) !== 'true') { await page.click('#steer-scope'); await sleep(200); }
    const plus = await page.$('#radio-steer [data-cmd="more"]:not([disabled])'), part = plus && await plus.getAttribute('data-inst');
    await page.click(`#radio-steer [data-cmd="more"][data-inst="${part}"]:not([disabled])`); await sleep(400); await settle();
    let x = await ST();
    const c = x.commands.slice(-1)[0];
    check(c && c.kind === 'more' && c.scope === 'session' && (x.recipe.arrange || []).length === 1 && x.recipe.arrange[0].part === part, `"+ ${part}" for the session goes to the recipe`, JSON.stringify(x.recipe.arrange));
    check(/for the session|per tutta la diretta/.test(await queueText()), 'the queue says "for the session"');
    const tipV = await page.getAttribute('#radio-steer [data-cmd="vary"]', 'title');
    check(/this song only|solo per questo brano/.test(tipV), 'Vary says it is for this song only in session scope', tipV);
    await page.click(`#radio-steer [data-cancel="${c.id}"]`); await sleep(400);
    x = await ST();
    check(!(x.recipe.arrange || []).length, 'cancel takes it out of the session');
    await page.click(`#radio-steer [data-cmd="more"][data-inst="${part}"]`); await sleep(400); await settle();
    // the next song gets one more track of that instrument from the session
    await page.evaluate(() => globalThis.codingMiskRadio.skip()); await sleep(3000);
    x = await ST();
    check(x.n === 1 && (x.plan.added || []).some(a => a.part === part), `the next song plays one more ${part} from the session`, JSON.stringify({ n: x.n, added: x.plan.added }));
    check(!(await err()), 'no evaluation error with session choices', (await err()).slice(0, 120));
    // a replay of the session gives the same next song
    const heard = JSON.stringify(x.build);
    await page.click('#radio-replay'); await sleep(3000);
    await page.evaluate(() => globalThis.codingMiskRadio.skip()); await sleep(3000);
    const y = await ST();
    check(y.n === 1 && JSON.stringify(y.build) === heard, 'replay gives the next song the same session choice');
    await page.click('#steer-scope'); await sleep(200);
  }
  // a choice for the session given while the next song still grows away from the page (#86): the song being prepared
  // takes it, and the window the player holds gets that song once its growth is ready (Live coder songs)
  await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(300);
  await page.selectOption('#radio-profile', 'switch'); await sleep(200);
  await page.fill('#radio-seed', 'session-prep'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(3000);
  {
    if ((await page.getAttribute('#steer-scope', 'aria-pressed')) !== 'true') { await page.click('#steer-scope'); await sleep(200); }
    const RS = () => page.evaluate(() => { const r = globalThis.codingMiskRadio.state; return { onAir: r.onAir, stream: r.stream.map(x => ({ n: x.n, growing: x.growing, grown: x.grown })) }; });
    const bars0 = await page.evaluate(() => globalThis.codingMiskRadio.state.stream[0].bars);
    // (past 40 % of the song on air the next one is prepared)
    await page.evaluate(b => globalThis.codingMiskRadio.seek(b), Math.floor(bars0 * 0.45));
    let r = await RS();
    for (let t0 = Date.now(); r.stream.length < 2 && Date.now() - t0 < 15000; r = await RS()) await sleep(20);
    check(r.stream.length === 2 && r.stream[1].growing, 'the next song is still growing when the choice is given', JSON.stringify(r.stream));
    // (the console renders again while the song grows: the button is found by its instrument)
    const part = await page.getAttribute('#radio-steer [data-cmd="more"]:not([disabled])', 'data-inst');
    await page.click(`#radio-steer [data-cmd="more"][data-inst="${part}"]`); await settle();
    for (let t0 = Date.now(); Date.now() - t0 < 90000; ) { await sleep(500); r = await RS(); if (r.stream.every(x => !x.growing)) break; }
    const win = await page.evaluate(() => ({ fresh: globalThis.codingMiskRadio.airPlayable.meta.bars, player: globalThis.codingMiskBars().song.bars }));
    check(r.stream.length === 2 && r.stream[1].grown && win.player === win.fresh, 'the window on air holds the song being prepared with the session choice', JSON.stringify({ stream: r.stream, ...win }));
    await page.evaluate(() => globalThis.codingMiskRadio.skip()); await sleep(3000);
    const x = await page.evaluate(() => { const s = globalThis.codingMiskRadio.steering; return { n: s.n, added: s.plan.added, tracks: s.song.tracks.map(t => t.id) }; });
    check(x.n === 1 && (x.added || []).some(a => a.part === part && x.tracks.includes(a.id)), `the song being prepared plays one more ${part} from the session`, JSON.stringify(x));
    check(!(await err()), 'no evaluation error with a session choice on a song being prepared', (await err()).slice(0, 120));
    await page.click('#steer-scope'); await sleep(200);
    await page.selectOption('#radio-profile', 'artist'); await sleep(200);
  }

  await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(300);
  // ---------- the console's Voice group (voice-full-controls D10) ----------
  // a fake voice helper: the status says yes, a line's sample "is made" at once (the file does not exist: the line is
  // written and silent, which is what this check needs)
  await page.route('**/voice/status', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  await page.route('**/voice/say', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"bank":"say_en","n":0,"seconds":1,"made":true}' }));
  await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('coding-misk-radio') || '{}'); localStorage.setItem('coding-misk-radio', JSON.stringify({ ...o, styles: ['ambient'], voice: { presence: 'always', phrases: '1' }, scope: 'song', profile: 'artist', artist: null, compilation: 'off' })); });
  await page.reload(); await sleep(3500);
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await sleep(300);
  await page.fill('#radio-seed', 'steer-voice'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(3000);
  {
    const ST = () => settled().then(() => page.evaluate(() => { const s = globalThis.codingMiskRadio.steering; return s && { n: s.n, commands: s.commands, recipe: s.recipe, song: { tracks: s.song.tracks, build: s.song.build } }; }));
    const vopts = () => page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-radio') || '{}').voice || {});
    check(await page.isVisible('#radio-steer .steer-voice [data-sv-apply]') && await page.isVisible('#radio-steer .steer-voice [data-sv-line]'), 'console Voice group: the narrator row, the voice track row with Apply, the line field');
    // the collapsible head (ui-polish-help-voices-complexity D3, D4): open the first time; closed it keeps the
    // console's nodes (no rebuild), shows the summary, and a dot while a voice command waits
    {
      const head = () => page.evaluate(() => { const d = document.querySelector('#radio-steer .steer-voice'); return d && { tag: d.tagName, open: d.open, sum: d.querySelector('.fg-sum').textContent, dot: !!d.querySelector('.fg-dot'), h: Math.round(d.getBoundingClientRect().height), stored: JSON.parse(localStorage.getItem('coding-misk-voice-folds') || '{}')['console-voice'] }; });
      let h = await head();
      check(h && h.tag === 'DETAILS' && h.open, 'console Voice group: a collapsible head, open the first time', JSON.stringify(h));
      await page.evaluate(() => { globalThis.__drop = document.querySelector('#radio-steer [data-cmd="drop"]'); globalThis.__k = document.getElementById('radio-steer').innerHTML.length; });
      await page.click('#radio-steer .steer-voice > summary'); await sleep(250);
      h = await head();
      const same = await page.evaluate(() => globalThis.__drop === document.querySelector('#radio-steer [data-cmd="drop"]'));
      check(!h.open && h.h < 40 && /Narrator (on|off) · Track: /.test(h.sum) && h.stored === true, 'closed: one line with the summary, remembered', JSON.stringify(h));
      check(same, 'closing does not rebuild the console (the same buttons)');
      await page.keyboard.press('v'); await sleep(900);
      h = await head();
      check(h.dot, 'closed with a voice command waiting: the dot on the head', JSON.stringify(h));
      await page.click('#radio-steer .steer-voice > summary'); await sleep(250);
      h = await head();
      check(h.open && h.stored === undefined, 'opened again: the rows back, the store cleared', JSON.stringify(h));
    }
    const v0 = JSON.stringify(await vopts());
    await page.selectOption('#radio-steer [data-sv-preset]', 'present'); await page.selectOption('#radio-steer [data-sv-style]', 'radio'); await sleep(200);
    const nq = (await ST()).commands.length;
    await page.click('#radio-steer [data-sv-apply]'); await sleep(800);
    let st = await ST(), c = st.commands.find(x => x.kind === 'voice');
    const setStep = c && st.song.build.find(x => x.by === 'listener' && x.set && x.at === c.at);
    check(c && c.voice && c.voice.preset === 'present' && c.sound && c.sound.style === 'radio' && st.commands.length === nq + 1, 'Apply (this song): one command with the preset and the style', JSON.stringify(c));
    check(setStep && setStep.set.hpf === 900 && setStep.set.cutoff === 3200, 'the Radio sound on the voice track from the next phrase', JSON.stringify(setStep));
    check(JSON.stringify(await vopts()) === v0, 'this song only: the Voices group is unchanged');
    // the whole session: the same values go to the Voices group too
    await page.click('#steer-scope'); await sleep(200);
    await page.selectOption('#radio-steer [data-sv-preset]', 'obsessive'); await page.selectOption('#radio-steer [data-sv-style]', 'deep'); await sleep(200);
    await page.click('#radio-steer [data-sv-apply]'); await sleep(800);
    const vo = await vopts(), shown = await page.evaluate(() => ({ preset: document.querySelector('#radio-voices [data-vinst="preset"]').value, style: document.querySelector('#radio-voices [data-vsound-style="spoken"]').value }));
    check(vo.preset === 'obsessive' && vo.sound && vo.sound.style === 'deep' && shown.preset === 'obsessive' && shown.style === 'deep', 'Apply (whole session): the Voices group shows the preset and the style for the next songs', JSON.stringify(shown));
    await page.click('#steer-scope'); await sleep(200);
    // a typed line, Say now: queued on the next bar, written on the voice track, recorded
    await page.fill('#radio-steer [data-sv-line]', 'stay with me'); await page.click('#radio-steer [data-sv-say="now"]');
    // (a line on the next bar leaves the queue as soon as it sounds: the queue is read from the click on, often)
    const q = await until(async () => { const t = await queueText(); return /stay with me/.test(t) ? t : null; }, 3000, 20) || await queueText();
    await until(async () => (await ST()).commands.some(x => x.kind === 'say-live' && x.mode === 'now'));
    await sleep(300);
    st = await ST();
    const say = st.commands.find(x => x.kind === 'say-live' && x.mode === 'now'), n1 = await now();
    const sp = st.song.tracks.find(t => t.type === 'spoken'), pat = sp && Object.entries(sp.patterns).find(([, p]) => p.text && p.text.en === 'stay with me');
    check(say && say.at > n1 - 2 && pat && sp.clips.some(k => k.pattern === pat[0] && k.start === say.at), 'Say now: the line on the next bar of the voice track', JSON.stringify(say));
    check(st.recipe.steering.some(x => x.kind === 'say-live' && x.text === 'stay with me' && x.at === say.at), 'the session records the line with its bar');
    check(/stay with me/.test(q), 'the queue shows the line', q.replace(/\n/g, ' | '));
    // At the right moment: on a free part where the voice track may speak, over no other line; Cancel takes it away
    await page.fill('#radio-steer [data-sv-line]', 'the night goes on'); await page.click('#radio-steer [data-sv-say="moment"]'); await sleep(1200);
    st = await ST();
    const mo = st.commands.find(x => x.kind === 'say-live' && x.mode === 'moment');
    const sp2 = st.song.tracks.find(t => t.type === 'spoken'), key = sp2 && Object.keys(sp2.patterns).find(k => sp2.patterns[k].text && sp2.patterns[k].text.en === 'the night goes on'), clip = key && sp2.clips.find(k => k.pattern === key);
    if (mo) {
      check(clip && clip.start >= mo.at && !sp2.clips.some(k => k !== clip && k.start < clip.start + clip.bars && k.start + (k.bars || 1) > clip.start), 'At the right moment: a free part after the command, over no other line', JSON.stringify(clip));
      await page.click(`#radio-steer [data-cancel="${mo.id}"]`); await sleep(600);
      st = await ST();
      check(!st.commands.some(x => x.id === mo.id) && !st.song.tracks.find(t => t.type === 'spoken').clips.some(k => k.pattern === key), 'Cancel takes the line away');
    } else check(/parte libera|free part/.test(await page.evaluate(() => (document.querySelector('.toast') || {}).textContent || '')), 'no free part left: the console says why');
    check(!(await err()), 'no evaluation error with the voice commands', (await err()).slice(0, 120));
    // Replay: the same voice commands again
    const kinds = st.recipe.steering.filter(x => x.song === st.n).map(x => x.kind).join();
    await page.click('#radio-replay'); await sleep(3500);
    st = await ST();
    const sp3 = st.song.tracks.find(t => t.type === 'spoken');
    check(st.commands.map(x => x.kind).join() === kinds && sp3 && Object.values(sp3.patterns).some(p => p.text && p.text.en === 'stay with me'), 'Replay says the line at the same bar', `${st.commands.map(x => x.kind).join()} / ${kinds}`);
    if (shots) await (await page.$('#radio-steer')).screenshot({ path: path.join(shots, 'console-voce.png') });
    await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(300);
    // without the helper: the field and its buttons are disabled with the reason
    await page.unroute('**/voice/status'); await page.route('**/voice/status', r => r.fulfill({ status: 404, body: '' }));
    await page.reload(); await sleep(3500);
    await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await sleep(300);
    await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(2500);
    const off = await page.evaluate(() => { const i = document.querySelector('#radio-steer [data-sv-line]'), b = document.querySelector('#radio-steer [data-sv-say="now"]'); return i && { dis: i.disabled && b.disabled, title: b.title }; });
    check(off && off.dis && /helper|aiutante/.test(off.title), 'without the voice helper the line field is disabled and says why', off && off.title);
    await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(300);
  }

  await typedLines();
  await lockedKick();
  check(!errors.length, 'no page errors', errors.slice(0, 3).join(' | '));
  await browser.close();
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})();
