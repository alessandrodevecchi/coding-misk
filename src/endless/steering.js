// Radio steering (#24, docs/ENDLESS.md "Steering"): the listener's commands turn into a rewrite of the song on
// air from a boundary. A song is always rebuilt from its original plan plus every command still standing,
// in order, so cancelling a command or replaying a session gives exactly the same song.
import { directSong, sectionsOf, candidateMoves, ENTRY, tracksOfKind, trackForPart, liftOf, OPTION_DEFAULTS, TRACK_CAP } from './director.js';
import { stream } from './random.js';
import { memoOn, baseId, contextVersion, caches, keep, work, timed } from './steer-memo.js';
import { stateAt, buildSteps } from '../song/build.js';
import { sameDevice, deviceRef, setKnob, isMove, moveKey } from '../song/movement.js';
import { playing, curveParts, CURVES } from './energy.js';
import { WAVES, TEXTURES, GUITAR_TYPES, KITS, KEYS, GROOVES, PROGS, meterSteps, fitSteps } from '../music.js';
import { airIdea, airGroove, rowsKey, composesOnAir, sessionSource, readyParts, soundOf, toneFor, varyFor } from './material.js';
import { presetOf, compose } from '../material/index.js';
import { rewriteSpoken, nextQuiet, newSpokenTrack, wherePartsOf } from './voice-track.js';
import { whereOfTrack } from '../song/spoken.js';
import { normalizeSong, VOICE_STYLES, SETTING_FIELDS } from '../song/format.js';
import { SPEAKERS, speakerId } from '../song/build.js';
import { treat, treatmentsFor, TREATMENTS } from './part-harmony.js';
export { TREATMENTS };

// commands of the console: group, whether they change the song's structure (applied on a double phrase)
export const COMMANDS = {
  'energy-up': { group: 'energy' }, 'energy-down': { group: 'energy' },
  // (add and remove of a coarse type: kept for the sessions recorded before radio-arrangement, no longer in the console)
  add: { group: 'arrangement' }, remove: { group: 'arrangement' }, 'more-complex': { group: 'arrangement' }, 'less-complex': { group: 'arrangement' },
  // one more or one fewer track of an instrument (radio-arrangement D1, D2), a lock per instrument (D12), a riser on the
  // next part change (D11)
  more: { group: 'arrangement' }, less: { group: 'arrangement' }, 'lock-part': { group: 'arrangement' }, 'unlock-part': { group: 'arrangement' }, riser: { group: 'arrangement' },
  // one of the listener's saved patterns on air (D9): a new track or in place of a playing one
  pattern: { group: 'arrangement' },
  // a whole sound for one track from the console's track card (console-track-card D2): the settings and the rack the
  // page rolled with the sound dice, from the next phrase
  sound: { group: 'sound' },
  // a movement device's main knob from the track card's Movement row (sound-modulation D16): { track, dev (moveKey),
  // value }, the device's set value from the next bar, like the mixer
  knob: { group: 'sound', bar: true },
  // how one part sits on the chords (D8): in thirds, an octave away, chord colour, another inversion, or Auto
  voicing: { group: 'arrangement' },
  // new notes for a part (radio-variation): a pattern step from the next phrase
  vary: { group: 'arrangement' },
  // another ready part (a preset or a saved pattern) for a part, never composed: a pattern step from the next phrase
  swap: { group: 'arrangement' },
  darker: { group: 'sound' }, brighter: { group: 'sound' }, dirtier: { group: 'sound' }, cleaner: { group: 'sound' }, 'more-space': { group: 'sound' }, instrument: { group: 'sound' },
  progression: { group: 'harmony', structural: true }, key: { group: 'harmony', structural: true },
  'talk-more': { group: 'voice' }, 'talk-less': { group: 'voice' },
  // the voice instrument of the song on air (voice-placement): its options from the next quiet part (applied on a
  // phrase, placed on the first quiet section from there; the clips before stay)
  voice: { group: 'voice' },
  // a line typed in the console (voice-full-controls D10): said on a bar (now) or on the next free part where the voice
  // track may speak (moment); the voice track's sound from the next phrase
  'say-live': { group: 'voice', bar: true }, 'voice-sound': { group: 'voice' },
  drop: { group: 'song', structural: true }, stay: { group: 'song', structural: true }, extend: { group: 'song', structural: true }, end: { group: 'song', structural: true },
  curve: { group: 'curve' }, 'curve-reset': { group: 'curve' },
  // mixer: on the next bar
  volume: { group: 'mixer', bar: true }, mute: { group: 'mixer', bar: true }, unmute: { group: 'mixer', bar: true }, lock: { group: 'mixer' }, unlock: { group: 'mixer' },
};
export const ARRANGE_TYPES = ['drums', 'bass', 'lead', 'pad', 'texture'];
// The instruments of the console (radio-arrangement D1): a + and a − each. kick is a drums track holding the bd row, beat
// a drums track holding the other rows; hook is the melody.
export const INSTRUMENTS = ['kick', 'beat', 'bass', 'arp', 'hook', 'guitar', 'pad', 'texture'];
// the parts a lock can hold: the instruments and the riser (D11, D12)
export const LOCK_PARTS = [...INSTRUMENTS, 'riser'];
// recommended tracks per instrument (D4): past it the console warns, it never blocks
export const RECOMMENDED = { kick: 1, beat: 2, bass: 2, arp: 3, hook: 3, guitar: 3, pad: 3, texture: 3 };
// the most tracks a song plays at once from the console (riser and voices not counted, D4); the director holds it at
// every bar (after-tests-oct28 D8), so it lives there
export { TRACK_CAP };
// the riser row (D11): lengths and sounds
export const RISER_BARS = ['auto', 2, 4, 8];
export const RISER_SOUNDS = ['noise'];
// the instrument of a track: kick and beat for drums (by id: kick, kick-2…), else its type; null for voices
export function instrumentOf(t) {
  if (!t) return null;
  if (t.type === 'drums') return /^kick(-\d+)?$/.test(t.id) ? 'kick' : 'beat';
  return ['bass', 'arp', 'hook', 'guitar', 'pad', 'texture', 'riser'].includes(t.type) ? t.type : null;
}
// the tracks a lock holds: the mixer's per-track locks and every track of a locked instrument (D12)
export const lockedIds = plan => [...new Set([...(plan.locked || []), ...(plan.tracks || []).filter(t => (plan.lockedParts || []).includes(instrumentOf(t))).map(t => t.id)])];
// the tracks the console counts (the riser marks a moment and is left out, D4)
const counted = t => t.type !== 'riser';
// whether the song's style can play an instrument: kick and beat need a groove with those rows; the riser always can
export function partHas(R, part) {
  if (part === 'riser') return true;
  if (part === 'kick' || part === 'beat') return !!(R.drums && (R.drums.grooves || []).some(g => Object.entries((GROOVES[g] || [])[1] || {}).some(([k, v]) => (part === 'kick' ? k === 'bd' : k !== 'bd') && String(v).includes('x'))));
  return !!R[part];
}
// the parts Vary and Swap can rewrite, lead first (the default); for vary the lead is the hook, else the guitar, and the arp is
// a part of its own (radio-variation D1)
export const VARY_TYPES = ['lead', 'bass', 'arp', 'pad', 'guitar'];
const LEAD = ['arp', 'hook', 'guitar'];
const ofType = (t, type) => (type === 'lead' ? LEAD.includes(t.type) : t.type === type);
// the tracks a vary of a part rewrites, among the tracks given (the playing ones)
// target (radio-arrangement D7): 'auto' or a track id narrows them to one, see targetTracks
export function varyTracks(tracks, type = 'lead') {
  if (type !== 'lead') return tracks.filter(t => t.type === type);
  const hooks = tracks.filter(t => t.type === 'hook');
  return hooks.length ? hooks : tracks.filter(t => t.type === 'guitar');
}
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const clone = o => JSON.parse(JSON.stringify(o));
const round2 = x => Math.round(x * 100) / 100;
const semis = k => (KEYS.find(x => x[0] === k) || [k, 0])[1];
// the key the Song harmony menu asks for (D8): a fifth up (7 semitones), a fifth down (5), the relative major (3), among
// the app's keys; null when that key is not one of them
export const KEY_MOVES = ['auto', 'up', 'down', 'relative'];
export function keyTo(cur, to) {
  const d = { up: 7, down: 5, relative: 3 }[to];
  if (d === undefined) return null;
  const k = KEYS.find(x => ((x[1] - semis(cur)) % 12 + 12) % 12 === d);
  return k ? k[0] : null;
}

// The bar where a command applies, given the bar now: the next phrase, the next double phrase for structural
// commands, the next bar for the mixer. Never past the song's last phrase. lead: the bars a typed line leaves at least
// before its bar (half a bar; the radio's Say now gives the bars of SAY_LEAD seconds, #82)
export function applyBar(kind, now, plan, lead = 0.5) {
  const ph = plan.phrase, dbl = 2 * ph, last = plan.bars - ph;
  // (a typed line said now: the first bar that starts at least half a bar after the sample is ready, so its step is not
  // already past when the command lands, after-tests-oct28 D4)
  if (kind === 'say-live') return Math.min(plan.bars - 1, Math.ceil(now + Math.max(0.5, lead)));
  if (COMMANDS[kind] && COMMANDS[kind].bar) return Math.min(plan.bars - 1, Math.floor(now) + 1);
  const step = COMMANDS[kind] && COMMANDS[kind].structural ? dbl : ph;
  return Math.min(last, (Math.floor(now / step) + 1) * step);
}

// the song with its tracks as they are at a bar (all candidate tracks, muted when not playing)
function stateOf(song, plan, bar) {
  const base = { tracks: [...plan.tracks.map(t => ({ ...t, mute: true, clips: [{ start: 0, bars: plan.bars, pattern: 'A' }] })), ...song.tracks.filter(t => t.type === 'voice' || t.type === 'spoken')], build: song.build };
  return stateAt(base, bar).song;
}

