// Validates a v2 song. Errors make the song unusable; warnings point at likely mistakes.
// Each message has a JSON path, so a human or an agent can find the spot quickly.
import { KEYS, PROGS, METERS, meterSteps, BASS, ARPS, HOOKS, PADS, GUITAR_PATTERNS, GUITAR_TYPES, TEX_RHYTHMS, KITS, MODES, ROWS, LOOKS, WAVES } from '../music.js';
import { FORMAT, VERSION, GENRES, TAG_KINDS, ORIGINS, TYPES, PATTERN_FIELDS, SETTING_FIELDS, VISUALS } from './format.js';
import { checkRack } from './rack.js';
import { PATH_MAX_SONG, hasGesture } from './movement.js';
import { checkBuild, buildMap, SPEAKERS, REMOVED_SPEAKERS } from './build.js';
import { MACHINES } from '../sounds/machines.js';
import { checkIdea, checkShared, sharedIsChords } from './ideas.js';
import { checkGrowthShape } from './shapes.js';
import { VOICE_PHRASES, VOICE_KINDS, VOICE_WAYS } from '../endless/voice-options.js';
import { checkSpokenPattern, checkNarrator } from './spoken.js';
import { checkConfig } from '../live/song-config.js';
import { toneErrors } from '../material/tone.js';
import { varyErrors, varySkips } from '../material/variation.js';
// built-in synths of superdough (oscillators, noise, ZzFX)
export const SYNTHS = ['sawtooth', 'saw', 'square', 'sqr', 'triangle', 'tri', 'sine', 'sin', 'supersaw', 'pulse', 'sbd', 'bytebeat', 'white', 'pink', 'brown', 'crackle', 'zzfx', 'z_sine', 'z_sawtooth', 'z_triangle', 'z_square', 'z_tan', 'z_noise'];

const PRESETS = { bass: BASS, arp: ARPS, hook: HOOKS, pad: PADS, guitar: GUITAR_PATTERNS };
const SECTION_FIELDS = ['name', 'bars', 'bpm', 'bpmEnd', 'key', 'chords', 'meter', 'swing', 'fade', 'crash', 'breath', 'fill'];
const ROW_IDS = ROWS.map(([id]) => id);
const isInt = v => Number.isInteger(v);
// top-level tokens of a mini-notation string: "a [b c] d" → ["a", "[b c]", "d"]
const topLevel = str => { const out = []; let depth = 0, cur = ''; for (const ch of str.trim()) { if ('[<'.includes(ch)) depth++; if (']>'.includes(ch)) depth--; if (ch === ' ' && !depth) { if (cur) out.push(cur); cur = ''; } else cur += ch; } if (cur) out.push(cur); return out; };
const isNum = v => typeof v === 'number' && Number.isFinite(v);

