// Browser checks for playlists (#36): favourites migration, "+ Playlist", the Playlists tab, auto-advance,
// shuffle, repeat one, export and import, Open in Compose (a saved song, a session's song from its menu with its profile
// and the profile chips, a frozen session, a one-song Custom session, nothing changed), phone width.
// Usage: PLAYWRIGHT_CORE=... node tools/check-playlists.cjs [shots-dir]   (dev server on PORT, default 5173)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
const shots = process.argv[2];
if (shots) fs.mkdirSync(shots, { recursive: true });

// three very short songs of the user's (2 bars at 180 BPM, under 3 seconds), plus old favourites
async function seed(page) {
  await page.evaluate(async () => {
    const base = await (await fetch('/songs/examples/01-first-beat.json')).json();
    const mk = n => ({ ...base, id: `u-s${n}`, title: `Short ${n}`, tags: { genres: ['techno'] }, sections: [{ ...base.sections[0], bars: 2, bpm: 180 }] });
    localStorage.clear();
    localStorage.setItem('coding-misk-library', JSON.stringify({ tracks: [mk(1), mk(2), mk(3)], code: {} }));
    localStorage.setItem('coding-misk-favourites', JSON.stringify(['kellerlicht']));
  });
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5173}/`); await sleep(2500);
  await seed(page);
  await page.reload(); await sleep(3500);
  const lists = () => page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-playlists')).lists);
  const title = () => page.innerText('#pb-title');
  const pos = () => page.innerText('#pb-pos');
  const playing = () => page.evaluate(() => document.querySelector('#play').dataset.state === 'playing');

  // favourites from #34 move into the playlist store
  let ls = await lists();
  check(ls[0].id === 'favourites' && ls[0].songs.join() === 'kellerlicht', 'old favourites migrated', JSON.stringify(ls[0]));
  check(await page.evaluate(() => localStorage.getItem('coding-misk-favourites') === null), 'old favourites key removed');

  // "+ Playlist" on a card: new playlist, then add to it
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="brani"]'); await sleep(400);
  const card = id => `#songs [data-song-id="${id}"]`;
  // a song past the first page of the Songs tab (sessions in songs/endless/ can fill it): searched by its title first
  const TITLES = { 'u-s1': 'Short 1', 'u-s2': 'Short 2', 'u-s3': 'Short 3', drift: 'Drift' };
  const show = async id => { if (!(await page.isVisible(card(id)))) { await page.fill('#sv-q', TITLES[id] || id); await sleep(500); } };
  const clearSearch = async () => { if (await page.inputValue('#sv-q')) { await page.fill('#sv-q', ''); await sleep(500); } };
  await show('u-s1');
  await page.click(`${card('u-s1')} [data-act="playlist"]`); await sleep(150);
  await page.selectOption(`${card('u-s1')} [data-pl-pick]`, '__new'); await sleep(100);
  await page.fill(`${card('u-s1')} [data-pl-name]`, 'Corsa'); await page.click(`${card('u-s1')} [data-pl-confirm]`); await sleep(200);
  ls = await lists();
  const corsa = ls.find(l => l.name === 'Corsa');
  check(corsa && corsa.songs.join() === 'u-s1', 'new playlist from a card', JSON.stringify(corsa));
  const addTo = async (id, list) => { await show(id); await page.click(`${card(id)} [data-act="playlist"]`); await sleep(150); await page.selectOption(`${card(id)} [data-pl-pick]`, list); await page.click(`${card(id)} [data-pl-confirm]`); await sleep(150); };
  for (const id of ['u-s2', 'u-s3']) await addTo(id, corsa.id);
  await addTo('u-s3', corsa.id);
  const menuText = await page.innerText(`${card('u-s3')} [data-pl-pick]`).catch(() => '');
  await page.$eval(`${card('u-s3')} .sv-pl-menu`, m => m.remove()).catch(() => {});
  ls = await lists();
  check(ls.find(l => l.id === corsa.id).songs.join() === 'u-s1,u-s2,u-s3', 'add to an existing playlist, only once', ls.find(l => l.id === corsa.id).songs.join());
  await show('drift');
  await page.click(`${card('drift')} [data-star]`); await sleep(100);
  check((await lists())[0].songs.includes('drift'), 'the star adds to Favourites');
  await clearSearch();

  // Songs tab playlist row
  check((await page.$$eval('#songs-bar .sv-row', rows => rows.map(r => !!r.querySelector('#sv-q')))).indexOf(true) === 0, 'search bar comes first');
  await page.selectOption('#sv-list', corsa.id); await sleep(300);
  const vis = await page.$$eval('#songs [data-song-id]', xs => xs.filter(x => !x.hidden).map(x => x.dataset.songId));
  check(vis.join() === 'u-s1,u-s2,u-s3', 'picking a playlist shows its songs in order', vis.join());
  if (shots) await page.screenshot({ path: path.join(shots, 'songs-playlist.png') });

  // Playlists tab: reorder with the buttons, kept after reload
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="playlist"]'); await sleep(300);
  await page.click(`[data-pl-open="${corsa.id}"]`); await sleep(200);
  await page.click('#tab-playlist [data-pl-up="2"]'); await sleep(200);
  check((await lists()).find(l => l.id === corsa.id).songs.join() === 'u-s1,u-s3,u-s2', 'move up');
  if (shots) await (await page.$('#tab-playlist')).screenshot({ path: path.join(shots, 'playlists-tab.png') });
  await page.reload(); await sleep(3500);
  check((await lists()).find(l => l.id === corsa.id).songs.join() === 'u-s1,u-s3,u-s2', 'order kept after reload');

  // auto-advance: the next song starts by itself, the player bar shows the position, stop after the last
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="playlist"]'); await sleep(300);
  await page.click(`[data-pl-open="${corsa.id}"]`); await sleep(200);
  await page.click('#pl-play'); await sleep(800);
  const seen = [await title()], posSeen = [await pos()];
  for (let k = 0; k < 40 && seen.length < 3; k++) { await sleep(250); const tt = await title(); if (tt !== seen[seen.length - 1]) { seen.push(tt); posSeen.push(await pos()); } }
  check(seen.join() === 'Short 1,Short 3,Short 2', 'auto-advance in playlist order', seen.join());
  check(/Corsa · 1 \/ 3/.test(posSeen[0]) && /2 \/ 3/.test(posSeen[1]), 'player bar shows the playlist and the position', posSeen.join(' | '));
  await sleep(4500);
  check(!(await playing()), 'playback stops after the last song');

  // next and previous follow the playlist
  await page.click('#pl-play'); await sleep(600);
  await page.click('#pb-next'); await sleep(500);
  check((await title()) === 'Short 3', 'next follows the playlist', await title());
  await page.click('#stop'); await sleep(300);

  // repeat one on a single song
  await page.click('#pb-repeat'); await page.click('#pb-repeat'); await sleep(100);
  check((await page.getAttribute('#pb-repeat', 'data-mode')) === 'one', 'repeat cycles to one');
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="brani"]'); await sleep(300);
  await page.selectOption('#sv-list', 'all'); await sleep(200);
  await show('u-s2');
  await page.click(`${card('u-s2')} [data-act="play"]`); await clearSearch(); await sleep(4000);
  check((await playing()) && (await title()) === 'Short 2', 'repeat one replays a single song', await title());
  await page.click('#stop'); await sleep(200);
  await page.click('#pb-repeat'); await sleep(100);
  check((await page.getAttribute('#pb-repeat', 'data-mode')) === 'off', 'repeat back to off');

  // shuffle: every song once
  await page.click('#pb-shuffle'); await sleep(100);
  await page.selectOption('#sv-list', corsa.id); await sleep(200);
  await page.click('[data-play-list]'); await sleep(800);
  const sh = [await title()];
  for (let k = 0; k < 40 && sh.length < 3; k++) { await sleep(250); const tt = await title(); if (tt !== sh[sh.length - 1]) sh.push(tt); }
  check(sh.length === 3 && new Set(sh).size === 3, 'shuffle plays each song once', sh.join());
  await page.click('#stop'); await page.click('#pb-shuffle'); await sleep(200);
  check(await page.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-shuffle')) === false && JSON.parse(localStorage.getItem('coding-misk-repeat')) === 'off'), 'shuffle and repeat remembered');

  // export, then import in a fresh browser
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="playlist"]'); await sleep(300);
  await page.click(`[data-pl-open="${corsa.id}"]`); await sleep(200);
  // New, Import and Export together in the Playlist group, short labels (export-gear-playlist D2)
  const tools = await page.evaluate(() => [...document.querySelectorAll('.pl-tools button')].map(b => `${b.id}:${b.textContent.trim()}`));
  check(JSON.stringify(tools) === JSON.stringify(['pl-new:Nuova', 'pl-import:Importa', 'pl-export:Esporta']) || JSON.stringify(tools) === JSON.stringify(['pl-new:New', 'pl-import:Import', 'pl-export:Export']), 'New, Import, Export in the Playlist group', tools.join(' '));
  check(!(await page.$('.pl-head #pl-export')), 'no Export left in the open playlist\'s header');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#pl-export')]);
  const file = path.join(os.tmpdir(), `coding-misk-playlist-${Date.now()}.json`);
  await dl.saveAs(file);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  check(data.format === 'coding-misk/playlist' && data.userSongs.length === 3, 'export holds the user songs', `${data.userSongs.length}`);
  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
  const p2 = await ctx2.newPage();
  p2.on('pageerror', e => errors.push(e.message));
  await p2.goto(`http://localhost:${process.env.PORT || 5173}/`); await sleep(3000);
  await p2.click('[data-mode="ascolta"]'); await p2.click('[data-tab="playlist"]'); await sleep(300);
  const [chooser] = await Promise.all([p2.waitForEvent('filechooser'), p2.click('#pl-import')]);
  await chooser.setFiles(file); await sleep(800);
  const ls2 = await p2.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-playlists')).lists);
  const lib2 = await p2.evaluate(() => JSON.parse(localStorage.getItem('coding-misk-library') || '{"tracks":[]}').tracks.map(x => x.id));
  check(ls2.some(l => l.name === 'Corsa' && l.songs.join() === 'u-s1,u-s3,u-s2') && ['u-s1', 'u-s2', 'u-s3'].every(id => lib2.includes(id)), 'import in another browser adds the playlist and its songs', lib2.join());
  await ctx2.close();

  // delete with an in-page confirmation
  await page.click('#pl-delete'); await sleep(200);
  check((await lists()).some(l => l.id === corsa.id), 'first press does not delete');
  await page.click('#pl-delete'); await sleep(300);
  check(!(await lists()).some(l => l.id === corsa.id), 'second press deletes');
  check(!(await page.$('#pl-delete')), 'Favourites cannot be deleted');

  // mix between saved songs (#23): the next song comes in under the end of the current one, a code song cuts
  await page.evaluate(async () => {
    const base = await (await fetch('/songs/examples/02-bass-and-chords.json')).json();
    const mk = n => ({ ...base, id: `u-m${n}`, title: `Mix ${n}`, sections: base.sections.map(x => ({ ...x, bars: 4, bpm: 240 })) });
    const lib = JSON.parse(localStorage.getItem('coding-misk-library'));
    lib.tracks.push(mk(1), mk(2)); localStorage.setItem('coding-misk-library', JSON.stringify(lib));
    const pl = JSON.parse(localStorage.getItem('coding-misk-playlists'));
    pl.lists.push({ id: 'p-mix', name: 'Mix test', songs: ['u-m1', 'u-m2', 'ghost-protocol'] });
    localStorage.setItem('coding-misk-playlists', JSON.stringify(pl));
    localStorage.setItem('coding-misk-playlist-mix', 'true');
  });
  await page.reload(); await sleep(3500);
  check((await page.getAttribute('#pb-mix', 'aria-pressed')) === 'true', 'mix switch remembered');
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="playlist"]'); await sleep(300);
  await page.click('[data-pl-open="p-mix"]'); await sleep(200);
  await page.click('#pl-play'); await sleep(1500);
  const cyc = () => page.evaluate(() => document.querySelector('strudel-editor').editor.repl.scheduler.now());
  const code = () => page.evaluate(() => document.querySelector('strudel-editor').editor.code);
  const t1 = await title();
  let both = false;
  for (let k = 0; k < 40 && !both; k++) { await sleep(200); const c = await code(); both = /=+ 1 \w/.test(c) && /=+ 2 \w/.test(c) && (await cyc()) > 4.2 && (await cyc()) < 8; }
  check(t1 === 'Mix 1' && both, 'the next saved song plays under the end of the current one', t1);
  let t2 = '', c2 = 0;
  for (let k = 0; k < 40 && t2 !== 'Mix 2'; k++) { await sleep(200); t2 = await title(); c2 = await cyc(); }
  check(t2 === 'Mix 2' && c2 > 8, 'the next song comes on air without a restart', `${t2} at bar ${c2.toFixed(1)}`);
  let t3 = '';
  for (let k = 0; k < 60 && !/Ghost/.test(t3); k++) { await sleep(250); t3 = await title(); }
  check(/Ghost/.test(t3) && (await cyc()) < 3, 'a code song after it starts with a cut', `${t3}`);
  const err = await page.evaluate(() => String(document.querySelector('strudel-editor').editor.repl.state.evalError || ''));
  check(!err, 'no evaluation error in the mix', err.slice(0, 120));
  await page.click('#stop'); await sleep(200);
  await page.click('#pb-mix'); await sleep(100);

  // radio-profiles 6.1 (D2): a Mix of a Classic song and a song declaring Live coder. The Classic one plays in blocks, the
  // Live coder one grows (hidden on its own orbits while it comes in, then alone in the panel, from a few lines)
  await page.evaluate(() => {
    const pl = JSON.parse(localStorage.getItem('coding-misk-playlists'));
    pl.lists.push({ id: 'p-mix2', name: 'Mix profiles', songs: ['u-m1', 'switch-test-breve'] });
    localStorage.setItem('coding-misk-playlists', JSON.stringify(pl));
    localStorage.setItem('coding-misk-playlist-mix', 'true');
    // (varied-openings: the song now draws a typed opening, silent while its first line is typed; the Mix checks keep the
    // sounding opening it had, through a trial of the song)
    const tr = JSON.parse(localStorage.getItem('coding-misk-song-trials') || '{}');
    tr['switch-test-breve'] = { profile: 'switch', live: true, options: { opening: 'full-kick' } };
    localStorage.setItem('coding-misk-song-trials', JSON.stringify(tr));
  });
  await page.reload(); await sleep(3500);
  await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="playlist"]'); await sleep(300);
  await page.click('[data-pl-open="p-mix2"]'); await sleep(200);
  await page.click('#pl-play'); await sleep(800);
  { const heads = (c, n) => c.split('\n').filter(l => new RegExp(`^// =+ ${n} `).test(l)).length;
    // (the hidden song joins the code with its first step, in the last bar or two before it goes on air: polled often)
    const orbitsAhead = () => page.evaluate(() => { const s = document.querySelector('strudel-editor').editor.repl.scheduler, c = s.now(); return [...new Set(s.pattern.queryArc(c, c + 2).filter(h => h.hasOnset()).map(h => h.value.orbit))]; });
    let hidden = false, shown2 = false;
    for (let k = 0; k < 300 && (await title()) === 'Mix 1'; k++) { const c = await code(); if (heads(c, 2)) shown2 = true; if ((await orbitsAhead()).some(o => o >= 20)) hidden = true; await sleep(40); }
    check(hidden && !shown2, 'Mix: the Live coder song comes in hidden on its own orbits under the Classic one', `hidden ${hidden}, shown ${shown2}`);
    let t2 = ''; for (let k = 0; k < 40 && t2 !== 'Breve'; k++) { await sleep(200); t2 = await title(); }
    await sleep(1500);
    const c2 = await code(), err = await page.evaluate(() => String(document.querySelector('strudel-editor').editor.repl.state.evalError || ''));
    const full = await page.evaluate(async () => (await (await fetch('/songs/switch-test-breve.json')).json()).tracks.length);
    const live = c2.split('\n').filter(l => l.startsWith('$:')).length;
    check(t2 === 'Breve' && !err && heads(c2, 1) === 0 && live > 0 && live < full, 'Mix: the Live coder song grows on air from a few lines, alone in the panel', `${t2}: ${live} of ${full} tracks, ${err.slice(0, 80)}`);
  }
  await page.click('#stop'); await sleep(200);
  await page.click('#pb-mix'); await sleep(100);

  // radio sessions (#38, radio-variation 3.2): a session of another director version, older or newer, warns that it may
  // sound different and offers Freeze; the same version and a frozen session do not warn
  { const VS = await page.evaluate(async () => ({ d: (await import('/src/endless/director.js')).DIRECTOR_VERSION, s: (await import('/src/song/shapes.js')).SHAPES_VERSION, g: (await import('/src/song/crescendo.js')).CRESCENDO_VERSION })), V = VS.d;
    await page.evaluate(v => {
      const pl = JSON.parse(localStorage.getItem('coding-misk-playlists'));
      const ses = (ver, frozen) => ({ recipe: { seed: 'ver', options: { styles: ['berlin-techno'] }, changes: [] }, count: 1, title: `Ver ${ver}${frozen ? ' frozen' : ''}`, date: '2026-10-19T00:00:00.000Z', version: ver, ...(frozen ? { frozen: [] } : {}) });
      // (radio-profiles 6.2: a Live coder session saved with an older shapes version)
      const coder = { recipe: { seed: 'ver', options: { styles: ['berlin-techno'], profile: 'switch' }, changes: [], growth: 2 }, count: 1, title: 'Ver shapes', date: '2026-10-20T00:00:00.000Z', version: v.d, shapes: v.s - 1, growth: v.g };
      pl.sessions = { ...(pl.sessions || {}), 'session:v-old': ses(v.d - 1), 'session:v-new': ses(v.d + 1), 'session:v-now': ses(v.d), 'session:v-frozen': ses(v.d - 1, true), 'session:v-shapes': coder };
      pl.lists.push({ id: 'p-ver', name: 'Versions', songs: ['session:v-old', 'session:v-new', 'session:v-now', 'session:v-frozen', 'session:v-shapes'] });
      localStorage.setItem('coding-misk-playlists', JSON.stringify(pl));
    }, VS);
    await page.reload(); await sleep(3000);
    await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="playlist"]'); await sleep(300);
    await page.click('[data-pl-open="p-ver"]'); await sleep(300);
    const rows = await page.$$eval('.pl-row', xs => xs.map(x => ({ title: x.querySelector('.pl-title').innerText, old: !!x.querySelector('.pl-old'), freeze: !!x.querySelector('[data-pl-freeze]') })));
    const at = k => rows.find(r => r.title === k) || {};
    check(at(`Ver ${V - 1}`).old && at(`Ver ${V - 1}`).freeze, 'an older session warns and offers Freeze', JSON.stringify(rows));
    check(at(`Ver ${V + 1}`).old, 'a newer session warns too');
    check(!at(`Ver ${V}`).old && !at(`Ver ${V - 1} frozen`).old, 'the same version and a frozen session do not warn');
    check(at('Ver shapes').old && at('Ver shapes').freeze, 'a Live coder session saved with an older shapes version warns and offers Freeze');
    // Freeze stores the grown song as heard, marked as grown (radio-profiles D11)
    await page.click('[data-pl-freeze="session:v-shapes"]'); await sleep(2500);
    const fz = await page.evaluate(() => { const f = JSON.parse(localStorage.getItem('coding-misk-playlists')).sessions['session:v-shapes'].frozen; return f && f.map(x => ({ grown: x.grown || null, onAir: !!(x.song && x.song.onAir), steps: x.song && x.song.build ? x.song.build.length : 0 })); });
    check(fz && fz.length === 1 && fz[0].grown && fz[0].grown.profile === 'switch' && fz[0].onAir && fz[0].steps > 0, 'Freeze stores the grown build marked as grown', JSON.stringify(fz));
    const row = (await page.$$eval('.pl-row', xs => xs.map(x => ({ title: x.querySelector('.pl-title').innerText, old: !!x.querySelector('.pl-old') })))).find(r => r.title === 'Ver shapes') || {};
    check(!row.old, 'the frozen Live coder session no longer warns');
    if (shots) await page.screenshot({ path: path.join(shots, 'playlist-versions.png') });
  }

  // Open in Compose (playlist-open-in-compose): a saved song opens as the Songs tab opens it, a code song has no button; a
  // session shows its songs and the one picked opens as the director wrote it, with the profile it played with; a
  // one-song Custom session opens at once with the controls it had on air; switching the profile regrows the same song;
  // a frozen session opens the same song; the playlist and the sessions never change
  { const VS = await page.evaluate(async () => ({ d: (await import('/src/endless/director.js')).DIRECTOR_VERSION, s: (await import('/src/song/shapes.js')).SHAPES_VERSION, g: (await import('/src/song/crescendo.js')).CRESCENDO_VERSION, items: (await import('/src/endless/items.js')).GROWTH_ON_AIR }));
    await page.evaluate(v => {
      const pl = JSON.parse(localStorage.getItem('coding-misk-playlists'));
      const rec = (opts, count, title) => ({ recipe: { seed: 'open-pl', options: { styles: ['berlin-techno'], ...opts }, changes: [], growth: v.items }, count, title, date: '2026-11-29T00:00:00.000Z', version: v.d, shapes: v.s, growth: v.g });
      pl.sessions = { ...(pl.sessions || {}), 'session:open3': rec({ profile: 'crescendo' }, 3, 'Open three'), 'session:open3f': rec({ profile: 'crescendo' }, 3, 'Open three frozen'), 'session:open1': rec({ profile: 'switch', custom: { base: 'switch', controls: { typing: 'fast', narrator: false } } }, 1, 'Open one') };
      pl.lists.push({ id: 'p-open', name: 'Open', songs: ['u-m1', 'ghost-protocol', 'session:open3', 'session:open1', 'session:open3f'] });
      localStorage.setItem('coding-misk-playlists', JSON.stringify(pl));
    }, VS);
    await page.reload(); await sleep(3000);
    const goList = async () => { await page.click('[data-mode="ascolta"]'); await page.click('[data-tab="playlist"]'); await sleep(300); await page.click('[data-pl-open="p-open"]'); await sleep(300); };
    const draft = () => page.evaluate(() => (JSON.parse(localStorage.getItem('coding-misk-draft') || '{}').T) || {});
    const pressed = () => page.evaluate(() => { const b = document.querySelector('#live-profile [aria-pressed="true"]'); return b ? b.dataset.profile : null; });
    const waitTitle = async (want, ms = 40000) => { let tt = ''; for (let k = 0; k < ms / 250; k++) { tt = await page.inputValue('#track-title').catch(() => ''); if (tt === want && !(await page.isHidden('#tab-componi'))) return tt; await sleep(250); } return tt; };
    const before = await page.evaluate(() => localStorage.getItem('coding-misk-playlists'));
    await goList();
    // freeze the third session first (it stores the songs as heard, without the written copy)
    await page.click('[data-pl-freeze="session:open3f"]'); await sleep(4000);
    const frozenBefore = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('coding-misk-playlists')).sessions['session:open3f']));
    const rows = await page.$$eval('#tab-playlist .pl-row', xs => xs.map(x => ({ title: x.querySelector('.pl-title').innerText, open: !!x.querySelector('[data-pl-compose]') })));
    check(rows[0].open && !rows[1].open && rows[2].open && rows[3].open, 'Open in Compose on saved and session rows, none on a code song', JSON.stringify(rows));
    // a saved song
    await page.click('#tab-playlist [data-pl-compose="0"]');
    let tt = await waitTitle('Mix 1', 8000);
    check(tt === 'Mix 1' && !(await playing()), 'a saved song opens in Compose, not playing', tt);
    // a session's second song from its menu
    await goList();
    await page.click('#tab-playlist [data-pl-compose="2"]'); await sleep(2500);
    const menu = await page.$$eval('#tab-playlist .pl-song-pick', xs => xs.map(x => x.querySelector('.pl-title').innerText));
    check(menu.length === 3 && menu.every(Boolean), 'a session shows a menu of its songs', menu.join(' | '));
    if (shots) await (await page.$('#tab-playlist')).screenshot({ path: path.join(shots, 'playlist-open-menu.png') });
    await page.keyboard.press('Escape'); await sleep(200);
    check(!(await page.$('#tab-playlist .pl-song-pick')), 'Esc closes the menu');
    await page.click('#tab-playlist [data-pl-compose="2"]'); await sleep(2500);
    // (a song after the first whose title no other song of the session has, so the title tells which one opened)
    const pick = Math.max(1, menu.findIndex((x, k) => k > 0 && menu.indexOf(x) === menu.lastIndexOf(x)));
    const t0 = Date.now();
    await page.click(`#tab-playlist .pl-song-pick[data-pl-pick-song="${pick}"]`);
    tt = await waitTitle(menu[pick]);
    const took = Date.now() - t0;
    let T2 = await draft();
    check(tt === menu[pick] && !T2.onAir && T2.profile === 'crescendo' && (await pressed()) === 'crescendo' && !(await playing()), `song ${pick + 1} opens with its title and the profile it played with`, `${tt} · ${T2.profile} · chip ${await pressed()} · ${took} ms`);
    const ids2 = (T2.tracks || []).map(x => x.id);
    // the profile chips regrow the same song: Classic as a trial, Crescendo gives back the song as opened
    await page.$eval('#live-profile [data-profile="classic"]', el => el.click()); await sleep(1500);
    const trial = await page.evaluate(id => (JSON.parse(localStorage.getItem('coding-misk-song-trials') || '{}'))[id] || null, T2.id);
    check((await pressed()) === 'classic' && trial && trial.profile === 'classic' && (await draft()).title === menu[pick], 'Classic grows the same song the other way', JSON.stringify(trial));
    await page.$eval('#live-profile [data-profile="crescendo"]', el => el.click()); await sleep(1500);
    const trial2 = await page.evaluate(id => (JSON.parse(localStorage.getItem('coding-misk-song-trials') || '{}'))[id] || null, T2.id);
    check((await pressed()) === 'crescendo' && !trial2, 'Crescendo gives back the song as opened', JSON.stringify(trial2));
    // the frozen copy of the same session opens the same song
    await goList();
    await page.click('#tab-playlist [data-pl-compose="4"]'); await sleep(1500);
    await page.click(`#tab-playlist .pl-song-pick[data-pl-pick-song="${pick}"]`);
    tt = await waitTitle(menu[pick]);
    const Tf = await draft(), frozen = await page.evaluate(k => JSON.parse(localStorage.getItem('coding-misk-playlists')).sessions['session:open3f'].frozen[k].song, pick);
    const grownIds = new Set(frozen.tracks.map(x => x.id));
    check(tt === menu[pick] && Tf.profile === 'crescendo' && JSON.stringify(Tf.tracks.map(x => x.id)) === JSON.stringify(ids2) && ids2.length && ids2.every(id => grownIds.has(id)), 'a frozen session opens the same written song, its tracks those heard', `${ids2.join(',')}`);
    // a one-song Custom session opens at once with the controls it had on air
    await goList();
    await page.click('#tab-playlist [data-pl-compose="3"]');
    let T1 = {}; for (let k = 0; k < 120; k++) { await sleep(250); T1 = await draft(); if (T1.config && !(await page.isHidden('#tab-componi'))) break; }
    check(!(await page.$('#tab-playlist .pl-song-pick')) && T1.config && T1.config.profile === 'switch' && T1.config.options && T1.config.options.typing === 'fast' && T1.config.options.narrator === false, 'a one-song Custom session opens at once with its controls', JSON.stringify(T1.config));
    const after = JSON.parse(await page.evaluate(() => localStorage.getItem('coding-misk-playlists'))), b4 = JSON.parse(before);
    check(JSON.stringify(after.lists.find(l => l.id === 'p-open')) === JSON.stringify(b4.lists.find(l => l.id === 'p-open')) && JSON.stringify(after.sessions['session:open3']) === JSON.stringify(b4.sessions['session:open3']) && JSON.stringify(after.sessions['session:open1']) === JSON.stringify(b4.sessions['session:open1']) && JSON.stringify(after.sessions['session:open3f']) === frozenBefore, 'the playlist and the sessions are unchanged');
    const err = await page.evaluate(() => String(document.querySelector('strudel-editor').editor.repl.state.evalError || ''));
    check(!err, 'no evaluation error after opening', err.slice(0, 120));
  }

  // dropdowns use the theme's colours (Chrome's customizable select)
  const appearance = await page.$eval('#sv-sort', el => getComputedStyle(el).appearance).catch(() => '');
  check(appearance === 'base-select', 'dropdowns drawn in the theme', appearance);

  // phone width
  await page.setViewportSize({ width: 390, height: 900 }); await sleep(400);
  for (const tab of ['playlist', 'brani']) {
    await page.click(`[data-mode="${['artisti', 'stili', 'suoni', 'guida', 'riferimenti'].includes(tab) ? 'lab' : 'ascolta'}"]`); await page.click(`[data-tab="${tab}"]`); await sleep(300);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    check(sw <= 392, `no horizontal scroll at phone width (${tab})`, `${sw}px`);
  }
  const barOk = await page.evaluate(() => { const r = document.querySelector('#pb-repeat').getBoundingClientRect(); return r.right <= innerWidth && r.width > 0; });
  check(barOk, 'shuffle and repeat fit in the player bar on a phone');
  if (shots) await page.screenshot({ path: path.join(shots, 'playlists-phone.png') });

  check(!errors.length, 'no page errors', errors.slice(0, 3).join(' | '));
  await browser.close();
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})();