// the most tracks the song plays at once from a bar to its end (after-tests-oct28 D8): a track brought in plays on, so
// "+" is off when 12 already play at any later bar, not only at the command's
// (kept per song, plan and bar: the console asks it for every "+" button and saved pattern at each rebuild, #82)
const mostMemo = new WeakMap();
function mostFrom(song, plan, at) {
  if (!song || !plan) return mostFromNow(song, plan, at);
  let bySong = mostMemo.get(song);
  if (!bySong) { bySong = new WeakMap(); mostMemo.set(song, bySong); }
  let byPlan = bySong.get(plan);
  if (!byPlan) { byPlan = new Map(); bySong.set(plan, byPlan); }
  if (!byPlan.has(at)) byPlan.set(at, mostFromNow(song, plan, at));
  return byPlan.get(at);
}
function mostFromNow(song, plan, at) {
  const bars = [...new Set([at, ...((song && song.build) || []).map(s => s.at).filter(b => b > at && b < plan.bars)])];
  // (on the steered song itself: its tracks include the ones the listener added, which the plan's base does not hold)
  return Math.max(0, ...bars.map(b => Math.max(playing(stateOf(song, plan, b)).filter(counted).length, playing(stateAt(song, b).song).filter(counted).length)));
}
// why a command cannot apply now, or null when it can (for the console: disabled buttons say why)
//   late, no-type, all-playing, locked, last-track, no-target, no-drop, not-playing (vary, swap: no track of the part
//   plays), no-ready (swap: no other ready part fits)
// tail: bars at the end of the song where the transition to the next song already plays (extend cannot go there)
// opts: the song's options (swap reads the user's saved patterns from them)
export function whyNot(cmd, song, plan, now, tail = 0, opts = {}) {
  const at = applyBar(cmd.kind, now, plan);
  if (at <= now || at >= plan.bars) return 'late';
  if (cmd.kind === 'extend' && at >= plan.bars - tail) return 'transition';
  const st = stateOf(song, plan, at), on = playing(st), locked = lockedIds(plan);
  // one more track of an instrument: the style has it or the song holds one, below the cap (a lock never blocks the
  // listener, D12; past the recommended count it warns, moreWarning)
  if (cmd.kind === 'more') {
    if (!st.tracks.some(t => instrumentOf(t) === cmd.part) && !partHas(plan.R, cmd.part)) return 'no-type';
    return mostFrom(song, plan, at) >= TRACK_CAP ? 'cap' : null;
  }
  if (cmd.kind === 'less') {
    if (!on.some(t => instrumentOf(t) === cmd.part)) return 'not-playing';
    return on.filter(counted).length <= 1 ? 'last-track' : null;
  }
  if (cmd.kind === 'riser') return riserTarget(plan, at, cmd) ? null : 'late';
  if (cmd.kind === 'sound') return song.tracks.some(t => t.id === cmd.track) ? null : 'not-playing';
  if (cmd.kind === 'knob') { const t = stateAt(song, at).song.tracks.find(x => x.id === cmd.track); return t && !t.mute && (t.rack || []).some(d => isMove(d) && d.on !== false && moveKey(d) === cmd.dev) ? null : 'not-playing'; }
  if (cmd.kind === 'pattern') {
    if (!cmd.item || !fitsAir(cmd.item, plan, song)) return 'no-fit';
    if (cmd.mode === 'replace') return on.some(t => t.id === cmd.target && t.type === cmd.item.type) ? null : 'not-playing';
    return mostFrom(song, plan, at) >= TRACK_CAP ? 'cap' : null;
  }
  if (cmd.kind === 'add') {
    const all = st.tracks.filter(t => ofType(t, cmd.type));
    // a type the song has no track for: a new one from the song's style (#41), unless the style has none
    if (!all.length) return styleHas(plan, cmd.type) ? null : 'no-type';
    const free = all.filter(t => t.mute);
    if (!free.length) return 'all-playing';
    return free.some(t => !locked.includes(t.id)) ? null : 'locked';
  }
  if (cmd.kind === 'voicing') {
    let mine = varyTracks(on, cmd.type || 'lead');
    if (cmd.target && cmd.target !== 'auto') mine = mine.filter(t => t.id === cmd.target);
    if (!mine.length) return 'not-playing';
    const chords = (sectionAt(plan, at) || {}).chords || plan.mainChords;
    const ok = mine.some(t => { const av = treatmentsFor(t.type, currentIdea(t), { chords }); return cmd.treatment && cmd.treatment !== 'auto' ? av.includes(cmd.treatment) : av.length > 0; });
    return ok ? null : 'no-target';
  }
  if (cmd.kind === 'vary' || cmd.kind === 'swap') {
    let mine = varyTracks(on, cmd.type || 'lead');
    // a named target that does not play at the boundary
    if (cmd.target && cmd.target !== 'auto') mine = mine.filter(t => t.id === cmd.target);
    if (!mine.length) return 'not-playing';
    // (a lock keeps the director out, never the listener: radio-arrangement D12)
    if (cmd.kind === 'swap' && !mine.some(t => readyParts(t, plan.R, opts || {}, plan.parts).length)) return 'no-ready';
    return null;
  }
  if (cmd.kind === 'remove') {
    const mine = on.filter(t => ofType(t, cmd.type));
    if (!mine.length) return 'no-type';
    if (on.length <= 1) return 'last-track';
    return mine.some(t => !locked.includes(t.id)) ? null : 'locked';
  }
  if (['darker', 'brighter', 'dirtier', 'cleaner', 'more-space'].includes(cmd.kind)) {
    const ok = candidateMoves(st, { usual: plan.usualHigh, weights: plan.R.energy, hardMax: plan.hardMax }, new Set(), stream('probe')).some(m => m.kind === cmd.kind);
    return ok ? null : 'no-target';
  }
  // the voice instrument: a quiet part must come after the bar (and a track to stop, for "never")
  if (cmd.kind === 'say-live') return cmd.mode === 'moment' && sayBar(song, at) === null ? 'no-part' : null;
  if (cmd.kind === 'voice-sound' || (cmd.kind === 'voice' && !cmd.voice)) return song.tracks.some(t => t.type === 'spoken') ? null : 'no-voice';
  if (cmd.kind === 'voice') {
    if (nextQuiet(song, at) === null) return 'no-quiet';
    if (cmd.voice && cmd.voice.presence === 'never' && !song.tracks.some(t => t.type === 'spoken')) return 'no-voice';
    return null;
  }
  if (cmd.kind === 'key' && cmd.to && cmd.to !== 'auto') return keyTo((sectionAt(plan, at) || {}).key || plan.key, cmd.to) ? null : 'no-key';
  if (cmd.kind === 'progression' && cmd.chords && cmd.chords !== 'auto') return (sectionAt(plan, at) || {}).chords === cmd.chords ? 'same-chords' : null;
  if (cmd.kind === 'drop') return plan.plan.slice(Math.ceil(at / (2 * plan.phrase))).some(d => d.role === 'drop') ? null : 'no-drop';
  return null;
}
export const canApply = (cmd, song, plan, now) => !whyNot(cmd, song, plan, now);

// The tracks of an instrument playing at the bar where a command given now applies, and whether one more goes past the
// recommended count (D4): { part, count (after the press), rec } or null
export function partCount(song, plan, now, part) {
  const at = Math.min(plan.bars - 1, applyBar('more', now, plan));
  return playing(stateOf(song, plan, at)).filter(t => instrumentOf(t) === part).length;
}
export function moreWarning(part, song, plan, now) {
  const n = partCount(song, plan, now, part) + 1;
  return n > RECOMMENDED[part] ? { part, count: n, rec: RECOMMENDED[part] } : null;
}

// The riser of a command given at bar `at` (D11): it ends on the next part change (a double phrase where the role
// changes; when none is left, the next double phrase), at least 2 bars ahead; up: the bars before the change, down: the
// bars after it. bars: auto (the style's riser length, else 8), 2, 4 or 8, never more than the bars there are, and a
// length the change bar divides, so the sweep starts on its first bar. → { change, start, end, bars, dir, sound } or null
export function riserTarget(plan, at, cmd = {}) {
  const dbl = 2 * plan.phrase, dir = cmd.dir === 'down' ? 'down' : 'up', roles = plan.plan.map(d => d.role);
  const ok = d => d > 0 && d < roles.length && d * dbl - at >= 2;
  let d = roles.findIndex((r, i) => ok(i) && r !== roles[i - 1]);
  if (d < 0) d = roles.findIndex((r, i) => ok(i));
  if (d < 0) return null;
  const change = d * dbl, room = dir === 'up' ? change - at : plan.bars - change;
  const own = Number(((plan.R && plan.R.riser && plan.R.riser.settings) || {}).bars) || 8;
  const want = Number.isFinite(Number(cmd.bars)) && Number(cmd.bars) > 0 ? Number(cmd.bars) : own;
  const bars = [want, 8, 4, 2].find(b => b <= want && b <= room && change % b === 0);
  if (!bars) return null;
  return { change, start: dir === 'up' ? change - bars : change, end: dir === 'up' ? change : change + bars, bars, dir, sound: RISER_SOUNDS.includes(cmd.sound) ? cmd.sound : 'noise' };
}

// A riser pressed inside the growth of a grown radio song (#82): the written form's next part change comes after the
// growth there (a growth of 280 bars over 272 written ones put a riser pressed on bar 30 on bar 256), so it goes on the
// grown song itself, as a typed line does. It ends (up) or starts (down) on the first phrase start or growth step within
// two phrases of the press bar `from` (grown bars) where its length fits, its first bar at least a bar and a half after
// the press (time to prepare its window); the wanted length first, else a shorter one. → { start, end, bars, dir } or null (none fits: the director's way)
export function riserAirTarget(song, plan, from, cmd = {}) {
  const total = (song.sections || []).reduce((a, x) => a + x.bars, 0), dir = cmd.dir === 'down' ? 'down' : 'up';
  const own = Number(((plan.R && plan.R.riser && plan.R.riser.settings) || {}).bars) || 8;
  const want = Number.isFinite(Number(cmd.bars)) && Number(cmd.bars) > 0 ? Number(cmd.bars) : own;
  const limit = from + 2 * plan.phrase, steps = buildSteps(song).map(x => x.at);
  for (let b = Math.ceil(from / plan.phrase) * plan.phrase; b <= limit; b += plan.phrase) steps.push(b);
  const cands = [...new Set(steps)].filter(b => b > from && b <= limit && b < total).sort((x, y) => x - y);
  const fits = (c, n) => c % n === 0 && (dir === 'up' ? c - n >= from + 1.5 : c >= from + 1.5 && c + n <= total);
  for (const lens of [[want], [8, 4, 2].filter(n => n < want)]) {
    for (const c of cands) { const n = lens.find(x => fits(c, x)); if (n) return { start: dir === 'up' ? c - n : c, end: dir === 'up' ? c : c + n, bars: n, dir }; }
  }
  return null;
}
// the risers placed by riserAirTarget on a grown song, as placeRisers does on a directed one: the riser track (the
// song's own, the plan's, else the listener's) comes in with the length and direction on the first bar and goes on the
// last, taking back its own values
export function riserAir(song, plan, list, rng) {
  let tracks = song.tracks.slice(), build = (song.build || []).slice();
  const total = (song.sections || []).reduce((a, x) => a + x.bars, 0);
  for (const r of list) {
    let tr = tracks.find(x => x.type === 'riser');
    if (!tr) {
      const src = (plan.tracks || []).find(x => x.type === 'riser') || trackForPart(plan.R, 'riser', plan.meter, 0.5, rng);
      tr = { ...JSON.parse(JSON.stringify(src)), clips: [{ start: 0, bars: total, pattern: Object.keys(src.patterns || { A: {} })[0] || 'A' }] };
      const v = tracks.findIndex(x => x.type === 'voice' || x.type === 'spoken');
      if (v < 0) tracks.push(tr); else tracks.splice(v, 0, tr);
    }
    const base = tr.settings || {}, back = { bars: base.bars ?? '8', dir: base.dir ?? 'up' };
    build.push({ at: r.start, set: { track: tr.id, bars: String(r.bars), dir: r.dir }, by: 'listener' }, { at: r.start, add: tr.id, by: 'listener' });
    if (r.end < total) build.push({ at: r.end, remove: tr.id, by: 'listener' }, { at: r.end, set: { track: tr.id, ...back }, by: 'listener' });
  }
  return { ...song, tracks, build: build.map((x, i) => [x, i]).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(([x]) => x) };
}

