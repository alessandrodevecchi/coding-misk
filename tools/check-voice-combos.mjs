// Allowed speaker and voice style pairs (voice-style-combos, #82): validates src/voices/combos.json (or the file given)
// and tests src/voices/combos.js: a missing entry allows all, "clear" may be left out (an empty list reads as "clear"; a
// list without it gives every draw a character, "distant" included), an English-only speaker is
// also bound by it.default, the voice draw over 300 seeds never gives a character outside the list, an empty list gives
// no character, an all-allowed file draws the same voices as no file; the user's overrides (voice-combos-ui): unknown ids
// ignored, an entry equal to the default dropped, an English-only speaker under it rejected, the effective
// table, the table a session records, and a draw given opts.combos follows it, never the module table. No browser.
//   npm run check:voice-combos [-- <file>]     exit 1 on an error in the file or a failed test; warnings are printed
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { combosErrors, allowedStyles, allowedForDraw, allowedCharacters, isAllowed, setCombos, COMBOS_FILE, normalizeOverrides, effectiveCombos, overridesErrors, combosRecord, combos } from '../src/voices/combos.js';
import { VOICE_STYLE_IDS, VOICE_CHARACTERS } from '../src/song/format.js';
import { SPEAKERS } from '../src/song/build.js';
import { voiceFor } from '../src/endless/director.js';
import { stream } from '../src/endless/random.js';
import { loadStyles } from './styles-dir.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = process.argv[2] || path.join(ROOT, 'src/voices/combos.json');
let failed = 0;

// 1. the file
let json = null;
try { json = JSON.parse(fs.readFileSync(file, 'utf8')); }
catch (e) { console.log(`FAIL  ${path.relative(ROOT, file)}: not valid JSON (${e.message})`); process.exit(1); }
const { errors, warnings } = combosErrors(json);
for (const w of warnings) console.log(`warn  ${w}`);
for (const e of errors) console.log(`FAIL  ${e}`);
if (errors.length) failed++;
else console.log(`ok    ${path.relative(ROOT, file)} (${Object.keys(json).filter(k => k !== 'format').length} languages)`);
if (process.argv[2]) process.exit(failed ? 1 : 0);

// 2. the module
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const ALL = VOICE_STYLE_IDS;
const recipes = loadStyles();
// voices of 300 seeds over every style recipe, with the chaos high and the character chance 1, so each draws one
const voices = (opts = {}) => Array.from({ length: 300 }, (_, i) => voiceFor(recipes[i % recipes.length], { chaos: 0.8, voiceChance: 1, ...opts }, stream(`combos-${i}`, 'voice'), i));
const withTable = (t, fn) => { const old = setCombos(t); try { return fn(); } finally { setCombos(old); } };