// opts.styles: known style recipe ids, to warn about style tags that match none
export function validateSong(song, opts = {}) {
  const errors = [], warnings = [];
  const err = (path, msg) => errors.push({ path, msg });
  const warn = (path, msg) => warnings.push({ path, msg });
  if (!song || typeof song !== 'object' || Array.isArray(song)) { err('', 'a song is a JSON object'); return { errors, warnings }; }
  if (song.format !== FORMAT) err('format', `must be "${FORMAT}"`);
  if (song.version !== VERSION) err('version', `must be ${VERSION}`);
  if (typeof song.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(song.id)) err('id', 'lowercase letters, digits and hyphens, for example "night-drive"');
  if (typeof song.title !== 'string' || !song.title.trim()) err('title', 'a non-empty string');
  if (song.look !== undefined && !LOOKS.some(([k]) => k === song.look)) warn('look', `unknown visual "${song.look}"; known: ${LOOKS.map(([k]) => k).join(', ')}`);
  // Video is the user's choice, never a song's (stage-video D1): a song that names it keeps the stage's look
  else if (song.look === 'video') warn('look', 'a song cannot carry the Video look; the stage keeps the look the user chose');

  // what inspired the song (#57): a short note per language, used by the texts for sharing
  if (song.inspiration !== undefined) {
    const ins = song.inspiration;
    if (!ins || typeof ins !== 'object' || Array.isArray(ins) || typeof ins.en !== 'string' || !ins.en.trim()) err('inspiration', 'an object with "en" (and "it"): short notes, for example { "en": "rain on a window" }');
    else for (const k of Object.keys(ins)) if (!['en', 'it'].includes(k) || typeof ins[k] !== 'string' || ins[k].length > 120) err(`inspiration.${k}`, 'a note of at most 120 characters, in "en" or "it"');
  }
  // a decoded track (track-to-code D14, D15): the original's title and artist, and whether the title line names it as a cover
  if (song.cover !== undefined) {
    const c = song.cover;
    if (!c || typeof c !== 'object' || Array.isArray(c)) err('cover', 'an object { "title", "artist", "attribution" }');
    else {
      if (typeof c.title !== 'string' || !c.title.trim() || c.title.length > 120) err('cover.title', 'the original\'s title, at most 120 characters');
      if (c.artist !== undefined && (typeof c.artist !== 'string' || c.artist.length > 120)) err('cover.artist', 'the original\'s artist, at most 120 characters, or left out');
      if (c.attribution !== undefined && typeof c.attribution !== 'boolean') err('cover.attribution', 'true (the title line reads "cover of …") or false');
      for (const k of Object.keys(c)) if (!['title', 'artist', 'attribution'].includes(k)) warn(`cover.${k}`, 'unknown field');
    }
  }
  // when the song was made and with which version of the app (#67)
  if (song.created !== undefined && (typeof song.created !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(song.created) || Number.isNaN(Date.parse(song.created)))) err('created', 'a date, for example "2026-10-16"');
  if (song.appVersion !== undefined && (typeof song.appVersion !== 'string' || !/^\d+\.\d+\.\d+/.test(song.appVersion))) err('appVersion', 'a version, for example "0.6.0"');
  // performance profile (performance-profiles): the song opens with it
  if (song.profile !== undefined && !['classic', 'crescendo', 'switch'].includes(song.profile)) err('profile', 'one of classic, crescendo, switch, or left out');
  // build style of the live build (#64): the song opens and plays with it
  if (song.buildStyle !== undefined && !['blocks', 'crescendo'].includes(song.buildStyle)) err('buildStyle', 'one of blocks, crescendo, or left out (Classic, the Live build off)');
  // the song's own configuration (song-own-settings): profile, Live build switch and profile options
  checkConfig(song.config, err, warn);
  if (song.normal !== undefined && song.normal !== 'waypoints') err('normal', '"waypoints" (without a live build the song starts with the waypoints of its natural growth, one section each), or left out');
  // growth shape of a Live coder build (growth-shapes): opening, pace and development the song asks for
  checkGrowthShape(song.growthShape, err);
  // narrator style (voice-instrument): "explain" (default) or "poetic", with the song's own short images
  checkNarrator(song.narrator, 'narrator', err);
  // tags and origin (song library, #34)
  if (song.origin !== undefined && !ORIGINS.includes(song.origin)) err('origin', `one of ${ORIGINS.join(', ')}, or left out`);
  if (song.tags !== undefined) {
    const tg = song.tags;
    if (!tg || typeof tg !== 'object' || Array.isArray(tg)) err('tags', 'an object with genres, styles and free lists');
    else {
      for (const k of Object.keys(tg)) if (!TAG_KINDS.includes(k)) warn(`tags.${k}`, `unknown field; tag lists: ${TAG_KINDS.join(', ')}`);
      for (const k of TAG_KINDS) if (tg[k] !== undefined && !Array.isArray(tg[k])) err(`tags.${k}`, 'a list of strings');
      (Array.isArray(tg.genres) ? tg.genres : []).forEach((g, i) => { if (!GENRES.includes(g)) err(`tags.genres[${i}]`, `a genre: ${GENRES.join(', ')}`); });
      (Array.isArray(tg.styles) ? tg.styles : []).forEach((id, i) => {
        if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(id)) err(`tags.styles[${i}]`, 'a style id: lowercase letters, digits and hyphens');
        else if (opts.styles && !opts.styles.includes(id)) warn(`tags.styles[${i}]`, `no known style "${id}"`);
      });
      (Array.isArray(tg.free) ? tg.free : []).forEach((f, i) => { if (typeof f !== 'string' || !/^[a-z0-9][a-z0-9 -]{0,23}$/.test(f)) err(`tags.free[${i}]`, 'a lowercase word or short phrase, at most 24 characters'); });
    }
  }

  // shared progressions (idea-model): named once, read by ideas with "from"
  checkShared(song.shared, err);

  // sections
  const secs = Array.isArray(song.sections) ? song.sections : [];
  if (!secs.length) err('sections', 'at least one section');
  const starts = []; let total = 0;
  secs.forEach((s, i) => {
    const p = `sections[${i}]`;
    starts.push(total);
    if (!s || typeof s !== 'object') { err(p, 'a section is an object'); return; }
    for (const k of Object.keys(s)) if (!SECTION_FIELDS.includes(k)) warn(`${p}.${k}`, `unknown field; section fields: ${SECTION_FIELDS.join(', ')}`);
    if (typeof s.name !== 'string' || !s.name.trim()) err(`${p}.name`, 'a non-empty string');
    if (!isInt(s.bars) || s.bars < 1 || s.bars > 256) err(`${p}.bars`, 'an integer from 1 to 256');
    else total += s.bars;
    if (s.bpm !== undefined && (!isNum(s.bpm) || s.bpm < 40 || s.bpm > 240)) err(`${p}.bpm`, 'a number from 40 to 240');
    if (s.bpmEnd !== undefined && s.bpmEnd !== null && (!isNum(s.bpmEnd) || s.bpmEnd < 40 || s.bpmEnd > 240)) err(`${p}.bpmEnd`, 'a number from 40 to 240, or null');
    if (s.key !== undefined && !KEYS.some(k => k[0] === s.key)) err(`${p}.key`, `one of ${KEYS.map(k => k[0]).join(' ')}`);
    if (s.chords !== undefined && !PROGS[s.chords]) err(`${p}.chords`, `a progression name: ${Object.keys(PROGS).join(', ')}`);
    if (s.meter !== undefined && !METERS.some(m => m[0] === s.meter)) err(`${p}.meter`, `one of ${METERS.map(m => m[0]).join(' ')}`);
    if (s.swing !== undefined && (!isNum(s.swing) || s.swing < 0 || s.swing > 1)) err(`${p}.swing`, 'a number from 0 to 1');
    if (s.fade !== undefined && (!isInt(s.fade) || s.fade < 0 || (isInt(s.bars) && s.fade > s.bars))) err(`${p}.fade`, 'an integer from 0 to the section bars');
    if (i === 0 && s.fade) warn(`${p}.fade`, 'the first section cannot fade in; ignored');
    for (const k of ['crash', 'breath', 'fill']) if (s[k] !== undefined && typeof s[k] !== 'boolean') err(`${p}.${k}`, 'true or false');
  });
  const names = secs.map(s => s && s.name);
  names.forEach((n, i) => { if (names.indexOf(n) !== i) warn(`sections[${i}].name`, `duplicate name "${n}": clips must refer to these sections by index`); });
  const sectionOf = ref => typeof ref === 'number' ? (isInt(ref) && ref >= 0 && ref < secs.length ? ref : -1) : names.indexOf(ref);

  // tracks
  const tracks = Array.isArray(song.tracks) ? song.tracks : [];
  if (!Array.isArray(song.tracks)) err('tracks', 'an array of tracks');
  const ids = new Set(), playing = Array(total).fill(0);
  tracks.forEach((tr, ti) => {
    const p = `tracks[${ti}]`;
    if (!tr || typeof tr !== 'object') { err(p, 'a track is an object'); return; }
    if (typeof tr.id !== 'string' || !tr.id) err(`${p}.id`, 'a non-empty string');
    else if (ids.has(tr.id)) err(`${p}.id`, `duplicate track id "${tr.id}"`);
    ids.add(tr.id);
    if (!TYPES.includes(tr.type)) { err(`${p}.type`, `one of ${TYPES.join(', ')}`); return; }
    checkSettings(tr.type, tr.settings || {}, `${p}.settings`, err, warn);
    if (tr.rack !== undefined) checkRack(tr.rack, `${p}.rack`, err, warn, tr.type, tr.settings);
    // variation left out by the writer (random-sound-params D4): an automated target, one a rack device writes later on
    // the line, or one an idea's random values write too
    const vary = (tr.settings || {}).vary;
    if (Array.isArray(vary)) {
      const skips = varySkips(tr.type, tr.settings, tr.rack), randoms = new Set(Object.values(tr.patterns || {}).map(x => x && x.idea && x.idea.random && x.idea.random.on).filter(Boolean));
      vary.forEach((e, i) => {
        if (!e || !skips[e.on]) { if (e && randoms.has(e.on)) warn(`${p}.settings.vary[${i}]`, `an idea's random values write ${e.on} too: the variation is left out`); return; }
        warn(`${p}.settings.vary[${i}]`, `the variation is left out: ${skips[e.on]}`);
      });
    }
    for (const k of ['mute', 'solo']) if (tr[k] !== undefined && typeof tr[k] !== 'boolean') err(`${p}.${k}`, 'true or false');
    if (tr.pinned !== undefined && (!Array.isArray(tr.pinned) || tr.pinned.some(k => !SETTING_FIELDS[tr.type].includes(k)))) err(`${p}.pinned`, `settings fixed against the live build steps, from: ${SETTING_FIELDS[tr.type].join(', ')}`);
    // the sounds the dice rolled on the track in Compose (random-sound-params D10): { cur, rolls: [{ n, settings, rack, fm }] }
    if (tr.soundRolls !== undefined) {
      const h = tr.soundRolls, hp = `${p}.soundRolls`, isN = x => Number.isInteger(x) && x >= 1 && x <= 9999;
      if (!h || typeof h !== 'object' || Array.isArray(h) || !Array.isArray(h.rolls)) err(hp, 'an object { "cur": 1, "rolls": [{ "n": 1, "settings": {}, "rack": [] }] }');
      else {
        if (h.cur !== null && h.cur !== undefined && !isN(h.cur)) err(`${hp}.cur`, 'a whole number from 1 to 9999, or null');
        if (h.rolls.length > 12) warn(`${hp}.rolls`, 'more than 12 sounds: Compose keeps the last 12');
        h.rolls.forEach((r, i) => {
          const rp = `${hp}.rolls[${i}]`;
          if (!r || typeof r !== 'object' || !isN(r.n)) { err(rp, 'an entry { "n": 1, "settings": {}, "rack": [] } with n from 1 to 9999'); return; }
          if (!r.settings || typeof r.settings !== 'object' || Array.isArray(r.settings)) err(`${rp}.settings`, 'an object of settings');
          if (!Array.isArray(r.rack)) err(`${rp}.rack`, 'a list of rack devices');
        });
        if (isN(h.cur) && !h.rolls.some(r => r && r.n === h.cur)) warn(`${hp}.cur`, `no entry has number ${h.cur}`);
      }
    }
    // the voice instrument options a spoken track was written with in Compose (voice-placement)
    if (tr.voiceOptions !== undefined) {
      const v = tr.voiceOptions, vp = `${p}.voiceOptions`;
      if (tr.type !== 'spoken') warn(vp, 'only a spoken track keeps voice instrument options');
      else if (!v || typeof v !== 'object' || Array.isArray(v)) err(vp, 'an object, for example { "phrases": "2-3", "kind": "mixed" }');
      else {
        if (v.phrases !== undefined && !VOICE_PHRASES.includes(String(v.phrases))) err(`${vp}.phrases`, `one of ${VOICE_PHRASES.join(', ')}`);
        if (v.kind !== undefined && !VOICE_KINDS.includes(v.kind)) err(`${vp}.kind`, `one of ${VOICE_KINDS.join(', ')}`);
        if (v.ways !== undefined && (!Array.isArray(v.ways) || v.ways.some(w => !VOICE_WAYS.includes(w)))) err(`${vp}.ways`, `a list from ${VOICE_WAYS.join(', ')}`);
        if (v.draw !== undefined && !(Number.isInteger(v.draw) && v.draw >= 0)) err(`${vp}.draw`, 'a whole number, 0 or more');
        // where it speaks (voice-full-controls D7): quiet, medium and busy parts, one at least
        if (v.where !== undefined && (!Array.isArray(v.where) || !v.where.length || v.where.some(w => !['quiet', 'medium', 'busy'].includes(w)))) err(`${vp}.where`, 'a list from quiet, medium, busy, one at least');
        for (const k of Object.keys(v)) if (!['phrases', 'kind', 'ways', 'where', 'draw'].includes(k)) warn(`${vp}.${k}`, 'unknown field; fields: phrases, kind, ways, where, draw');
      }
    }
    const pats = tr.patterns || {};
    if (typeof pats !== 'object' || Array.isArray(pats)) err(`${p}.patterns`, 'an object of named patterns, for example {"A": {...}}');
    // the bar lengths an idea must fit: those of the sections its clips play in
    const meters = k => [...new Set((Array.isArray(tr.clips) ? tr.clips : []).filter(c => c && c.pattern === k).flatMap(c => {
      const si = c.section !== undefined ? sectionOf(c.section) : -1, a = c.start ?? (si >= 0 ? starts[si] : 0), z = a + (c.bars ?? (si >= 0 ? secs[si].bars : 0));
      return secs.filter((s, j) => s && starts[j] < z && starts[j] + (s.bars || 0) > a).map(s => meterSteps(s.meter || '4/4'));
    }))];
    // a spoken track's patterns are lines (voice-instrument)
    const trackIds = tracks.filter(x => x && typeof x.id === 'string').map(x => x.id);
    for (const [k, pat] of Object.entries(pats)) {
      if (tr.type === 'spoken') { if (!pat || typeof pat !== 'object' || Array.isArray(pat)) err(`${p}.patterns.${k}`, 'a line is an object, for example { "way": "refrain", "text": { "en": "…", "it": "…" } }'); else { for (const f of Object.keys(pat)) if (!PATTERN_FIELDS.spoken.includes(f)) warn(`${p}.patterns.${k}.${f}`, `unknown field for a line; fields: ${PATTERN_FIELDS.spoken.join(', ')}`); checkSpokenPattern(pat, `${p}.patterns.${k}`, trackIds, err, warn); } continue; }
      checkPattern(tr.type, pat, `${p}.patterns.${k}`, err, warn, { shared: song.shared && typeof song.shared === 'object' ? song.shared : {}, meters: meters(k) });
    }
    const spans = [];
    (Array.isArray(tr.clips) ? tr.clips : []).forEach((c, ci) => {
      const cp = `${p}.clips[${ci}]`;
      if (!c || typeof c !== 'object') { err(cp, 'a clip is an object'); return; }
      let start = c.start, bars = c.bars;
      if (c.section !== undefined) {
        const si = sectionOf(c.section);
        if (si < 0) { err(`${cp}.section`, `unknown section ${JSON.stringify(c.section)}; sections: ${names.join(', ')}`); return; }
        start = start ?? starts[si]; bars = bars ?? (starts[si] + secs[si].bars - start);
      }
      if (!isNum(start) || start < 0) { err(`${cp}.start`, 'a bar number from 0, or a "section"'); return; }
      if (!isNum(bars) || bars <= 0) { err(`${cp}.bars`, 'a positive number of bars'); return; }
      if (!isInt(start) || !isInt(bars)) err(cp, 'start and bars must be whole bars for now');
      if (start + bars > total) err(cp, `ends at bar ${start + bars}, after the song end (${total} bars)`);
      if (!pats[c.pattern]) err(`${cp}.pattern`, `unknown pattern ${JSON.stringify(c.pattern)}; patterns: ${Object.keys(pats).join(', ') || 'none'}`);
      if (c.set !== undefined) checkSettings(tr.type, c.set, `${cp}.set`, err, warn);
      const clash = spans.find(([a, b]) => start < b && a < start + bars);
      if (clash) err(cp, `overlaps another clip on track "${tr.id}" (bars ${clash[0] + 1}-${clash[1]}); use another track to layer them`);
      spans.push([start, start + bars]);
      for (let b = Math.max(0, start); b < Math.min(total, start + bars); b++) playing[b]++;
      // steps written for a meter: check against the sections the clip plays in
      const pat = pats[c.pattern] || {};
      secs.forEach((s, si) => {
        if (start >= starts[si] + s.bars || start + bars <= starts[si]) return;
        const n = meterSteps(s.meter || '4/4');
        const lens = [pat.steps, ...Object.values(pat.rows || {})].filter(x => typeof x === 'string' && x.length);
        if (lens.some(x => x.length !== n)) warn(cp, `steps are not ${n} long for section "${s.name}" (${s.meter || '4/4'}); they are cut or padded with rests`);
      });
    });
    if ((!Array.isArray(tr.clips) || !tr.clips.length) && tr.type !== 'voice') warn(`${p}.clips`, 'no clips: the track never plays');
  });
  // a live build keeps tracks silent before their "add" and after their "remove": count only what plays
  if (Array.isArray(song.build) && !errors.length) {
    const map = buildMap(song, total);
    for (const tr of tracks) for (const [a, b] of (map[tr.id] || { off: [] }).off) for (let x = a; x < Math.min(b, total); x++) if (tr.type !== 'voice' && (tr.clips || []).length) playing[x]--;
  }
  const peak = Math.max(0, ...playing);
  if (peak > 15) warn('tracks', `${peak} tracks play at the same time; above about 15 the browser may drop notes`);
  else if (peak > 6) warn('tracks', `${peak} tracks play at the same time; the owner prefers 4 to 5 layers per section`);
  // paths (sound-modulation D14) and recorded gestures (knobs-in-note K3): at most 8 in a song, one bus each
  let paths = 0;
  tracks.forEach((tr, ti) => (tr && Array.isArray(tr.rack) ? tr.rack : []).forEach((d, di) => {
    if (d && d.on !== false && (d.device === 'path' || hasGesture(d)) && ++paths > PATH_MAX_SONG) err(`tracks[${ti}].rack[${di}]`, `at most ${PATH_MAX_SONG} paths and recorded gestures in a song (one bus each)`);
  }));
  checkBuild(song, total, err, warn);
  return { errors, warnings };
}