const KIND_OF = { drums: ['drums'], bass: ['bass'], lead: ['hook', 'arp', 'guitar'], pad: ['pad'], texture: ['texture'] };
const styleHas = (plan, type) => (KIND_OF[type] || []).some(k => plan.R[k]);

// the sections of a plan, with the harmony changes made from a bar on
function sectionsWith(plan) {
  const h = { dbl: 2 * plan.phrase, bpm: plan.bpm, key: plan.key, meter: plan.meter, swing: plan.swing, mainChords: plan.mainChords, liftChords: plan.liftChords };
  let sections = sectionsOf(plan.plan, h);
  for (const o of plan.harmony || []) {
    const out = [];
    let at = 0;
    for (const s of sections) {
      const end = at + s.bars;
      if (end <= o.from) out.push(s);
      else if (at >= o.from) out.push({ ...s, ...(o.key ? { key: o.key } : {}), ...(o.chords ? { chords: o.chords } : {}) });
      else { out.push({ ...s, bars: o.from - at }); out.push({ ...s, name: `${s.name} ·`, bars: end - o.from, ...(o.key ? { key: o.key } : {}), ...(o.chords ? { chords: o.chords } : {}) }); }
      at = end;
    }
    sections = out;
  }
  return sections;
}

// another sound for a track, from its style when it can
function otherSound(t, R, rng) {
  const s = t.settings || {}, r = R[t.type] || {};
  const pickOther = (list, cur) => { const rest = list.filter(x => x !== cur); return rest.length ? rng.pick(rest) : null; };
  if (t.type === 'drums') { const k = pickOther(r.kits && r.kits.length > 1 ? r.kits : KITS, s.kit); return k && { kit: k }; }
  if (t.type === 'guitar') { const g = pickOther(Object.keys(GUITAR_TYPES), s.type); return g && { type: g }; }
  if (t.type === 'texture') { const x = pickOther(r.samples && r.samples.length > 1 ? r.samples : TEXTURES, s.sample); return x && { sample: x }; }
  if (s.wave !== undefined) { const w = pickOther(r.waves && r.waves.length > 1 ? r.waves : WAVES.map(x => x[0]), s.wave); return w && { wave: w }; }
  return null;
}

// ---------- composed material (radio-variation) ----------

const ADD_PHRASE = { drums: 'add-drums', bass: 'add-bass', arp: 'add-lead', hook: 'add-lead', pad: 'add-pad', guitar: 'add-guitar', texture: 'add-texture' };
// the section that plays at a bar
const sectionAt = (P, bar) => sectionsWith(P).reduce((acc, s) => (acc.at <= bar ? { at: acc.at + s.bars, s } : acc), { at: 0, s: null }).s || {};
// the session complexity as the listener moved it (More or Less complex), 0 to 1
const complexityOf = (P, O) => (Number.isFinite(P.complexity) ? P.complexity : O.complexity ?? OPTION_DEFAULTS.complexity);
// The generator's inputs at the part (double phrase) where the material starts (D3): key and chords of the section,
// the energy target (register), the density target or, when automatic, the tracks playing (notes per bar, as a share
// of the most the song can play), the session complexity (range and rhythmic variety).
export function airInputs(P, O, st, at) {
  const d = P.plan[Math.min(P.plan.length - 1, Math.floor(at / (2 * P.phrase)))] || {}, sec = sectionAt(P, at), max = Math.max(1, densityMax(P));
  const set = d.curves && Number.isFinite(d.curves.density) ? d.curves.density : null;
  const count = set ?? playing(st).filter(t => t.type !== 'riser').length;
  return { key: sec.key || P.key, chords: sec.chords || P.mainChords, meter: P.meter, energy: d.target ?? 0.5, density: round2(clamp(count / max, 0, 1)), complexity: complexityOf(P, O), source: sessionSource(O) };
}
// every idea of a track's patterns (presets read through their idea)
const ideasOf = t => Object.values(t.patterns || {}).map(p => p.idea || (p.preset ? presetOf(t.type, p.preset) : null));
// New tracks compose (D4): the tracks given that have not played before the bar and still hold presets get composed
// patterns A and B, seeded by the command. Changes P.tracks in place.
function composeNew(P, O, song, st, at, ids, seed) {
  if (!composesOnAir(O)) return;
  const heard = new Set((song.build || []).filter(s => s.at < at).flatMap(s => (s.add === undefined ? [] : [].concat(s.add))));
  const M = airInputs(P, O, st, at);
  for (const t of P.tracks) {
    if (!ids.includes(t.id) || heard.has(t.id) || Object.values(t.patterns || {}).some(p => p.idea)) continue;
    const A = airIdea(t, P.R, { ...M, seed: `${seed}:${t.id}` });
    if (!A) continue;
    const B = airIdea(t, P.R, { ...M, seed: `${seed}:${t.id}:B`, avoid: [A] });
    t.patterns = { A: { idea: A }, ...(B ? { B: { idea: B } } : {}) };
  }
}
// Vary (D1, D2): a new idea for each playing, unlocked track of the part, added to its patterns as V<k>, and a pattern
// step at the boundary marked as the listener's. The rest of the song stays as it was; later pattern steps of the
// varied tracks go, so the new part stays until another command changes it. Vary always composes, whatever the
// session's material source; a pad keeps the song's chords.
// Swap: the same, with another ready part (readyParts: a preset or a saved pattern that fits) as S<k>, never composed,
// drawn from the stream "<track>" of the seed swap:<song>:<index>.
// A saved pattern in place of a playing track (radio-arrangement D9): the same, with a copy of the pattern as P<k> on the
// target track, which keeps its sound; a melody in its own chromatic mode takes that mode with it.
function vary(song, P, O, cmd, st, seed) {
  const swap = cmd.kind === 'swap', saved = cmd.kind === 'pattern', voiced = cmd.kind === 'voicing', prefix = saved ? 'P' : voiced ? 'H' : swap ? 'S' : 'V';
  const chords = voiced ? (sectionAt(P, cmd.at) || {}).chords || P.mainChords : null;
  if (saved && (!cmd.item || !fitsAir(cmd.item, P, song))) return { song, plan: P, opts: O };
  const on = saved ? playing(st).filter(t => t.id === cmd.target && t.type === cmd.item.type) : targetTracks(song, varyTracks(playing(st), cmd.type || 'lead'), voiced && !cmd.target ? { ...cmd, target: 'auto' } : cmd, seed);
  const M = swap ? null : { ...airInputs(P, O, st, cmd.at), source: 'composed', keepChords: true };
  let build = (song.build || []).slice();
  const tracks = song.tracks.map(t => ({ ...t }));
  on.forEach(t => {
    const own = P.tracks.find(x => x.id === t.id), mine = tracks.find(x => x.id === t.id);
    if (!own || !mine) return;
    let pattern;
    if (voiced) {
      // Part harmony: the treatment asked, or with Auto one the track can take other than its last one
      const cur = (t.patterns || {})[(t.clips[0] || {}).pattern] || {}, idea = currentIdea(t), av = treatmentsFor(t.type, idea, { chords });
      const last = ((P.voiced || []).filter(v => v.track === t.id).pop() || {}).treatment;
      const pick = cmd.treatment && cmd.treatment !== 'auto' ? (av.includes(cmd.treatment) ? cmd.treatment : null) : (av.filter(x => x !== last).length ? stream(seed, `${t.id}:treatment`).pick(av.filter(x => x !== last)) : null);
      if (!pick) return;
      pattern = { ...(cur.speed ? { speed: cur.speed } : {}), idea: treat(t.type, idea, pick, { chords }) };
      P.voiced = [...(P.voiced || []), { at: cmd.at, track: t.id, treatment: pick }];
    } else if (saved) pattern = clone(cmd.item.pattern);
    else if (swap) {
      const pool = readyParts(own, P.R, O, P.parts);
      if (!pool.length) return;
      pattern = JSON.parse(JSON.stringify(stream(seed, t.id).pick(pool)));
    } else {
      const idea = airIdea(own, P.R, { ...M, seed: `${seed}:${t.id}`, avoid: ideasOf(own) });
      if (!idea) return;
      pattern = { idea };
    }
    const name = `${prefix}${Object.keys(own.patterns).filter(k => new RegExp(`^${prefix}\\d+$`).test(k)).length + 1}`;
    own.patterns = { ...own.patterns, [name]: pattern };
    mine.patterns = { ...mine.patterns, [name]: JSON.parse(JSON.stringify(pattern)) };
    const step = { at: cmd.at, pattern: { track: t.id, to: name }, by: 'listener' };
    if (saved && t.type === 'hook' && cmd.item.context && cmd.item.context.mode === 'chromatic' && (own.settings || {}).mode !== 'chromatic') { const m = { at: cmd.at, set: { track: t.id, mode: 'chromatic' }, by: 'listener' }; build.push(m); P.varied = [...(P.varied || []), m]; }
    // a comment on a dropped step moves to the new one
    const gone = build.filter(s => s.at >= cmd.at && s.pattern && s.pattern.track === t.id), said = gone.find(s => s.at === cmd.at && s.say);
    if (said) { step.say = said.say; if (said.voice) step.voice = said.voice; }
    build = [...build.filter(s => !gone.includes(s)), step];
    P.varied = [...(P.varied || []), step];
  });
  build = build.map((s, i) => [s, i]).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(([s]) => s);
  return { song: { ...song, tracks, build }, plan: P, opts: O };
}