const CHECKS = {
  'a missing entry allows every style': () => {
    assert(same(allowedStyles('rocko', 'en', {}), ALL), 'empty file');
    assert(same(allowedStyles('rocko', 'en', { format: 1, en: { default: ['clear'] } }), ALL), 'no rocko entry');
    assert(same(allowedStyles('', 'it', { format: 1, en: { default: ['clear'] } }), ALL), 'no it entry');
  },
  '"clear" may be left out, an empty list reads as "clear"': () => {
    const t = { format: 1, en: { fred: ['radio', 'deep'], default: [] }, it: { default: [] } };
    assert(same(allowedStyles('fred', 'en', t), ['radio', 'deep']), `fred: ${allowedStyles('fred', 'en', t)}`);
    assert(same(allowedStyles('', 'en', t), ['clear']), 'empty default list');
    assert(!isAllowed('fred', 'clear', 'en', t) && isAllowed('fred', 'deep', 'en', t) && !isAllowed('fred', 'robot', 'en', t), 'isAllowed');
    assert(same(allowedForDraw('fred', { format: 1, en: { fred: ['robot'] }, it: { default: ['radio'] } }), ['clear']), 'no style in common: clear');
  },
  'voice draw with "clear" off: always a character from the list, "distant" too': () => {
    const t = { format: 1, en: { fred: ['robot', 'distant'] } };
    for (const opts of [{}, { voiceChance: 0 }, { voiceCharacters: { deep: 3 } }]) {
      const fred = withTable(t, () => voices(opts)).filter(v => v.settings.speaker === 'fred');
      assert(fred.length > 10 && fred.every(v => v.character === 'robot' || v.character === 'distant'), `fred characters with ${JSON.stringify(opts)}: ${[...new Set(fred.map(v => v.character))]}`);
    }
    const d = withTable({ format: 1, en: { fred: ['distant'] } }, () => voices({ voiceChance: 0 })).filter(v => v.settings.speaker === 'fred');
    assert(d.length && d.every(v => v.character === 'distant' && v.settings.room === 0.8 && v.settings.cutoff === 4500), 'distant sound');
  },
  'an English-only speaker is also bound by it.default': () => {
    const t = { format: 1, en: { fred: ['clear', 'radio', 'deep', 'robot'] }, it: { default: ['clear', 'radio', 'distant'] } };
    assert(same(allowedStyles('fred', 'it', t), ['clear', 'radio', 'distant']), 'fred in Italian is heard as Alice');
    assert(same(allowedForDraw('fred', t), ['clear', 'radio']), `draw list: ${allowedForDraw('fred', t)}`);
    assert(same(allowedForDraw('', t), ['clear', 'radio', 'distant']), `default draw list: ${allowedForDraw('', t)}`);
    assert(same(allowedCharacters('fred', t), ['radio']), `characters: ${allowedCharacters('fred', t)}`);
  },
  'combosErrors: unknown speaker, unknown style, wrong language, duplicate, non-list, format; warnings': () => {
    const bad = (j, re) => { const r = combosErrors(j); assert(r.errors.some(e => re.test(e)), `expected ${re}: ${JSON.stringify(r)}`); };
    bad({ format: 1, en: { bob: ['clear'] } }, /en\.bob: unknown speaker/);
    bad({ format: 1, en: { fred: ['clear', 'robott'] } }, /en\.fred: unknown style "robott"/);
    bad({ format: 1, it: { fred: ['clear'] } }, /it\.fred: fred does not speak/);
    bad({ format: 1, fr: { default: ['clear'] } }, /fr: unknown language/);
    bad({ format: 1, en: { rocko: ['radio', 'radio'] } }, /en\.rocko: duplicate style "radio"/);
    bad({ format: 1, en: { rocko: 'radio' } }, /en\.rocko: a list/);
    bad({ format: 2 }, /format/);
    bad([], /not a JSON object/);
    const w = combosErrors({ format: 1, en: { rocko: [], fred: ['clear'] } });
    assert(!w.errors.length && w.warnings.length === 2, `warnings: ${JSON.stringify(w)}`);
    assert(!combosErrors(COMBOS_FILE).errors.length, 'the shipped file');
  },
  'voice draw over 300 seeds: a limited speaker never gets another character': () => {
    const t = { format: 1, en: { fred: ['clear', 'deep'] } };
    const got = withTable(t, () => voices());
    const fred = got.filter(v => v.settings.speaker === 'fred');
    assert(fred.length > 10, `few fred voices: ${fred.length}`);
    assert(fred.every(v => v.character === null || v.character === 'deep'), `fred characters: ${[...new Set(fred.map(v => v.character))]}`);
    assert(got.some(v => v.settings.speaker !== 'fred' && v.character && v.character !== 'deep'), 'the others are not limited');
  },
  'voice draw: nothing allowed gives no character, an artist taste included': () => {
    const t = { format: 1, en: Object.fromEntries(['default', ...SPEAKERS].map(s => [s, ['clear', 'distant']])) };
    assert(withTable(t, () => voices()).every(v => v.character === null), 'a character with nothing allowed');
    assert(withTable(t, () => voices({ voiceCharacters: { robot: 3, deep: 1 } })).every(v => v.character === null), 'an artist character with nothing allowed');
    // (siri4 speaks Italian, #82: its own entry bounds it too)
    // (rocko speaks Italian too, voices-pick)
    const taste = withTable({ format: 1, it: { default: ['deep', 'radio'], rocko: ['deep', 'radio'], siri4: ['deep', 'radio'] } }, () => voices({ voiceCharacters: { robot: 3, deep: 1 } }));
    assert(taste.every(v => v.character === 'deep'), `artist taste filtered: ${[...new Set(taste.map(v => v.character))]}`);
  },
  'an all-allowed file draws the same voices as no file, and the same random values': () => {
    const full = { format: 1, en: Object.fromEntries(['default', ...SPEAKERS].map(s => [s, ALL])), it: { default: ALL } };
    // (the shipped file is no longer all-allowed since voices-pick: it is compared with no file through its own check)
    for (const opts of [{}, { voiceCharacters: { robot: 3, deep: 1, slow: 1 } }, { voiceChance: undefined }]) {
      const a = JSON.stringify(withTable({}, () => voices(opts))), b = JSON.stringify(withTable(full, () => voices(opts)));
      assert(a === b, `voices differ with ${JSON.stringify(opts)}`);
    }
    // a narrowed file changes only the character picked, never the rest of the voice (same count of random values)
    const narrow = withTable({ format: 1, it: { default: ['clear'] } }, () => voices()), wide = voices();
    assert(narrow.every((v, i) => same(v.rack, wide[i].rack) && v.settings.speaker === wide[i].settings.speaker && v.settings.gain === wide[i].settings.gain), 'a narrowed file moved the speaker, the volume or the rack');
  },
  // ---------- user overrides (voice-combos-ui 1.1) ----------
  'overrides: an unknown id is ignored, the order of the ids, no throw on bad values': () => {
    const o = normalizeOverrides({ format: 1, en: { fred: ['deep', 'bogus', 'radio', 'deep', 7] } });
    assert(same(o.en.fred, ['radio', 'deep']), `fred: ${JSON.stringify(o)}`);
    for (const bad of [null, 'x', [], 3, { en: 'x' }, { en: { fred: 'deep' } }, { fr: { default: ['deep'] } }]) assert(same(normalizeOverrides(bad), { format: 1 }), `bad value kept: ${JSON.stringify(bad)}`);
  },
  'overrides: an entry equal to the default is dropped, an English-only speaker under it is rejected': () => {
    const o = normalizeOverrides({ format: 1, en: { fred: COMBOS_FILE.en.fred.slice().reverse(), rocko: ['clear', 'echo'] }, it: { fred: ['clear'], default: ['radio'] } });
    assert(!o.en.fred && same(o.en.rocko, ['clear', 'echo']), `fred equal to the file kept: ${JSON.stringify(o)}`);
    assert(!o.it.fred && same(o.it.default, ['radio']), `it.fred kept: ${JSON.stringify(o)}`);
    assert(overridesErrors({ format: 1, it: { fred: ['clear'] } }).some(e => /fred does not speak/.test(e)) && !overridesErrors(o).length, 'overridesErrors');
  },
  'effective table: the file with each overridden entry replaced, the others as in the file': () => {
    const file = { format: 1, en: { rocko: ['clear', 'deep'], fred: ['clear', 'echo'] }, it: { default: ['clear', 'radio', 'deep'] } };
    const e = effectiveCombos(file, { format: 1, en: { rocko: ['clear', 'deep', 'radio'] } });
    assert(same(e.en.rocko, ['clear', 'radio', 'deep']), `spec scenario: ${e.en.rocko}`);
    assert(same(e.en.fred, file.en.fred) && same(e.it, file.it) && same(file.en.rocko, ['clear', 'deep']), 'other speakers or the file changed');
    assert(same(effectiveCombos(COMBOS_FILE, null), COMBOS_FILE) && combosRecord() === null, 'no overrides: the file, nothing recorded');
    const old = setCombos(effectiveCombos(COMBOS_FILE, { format: 1, en: { fred: ['clear', 'deep'] } }));
    try { const r = combosRecord(); assert(r && same(r.en.fred, ['clear', 'deep']) && r !== combos(), `record: ${JSON.stringify(r)}`); } finally { setCombos(old); }
  },
  'voice draw with opts.combos: the table given, never the module one': () => {
    const t = { format: 1, en: { fred: ['clear', 'deep'] } };
    const got = voices({ combos: t }), fred = got.filter(v => v.settings.speaker === 'fred');
    assert(fred.length > 10 && fred.every(v => v.character === null || v.character === 'deep'), `fred characters: ${[...new Set(fred.map(v => v.character))]}`);
    assert(JSON.stringify(withTable({ format: 1, en: { fred: ['clear'] } }, () => voices({ combos: COMBOS_FILE }))) === JSON.stringify(voices()), 'opts.combos did not win over the module table');
  },
  // voices-pick (#82): the owner's choice in the shipped file: cathedral only for rocko, bright never for fred
  'the shipped file: cathedral only for rocko, bright off for fred, every other style on': () => {
    for (const lang of ['en', 'it']) for (const key of ['default', ...SPEAKERS.filter(s => (lang === 'en' ? s !== 'siri4' : s !== 'fred'))]) {
      const l = allowedStyles(key === 'default' ? '' : key, lang), want = ALL.filter(id => (id !== 'cathedral' || key === 'rocko') && (id !== 'bright' || key !== 'fred'));
      assert(same(l, want), `${lang}.${key}: ${l}`);
    }
    const got = voices();
    assert(got.every(v => v.character !== 'cathedral' || v.settings.speaker === 'rocko'), 'cathedral drawn for a voice that is not rocko');
    assert(got.every(v => v.character !== 'bright' || v.settings.speaker !== 'fred'), 'bright drawn for fred');
    assert(got.some(v => v.settings.speaker === 'rocko'), 'rocko never drawn');
  },
  'every character has a style of the same name': () => {
    for (const c of Object.keys(VOICE_CHARACTERS)) assert(ALL.includes(c), `${c} has no style`);
  },
};

for (const [name, fn] of Object.entries(CHECKS)) {
  try { fn(); console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}: ${e.message}`); }
}
console.log(failed ? `\n${failed} check(s) failed` : `\nall ${Object.keys(CHECKS).length + 1} checks passed`);
process.exit(failed ? 1 : 0);