function checkSettings(type, set, p, err, warn) {
  if (typeof set !== 'object' || Array.isArray(set)) { err(p, 'an object'); return; }
  const known = SETTING_FIELDS[type];
  for (const [k, v] of Object.entries(set)) {
    if (!known.includes(k)) { warn(`${p}.${k}`, `unknown setting for ${type}; settings: ${known.join(', ')}`); continue; }
    if (/^(gain|cutoff|drive|grit|room|delay|reso|fm|swing|hpf)$/.test(k) && !isNum(v)) err(`${p}.${k}`, 'a number');
    if ((k === 'pitch' || k === 'tempo') && (type === 'voice' || type === 'spoken') && (!isNum(v) || v < 0.25 || v > 4)) err(`${p}.${k}`, `a number from 0.25 to 4 (1 is the original ${k === 'pitch' ? 'pitch, 2 an octave up' : 'speed, 0.5 twice as long'})`);
    if (/End$/.test(k) && v !== null && !isNum(v)) err(`${p}.${k}`, 'a number, or null for no automation');
    if (k === 'kit' && !MACHINES.includes(v)) warn(`${p}.kit`, `not a drum machine of tidal-drum-machines (see the Sounds tab, for example RolandTR909, LinnDrum, AkaiMPC60)`);
    if (k === 'wave' && typeof v === 'string' && !v.split(',').every(w => WAVES.some(([id]) => id === w) || /^gm_/.test(w) || SYNTHS.includes(w))) warn(`${p}.wave`, 'unknown sound; see the Sounds tab (General MIDI instruments start with gm_)');
    if (k === 'type' && type === 'guitar' && !GUITAR_TYPES[v]) err(`${p}.type`, `one of ${Object.keys(GUITAR_TYPES).join(', ')}`);
    if (k === 'mode' && !MODES.some(([m]) => m === v)) err(`${p}.mode`, `one of ${MODES.map(([m]) => m).join(', ')}`);
    if (k === 'speaker' && v !== '' && !SPEAKERS.includes(v)) warn(`${p}.speaker`, REMOVED_SPEAKERS.includes(v) ? `removed speaker: the default voice speaks; speakers: ${SPEAKERS.join(', ')}` : `unknown speaker; speakers: ${SPEAKERS.join(', ')} (or "" for the default voice)`);
    if (k === 'visual' && !VISUALS.includes(v)) warn(`${p}.visual`, `the visuals know: ${VISUALS.join(', ')}`);
    // composed drum tones and variation (random-sound-params): null is the default (none)
    if (k === 'tone' && v !== null) for (const [q, m] of toneErrors(v)) err(`${p}.tone${q}`, m);
    if (k === 'vary' && v !== null) for (const [q, m, kind] of varyErrors(v, type)) (kind === 'warn' ? warn : err)(`${p}.vary${q}`, m);
  }
}