// ---------- a track's sound from the console's track card (console-track-card D2) ----------

// the settings a rolled sound may hold (the sound dice's keys and a texture's sample)
export const SOUND_KEYS = ['wave', 'type', 'kit', 'sample', 'tone', 'cutoff', 'reso', 'drive', 'delay', 'room', 'vary'];
// keys a new sound without them clears (set to null, read as absent by the writer)
const CLEARED = ['tone', 'vary'];
// The steps of a rolled sound on a track from the command's bar, by the listener: one set step with the values that
// differ from the track's state there, a rack step per new or changed device, an unrack per device kind it loses. Kept
// in plan.varied, so a later command's rewrite keeps them (as after Vary); the director does not run.
function soundOnAir(song, P, O, cmd) {
  const tr = song.tracks.find(t => t.id === cmd.track);
  if (!tr || !cmd.set || typeof cmd.set !== 'object') return { song, plan: P, opts: O };
  const now = stateAt(song, cmd.at).song.tracks.find(t => t.id === cmd.track) || tr;
  const allowed = SETTING_FIELDS[tr.type] || [], cur = now.settings || {}, set = {};
  for (const k of SOUND_KEYS) {
    if (!allowed.includes(k)) continue;
    if (k in cmd.set && cmd.set[k] !== null && cmd.set[k] !== undefined) { if (JSON.stringify(cmd.set[k]) !== JSON.stringify(cur[k])) set[k] = clone(cmd.set[k]); }
    else if (CLEARED.includes(k) && cur[k] !== undefined && cur[k] !== null) set[k] = null;
  }
  const steps = [];
  if (Object.keys(set).length) steps.push({ at: cmd.at, set: { track: tr.id, ...set }, by: 'listener' });
  if (Array.isArray(cmd.rack)) {
    const old = Array.isArray(now.rack) ? now.rack : [], kept = cmd.rack.filter(d => d && d.device);
    for (const d of old) if (d && d.device && !kept.some(x => sameDevice(x, d))) steps.push({ at: cmd.at, unrack: { track: tr.id, ...deviceRef(d) }, by: 'listener' });
    for (const d of cmd.rack) if (d && d.device && JSON.stringify(old.find(x => sameDevice(x, d))) !== JSON.stringify(d)) steps.push({ at: cmd.at, rack: { track: tr.id, ...clone(d) }, by: 'listener' });
  }
  if (!steps.length) return { song, plan: P, opts: O };
  P.varied = [...(P.varied || []), ...steps];
  const build = [...(song.build || []), ...steps].map((x, i) => [x, i]).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(([x]) => x);
  return { song: { ...song, build }, plan: P, opts: O };
}

// A knob of the track card's Movement row (sound-modulation D16): the device's set value from the command's bar, one
// rack step by the listener (the device whole, as a sound command writes it); nothing when the track holds no such
// device there or the value is already set
function knobOnAir(song, P, O, cmd) {
  const now = stateAt(song, cmd.at).song.tracks.find(t => t.id === cmd.track);
  if (!now || !Array.isArray(now.rack)) return { song, plan: P, opts: O };
  const rack = setKnob(now.rack, cmd.dev, cmd.value);
  if (rack === now.rack) return { song, plan: P, opts: O };
  const d = rack.find(x => isMove(x) && moveKey(x) === cmd.dev), step = { at: cmd.at, rack: { track: now.id, ...clone(d) }, by: 'listener' };
  P.varied = [...(P.varied || []), step];
  const build = [...(song.build || []), step].map((x, i) => [x, i]).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(([x]) => x);
  return { song: { ...song, build }, plan: P, opts: O };
}

// ---------- per-instrument arrangement (radio-arrangement) ----------

// a saved pattern on air (D9): the instrument it plays (a groove with the bd row only is a kick, else a beat)
export function patternPart(item) {
  if (!item) return null;
  if (item.type !== 'drums') return item.type;
  const rows = item.pattern && (item.pattern.rows || (item.pattern.idea && item.pattern.idea.beat)) || {};
  return Object.keys(rows).filter(k => k !== 'grid').every(k => k === 'bd') ? 'kick' : 'beat';
}
const AIR_TYPES = ['hook', 'bass', 'arp', 'pad', 'drums', 'guitar'];
// A saved pattern fits the song on air (D9): its type is one of the parts with patterns, the song's style plays that
// instrument or the song holds a track of its type, and its meter has the song's steps per bar. No style tag needed:
// the listener picks it by hand. song: optional (the tracks it holds).
export function fitsAir(item, plan, song = null) {
  if (!item || !item.pattern || !AIR_TYPES.includes(item.type)) return false;
  if (meterSteps((item.context && item.context.meter) || '4/4') !== meterSteps(plan.meter)) return false;
  const held = [...(plan.tracks || []), ...((song && song.tracks) || [])].some(t => t.type === item.type);
  return held || partHas(plan.R, patternPart(item));
}
// why a saved pattern does not fit (the console counts them): 'meter' or 'type'
export const unfitReason = (item, plan, song = null) => (meterSteps((item.context && item.context.meter) || '4/4') !== meterSteps(plan.meter) ? 'meter' : 'type');
// the sound a saved pattern plays as a new track (D9): its own when the app knows it, else null (a sound of the style)
function knownSound(type, sound, R) {
  if (!sound || typeof sound !== 'string') return null;
  const r = R[type] || {};
  if (type === 'drums') return KITS.includes(sound) || (r.kits || []).includes(sound) ? sound : null;
  if (type === 'guitar') return GUITAR_TYPES[sound] ? sound : null;
  return WAVES.some(w => w[0] === sound) || (r.waves || []).includes(sound) || /^gm_/.test(sound) ? sound : null;
}

