// Browser checks for the player bar and the global volume (#32).
// Usage: PLAYWRIGHT_CORE=... PORT=5173 node tools/check-player.cjs   (dev server on PORT, default 5173)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { follow } = require('./radio-view.cjs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = follow(await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage());
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // peak level before (master, what exports record) and after the volume node (what is heard)
  const levels = () => page.evaluate(async () => {
    const v = globalThis.codingMiskVolume, pre = v.master(), post = v.node(); if (!pre || !post) return null;
    const ctx = post.context, a = ctx.createAnalyser(), b = ctx.createAnalyser(); a.fftSize = b.fftSize = 2048;
    pre.connect(a); post.connect(b);
    const da = new Float32Array(2048), db = new Float32Array(2048); let ma = 0, mb = 0;
    for (let k = 0; k < 40; k++) { a.getFloatTimeDomainData(da); b.getFloatTimeDomainData(db); for (let i = 0; i < 2048; i++) { ma = Math.max(ma, Math.abs(da[i])); mb = Math.max(mb, Math.abs(db[i])); } await new Promise(r => setTimeout(r, 50)); }
    pre.disconnect(a); post.disconnect(b);
    return { pre: ma, post: mb };
  });
  const bar = () => page.evaluate(() => ({ title: document.getElementById('pb-title').textContent, pos: document.getElementById('pb-pos').textContent, barc: document.getElementById('pb-bar').textContent, now: document.querySelector('strudel-editor').editor.repl.scheduler.now(), onair: document.getElementById('pb-onair').classList.contains('on'),
    vol: +document.getElementById('pb-volume').value, muted: document.getElementById('pb-mute').getAttribute('aria-pressed') === 'true', started: document.querySelector('strudel-editor').editor.repl.scheduler.started,
    pick: document.getElementById('track-pick').value }));
  const setVol = (id, v) => page.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, [id, v]);

  await page.goto(`http://localhost:${process.env.PORT || 5173}/`); await sleep(5000);
  await page.evaluate(() => { localStorage.removeItem('coding-misk-volume'); localStorage.removeItem('coding-misk-muted'); });
  await page.reload(); await sleep(5000);
  await page.locator('#track-pick').selectOption('luci-rosse'); await sleep(500);
  await page.click('#play'); await sleep(6000);
  let b = await bar();
  check(b.started && b.title && /\d+:\d\d \/ \d+:\d\d/.test(b.pos), 'play in the bar plays the song, with title and time', `${b.title} ${b.pos}`);
  // the bar counter (pattern-preview): bar n / total next to the time
  { const m = /^bar (\d+) \/ (\d+)$/.exec(b.barc); check(m && Math.abs(+m[1] - (Math.floor(b.now) + 1)) <= 1, 'the bar counter shows bar n / total', b.barc); }

  // volume: 20 % lowers what is heard to a fifth, the master (exports) stays the same
  const full = await levels();
  await setVol('pb-volume', 20); await sleep(400);
  const low = await levels();
  check(full && low && low.post < full.post * 0.35 && low.post > full.post * 0.08, 'volume 20 % plays at about a fifth', `post ${full && full.post.toFixed(2)} -> ${low && low.post.toFixed(2)}`);
  check(full && low && Math.abs(low.pre - full.pre) < full.pre * 0.35, 'the master output (exports) keeps its level', `pre ${full && full.pre.toFixed(2)} -> ${low && low.pre.toFixed(2)}`);
  await page.click('#pb-mute'); await sleep(300);
  const mute = await levels();
  check(mute && mute.post < 0.005 && (await bar()).muted, 'mute silences');
  await page.click('#pb-mute'); await sleep(300);
  check(!(await bar()).muted && (await bar()).vol === 20, 'unmute comes back to the previous volume');

  // in every tab, content not hidden
  for (const tab of ['componi', 'brani', 'radio', 'guida', 'suoni', 'riferimenti']) {
    await page.click(`[data-mode="${['artisti', 'stili', 'suoni', 'guida', 'riferimenti'].includes(tab) ? 'lab' : 'ascolta'}"]`); await page.click(`[data-tab="${tab}"]`); await sleep(300);
    const geo = await page.evaluate(() => { window.scrollTo(0, document.body.scrollHeight); const bar = document.getElementById('pbar').getBoundingClientRect(); const sec = document.querySelector(`section[id^="tab-"]:not([hidden])`); const last = sec.lastElementChild || sec; return { visible: bar.height > 30 && bar.bottom <= innerHeight + 1, lastBottom: last.getBoundingClientRect().bottom, barTop: bar.top }; });
    check(geo.visible && geo.lastBottom <= geo.barTop + 1, `bar visible in ${tab} without hiding content`, `content ends ${geo.lastBottom.toFixed(0)}, bar at ${geo.barTop.toFixed(0)}`);
  }

  // the timeline: drag to the middle of the song
  const seekTo = v => page.evaluate(v => { const el = document.getElementById('pb-seek'); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, v);
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="componi"]');
  const meta = await page.evaluate(() => ({ cyc: document.querySelector('strudel-editor').editor.repl.scheduler.now() }));
  await seekTo(500); await sleep(2500);
  const mid = await page.evaluate(() => ({ cyc: document.querySelector('strudel-editor').editor.repl.scheduler.now(), seek: +document.getElementById('pb-seek').value, started: document.querySelector('strudel-editor').editor.repl.scheduler.started }));
  check(mid.started && mid.seek >= 480 && mid.seek < 600 && mid.cyc > meta.cyc + 5, 'dragging the timeline moves inside the song', `bar ${meta.cyc.toFixed(1)} -> ${mid.cyc.toFixed(1)}, timeline ${mid.seek}`);

  // next and previous in the library
  const first = (await bar()).pick;
  await page.click('#pb-next'); await sleep(3000);
  b = await bar();
  check(b.pick !== first && b.started, 'next plays the next song of the library', `${first} -> ${b.pick}`);
  await page.click('#pb-prev'); await sleep(3000);
  check((await bar()).pick === first, 'previous goes back');

  // volume remembered
  await page.reload(); await sleep(5000);
  check((await bar()).vol === 20, 'volume remembered after reload');

  // radio: on air in the bar, next skips, previous restarts, volume in sync
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="radio"]'); await page.fill('#radio-seed', 'bar'); await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(6000);
  b = await bar();
  const r0 = await page.evaluate(() => codingMiskRadio.state);
  check(b.onair && b.title === r0.stream[r0.onAir].title, 'radio: ON AIR and the song on air in the bar');
  { const it = r0.stream[r0.onAir], m = /^bar (\d+) \/ (\d+)$/.exec(b.barc); check(m && +m[2] === it.bars && Math.abs(+m[1] - (Math.floor(b.now - it.start) + 1)) <= 1 && /\d+:\d\d \/ \d+:\d\d/.test(b.pos), 'radio: the counter shows the bars of the song on air, the time stays', `${b.barc} · ${b.pos}`); }
  await page.click('#pb-next'); await sleep(4000);
  const r1 = await page.evaluate(() => codingMiskRadio.state);
  check(r1.onAir === r0.onAir + 1, 'radio: next skips to the next song');
  await sleep(4000);
  const before = await page.evaluate(() => document.querySelector('strudel-editor').editor.repl.scheduler.now());
  await page.click('#pb-prev'); await sleep(2500);
  const after = await page.evaluate(() => document.querySelector('strudel-editor').editor.repl.scheduler.now());
  const r2 = await page.evaluate(() => codingMiskRadio.state);
  check(r2.onAir === r1.onAir && after < before && after - r2.stream[r2.onAir].start < 2, 'radio: previous starts the song on air again', `${before.toFixed(1)} -> ${after.toFixed(1)}`);
  await seekTo(500); await sleep(2500);
  const r3 = await page.evaluate(() => ({ st: codingMiskRadio.state, cyc: document.querySelector('strudel-editor').editor.repl.scheduler.now() }));
  const it = r3.st.stream[r3.st.onAir];
  check(r3.st.onAir === r2.onAir && r3.cyc - it.start > it.bars * 0.45 && r3.cyc - it.start < it.bars * 0.6, 'radio: the timeline moves inside the song on air', `bar ${(r3.cyc - it.start).toFixed(1)} of ${it.bars}`);
  await setVol('radio-volume', 55); await sleep(200);
  check((await bar()).vol === 55, 'radio volume and bar volume in sync');
  await page.click(await page.evaluate(() => (globalThis.codingMiskRadio && globalThis.codingMiskRadio.on ? '#stop' : '#radio-start'))); await sleep(300);

  // Decode (decode-library D15): a picked file has no Previous or Next; a track of the list has them, each disabled at
  // its end (the library's browser check covers the folders, mixtapes and a prepared track)
  {
    const { renderSong, writeWav } = await import('./decode-audio.mjs');
    const os = require('node:os'), path = require('node:path'), fs = require('node:fs');
    const D = { bd: 'x...x...x...x...', hh: '..x...x...x...x.' }, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pb-dec-'));
    const f1 = path.join(dir, 'one.wav'), f2 = path.join(dir, 'two.wav');
    writeWav(f1, renderSong({ bpm: 124, bars: 6, chords: ['Am'], drums: D }).pcm); writeWav(f2, renderSong({ bpm: 120, bars: 6, chords: ['C'], drums: D, seed: 3 }).pcm);
    await page.click('[data-mode="ascolta"]').catch(() => {}); await page.click('[data-tab="decode"]'); await sleep(400);
    const opened = async n => { for (let i = 0; i < 60; i++) { await sleep(250); const s = await page.evaluate(() => globalThis.codingMiskDecode.state()); if (s.track && s.track.name === n && !(s.status && s.status.kind === 'busy')) return s; } return null; };
    await page.setInputFiles('#dc-file', f1); await opened('one.wav');
    await page.setInputFiles('#dc-file', f2); await opened('two.wav');
    await sleep(400);
    const dis = async () => page.evaluate(() => [document.getElementById('pb-prev').disabled, document.getElementById('pb-next').disabled].join());
    check((await dis()) === 'true,true', 'Decode: a picked file has Previous and Next disabled', await dis());
    // the recent tracks, by name: one, two
    await page.click('#dc-another'); await sleep(300);
    await page.click('#dcl [data-dcl-order="name"]'); await sleep(200);
    const keys = await page.$$eval('#dcl .dcl-row', xs => xs.map(x => [x.querySelector('.dcl-name').firstChild.textContent.trim(), x.dataset.dclRow]));
    const two = keys.find(k => k[0] === 'two');
    // a recent track without a handle asks for the file: give it the same file
    const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null), page.click(`#dcl [data-dcl-row="${two[1]}"]`)]);
    if (fc) await fc.setFiles(f2);
    await opened('two.wav'); await sleep(400);
    const st = await page.evaluate(() => globalThis.codingMiskDecode.state());
    check(!st.nav || (await dis()) === 'true,true', 'Decode: a recent track picked again is a picked file (no list context)', `${JSON.stringify(st.nav)} ${await dis()}`);
    await page.evaluate(() => globalThis.codingMiskDecode.stop());
  }

  // phone width: the bar fits
  await page.setViewportSize({ width: 400, height: 800 }); await sleep(500);
  const w = await page.evaluate(() => { const r = document.getElementById('pbar').getBoundingClientRect(); return { right: r.right, width: innerWidth, h: r.height }; });
  check(w.right <= w.width + 1 && w.h <= 60, 'the bar fits a 400 px screen', JSON.stringify(w));

  await setVol('pb-volume', 100);
  check(!errors.length, 'no page errors', errors.slice(0, 3).join(' | '));
  await browser.close();
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})();