function checkPattern(type, pat, p, err, warn, opts = {}) {
  if (!pat || typeof pat !== 'object' || Array.isArray(pat)) { err(p, 'a pattern is an object'); return; }
  for (const k of Object.keys(pat)) if (!PATTERN_FIELDS[type].includes(k)) warn(`${p}.${k}`, `unknown pattern field for ${type}; fields: ${PATTERN_FIELDS[type].join(', ') || 'none'}`);
  const steps = (v, path) => { if (typeof v !== 'string' || !/^[x.]+$/.test(v)) err(path, 'steps are a string of "x" (plays) and "." (rest), one per 16th, for example "x...x...x...x..."'); };
  if (type === 'drums' && !(pat.idea && pat.rows === undefined)) {
    if (!pat.rows || typeof pat.rows !== 'object') { err(`${p}.rows`, `an object of drum rows: ${ROW_IDS.join(', ')}, or an idea`); return; }
    for (const [id, v] of Object.entries(pat.rows)) { if (!ROW_IDS.includes(id)) err(`${p}.rows.${id}`, `unknown row; rows: ${ROW_IDS.join(', ')}`); steps(v, `${p}.rows.${id}`); }
  }
  if (pat.steps !== undefined) steps(pat.steps, `${p}.steps`);
  if (pat.preset !== undefined && PRESETS[type] && !PRESETS[type][pat.preset]) err(`${p}.preset`, `unknown preset; presets: ${Object.keys(PRESETS[type]).join(', ')}`);
  if (pat.speed !== undefined && !['8', '16'].includes(pat.speed)) err(`${p}.speed`, '"8" or "16"');
  if (pat.rhythm !== undefined && !TEX_RHYTHMS[pat.rhythm]) err(`${p}.rhythm`, `one of ${Object.keys(TEX_RHYTHMS).join(', ')}`);
  if (pat.notes !== undefined) {
    const ok = typeof pat.notes === 'string' && (type === 'hook' ? /^[-\d~\s[\]<>]+$/ : /^[\d~\s[\]<>]+$/).test(pat.notes);
    if (!ok) err(`${p}.notes`, type === 'hook' ? 'scale degrees and rests, for example "0 ~ 2 4" (0 is the key note, negative numbers go below)' : 'chord tones 0 to 3 and rests, for example "0 ~ 2 3" (0 root, 1 third, 2 fifth, 3 top note)');
    else if (type !== 'hook' && /[4-9]/.test(pat.notes)) err(`${p}.notes`, 'chord tones go from 0 to 3');
    else {
      // notes per bar: hook 8 (8ths), arp 16 or 8 by speed, bass 16 (4/4); "<a b>" alternates bars, "[a b]" splits a note
      const per = type === 'hook' ? 8 : type === 'arp' && pat.speed === '8' ? 8 : 16;
      const bars = /^\s*<.*>\s*$/.test(pat.notes) ? topLevel(pat.notes.trim().slice(1, -1)).map(x => x.replace(/^\[(.*)\]$/, '$1')) : [pat.notes];
      if (bars.some(b => topLevel(b).length > per)) warn(`${p}.notes`, `${per} notes per bar in 4/4 for ${type}; extra notes are dropped (use [a b] to split one note in two, <[bar 1] [bar 2]> to alternate bars)`);
    }
  }
  if (pat.idea !== undefined) checkIdea(type, pat.idea, `${p}.idea`, err, warn, opts);
  if (type === 'code') {
    if (typeof pat.code !== 'string' || !pat.code.trim()) err(`${p}.code`, 'Strudel code for one pattern, for example note("a2 c3").s("sawtooth")');
    else if (/^\s*\$:|setcpm|setcps/m.test(pat.code)) err(`${p}.code`, 'one pattern only: no "$:", setcpm or setcps (tempo comes from the sections)');
  }
}