const listOf = v => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
// the steps of a drums pattern as rows of x and dots on n steps (rows or a beat idea), for comparing grooves
function rowsOf(p, n) {
  if (!p) return {};
  if (p.rows) return Object.fromEntries(Object.entries(p.rows).map(([k, v]) => [k, fitSteps(v, n)]));
  const beat = p.idea && p.idea.beat;
  if (!beat) return {};
  const grid = beat.grid || n;
  return Object.fromEntries(Object.entries(beat).filter(([k]) => k !== 'grid').map(([k, v]) => { const on = new Set(String(v).split(',').map(Number)); return [k, fitSteps(Array.from({ length: grid }, (_, i) => (on.has(i) ? 'x' : '.')).join(''), n)]; }));
}
// an idea an octave up (semitones on notes; 7 degrees on scale degrees), through a numeric add, else a numeric sub
function shiftIdea(idea, semis) {
  if (!idea || !semis) return idea;
  const n = idea.degrees !== undefined || (idea.from !== undefined && idea.scale) ? Math.round(semis / 12) * 7 : semis;
  if (idea.add === undefined || typeof idea.add === 'number') return { ...idea, add: (idea.add || 0) + n };
  if (idea.sub === undefined || typeof idea.sub === 'number') return { ...idea, sub: (idea.sub || 0) - n };
  return idea;
}
// A new track of an instrument (D2, D3): the style's track for it, with an instance id and name when the song holds the
// instrument already, and then a sound, a pattern, a register and a level that differ from the tracks of the
// instrument in the song. Seeded by the command (seed), so a replay gives the same track.
function newTrack(P, O, part, st, at, seed) {
  const r = stream(seed, 'track'), R = P.R;
  const same = P.tracks.filter(t => instrumentOf(t) === part), ids = new Set(P.tracks.map(t => t.id));
  // (a song holding an instrument its style does not give, a mix of styles: a copy of its own track)
  const tpl = trackForPart(R, part, P.meter, complexityOf(P, O), r) || (same.length ? JSON.parse(JSON.stringify({ ...same[0], id: same[0].id.replace(/-\d+$/, ''), name: String(same[0].name || same[0].id).replace(/ \d+$/, '') })) : null);
  if (!tpl) return null;
  let id = tpl.id, k = 1;
  while (ids.has(id)) id = `${tpl.id}-${++k}`;
  const t = { ...tpl, id, name: k > 1 ? `${tpl.name} ${k}` : tpl.name, settings: { ...tpl.settings }, ...(tpl.rack ? { rack: tpl.rack.slice() } : {}) };
  const n = meterSteps(P.meter), compose_ = composesOnAir(O) && part !== 'texture';
  // the pattern: drums from a groove of the style the instrument does not play yet, composed parts that differ from the
  // instrument's ideas, else a preset it does not hold
  if (t.type === 'drums') {
    const patternsOf = x => Object.values(x.patterns || {});
    const held = new Set(same.flatMap(patternsOf).map(p => rowsKey(rowsOf(p, n))));
    const others = new Set(same.flatMap(patternsOf).flatMap(p => Object.keys(rowsOf(p, n))));
    // composed first when the session composes on air and the style declares drum material (kick-variety D4): the
    // kick rows the instrument holds are left out of the four-floor draw
    const pick = [], seen = new Set(), push = rows => { const key = rowsKey(rows); if (Object.keys(rows).length && !seen.has(key)) { seen.add(key); pick.push(rows); } };
    if (composesOnAir(O) && R.drums && R.drums.material) {
      const avoid = [...new Set(same.flatMap(patternsOf).map(p => rowsOf(p, n).bd).filter(Boolean))];
      for (const rows of airGroove(R, part, airInputs(P, O, st, at), { avoid, others: same.length ? [...others] : [], seed })) push(rows);
    }
    // then the style's built-in grooves
    for (const g of r.shuffle((R.drums.grooves || []).slice())) {
      let rows = Object.fromEntries(Object.entries((GROOVES[g] || [])[1] || {}).filter(([k, v]) => String(v).includes('x') && (part === 'kick' ? k === 'bd' : k !== 'bd')).map(([k, v]) => [k, fitSteps(v, n)]));
      // a second beat keeps the rows the other beats do not play, when it can (hats against percussion)
      if (part === 'beat' && same.length) { const own = Object.fromEntries(Object.entries(rows).filter(([k]) => !others.has(k))); if (Object.keys(own).length) rows = own; }
      push(rows);
    }
    // (another rhythm than every pattern of the instrument; else than the ones playing on the boundary; else the one
    // the fewest tracks of the instrument play, first in the list on a tie)
    // (a track added by an earlier "+" on this boundary is not in the state yet: it enters with its A)
    const now = new Set(same.map(x => { const y = st.tracks.find(z => z.id === x.id); return rowsKey(rowsOf((x.patterns || {})[y ? (y.clips[0] || {}).pattern || 'A' : 'A'], n)); }));
    const fresh = pick.filter(x => !held.has(rowsKey(x))), notNow = pick.filter(x => !now.has(rowsKey(x)));
    const plays = x => same.filter(y => patternsOf(y).some(p => rowsKey(rowsOf(p, n)) === rowsKey(x))).length;
    const list = fresh.length ? fresh : notNow.length ? notNow : pick.map((x, i) => [x, plays(x), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([x]) => x);
    if (list.length) t.patterns = { A: { rows: list[0] }, ...(list[1] ? { B: { rows: list[1] } } : {}) };
  } else if (compose_ && KIND_OF_TYPE_MELODIC.includes(t.type)) {
    const M = airInputs(P, O, st, at), avoid = same.flatMap(ideasOf);
    const A = airIdea(t, R, { ...M, seed: `${seed}:A`, avoid });
    const B = A && airIdea(t, R, { ...M, seed: `${seed}:B`, avoid: [...avoid, A] });
    if (A) t.patterns = { A: { idea: A }, ...(B ? { B: { idea: B } } : {}) };
  } else if (same.length) {
    const rr = R[t.type] || {}, list = t.type === 'guitar' ? rr.patterns : t.type === 'texture' ? rr.rhythms : rr.presets;
    const key = t.type === 'texture' ? 'rhythm' : 'preset', held = new Set(same.flatMap(x => Object.values(x.patterns || {})).map(p => p[key]));
    const rest = (list || []).filter(x => !held.has(x));
    if (rest.length) { const a = (t.patterns.A || {}).speed; t.patterns = { A: { [key]: r.pick(rest), ...(a ? { speed: a } : {}) } }; }
  }
  // composed tones and variation (random-sound-params D3, D6) at session sound 1 or more, on the finished track: a new
  // kit gets its own tone and the track its own variation, seeded by the command
  const withSound = () => {
    if (soundOf(O) < 1 || !t.settings) return t;
    const e = airInputs(P, O, st, at).energy, set = { ...t.settings };
    if (t.type === 'drums') set.tone = toneFor({ ...t, settings: set }, R, `${seed}:tone:0`, e);
    const v = varyFor({ ...t, settings: set }, R, `${seed}:vary`, e);
    if (v) set.vary = v; else delete set.vary;
    t.settings = set;
    return t;
  };
  if (!same.length) return withSound();
  // the sound: one of the style's the instrument does not use, a composed one when the style names sound kinds
  const rr = R[t.type] || {}, s = t.settings;
  const other = (list, key) => { const used = new Set(same.map(x => (x.settings || {})[key])), rest = (list || []).filter(x => !used.has(x)); return rest.length ? r.pick(rest) : (list && list.length ? r.pick(list) : s[key]); };
  if (t.type === 'drums') s.kit = other(rr.kits && rr.kits.length ? rr.kits : KITS, 'kit');
  else if (t.type === 'guitar') s.type = other(rr.types && rr.types.length ? rr.types : Object.keys(GUITAR_TYPES), 'type');
  else if (t.type === 'texture') s.sample = other(rr.samples && rr.samples.length ? rr.samples : TEXTURES, 'sample');
  else if (s.wave !== undefined) {
    const kinds = rr.material && rr.material.sounds && rr.material.sounds.length;
    const used = new Set(same.map(x => (x.settings || {}).wave));
    let done = false;
    for (let j = 0; kinds && j < 4 && !done; j++) {
      const c = compose('sound', { seed: `${seed}:sound:${j}`, style: rr.material, type: t.type, energy: 0.5, octave: s.octave });
      if (c && c.settings && !used.has(c.settings.wave)) { Object.assign(s, c.settings); if (c.rack && c.rack.length) t.rack = c.rack.slice(); done = true; }
    }
    if (!done) s.wave = other(rr.waves && rr.waves.length ? rr.waves : WAVES.map(x => x[0]), 'wave');
  }
  // the register: an octave above the highest of the instrument (melodic parts; a second bass plays as a mid bass)
  if (t.type === 'hook') s.octave = String(Math.min(6, Math.max(...same.map(x => Number((x.settings || {}).octave) || 4)) + 1));
  else if (t.type === 'guitar') { const top = Math.max(...same.map(x => Number((x.settings || {}).octave) || 0)); s.octave = String(top + 12 <= 12 ? top + 12 : top - 12); }
  else if (['arp', 'bass', 'pad'].includes(t.type)) t.patterns = Object.fromEntries(Object.entries(t.patterns).map(([key, p]) => [key, p.idea ? { ...p, idea: shiftIdea(p.idea, 12) } : p]));
  // the level: under the instrument's loudest track (x 0.75 for a second one, x 0.6 for a third or a second bass) (the headroom rule scales the whole song)
  const gains = same.map(x => (x.settings || {}).gain).filter(Number.isFinite);
  if (Number.isFinite(s.gain)) s.gain = round2((gains.length ? Math.max(...gains) : s.gain) * (same.length === 1 && part !== 'bass' ? 0.75 : 0.6));
  return withSound();
}
const KIND_OF_TYPE_MELODIC = ['bass', 'arp', 'hook', 'pad', 'guitar'];
// The track "−" takes away (D2): among the playing tracks of the instrument, the listener's last one, else the one
// whose add step is latest, else the last in the song's order
function lastAdded(P, song, on, part, at) {
  const mine = on.filter(t => instrumentOf(t) === part);
  if (!mine.length) return null;
  const lis = (P.added || []).map((a, j) => ({ ...a, j })).filter(a => mine.some(t => t.id === a.id)).sort((a, b) => b.i - a.i || b.j - a.j)[0];
  if (lis) return lis.id;
  const addAt = id => Math.max(-1, ...(song.build || []).filter(s => s.at <= at && listOf(s.add).includes(id)).map(s => s.at));
  const order = id => P.tracks.findIndex(x => x.id === id);
  return mine.slice().sort((a, b) => addAt(b.id) - addAt(a.id) || order(b.id) - order(a.id))[0].id;
}
// The listener's risers (D11) on a directed song, from bar `from` on: on its first bar the riser track takes the length
// and direction and comes in, on its last it goes and takes back its own values. The riser track joins the song when
// the director did not use it.
function placeRisers(song, P, from) {
  let tracks = song.tracks;
  const steps = (song.build || []).slice(), bars = P.bars;
  for (const r of P.risers) {
    const own = P.tracks.find(x => x.id === r.track);
    if (!own) continue;
    if (!tracks.some(x => x.id === r.track)) {
      const t = { ...JSON.parse(JSON.stringify(own)), clips: [{ start: 0, bars, pattern: 'A' }] }, v = tracks.findIndex(x => x.type === 'voice' || x.type === 'spoken');
      tracks = v < 0 ? [...tracks, t] : [...tracks.slice(0, v), t, ...tracks.slice(v)];
    }
    const base = own.settings || {}, back = { bars: base.bars ?? '8', dir: base.dir ?? 'up' };
    if (r.start >= from) steps.push({ at: r.start, set: { track: r.track, bars: String(r.bars), dir: r.dir }, by: 'listener' }, { at: r.start, add: r.track, by: 'listener' });
    if (r.end >= from && r.end < bars) steps.push({ at: r.end, remove: r.track, by: 'listener' }, { at: r.end, set: { track: r.track, ...back }, by: 'listener' });
  }
  return { ...song, tracks, build: steps.map((x, i) => [x, i]).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(([x]) => x) };
}
// Headroom (D5): from bar `from`, on each phrase where more tracks play than the song's usual count, every track whose
// gain the listener did not set plays at sqrt(usual / n) of its own gain (equal power), as set steps on the phrase; back
// to its gain when the count comes down. Only in songs where the listener added tracks.
function headroom(song, P, from) {
  const ph = P.phrase, usual = Math.max(1, P.usualHigh), all = buildSteps(song);
  const own = Object.fromEntries(song.tracks.filter(t => counted(t) && t.type !== 'voice' && t.type !== 'spoken' && t.settings && Number.isFinite(t.settings.gain) && !(t.pinned || []).includes('gain')).map(t => [t.id, t.settings.gain]));
  const types = Object.fromEntries(song.tracks.map(t => [t.id, t.type]));
  // (the song walked bar by bar without copies: which tracks play and the gain each one has)
  const brought = new Set(all.flatMap(s => [...listOf(s.add), ...(s.clone ? [s.clone.track] : [])]));
  const on = new Map(song.tracks.map(t => [t.id, !brought.has(t.id)])), gain = new Map(song.tracks.map(t => [t.id, (t.settings || {}).gain]));
  const apply = s => {
    listOf(s.add).forEach(id => on.set(id, true)); listOf(s.remove).forEach(id => on.set(id, false));
    if (s.clone) on.set(s.clone.track, true);
    if (s.set && s.set.gain !== undefined) gain.set(s.set.track, s.set.gain);
  };
  const out = (song.build || []).slice();
  let j = 0;
  // (a rewrite from a half-phrase start, console-add-waves D6: its bar first, then the phrase starts)
  const bars = [...(from % ph && (2 * from) % ph === 0 ? [from] : [])];
  for (let at = Math.ceil(from / ph) * ph; at < P.bars; at += ph) bars.push(at);
  for (const at of bars) {
    while (j < all.length && all[j].at <= at) apply(all[j++]);
    const n = [...on].filter(([id, v]) => v && types[id] !== 'riser' && types[id] !== 'voice' && types[id] !== 'spoken').length;
    const f = n > usual ? Math.sqrt(usual / n) : 1;
    for (const [id, g] of Object.entries(own)) {
      const want = round2(g * f);
      // (a silent track takes its gain on the phrase it comes in)
      if (on.get(id) && Math.abs(gain.get(id) - want) > 0.004) { out.push({ at, set: { track: id, gain: want }, by: 'listener' }); gain.set(id, want); }
    }
  }
  return { ...song, build: out.map((x, i) => [x, i]).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(([x]) => x) };
}

// the idea a track plays now (a preset read through its idea)
function currentIdea(t) {
  const p = (t.patterns || {})[(t.clips && t.clips[0] || {}).pattern] || (t.patterns || {}).A || {};
  return p.idea || (p.preset ? presetOf(t.type, p.preset) : null);
}

// The tracks a Vary or a Swap rewrites (D7): every track of the part when the command names no target (sessions
// recorded before radio-arrangement); with a track id that track; with 'auto' one track: the one varied or swapped least
// recently in this song (by the listener's V<k> and S<k> steps before the boundary), ties broken by the command's stream
export function targetTracks(song, tracks, cmd, seed) {
  if (!cmd.target) return tracks;
  if (cmd.target !== 'auto') return tracks.filter(t => t.id === cmd.target);
  if (tracks.length <= 1) return tracks;
  const last = id => Math.max(-1, ...(song.build || []).filter(s => s.by === 'listener' && s.at < cmd.at && s.pattern && s.pattern.track === id && /^[VSH]\d+$/.test(s.pattern.to)).map(s => s.at));
  const lo = Math.min(...tracks.map(t => last(t.id))), tied = tracks.filter(t => last(t.id) === lo);
  return [tied.length > 1 ? stream(seed, 'target').pick(tied) : tied[0]];
}

// a console "+", "−" or saved pattern on a half-phrase start (console-add-waves D6: a slow song's batch within 30 s of
// the press); such commands are only made by the radio's batches, so recorded commands on phrase starts never match
export const HALF_KINDS = ['more', 'less', 'pattern'];
export const halfPhrase = (cmd, at, ph) => HALF_KINDS.includes(cmd.kind) && ph % 2 === 0 && at % ph === ph / 2;

// One command applied to a song: the modified plan and options, and the rewrite from its bar.
function rewrite(song, plan, opts, cmd, rng) {
  const P = { ...plan, plan: plan.plan.map(d => ({ ...d, ...(d.curves ? { curves: { ...d.curves } } : {}) })), tracks: plan.tracks.map(t => ({ ...t, settings: { ...(t.settings || {}) } })), harmony: (plan.harmony || []).slice(), locked: (plan.locked || []).slice() };
  if (plan.varied) P.varied = plan.varied.slice();
  // radio-arrangement: the listener's tracks (added), their + and − on the boundaries (arrange), the locked instruments
  // and the listener's risers; written back only when used, so the plans of other songs keep their fields
  for (const k of ['added', 'arrange', 'lockedParts', 'risers', 'voiced']) if (plan[k]) P[k] = plan[k].slice();
  const O = { ...opts };
  const ph = P.phrase, dbl = 2 * ph, at = cmd.at;
  const extra = [], forced = [];
  let from = Math.ceil(at / ph);
  const d0 = Math.floor(from / 2);
  const st = stateOf(song, P, at), on = playing(st);
  const ctx = { usual: P.usualHigh, weights: P.R.energy, hardMax: P.hardMax };
  if (cmd.kind === 'sound') return soundOnAir(song, P, O, cmd);
  if (cmd.kind === 'knob') return knobOnAir(song, P, O, cmd);
  if (cmd.kind === 'vary' || cmd.kind === 'swap' || cmd.kind === 'voicing' || (cmd.kind === 'pattern' && cmd.mode === 'replace')) return vary(song, P, O, cmd, st, `${rng.seed}:${cmd.kind}:${rng.n}:${rng.i}`);
  // the voice instrument (voice-placement): kept in the plan, so later rewrites (which write the spoken track again
  // from the plan) apply it again in order; the song is not directed again
  // (voice-full-controls: the console's Apply carries the phrases and the sound in one command; a sound alone is
  // voice-sound; a typed line is say-live; all kept in the plan, so later rewrites apply them again in order)
  if (cmd.kind === 'voice' || cmd.kind === 'voice-sound') {
    const e = { at, voice: cmd.kind === 'voice' && cmd.voice ? cmd.voice : null, ...(cmd.sound ? { sound: cmd.sound } : {}), seed: `${rng.seed}:voice:${rng.n}:${rng.i}` };
    P.voiceAir = [...(plan.voiceAir || []), e];
    return { song: voiceAir(song, P, [e]), plan: P, opts: O };
  }
  if (cmd.kind === 'say-live') {
    const e = { at, text: cmd.text, lang: cmd.lang, speaker: cmd.speaker || '', mode: cmd.mode === 'moment' ? 'moment' : 'now' };
    P.sayAir = [...(plan.sayAir || []), e];
    return { song: sayAir(song, [e]), plan: P, opts: O };
  }
  switch (cmd.kind) {
    case 'energy-up': case 'energy-down':
      for (let d = d0; d < P.plan.length; d++) P.plan[d].target = round2(clamp(P.plan[d].target + (cmd.kind === 'energy-up' ? 0.15 : -0.15), 0.05, 1));
      break;
    case 'curve': {
      // no curve (or energy): the energy target; the other curves (#40) set a soft target of that part
      const d = P.plan[cmd.d];
      if (!d || cmd.d < d0) break;
      if (!cmd.curve || cmd.curve === 'energy') d.target = round2(clamp(cmd.value, 0, 1));
      else if (CURVES.includes(cmd.curve)) d.curves = { ...(d.curves || {}), [cmd.curve]: cmd.curve === 'density' ? Math.round(clamp(cmd.value, 1, densityMax(P))) : round2(clamp(cmd.value, 0, 1)) };
      break;
    }
    case 'curve-reset':
      for (let d = d0; d < P.plan.length; d++) if (P.plan[d].curves) { const { [cmd.curve]: _, ...rest } = P.plan[d].curves; P.plan[d].curves = rest; }
      break;
    case 'add': {
      let t = st.tracks.filter(x => x.mute && ofType(x, cmd.type) && !P.locked.includes(x.id)).sort((a, b) => ENTRY.indexOf(a.type) - ENTRY.indexOf(b.type))[0];
      // the song has no track of this type: the style makes one now, with its own sounds and presets (#41)
      if (!t && !st.tracks.some(x => ofType(x, cmd.type))) {
        const made = tracksOfKind(P.R, cmd.type, P.meter, opts.complexity ?? 0.5, rng.moves)[0];
        if (made) {
          const ids = new Set(P.tracks.map(x => x.id));
          let id = made.id, n = 2;
          while (ids.has(id)) id = `${made.id}-${n++}`;
          const fresh = { ...made, id, name: id === made.id ? made.name : `${made.name} ${n - 1}` };
          P.tracks.push(fresh);
          t = fresh;
        }
      }
      // a track the song has not played yet gets composed material (D4), unless the session plays patterns
      if (t) composeNew(P, O, song, st, at, [t.id], `${rng.seed}:add:${rng.n}:${rng.i}`);
      if (t) forced.push({ kind: 'add', phrase: ADD_PHRASE[t.type], track: t.id, step: { add: t.id } });
      break;
    }
    case 'remove': {
      const ids = on.filter(x => ofType(x, cmd.type) && !P.locked.includes(x.id)).map(x => x.id);
      if (ids.length) forced.push({ kind: 'strip', track: ids[0], tracks: ids, step: { remove: ids } });
      break;
    }
    case 'more-complex': case 'less-complex':
      P.usualHigh = clamp(P.usualHigh + (cmd.kind === 'more-complex' ? 1 : -1), P.R.tracks.usual[0], P.hardMax);
      // the session complexity moves too: it shapes the material composed from here on (D3)
      P.complexity = round2(clamp(complexityOf(P, O) + (cmd.kind === 'more-complex' ? 0.2 : -0.2), 0, 1));
      // the tracks More complex may bring in that have not played yet get composed material (D4)
      if (cmd.kind === 'more-complex') composeNew(P, O, song, st, at, P.tracks.map(x => x.id), `${rng.seed}:more:${rng.n}:${rng.i}`);
      break;
    case 'darker': case 'brighter': case 'dirtier': case 'cleaner': case 'more-space': {
      const seen = new Set();
      // (the listener's sound commands reach locked tracks too, radio-arrangement D12)
      for (const m of candidateMoves(st, ctx, new Set(), rng.moves)) if (m.kind === cmd.kind && !seen.has(m.track)) { seen.add(m.track); forced.push({ ...m, mixer: true }); }
      break;
    }
    case 'instrument': {
      const t = cmd.track ? st.tracks.find(x => x.id === cmd.track) : on.filter(x => ['hook', 'arp', 'guitar', 'pad', 'bass'].includes(x.type)).sort((a, b) => ['hook', 'arp', 'guitar', 'pad', 'bass'].indexOf(a.type) - ['hook', 'arp', 'guitar', 'pad', 'bass'].indexOf(b.type))[0];
      const set = t && otherSound(t, P.R, rng.moves);
      if (set) forced.push({ kind: 'instrument', phrase: 'variation', track: t.id, mixer: true, step: { set: { track: t.id, ...set } } });
      break;
    }
    case 'progression': {
      const cur = (sectionsWith(P).reduce((acc, s) => (acc.at <= at ? { at: acc.at + s.bars, s } : acc), { at: 0, s: null }).s || {}).chords;
      // (the Song harmony menu, radio-arrangement D8: a progression chosen by name; Auto draws as before)
      if (cmd.chords && cmd.chords !== 'auto') { if (cmd.chords !== cur && PROGS[cmd.chords]) P.harmony.push({ from: at, chords: cmd.chords }); break; }
      const rest = P.R.progressions.filter(x => x !== cur);
      if (rest.length) P.harmony.push({ from: at, chords: rng.moves.pick(rest) });
      break;
    }
    case 'key': {
      const cur = (sectionsWith(P).reduce((acc, s) => (acc.at <= at ? { at: acc.at + s.bars, s } : acc), { at: 0, s: null }).s || {}).key || P.key;
      // (the menu: a fifth up, a fifth down or the relative key; Auto draws a key a fifth away as before)
      if (cmd.to && cmd.to !== 'auto') { const k = keyTo(cur, cmd.to); if (k) P.harmony.push({ from: at, key: k }); break; }
      const fifths = KEYS.map(k => k[0]).filter(k => [5, 7].includes(((semis(k) - semis(cur)) % 12 + 12) % 12));
      if (fifths.length) P.harmony.push({ from: at, key: rng.moves.pick(fifths) });
      break;
    }
    case 'talk-more': case 'talk-less':
      O.talk = round2(clamp((O.talk ?? 0.5) + (cmd.kind === 'talk-more' ? 0.2 : -0.2), 0, 1));
      break;
    case 'drop': {
      let j = P.plan.findIndex((d, i) => i >= d0 && d.role === 'drop');
      if (j < 0) { const rest = P.plan.slice(d0); j = d0 + rest.indexOf(rest.reduce((a, b) => (b.target > a.target ? b : a), rest[0])); }
      if (j > d0) P.plan = [...P.plan.slice(0, d0), ...P.plan.slice(j)];
      break;
    }
    case 'stay':
      if (d0 > 0) P.plan = [...P.plan.slice(0, d0), { ...P.plan[d0 - 1] }, ...P.plan.slice(d0)];
      break;
    case 'extend': {
      // one more double phrase before the ending (#45): the role and curves of the part before it, energy a little
      // lower then a little higher on repeated presses; the director writes its own moves
      const at2 = extendIndex(P, d0), src = P.plan[Math.max(0, at2 - 1)], k = P.extended || 0;
      const part = { ...src, ...(src.curves ? { curves: { ...src.curves } } : {}), target: round2(clamp(src.target + (k % 2 ? 0.06 : -0.08), 0.05, 1)) };
      P.plan = [...P.plan.slice(0, at2), part, ...P.plan.slice(at2)];
      P.extended = k + 1;
      break;
    }
    case 'end':
      if (d0 < P.plan.length - 1) P.plan = [...P.plan.slice(0, d0), { role: 'outro', target: Math.min(0.3, P.plan[P.plan.length - 1].target) }];
      break;
    case 'volume': {
      const t = P.tracks.find(x => x.id === cmd.track);
      if (t) { t.settings.gain = round2(clamp(cmd.value, 0, 1.2)); t.pinned = [...new Set([...(t.pinned || []), 'gain'])]; }
      break;
    }
    case 'mute': case 'unmute':
      extra.push({ at, [cmd.kind === 'mute' ? 'remove' : 'add']: cmd.track, by: 'listener' });
      if (cmd.kind === 'mute') P.locked = [...new Set([...P.locked, cmd.track])]; else P.locked = P.locked.filter(x => x !== cmd.track);
      break;
    case 'lock': P.locked = [...new Set([...P.locked, cmd.track])]; break;
    case 'unlock': {
      // a track of a locked instrument unlocked in the mixer: that track only; the instrument keeps its other tracks
      // locked one by one (the console shows the half state, D12)
      const part = instrumentOf(P.tracks.find(x => x.id === cmd.track));
      if (part && (P.lockedParts || []).includes(part)) {
        P.lockedParts = P.lockedParts.filter(x => x !== part);
        P.locked = [...new Set([...P.locked, ...P.tracks.filter(x => instrumentOf(x) === part && x.id !== cmd.track).map(x => x.id)])];
      }
      P.locked = P.locked.filter(x => x !== cmd.track);
      break;
    }
    case 'lock-part': if (LOCK_PARTS.includes(cmd.part)) P.lockedParts = [...new Set([...(P.lockedParts || []), cmd.part])]; break;
    case 'unlock-part':
      P.lockedParts = (P.lockedParts || []).filter(x => x !== cmd.part);
      P.locked = P.locked.filter(id => instrumentOf(P.tracks.find(x => x.id === id)) !== cmd.part);
      break;
    case 'more': {
      if (!INSTRUMENTS.includes(cmd.part)) break;
      // a silent track of the instrument the song holds (not one the listener added, nor one muted in the mixer), else a
      // new one from the style that differs from the instrument's tracks (D2, D3)
      const added = P.added || [];
      let t = st.tracks.filter(x => x.mute && instrumentOf(x) === cmd.part && !added.some(a => a.id === x.id) && !P.locked.includes(x.id)).sort((a, b) => ENTRY.indexOf(a.type) - ENTRY.indexOf(b.type))[0];
      if (!t) { t = newTrack(P, O, cmd.part, st, at, `${rng.seed}:more:${rng.n}:${rng.i}`); if (t) P.tracks.push(t); }
      if (!t) break;
      P.added = [...added, { id: t.id, part: cmd.part, at, i: rng.i }];
      P.arrange = [...(P.arrange || []), { kind: 'more', track: t.id, type: t.type, at }];
      // past the style's maximum the song's maximum follows, so the director does not undo it (D4)
      const n = on.filter(counted).length + 1;
      if (n > P.hardMax) P.hardMax = n;
      break;
    }
    case 'less': {
      const id = lastAdded(P, song, on, cmd.part, at);
      if (!id) break;
      P.added = (P.added || []).filter(a => a.id !== id);
      P.arrange = [...(P.arrange || []), { kind: 'less', track: id, at }];
      break;
    }
    case 'pattern': {
      // a new track (D9): the instrument's next track (an instance id when one is there), the pattern as A, its own sound
      // when the app knows it, else the style's; the level as for "+"; recorded as a "+", so it stays like one
      const it = cmd.item;
      if (!it || cmd.mode === 'replace' || !fitsAir(it, P, song)) break;
      const part = patternPart(it), t = newTrack(P, O, part, st, at, `${rng.seed}:pattern:${rng.n}:${rng.i}`);
      if (!t) break;
      t.patterns = { A: clone(it.pattern) };
      const snd = knownSound(t.type, it.sound, P.R), key = t.type === 'drums' ? 'kit' : t.type === 'guitar' ? 'type' : 'wave';
      if (snd) { t.settings[key] = snd; if (t.rack) delete t.rack; }
      // a melody in its own chromatic mode keeps it (it moves by key only)
      if (t.type === 'hook' && it.context && it.context.mode) t.settings.mode = it.context.mode;
      P.tracks.push(t);
      P.added = [...(P.added || []), { id: t.id, part, at, i: rng.i }];
      P.arrange = [...(P.arrange || []), { kind: 'more', track: t.id, type: t.type, at }];
      const n = on.filter(counted).length + 1;
      if (n > P.hardMax) P.hardMax = n;
      break;
    }
    case 'riser': {
      const r = riserTarget(P, at, cmd);
      if (!r) break;
      let tr = P.tracks.find(x => x.type === 'riser');
      // a style without a riser: the listener's own, which the director never uses (D11)
      if (!tr) { tr = trackForPart(P.R, 'riser', P.meter, 0.5, rng.moves); P.tracks.push(tr); P.ownRiser = tr.id; }
      // one riser per change: a later command on the same change replaces the earlier one
      P.risers = [...(P.risers || []).filter(x => x.change !== r.change), { ...r, track: tr.id }];
      break;
    }
    default: break;
  }
  // the listener's + and − on the boundaries from here (radio-arrangement): forced again on every rewrite, so a later
  // command never drops them (each boundary in their order)
  // (a console "+" or "−" on a half-phrase start, console-add-waves D6: the rewrite goes on from that bar, the steps of
  // the phrase start before it kept; any other command or bar as before)
  const fromK = halfPhrase(cmd, at, ph) ? at / ph : Math.round(at / ph);
  const arranged = (P.arrange || []).filter(e => e.at >= fromK * ph && e.at < P.plan.length * dbl);
  if (forced.length || arranged.length) from = fromK;
  P.bars = P.plan.length * dbl;
  P.sections = sectionsWith(P);
  if (P.risers) P.risers = P.risers.filter(r => r.end <= P.bars && r.change < P.bars);
  const forcedAt = forced.length ? { [from]: forced } : {};
  for (const e of arranged) {
    const k = e.at / ph;
    (forcedAt[k] = forcedAt[k] || []).push(e.kind === 'more' ? { kind: 'add', phrase: ADD_PHRASE[e.type] || 'add-lead', track: e.track, mixer: true, step: { add: e.track } } : { kind: 'strip', track: e.track, mixer: true, step: { remove: e.track } });
  }
  // varied parts stay: their steps from the boundary on are kept as the listener's
  const varied = (P.varied || []).filter(s => s.at >= from * ph).map(s => ({ ...s }));
  const keep = [...(song.build || []).filter(s => s.at < from * ph), ...extra, ...varied].sort((a, b) => a.at - b.at);
  const locked = [...lockedIds(P), ...(P.ownRiser ? [P.ownRiser] : [])];
  const dir = directSong(P, O, rng, rng.comments, { keep, from, forced: forcedAt, locked, protect: (P.added || []).map(a => ({ id: a.id, at: a.at })), hold: (P.risers || []).map(r => [r.start, r.end]) });
  let out = {
    ...song,
    sections: P.sections.map(({ role, ...s }) => s),
    tracks: dir.tracks.map(t => { const own = P.tracks.find(x => x.id === t.id); return own && own.pinned ? { ...t, settings: { ...t.settings, ...own.settings }, pinned: own.pinned } : t; }),
    build: dir.steps,
  };
  if (P.risers && P.risers.length) out = placeRisers(out, P, from * ph);
  if ((P.arrange || []).some(e => e.kind === 'more')) out = headroom(out, P, from * ph);
  return { song: sayAir(voiceAir(out, P, P.voiceAir || []), P.sayAir || []), plan: P, opts: O, phrases: dir.phrases };
}

// The voice instrument changes of the listener (voice-placement), in order, on a song: each one rewrites the spoken
// track from the first quiet part after its bar (rewriteSpoken), with the plan's style; one that finds no quiet part
// changes nothing
function voiceAir(song, P, list) {
  let cur = song;
  for (const e of list) {
    const sp = cur.tracks.find(t => t.type === 'spoken');
    if (e.voice) {
      const r = rewriteSpoken(cur, sp ? sp.id : null, e.voice, { spoken: (P.R && P.R.spoken) || null, from: e.at, seed: e.seed, recent: P.recent || null });
      if (r) cur = r.song;
    }
    // the sound: a set step on the voice track from the command's bar (the voice style's values, speaker and volume kept)
    const now = cur.tracks.find(t => t.type === 'spoken');
    if (e.sound && now) {
      const vals = VOICE_STYLES[e.sound.style] ? { ...VOICE_STYLES[e.sound.style] } : e.sound.settings && typeof e.sound.settings === 'object' ? { ...e.sound.settings } : null;
      if (vals) cur = { ...cur, build: [...(cur.build || []), { at: e.at, set: { track: now.id, ...vals }, by: 'listener' }].map((x, i) => [x, i]).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(([x]) => x) };
    }
  }
  return cur;
}
// The bar a typed line goes to with "at the right moment": the first part from the next phrase after `from` of the
// kinds the voice track may speak in (quiet first by bar), where no line of the track plays; null when none is left
export function sayBar(song, from) {
  const sp = song.tracks.find(t => t.type === 'spoken'), N = normalizeSong(song), clips = sp ? N.tracks.find(t => t.id === sp.id).clips : [];
  const parts = wherePartsOf(song, from, whereOfTrack(sp)).filter(p => !clips.some(c => c.start < p.start + p.bars && c.start + c.bars > p.start)).sort((a, b) => a.start - b.start);
  return parts.length ? parts[0].start : null;
}
// Lines typed in the console (voice-full-controls D10), in order: each one a clip of its own (an own text, spoken as a
// passage) on the voice track of the song, from its bar; a song without one gets a Words track, silent until the line,
// with a speaker that is not the narrator's and the Clear sound. Exported for the grown songs, which take their typed
// lines on their own bars (steerOnAir in waypoints.js)
export function sayAir(song, list) {
  let cur = song;
  for (const e of list) {
    if (!e.text || !e.lang) continue;
    const at = e.mode === 'moment' ? sayBar(cur, e.at) : e.at;
    if (at === null || at === undefined) continue;
    const total = normalizeSong(cur).total;
    if (at >= total) continue;
    const tracks = cur.tracks.map(t => t);
    let ti = tracks.findIndex(t => t.type === 'spoken'), build = (cur.build || []).slice();
    if (ti < 0) {
      const nar = speakerId((tracks.find(t => t.type === 'voice') || { settings: {} }).settings.speaker), sp = speakerId(e.speaker);
      const t = newSpokenTrack(cur);
      t.settings = { ...t.settings, ...VOICE_STYLES.clear, speaker: sp && sp !== nar ? sp : SPEAKERS.find(x => x !== nar) };
      const v = tracks.findIndex(x => x.type === 'voice');
      tracks.splice(v >= 0 ? v : tracks.length, 0, t); ti = tracks.indexOf(t);
      build.push({ at, add: t.id, by: 'listener' });
    } else {
      // a step on the line's bar, also when the voice track already plays (after-tests-oct28 D4): it brings in a track
      // that comes in later or left, and on a playing track it changes nothing in the sound but is a build step, so the
      // radio evaluates the code on that bar and the new line sounds there. An add, as for a track a step brought in; a
      // track that plays from the start (no add step: an add would silence it before) gets an unmute, which changes
      // nothing either unless the listener muted it (then the line stays silent, as the track)
      const id = tracks[ti].id, st = stateAt({ ...cur, build }, at).song.tracks.find(x => x.id === id);
      const added = build.some(x => x.add !== undefined && [].concat(x.add).includes(id));
      if (!st || st.mute || added) build.push({ at, add: id, by: 'listener' });
      else if (!st.hush) build.push({ at, unmute: id, by: 'listener' });
    }
    const t = JSON.parse(JSON.stringify(tracks[ti])), keys = new Set(Object.keys(t.patterns || {}));
    let key = 'L1'; for (let k = 2; keys.has(key); k++) key = `L${k}`;
    // (typed: a line from the console, for the captions' "Lines typed in the console" choice, spoken-text-on-stage D7)
    t.patterns = { ...(t.patterns || {}), [key]: { way: 'passage', text: { [e.lang]: e.text }, typed: true } };
    t.clips = [...(t.clips || []), { start: at, bars: Math.min(2, total - at), pattern: key }];
    tracks[ti] = t;
    build = build.map((x, i) => [x, i]).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(([x]) => x);
    cur = { ...cur, tracks, build };
  }
  return cur;
}

// ---------- the whole session (radio-arrangement D10) ----------

// the commands a listener can give for the whole session: they go to the recipe's `arrange` list too
export const SESSION_KINDS = ['more', 'less', 'pattern', 'voicing', 'lock-part', 'unlock-part'];
// The commands the session's choices give song n (D10): each entry of `recipe.arrange` from an earlier song, as a
// command on its own boundary of this song: "+" where the instrument first plays (or on the first phrase, when the
// director never brings it in), "−" where it first plays, a saved pattern as a new track on the first part after the
// intro (when it fits), Part harmony where the part first plays, and the instruments still locked for the session
// (lock-part and unlock-part in order) locked from their first entry. g: the director's { song, plan }.
export function sessionBias(recipe, n, g) {
  const list = ((recipe && recipe.arrange) || []).filter(e => e.song < n && SESSION_KINDS.includes(e.kind));
  if (!list.length || !g || !g.plan) return [];
  const P = g.plan, ph = P.phrase, dbl = 2 * ph, last = P.bars - ph;
  const firstOf = test => { for (let b = ph; b <= last; b += ph) if (playing(stateAt(g.song, b).song).some(test)) return b; return null; };
  const holds = part => partHas(P.R, part) || P.tracks.some(t => instrumentOf(t) === part);
  const out = [], locks = [];
  for (const e of list) {
    if (e.kind === 'lock-part') { if (!locks.includes(e.part)) locks.push(e.part); continue; }
    if (e.kind === 'unlock-part') { const i = locks.indexOf(e.part); if (i >= 0) locks.splice(i, 1); continue; }
    let at = null, cmd = null;
    if (e.kind === 'more' && holds(e.part)) {
      at = firstOf(t => instrumentOf(t) === e.part) ?? ph;
      // (on the boundary where the director brings the instrument in, the rewrite starts there: a first "+" takes the
      // director's own track, a second one adds the extra; when it plays already, one "+" adds it)
      if (at && !playing(stateAt(g.song, at - 1).song).some(t => instrumentOf(t) === e.part) && firstOf(t => instrumentOf(t) === e.part) !== null) out.push({ kind: 'more', part: e.part, at, session: true });
      cmd = { kind: 'more', part: e.part };
    }
    if (e.kind === 'less') { at = firstOf(t => instrumentOf(t) === e.part); cmd = { kind: 'less', part: e.part }; }
    if (e.kind === 'pattern' && e.item && fitsAir(e.item, P, g.song)) { const d = Math.max(1, P.plan.findIndex(x => x.role !== 'intro')); at = Math.min(last, d * dbl); cmd = { kind: 'pattern', mode: 'new', item: e.item }; }
    if (e.kind === 'voicing') { at = firstOf(t => varyTracks([t], e.type || 'lead').length > 0); cmd = { kind: 'voicing', type: e.type || 'lead', target: 'auto', treatment: e.treatment || 'auto' }; }
    if (cmd && at !== null && at > 0 && at <= last) out.push({ ...cmd, at, session: true });
  }
  // (an instrument the director never brings in but a session "+" does: locked from that "+")
  for (const part of locks) {
    const at = firstOf(t => instrumentOf(t) === part) ?? Math.min(Infinity, ...out.filter(c => c.part === part || (c.item && patternPart(c.item) === part)).map(c => c.at));
    if (Number.isFinite(at)) out.push({ kind: 'lock-part', part, at, session: true });
  }
  return out;
}
// The director's song n with the session's choices on it (D10), as the base the listener's own commands steer: the
// same commands give the same song, live and in a replay. → { ...g, song, plan, opts, bias } or g when there is none
export function biasSong(recipe, n, g) {
  const cmds = sessionBias(recipe, n, g);
  if (!cmds.length) return g;
  const r = steerSong({ song: g.song, plan: g.plan, opts: g.opts, commands: cmds, seed: recipe.seed, n: `${n}:session` });
  return { ...g, song: r.song, plan: r.plan, opts: r.opts, bias: cmds };
}

// The song after every command, from the original. commands: [{ kind, at, type?, track?, d?, value? }] in order.
// seed and n name the random streams, so the same commands always give the same song.
// (incremental-steering D1: the result after each command is kept per realm, keyed by the base and the commands up to
// it, so a steering that shares its first commands with an earlier one starts from there; equal to a full steering, as
// the fold is pure. memoBase: the base's id when the caller has it (steerOnAir), else it is named here)
export function steerSong({ song, plan, opts, commands, seed, n, memoBase = null }) {
  let cur = { song: clone(song), plan, opts }, start = 0;
  const memo = memoOn() && commands.length > 0, keys = [];
  if (memo) {
    let k = `${memoBase || baseId(JSON.stringify([song, plan, opts]))}|${seed}|${n}|${contextVersion()}|`;
    for (const c of commands) { k += `${prefixKey(c)},`; keys.push(k); }
    for (let j = commands.length; j > 0; j--) { const hit = caches.prefix.get(keys[j - 1]); if (hit) { cur = hit; start = j; break; } }
  }
  commands.forEach((cmd, i) => {
    if (i < start) return;
    // (seed, n, i: composed and swapped material is seeded by the song and the command's index, vary:<song>:<index>,
    // swap:<song>:<index>)
    const rng = { moves: stream(seed, `steer:${n}:${i}:moves`), comments: stream(seed, `steer:${n}:${i}:comments`), seed: String(seed), n, i };
    cur = timed('director', () => rewrite(cur.song, cur.plan, cur.opts, cmd, rng));
    if (memo) caches.prefix.set(keys[i], keep(cur));
  });
  work.computed = commands.length - start; work.reused = start;
  return cur;
}
// a command in a prefix key: as given, without `min` (the earliest boundary of a pending console change, which the
// director never reads: the radio drops it once the change is placed, and the kept result stays the same)
const prefixKey = c => { if (!c || c.min === undefined) return JSON.stringify(c); const { min, ...x } = c; return JSON.stringify(x); };

// the most tracks a song can play at once: its candidate tracks (riser left out), at most its track maximum
export const densityMax = plan => Math.min(plan.hardMax, plan.tracks.filter(t => t.type !== 'riser').length);

// The curves of a song as it plays (#40): per double phrase, what the song does (measured on its second phrase,
// after the moves of both boundaries) and what the listener set (null when automatic).
export function songCurves(song, plan, opts = {}) {
  const ph = plan.phrase, dbl = 2 * ph;
  return plan.plan.map((d, i) => {
    const m = curveParts(stateOf(song, plan, Math.min(plan.bars - 1, i * dbl + ph)), { lift: liftOf(d) });
    const set = Object.fromEntries(CURVES.map(c => [c, d.curves && Number.isFinite(d.curves[c]) ? d.curves[c] : null]));
    return { measured: { ...m, voice: set.voice ?? opts.talk ?? OPTION_DEFAULTS.talk }, set };
  });
}

// Extend (#45): where the added double phrase goes, before the closing run of outros (or the last part without
// one), never before the double phrase d0 where the command applies; and how long one press adds, in seconds.
export function extendIndex(plan, d0) {
  const n = plan.plan.length;
  let end = n;
  while (end > 0 && plan.plan[end - 1].role === 'outro') end--;
  if (end === n) end = n - 1;
  return Math.max(d0, end);
}
export const extendSeconds = plan => 2 * plan.phrase * (meterSteps(plan.meter) / 4) * 60 / plan.bpm;
