// Checks for the backup of everything in the browser (#31). No browser.
//   node --no-warnings tools/check-backup.mjs
import { makeBackup, mergeBackup, backupParts, BACKUP_FORMAT } from '../src/settings/backup.js';
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
const CHECKS = {
  'code widgets settings travel in the backup, the open sections of their card do not (code-widgets 2.2)'() {
    const w = { on: true, max: 2, window: 32, order: ['drums', 'bass'] };
    const b = makeBackup([['coding-misk-code-widgets', w], ['coding-misk-cw-open', ['general']]]);
    assert(JSON.stringify(b.data['coding-misk-code-widgets']) === JSON.stringify(w) && !('coding-misk-cw-open' in b.data), Object.keys(b.data).join());
    const { values } = mergeBackup(b, () => null);
    assert(JSON.stringify(values['coding-misk-code-widgets']) === JSON.stringify(w), 'imported');
  },
  'stage widgets settings travel in the backup, the open sections of their card do not (widgets-on-stage 6.1)'() {
    const w = { layer: 'strip', strip: 2, mapping: 'own' };
    const b = makeBackup([['coding-misk-stage-widgets', w], ['coding-misk-sw-open', ['general']]]);
    assert(JSON.stringify(b.data['coding-misk-stage-widgets']) === JSON.stringify(w) && !('coding-misk-sw-open' in b.data), Object.keys(b.data).join());
    const { values } = mergeBackup(b, () => ({ layer: 'off', strip: 4 }));
    assert(values['coding-misk-stage-widgets'].strip === 2, 'imported: the strip limit is 2 (spec scenario)');
  },
  'Code over and the app widgets travel in the backup (code-over-visual 2.3, 7.1)'() {
    const co = { stage: true, side: 'right', width: 70 }, aw = { hitgrid: { steps: 8 }, tonecloud: { on: false } };
    const b = makeBackup([['coding-misk-code-over', co], ['coding-misk-app-widgets', aw], ['coding-misk-code-theme', { lit: 'fill' }]]);
    assert(JSON.stringify(b.data['coding-misk-code-over']) === JSON.stringify(co) && JSON.stringify(b.data['coding-misk-app-widgets']) === JSON.stringify(aw) && b.data['coding-misk-code-theme'].lit === 'fill', Object.keys(b.data).join());
    const { values } = mergeBackup(b, () => null);
    assert(values['coding-misk-code-over'].width === 70 && values['coding-misk-app-widgets'].hitgrid.steps === 8, 'imported');
  },
  'backup keeps the app keys and leaves working state out'() {
    const b = makeBackup([['coding-misk-library', { tracks: [] }], ['coding-misk-draft', { x: 1 }], ['other', 1], ['coding-misk-ui', 'hw']]);
    assert(b.format === BACKUP_FORMAT && Object.keys(b.data).join() === 'coding-misk-library,coding-misk-ui', Object.keys(b.data).join());
  },
  'import merges by id and never deletes'() {
    const cur = { 'coding-misk-library': { tracks: [{ id: 'a', t: 1 }, { id: 'b' }], code: { x: '1' }, codeSongs: [] }, 'coding-misk-styles': [{ id: 's1' }],
      'coding-misk-playlists': { format: 1, lists: [{ id: 'favourites', songs: ['a'] }, { id: 'p1', name: 'Mine', songs: ['a'] }] } };
    const b = { format: BACKUP_FORMAT, data: { 'coding-misk-library': { tracks: [{ id: 'a', t: 2 }, { id: 'c' }], code: { y: '2' }, codeSongs: [{ id: 'v1' }] }, 'coding-misk-styles': [{ id: 's2' }],
      'coding-misk-playlists': { lists: [{ id: 'favourites', songs: ['c'] }, { id: 'p2', name: 'Theirs', songs: ['c'] }] }, 'coding-misk-ui': 'hw' } };
    const { values, counts } = mergeBackup(b, k => cur[k]);
    const lib = values['coding-misk-library'];
    assert(lib.tracks.map(x => `${x.id}${x.t || ''}`).join() === 'a2,b,c', 'tracks merged by id');
    assert(lib.code.x === '1' && lib.code.y === '2' && lib.codeSongs.length === 1, 'code and versions merged');
    assert(values['coding-misk-styles'].map(x => x.id).join() === 's1,s2', 'styles merged');
    const pl = values['coding-misk-playlists'].lists;
    assert(pl[0].id === 'favourites' && pl[0].songs.join() === 'a,c' && pl.map(l => l.id).join() === 'favourites,p1,p2', JSON.stringify(pl));
    assert(values['coding-misk-ui'] === 'hw' && counts.settings === 1, 'settings taken from the backup');
  },
  'configuration trials merge by song id, the backup\'s trial wins (song-own-settings)'() {
    const b = makeBackup([['coding-misk-song-trials', { kellerlicht: { profile: 'switch', live: true } }]]);
    assert(b.data['coding-misk-song-trials'].kellerlicht.profile === 'switch', 'trials in the backup');
    const { values } = mergeBackup(b, k => (k === 'coding-misk-song-trials' ? { kellerlicht: { profile: 'classic', live: true }, other: { profile: 'crescendo', live: true } } : null));
    const tr = values['coding-misk-song-trials'];
    assert(tr.kellerlicht.profile === 'switch' && tr.other.profile === 'crescendo', JSON.stringify(tr));
  },
  'New song presets merge by name, the old artist voice stays out (new-song-panel D6, D9)'() {
    const b = makeBackup([['coding-misk-song-presets', { Notte: { length: 'medium', profile: 'switch' } }], ['coding-misk-artist-voice', { preset: 'present' }], ['coding-misk-new-song', { length: 'short' }]]);
    assert(b.data['coding-misk-song-presets'].Notte.length === 'medium' && !('coding-misk-artist-voice' in b.data) && b.data['coding-misk-new-song'], 'presets in the backup, the old artist voice out');
    const { values } = mergeBackup({ ...b, data: { ...b.data, 'coding-misk-artist-voice': { preset: 'present' } } }, k => (k === 'coding-misk-song-presets' ? { Notte: { length: 'long' }, Alba: { chaos: 0.2 } } : null));
    const pr = values['coding-misk-song-presets'];
    assert(pr.Notte.length === 'medium' && pr.Alba.chaos === 0.2 && !('coding-misk-artist-voice' in values), JSON.stringify(values));
  },
  'last played: the latest time of each song wins (#67)'() {
    const { values } = mergeBackup({ format: 'coding-misk/backup', data: { 'coding-misk-played': { a: 5, b: 1 } } }, k => (k === 'coding-misk-played' ? { a: 3, b: 4, c: 2 } : null));
    const p = values['coding-misk-played'];
    assert(p.a === 5 && p.b === 4 && p.c === 2, JSON.stringify(p));
  },
  'the trash merges by id and never deletes a song (#68)'() {
    const cur = { 'coding-misk-library': { tracks: [{ id: 'a' }], code: {}, codeSongs: [], trash: [{ id: 'old', kind: 'track', song: { id: 'old' }, deletedAt: '2026-10-01T00:00:00.000Z' }] } };
    const b = { format: BACKUP_FORMAT, data: { 'coding-misk-library': { tracks: [], codeSongs: [{ id: 'v1' }], trash: [
      { id: 'a', kind: 'track', song: { id: 'a' }, deletedAt: '2026-10-02T00:00:00.000Z' }, { id: 'b', kind: 'track', song: { id: 'b' }, deletedAt: '2026-10-03T00:00:00.000Z' }] } } };
    const lib = mergeBackup(b, k => cur[k]).values['coding-misk-library'];
    assert(lib.trash.map(e => e.id).join() === 'old,b', `trash ${lib.trash.map(e => e.id)}`);
    assert(lib.tracks.map(x => x.id).join() === 'a' && lib.codeSongs.map(x => x.id).join() === 'v1', 'songs kept');
    // a song deleted here but alive in the backup comes back to the list and leaves the trash
    const back = mergeBackup({ format: BACKUP_FORMAT, data: { 'coding-misk-library': { tracks: [{ id: 'old' }] } } }, k => cur[k]).values['coding-misk-library'];
    assert(back.tracks.map(x => x.id).join() === 'a,old' && !back.trash.length, JSON.stringify(back.trash));
  },
  'an old backup without trash keeps the current trash'() {
    const cur = { 'coding-misk-library': { tracks: [], code: {}, trash: [{ id: 'x', kind: 'track', song: { id: 'x' }, deletedAt: '2026-10-01T00:00:00.000Z' }] } };
    const lib = mergeBackup({ format: BACKUP_FORMAT, data: { 'coding-misk-library': { tracks: [{ id: 'y' }], code: {} } } }, k => cur[k]).values['coding-misk-library'];
    assert(lib.trash.map(e => e.id).join() === 'x', JSON.stringify(lib.trash));
    const none = mergeBackup({ format: BACKUP_FORMAT, data: { 'coding-misk-library': { tracks: [{ id: 'y' }] } } }, () => null).values['coding-misk-library'];
    assert(Array.isArray(none.trash) && !none.trash.length, 'missing on both sides');
  },
  'hidden built-in songs merge as a union and keep their trash entry (#68, D3b)'() {
    const cur = { 'coding-misk-library': { tracks: [{ id: 'kellerlicht', title: 'edited' }], code: {}, hidden: ['a', 'kellerlicht'], trash: [{ id: 'kellerlicht', kind: 'builtin', title: 'K', deletedAt: '2026-10-10T00:00:00.000Z' }] } };
    const lib = mergeBackup({ format: BACKUP_FORMAT, data: { 'coding-misk-library': { tracks: [], hidden: ['b', 'a'] } } }, k => cur[k]).values['coding-misk-library'];
    assert(lib.hidden.join() === 'a,kellerlicht,b', `hidden ${lib.hidden}`);
    assert(lib.trash.map(e => e.id).join() === 'kellerlicht', 'an edit in tracks does not drop the built-in entry');
    const none = mergeBackup({ format: BACKUP_FORMAT, data: { 'coding-misk-library': { tracks: [] } } }, () => null).values['coding-misk-library'];
    assert(Array.isArray(none.hidden) && !none.hidden.length, 'missing on both sides');
  },
  'saved patterns survive export and import, merged by id (pattern-library)'() {
    const three = [{ id: 'p-1', name: 'Bass · A', kind: 'basslines', type: 'bass', sound: 'sawtooth', pattern: { preset: 'rolling' } },
      { id: 'p-2', name: 'Hook · B', kind: 'melodies', type: 'hook', sound: 'square', pattern: { idea: { degrees: '0 2 4' } } },
      { id: 'p-3', name: 'Beat · C', kind: 'grooves', type: 'drums', sound: 'RolandTR808', pattern: { idea: { beat: { grid: 16, bd: '0,8' } } } }];
    const b = makeBackup([['coding-misk-patterns', three]]);
    const clean = mergeBackup(JSON.parse(JSON.stringify(b)), () => null);
    const got = clean.values['coding-misk-patterns'];
    assert(got.map(p => `${p.name}|${p.kind}|${p.sound}`).join() === three.map(p => `${p.name}|${p.kind}|${p.sound}`).join() && clean.counts.patterns === 3, JSON.stringify(got));
    const merged = mergeBackup(b, k => (k === 'coding-misk-patterns' ? [{ id: 'p-2', name: 'old' }, { id: 'p-9', name: 'here' }] : null)).values['coding-misk-patterns'];
    assert(merged.map(p => p.id).join() === 'p-2,p-9,p-1,p-3' && merged[0].name === 'Hook · B', merged.map(p => `${p.id}:${p.name}`).join());
  },
  'use counts of saved patterns merge: the larger count and the newer last use (saved-patterns-list D5)'() {
    const P = (id, extra = {}) => ({ id, name: id, kind: 'basslines', type: 'bass', pattern: { preset: 'rolling' }, ...extra });
    const b = makeBackup([['coding-misk-patterns', [P('p-1', { uses: 1, lastUsed: '2026-10-28T10:00:00.000Z' }), P('p-2', { uses: 6 }), P('p-3')]]]);
    const cur = [P('p-1', { uses: 4, lastUsed: '2026-10-20T10:00:00.000Z' }), P('p-2', { uses: 2, lastUsed: '2026-10-01T10:00:00.000Z' }), P('p-4', { uses: 1 })];
    const got = mergeBackup(b, k => (k === 'coding-misk-patterns' ? cur : null)).values['coding-misk-patterns'];
    const by = Object.fromEntries(got.map(p => [p.id, `${p.uses || 0}|${(p.lastUsed || '').slice(0, 10)}`]));
    assert(by['p-1'] === '4|2026-10-28' && by['p-2'] === '6|2026-10-01' && by['p-3'] === '0|' && by['p-4'] === '1|', JSON.stringify(by));
  },
  'new parts of the Patterns tab merge by id, newest kept, at most 30 (pattern-followups)'() {
    const d = (id, at, name = id) => ({ id, kind: 'riffs', type: 'guitar', name, pattern: { idea: { rhythm: 'x x' } }, at });
    const b = makeBackup([['coding-misk-pattern-drafts', [d('d-2', '2026-10-25T10:02:00Z', 'new copy'), d('d-3', '2026-10-25T10:03:00Z')]]]);
    assert(b.data['coding-misk-pattern-drafts'].length === 2, 'in the backup');
    const cur = [d('d-1', '2026-10-25T10:01:00Z'), d('d-2', '2026-10-25T10:02:00Z', 'old copy')];
    const got = mergeBackup(b, k => (k === 'coding-misk-pattern-drafts' ? cur : null)).values['coding-misk-pattern-drafts'];
    assert(got.map(x => `${x.id}:${x.name}`).join() === 'd-3:d-3,d-2:new copy,d-1:d-1', got.map(x => `${x.id}:${x.name}`).join());
    const many = Array.from({ length: 40 }, (_, i) => d(`d-m${i}`, new Date(Date.UTC(2026, 9, 25, 10, i)).toISOString()));
    const capped = mergeBackup(makeBackup([['coding-misk-pattern-drafts', many]]), () => null).values['coding-misk-pattern-drafts'];
    assert(capped.length === 30 && capped[0].id === 'd-m39' && !capped.some(x => x.id === 'd-m9'), `capped ${capped.length}`);
  },
  'my phrases merge by id with the larger use count and the newer last use, the open Voci section stays out (my-phrases 1.3)'() {
    const P = (id, text, extra = {}) => ({ id, text, lang: 'it', kind: 'voice', tag: 'night', source: 'radio', created: '2026-10-29T21:00:00Z', ...extra });
    const b = makeBackup([['coding-misk-phrases', { format: 1, items: [P('ph_a', 'le torri non dormono mai', { uses: 2, last: '2026-10-29T22:00:00Z' }), P('ph_b', 'chi guida stanotte', { uses: 1, last: '2026-10-28T10:00:00Z' })] }], ['coding-misk-voices-sub', 'samples'], ['coding-misk-phrase-settings', { save: 'ask' }]]);
    assert(b.data['coding-misk-phrases'] && !('coding-misk-voices-sub' in b.data) && b.data['coding-misk-phrase-settings'].save === 'ask', Object.keys(b.data).join());
    const cur = { format: 1, items: [P('ph_a', 'le torri non dormono mai', { uses: 5, last: '2026-10-20T10:00:00Z' }), P('ph_c', 'fermi tutti', { kind: 'explain', tag: 'breakdown' }), P('ph_x', 'chi guida stanotte', { uses: 4, last: '2026-10-01T00:00:00Z' })] };
    const { values, counts } = mergeBackup(b, k => (k === 'coding-misk-phrases' ? cur : null));
    const by = Object.fromEntries(values['coding-misk-phrases'].items.map(p => [p.id, `${p.uses}|${(p.last || '').slice(0, 10)}`]));
    // ph_a: larger count here, newer last there; ph_b has the key of ph_x: one phrase, the larger count, the newer last
    assert(by.ph_a === '5|2026-10-29' && by.ph_c === '0|' && by.ph_x === '4|2026-10-28' && !by.ph_b && counts.phrases === 2, JSON.stringify(by));
    assert(values['coding-misk-phrase-settings'].save === 'ask', 'the settings travel');
  },
  'decoded tracks travel without their file handles and merge by fingerprint, the one used last wins (track-to-code D3)'() {
    const handle = { kind: 'file', name: 'x.wav' };
    const b = makeBackup([['coding-misk-ui', 'neon']], new Date(), [{ fp: '10-aa', title: 'One', used: 5, handle, modelA: { version: 1, bars: [] } }, { fp: '20-bb', title: 'Two', used: 1 }]);
    const list = b.data['coding-misk-decodes'];
    assert(list.length === 2 && !list.some(r => 'handle' in r) && list[0].modelA, JSON.stringify(list));
    // no audio in the backup: only the analysis, the code's settings and the names
    assert(!JSON.stringify(b).includes('"pcm"') && !JSON.stringify(b).includes('"buffer"'), 'no audio');
    const cur = [{ fp: '10-aa', title: 'Old', used: 9, handle }, { fp: '30-cc', title: 'Three', used: 2 }];
    const { values, counts } = mergeBackup(b, k => (k === 'coding-misk-decodes' ? cur : null));
    const by = Object.fromEntries(values['coding-misk-decodes'].map(r => [r.fp, r]));
    assert(by['10-aa'].title === 'Old' && by['10-aa'].handle === handle && by['20-bb'].title === 'Two' && by['30-cc'] && counts.decodes === 2, JSON.stringify(values['coding-misk-decodes']));
    const newer = mergeBackup({ format: BACKUP_FORMAT, data: { 'coding-misk-decodes': [{ fp: '10-aa', title: 'New', used: 99 }] } }, () => cur).values['coding-misk-decodes'];
    assert(newer.find(r => r.fp === '10-aa').title === 'New' && newer.find(r => r.fp === '10-aa').handle === handle, 'the newer record wins and keeps the local handle');
    assert(!('coding-misk-decodes' in makeBackup([['coding-misk-ui', 'hw']]).data), 'no decodes: no key');
  },
  'allowed voice styles: export, import in an empty browser, merge per speaker, no key, a malformed value (voice-combos-ui 4.1)'() {
    const K = 'coding-misk-voice-combos', rocko = ['clear', 'radio', 'deep'], fred = ['clear', 'echo'];
    const b = makeBackup([[K, { format: 1, en: { rocko } }]]);
    assert(JSON.stringify(b.data[K]) === JSON.stringify({ format: 1, en: { rocko } }), 'exported');
    const empty = mergeBackup(b, () => null);
    assert(JSON.stringify(empty.values[K].en.rocko) === JSON.stringify(rocko) && empty.counts.settings === 1, `empty browser: ${JSON.stringify(empty)}`);
    const merged = mergeBackup(b, k => (k === K ? { format: 1, en: { rocko: ['clear'], fred }, it: { default: ['clear', 'radio'] } } : null)).values[K];
    assert(JSON.stringify(merged.en.rocko) === JSON.stringify(rocko) && JSON.stringify(merged.en.fred) === JSON.stringify(fred) && JSON.stringify(merged.it.default) === JSON.stringify(['clear', 'radio']), `merge: Rocko from the backup, Fred and Alice kept: ${JSON.stringify(merged)}`);
    assert(!(K in mergeBackup(makeBackup([['coding-misk-ui', 'hw']]), () => ({ format: 1, en: { fred } })).values), 'a backup without the key leaves it alone');
    const bad = mergeBackup({ format: BACKUP_FORMAT, data: { [K]: { format: 1, en: { rocko: ['clear', 'robott', 'robot'], bob: ['deep'], junior: ['deep'], fred: 'echo' }, it: { fred: ['deep'] }, fr: {} } } }, k => (k === K ? { format: 1, en: { fred } } : null)).values[K];
    assert(JSON.stringify(bad) === JSON.stringify({ format: 1, en: { fred, rocko: ['clear', 'robot'] } }), `malformed parts dropped: ${JSON.stringify(bad)}`);
    assert(JSON.stringify(mergeBackup({ format: BACKUP_FORMAT, data: { [K]: 'oops' } }, k => (k === K ? { format: 1, en: { fred } } : null)).values[K]) === JSON.stringify({ format: 1, en: { fred } }), 'a value that is not an object changes nothing');
  },
  'Decode analyses in parts and the mixtapes, without handles (decode-library D11, D14; the store side in npm run check:decode-library)'() {
    const recs = Array.from({ length: 120 }, (_, i) => ({ fp: `r${i}`, title: `R${i}`, used: i, handle: { kind: 'file' } }));
    const mix = { format: 1, folders: [{ id: 'f1', name: 'Demos' }], mixtapes: [{ id: 'm1', name: 'Tape', repeat: true, updated: 5, rows: [{ id: 'x', name: 'a', ref: { folderId: 'f1', folderName: 'Demos', path: 'a.wav' } }] }] };
    const parts = backupParts(makeBackup([['coding-misk-ui', 'hw']], new Date(0), null, mix));
    for (let i = 0; i < recs.length; i += 50) parts.add(recs.slice(i, i + 50));
    const all = JSON.parse(parts.end().join(''));
    assert(all.data['coding-misk-decodes'].length === 120 && !JSON.stringify(all).includes('"handle"') && all.data['coding-misk-decode-mixtapes'].mixtapes[0].name === 'Tape', 'every analysis in parts, the mixtapes, no handle');
    // the import compares analyses with the store's index (the settings page passes no current records here)
    const { values, counts } = mergeBackup(all, k => (k === 'coding-misk-decodes' ? [] : k === 'coding-misk-decode-mixtapes' ? { format: 1, folders: [], mixtapes: [{ ...mix.mixtapes[0], name: 'Newer here', updated: 9 }] } : null));
    assert(values['coding-misk-decodes'].length === 120 && counts.decodes === 120 && values['coding-misk-decode-mixtapes'].mixtapes[0].name === 'Newer here' && counts.mixtapes === 1, `merge: ${JSON.stringify(counts)}`);
  },
  'the layout and the navigation form travel in the backup, the sizes and the last views do not (layouts-and-navigation 1.6)'() {
    const sizes = { l1: { stageH: 300, codeW: 500 } }, views = { radio: 'program' };
    const b = makeBackup([['coding-misk-layout', 'l3'], ['coding-misk-nav-form', 'tabs'], ['coding-misk-layout-sizes', sizes], ['coding-misk-section-views', views]]);
    assert(b.data['coding-misk-layout'] === 'l3' && b.data['coding-misk-nav-form'] === 'tabs', `in: ${Object.keys(b.data).join()}`);
    assert(!('coding-misk-layout-sizes' in b.data) && !('coding-misk-section-views' in b.data), `out: ${Object.keys(b.data).join()}`);
    const { values } = mergeBackup(b, () => null);
    assert(values['coding-misk-layout'] === 'l3' && values['coding-misk-nav-form'] === 'tabs' && !('coding-misk-layout-sizes' in values), `imported: ${JSON.stringify(values)}`);
  },
  'the panel placement travels in the backup (layouts-and-navigation D9, task 2.5)'() {
    const placement = { format: 1, sections: { radio: { console: ['radio.curve', 'radio.console'] } } };
    const b = makeBackup([['coding-misk-panels', placement]]);
    assert(JSON.stringify(b.data['coding-misk-panels']) === JSON.stringify(placement), `in: ${Object.keys(b.data).join()}`);
    const { values } = mergeBackup(b, () => null);
    assert(JSON.stringify(values['coding-misk-panels']) === JSON.stringify(placement), `imported: ${JSON.stringify(values)}`);
  },
  'a file that is not a backup is refused'() { assert(mergeBackup({ format: 'x' }, () => null).error, 'accepted'); },
};
let failed = 0;
for (const [name, fn] of Object.entries(CHECKS)) { try { fn(); console.log(`ok    ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}: ${e.message}`); } }
console.log(`${Object.keys(CHECKS).length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
