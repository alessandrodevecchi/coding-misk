// The endless director (docs/ENDLESS.md): writes a seeded session of songs in the song format v2,
// each with live build steps that make it evolve phrase by phrase toward an energy shape.
// Pure and deterministic: no Node or browser APIs, no Math.random (randomness comes from random.js).
import { BASS, ARPS, HOOKS, PADS, GUITAR_PATTERNS, TEX_RHYTHMS, GROOVES, ROWS, DEFAULT, KEYS, fitSteps, meterSteps } from '../music.js';
import { FORMAT, VERSION, SETTING_FIELDS, VOICE_DEFAULT, VOICE_CHARACTERS, VOICE_STYLES, VOICE_LIMITS } from '../song/format.js';
import { stateAt, stateView, SPEAKERS, speakerId } from '../song/build.js';
import { VOCAB_GROUPS, VOCABULARY } from '../song/vocabulary.js';
import { makeRng, freshSeed, stream } from './random.js';
import { withDefaults, PART_NAMES, styleId } from './recipe.js';
import { mixParts, partRecipe, partsKey, stylesOf } from './mix.js';
import { shapePlan, LANDMARKS } from './shapes.js';
import { energyOf, playing, curveParts } from './energy.js';
import { mutateRows, mutateBass, mutateArp, mutateHook } from './mutate.js';
import { phrase as pickPhrase } from './phrases.js';
import { mineSpokenTrack } from '../voices/mine.js';
import { artistSongOptions, pickWeighted } from './artist.js';
import { has, applyPlanQuirks } from './quirks.js';
import { planTransition, MAX_RAMP } from './transitions.js';
import { applyMaterial, applySound, sessionSource } from './material.js';
import { songProfileOnAir } from './profile.js';
import { voiceOption, PHRASE_RANGES, VOICE_WAYS, isQuietOnly, whereOf } from './voice-options.js';
import { soundPatch, cleanSound } from './voice-sound.js';
import { allowedForDraw, allowedCharacters, forcedStyles } from '../voices/combos.js';
import { placeGestures, gestureSteps, gestureRate } from './gestures.js';

export const SESSION_FORMAT = 'coding-misk/endless-session';
// talk: how often the voice speaks (0 never, 0.5 about half of the boundaries with moves, 1 almost all)
// The director's version (#38): sessions saved in playlists record it, and warn when it changes. Bump it whenever
// `npm run check:endless -- --write-fixtures` changes the fixtures (the same seed gives different songs).
// 4 (voice-instrument): styles with a voice instrument weight give some songs a spoken track and a narrator style
// 6 (generator-followups, #71): the styles' pads compose their chords in some songs (share 0.3), at a lower gain
// 7 (#71): a composed reese bass always beats (FM ratio just off 1 or 0.5), so drum and bass songs
// with a composed reese sound different; the seed fixtures do not move (they draw no reese)
// 8: the sound kind saw is gone (it sounded like reese): the styles that named it play reese, so drum and bass and
// darksynth songs with a composed sound may differ; the seed fixtures do not move
// 9 (voice-full-controls): the narrator track is named "Narrator" (was "Voice"); the music does not move (the fixtures
// keep a music hash without the voice tracks)
// 10 (voice-full-controls D14): every style has a voice track chance (some low, country none), so songs of 17 more
// styles may get a Words track; the music does not move
// 11 (radio-arrangement): steered songs change: + and − per instrument, tracks the listener added stay, a lock per
// instrument (a locked drum played through breaks until version 12; the listener's commands reach locked tracks), headroom as tracks add
// up, the listener's risers; the seed fixtures do not move (they have no commands)
// 12 (after-tests-oct28 D7): a locked drum sits out breaks and the charge before a drop and comes back at the drop,
// like an unlocked one; other locked instruments still play through; a steered song never plays more than 12 tracks at
// a bar (D8: the director's adds, the returns after a break and the drop stop at the cap, its own tracks leave past it)
// 13 (fm-like-effects D6, #90): a radio voice may get the Fold effect (from a stream of its own), so the voices of
// some songs sound different; the music does not move
// 14 (voice-track-tuning): the voice track varies: short sparse chops every other bar, refrains every 4 or 8 bars (one
// refrain at most 3 times a song), line A at most 3 times among mixed phrases, vocabulary lines written out without
// repeats, a style's own line one time in two, no line of the 5 songs before in the session, my phrases counted within
// the session; the music does not move
// 15 (director-fold-ring, #90): effect gestures (a folded phrase, a Fold rise into the drop, a ringing held note, metal hits
// in a break, an FM rise with fold) on some songs, by style, from a stream of their own: the songs that draw one change
// 16 (new-phrases, #82): the director's explaining phrases (POOL) grew by 63, so the lines it draws move; the music does not
// 17 (real-voices, #63): the speakers are albert, fred, junior and kathy (the eight before were never installed), so the
// drawn speakers move; the same number of draws, the music and the lines do not
// 18 (varied-openings, #82): every style lists more drum machines and sounds, and the opening and kick-start weights;
// the kit list of the steering (KITS) is longer, so the drawn kits and sounds move
// 19 (siri-it-voice, #82): the Italian speaker siri4 joins the speakers, so the drawn speakers move
// 20 (kick-variety, #82): four-on-the-floor grooves draw one of five kick variants; eleven new grooves and longer
// groove and preset lists in the styles, so the drawn drums and presets move; "+ kick" and "+ beat" compose first
// 21 (fix-31 sf3, #96): the listener's added tracks sit on top of the usual count, so a steered song with "+" keeps more
// of the director's own tracks (songs without commands do not move)
// 22 (voices-pick, #82): albert, junior and kathy leave the speakers and rocko joins them (English and Italian); the
// styles' speaker lists name the kept voices and combos.json turns cathedral off for every voice but rocko and bright off
// for fred, so the drawn speakers and narrator characters move; the music does not
export const DIRECTOR_VERSION = 22;
// material (material-generator): where parts come from, patterns, varied, composed or mix (each recipe decides)
// (gestures, director-fold-ring D6: false turns the effect gestures off; the checks use it to compare with version 14)
// profile (radio-profiles D3): as the artist and the style say ('artist'), or one profile for every generated song
// sound (random-sound-params D6): 0 plays as before; SOUND_VERSION turns on composed drum tones and per-hit variation.
// New radio sessions, compilations and the New song panel record it; a recipe without it reads 0
export const OPTION_DEFAULTS = { chaos: 0.3, energy: 0.6, complexity: 0.5, talk: 0.5, minutes: 15, transition: 'artist', harmony: 'artist', material: 'mix', profile: 'artist', sound: 0 };
// the version of the composed sound (random-sound-params D6): raise it when an intended change moves the draws at
// sound 1 or more (tones, variation); a session saved at an older value warns that it may sound different
// 1 (#94): composed drum tones and per-hit variation
export const SOUND_VERSION = 1;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const round = x => (Math.abs(x) >= 100 ? Math.round(x) : Math.round(x * 100) / 100);
const cap = s => s[0].toUpperCase() + s.slice(1);
const ROW_IDS = ROWS.map(([id]) => id);
const MELODIC = ['bass', 'arp', 'hook', 'pad', 'guitar'];
// order in which instruments usually come in at the start of a song
export const ENTRY = ['drums', 'bass', 'pad', 'arp', 'guitar', 'hook', 'texture'];
// keys a fifth apart (up or down), on the app's semitone offsets of KEYS
const semis = k => (KEYS.find(x => x[0] === k) || [k, 0])[1];
const fifthApart = (a, b) => { const d = ((semis(a) - semis(b)) % 12 + 12) % 12; return d === 5 || d === 7; };
// the harmony mode of a song: the options' override, else the artist's, else compatible
const harmonyOf = opts => (opts.harmony && opts.harmony !== 'artist' ? opts.harmony : opts.artistHarmony || 'compatible');
const pickOther = (rng, list, avoid) => { const rest = list.filter(x => x !== avoid); return rng.pick(rest.length ? rest : list); };
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';

// ---------- song plan ----------

// settings of a track: the app defaults, the recipe values (ranges drawn), and fixed choices
function settingsFor(type, recipePart, extra, rng) {
  const out = {};
  for (const k of SETTING_FIELDS[type]) if (DEFAULT[type] && DEFAULT[type][k] !== undefined && DEFAULT[type][k] !== null) out[k] = DEFAULT[type][k];
  for (const [k, v] of Object.entries((recipePart && recipePart.settings) || {})) out[k] = Array.isArray(v) ? round(rng.range(v[0], v[1])) : v;
  return { ...out, ...extra };
}

// candidate tracks of a song, each with a base pattern A and variations B (and C at high complexity)
function candidateTracks(R, meter, complexity, rng, mut, opts = {}) {
  const n = meterSteps(meter), tracks = [];
  // the session source "patterns" plays the library as written: no mutation
  if (sessionSource(opts) === 'patterns') complexity = 0;
  const fit = rows => Object.fromEntries(Object.entries(rows).filter(([, v]) => v.includes('x')).map(([k, v]) => [k, fitSteps(v, n)]));
  const use = part => part && rng.chance(part.weight ?? 1);
  const variants = (base, mutate, others) => {
    const out = { A: base };
    const other = others.filter(x => JSON.stringify(x) !== JSON.stringify(base));
    const m1 = complexity > 0 && rng.chance(Math.max(complexity, 0.3)) ? mutate(complexity) : null;
    if (m1) out.B = m1; else if (other.length) out.B = rng.pick(other);
    if (complexity > 0.6) { const m2 = mutate(complexity); if (m2) out.C = m2; }
    return out;
  };
  if (use(R.drums)) {
    const kit = rng.pick(R.drums.kits), gA = rng.pick(R.drums.grooves), gB = pickOther(rng, R.drums.grooves, gA);
    const rowsA = fit(GROOVES[gA][1]), rowsB = fit(GROOVES[gB][1]);
    const split = rows => [rows.bd ? { bd: rows.bd } : null, Object.keys(rows).some(k => k !== 'bd') ? Object.fromEntries(Object.entries(rows).filter(([k]) => k !== 'bd')) : null];
    const [kickA, beatA] = split(rowsA), [kickB, beatB] = split(rowsB);
    if (kickA) tracks.push({ id: 'kick', name: 'Kick', type: 'drums', settings: settingsFor('drums', R.drums, { kit, gain: 0.85 }, rng),
      patterns: variants({ rows: kickA }, c => ({ rows: mutateRows(kickA, c, mut) }), kickB ? [{ rows: kickB }] : []) });
    if (beatA) tracks.push({ id: 'beat', name: 'Beat', type: 'drums', settings: settingsFor('drums', R.drums, { kit, gain: 0.6 }, rng),
      patterns: variants({ rows: beatA }, c => ({ rows: mutateRows(beatA, c, mut) }), beatB ? [{ rows: beatB }] : []) });
  }
  if (use(R.bass)) {
    const p = rng.pick(R.bass.presets);
    tracks.push({ id: 'bass', name: 'Bass', type: 'bass', settings: settingsFor('bass', R.bass, { wave: rng.pick(R.bass.waves) }, rng),
      patterns: variants({ preset: p }, c => { const notes = mutateBass(p, c, mut); return notes && { preset: p, notes }; }, R.bass.presets.map(x => ({ preset: x }))) });
  }
  if (use(R.arp)) {
    const p = rng.pick(R.arp.presets), speed = rng.pick(R.arp.speeds || ['16']);
    tracks.push({ id: 'arp', name: 'Arp', type: 'arp', settings: settingsFor('arp', R.arp, { wave: rng.pick(R.arp.waves) }, rng),
      patterns: variants({ preset: p, speed }, c => { const notes = mutateArp(p, c, mut); return notes && { preset: p, speed, notes }; }, R.arp.presets.map(x => ({ preset: x, speed }))) });
  }
  if (use(R.hook)) {
    const p = rng.pick(R.hook.presets);
    tracks.push({ id: 'hook', name: 'Lead', type: 'hook', settings: settingsFor('hook', R.hook, { wave: rng.pick(R.hook.waves), mode: rng.pick(R.hook.modes || ['minor']) }, rng),
      patterns: variants({ preset: p }, c => { const notes = mutateHook(p, c, mut); return notes && { preset: p, notes }; }, R.hook.presets.map(x => ({ preset: x }))) });
  }
  if (use(R.pad)) {
    const p = rng.pick(R.pad.presets);
    tracks.push({ id: 'pad', name: 'Pad', type: 'pad', settings: settingsFor('pad', R.pad, { wave: rng.pick(R.pad.waves) }, rng),
      patterns: variants({ preset: p }, () => null, R.pad.presets.map(x => ({ preset: x }))) });
  }
  if (!has(opts, 'no-guitars') && use(R.guitar)) {
    const p = rng.pick(R.guitar.patterns);
    tracks.push({ id: 'guitar', name: 'Guitar', type: 'guitar', settings: settingsFor('guitar', R.guitar, { type: rng.pick(R.guitar.types) }, rng),
      patterns: variants({ preset: p }, () => null, R.guitar.patterns.map(x => ({ preset: x }))) });
  }
  if (use(R.texture)) {
    const r = rng.pick(R.texture.rhythms);
    tracks.push({ id: 'texture', name: 'Texture', type: 'texture', settings: settingsFor('texture', R.texture, { sample: rng.pick(R.texture.samples) }, rng),
      patterns: variants({ rhythm: r }, () => null, R.texture.rhythms.map(x => ({ rhythm: x }))) });
  }
  if (use(R.riser)) tracks.push({ id: 'riser', name: 'Riser', type: 'riser', settings: settingsFor('riser', R.riser, {}, rng), patterns: { A: {} } });
  return tracks;
}

// The tracks a style can give for one kind of instrument, always (no weight draw): used by steering (#41)
// when the listener adds an instrument the song does not have. kind: drums, bass, lead, pad, texture.
const KIND_PARTS = { drums: ['drums'], bass: ['bass'], lead: ['hook', 'arp', 'guitar'], pad: ['pad'], texture: ['texture'] };
export function tracksOfKind(R, kind, meter, complexity, rng) {
  const parts = KIND_PARTS[kind] || [];
  const only = Object.fromEntries(['drums', 'bass', 'arp', 'hook', 'pad', 'guitar', 'texture', 'riser'].map(k => [k, parts.includes(k) && R[k] ? { ...R[k], weight: 1 } : undefined]));
  return candidateTracks({ ...R, ...only }, meter, complexity, rng, rng, {});
}
// The track a style gives for one instrument of the console (radio-arrangement D1, D2): kick (a drums track with the bd
// row), beat (the other rows), bass, arp, hook, guitar, pad, texture, or riser; null when the style has none. Always
// drawn (no weight); the caller makes it differ from the tracks of that instrument already in the song (steering.js).
export function trackForPart(R, part, meter, complexity, rng) {
  if (part === 'riser') return { id: 'riser', name: 'Riser', type: 'riser', settings: settingsFor('riser', R.riser || {}, {}, rng), patterns: { A: {} } };
  const kind = part === 'kick' || part === 'beat' ? 'drums' : part;
  const only = Object.fromEntries(['drums', 'bass', 'arp', 'hook', 'pad', 'guitar', 'texture', 'riser'].map(k => [k, k === kind && R[k] ? { ...R[k], weight: 1 } : undefined]));
  const list = candidateTracks({ ...R, ...only }, meter, complexity, rng, rng, {});
  if (kind !== 'drums') return list.find(t => t.type === kind) || null;
  return list.find(t => t.id === part) || null;
}
// the settings of a track type from a recipe part (the app defaults, the recipe values, fixed choices)
export { settingsFor };

// A clip of an exact length (#5): the bars and the tempo (beats per minute, `beats` to a bar) that make a song last
// `seconds`, the tempo as close to the style's span as it can be; dbl: the section length that fits those bars.
export function fitLength(seconds, beats, phrase, span) {
  // even bar counts: a section is two phrases, so the clip's phrase is half its section
  const step = Math.max(2, phrase / 2), mid = (span[0] + span[1]) / 2;
  let best = null;
  for (let bars = Math.max(2, step); bars <= 512; bars += step) {
    const bpm = bars * beats * 60 / seconds, miss = bpm < span[0] ? span[0] - bpm : bpm > span[1] ? bpm - span[1] : 0;
    const score = miss * 10 + Math.abs(bpm - mid) / 100;
    if (!best || score < best.score) best = { bars, bpm, score };
  }
  const { bars } = best, dbl = bars >= 2 * phrase && bars % (2 * phrase) === 0 ? 2 * phrase : bars >= phrase && bars % phrase === 0 ? phrase : bars;
  return { bars, bpm: Math.round(best.bpm * 1000) / 1000, dbl };
}

// The song length option (new-song-panel D8): absent or 'style' (the style's minutes), 'short' (2 to 2.5 minutes),
// 'medium' (3 to 4), 'long' (5 to 6), or a number of minutes (1 to 12). → [lo, hi] minutes, or null for the style's
export const LENGTH_RANGES = { short: [2, 2.5], medium: [3, 4], long: [5, 6] };
export function lengthOf(v) {
  if (LENGTH_RANGES[v]) return LENGTH_RANGES[v];
  const n = typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? [Math.min(12, Math.max(1, n)), Math.min(12, Math.max(1, n))] : null;
}

// Plan of one song: parts, tempo, key, length, sections with chords, shape, candidate tracks.
// opts.fit: seconds, a clip of that exact length that starts at full energy (#5)
// recent (voice-track-tuning D5): what the voice tracks of the songs before said, { key: song index } (sessionMemory)
export function planSong({ parts, byId, prev, opts, rng, index, recent = null }) {
  const R = withDefaults(partRecipe(parts, byId));
  // compatible harmony (#23): a tempo a transition can ramp to, and a key a fifth away, when the style allows
  const compatible = prev && harmonyOf(opts) === 'compatible';
  const near = compatible ? [Math.max(R.tempo[0], prev.bpm - MAX_RAMP), Math.min(R.tempo[1], prev.bpm + MAX_RAMP)] : null;
  const span = near && near[0] <= near[1] ? near : R.tempo;
  const P = rng.plan;
  let bpm = Math.round(Math.min(span[1], P.range(span[0], span[1] + 0.999)));
  const meter = P.pick(R.meters), swing = round(P.range(R.swing[0], R.swing[1]));
  const fifths = compatible ? R.keys.filter(k => fifthApart(k, prev.key)) : [];
  const key = fifths.length ? P.pick(fifths) : pickOther(P, R.keys, prev && prev.key);
  // an artist's favourite shapes, among those the style allows (not the previous song's when another is possible)
  const liked = opts.shapeWeights && pickWeighted(rng.artist, opts.shapeWeights, R.shapes.filter(x => x !== (prev && prev.shape)).length ? R.shapes.filter(x => x !== (prev && prev.shape)) : R.shapes);
  let shape = liked || pickOther(P, R.shapes, prev && prev.shape);
  let phrase = R.phrase;
  const beats = meterSteps(meter) / 4;
  let dbl = 2 * phrase, bars;
  const secondsOf = b => b * beats * 60 / bpm;
  if (opts.fit) {
    // a clip: exact length, a steady groove at full energy from the first bar
    const f = fitLength(opts.fit, beats, phrase, R.tempo);
    bars = f.bars; bpm = f.bpm; dbl = f.dbl; phrase = dbl / 2; shape = 'flat-groove';
  } else {
    const lo = Math.max(2, R.minutes[0]), hi = Math.min(6, R.minutes[1]);
    // the song length (new-song-panel D8): a range in place of the style's, or exact minutes; the draw is made in every
    // case, so the draws after it stay aligned. lengthHeard (D12): the length is the length heard, growth included: the
    // written song is drawn one phrase shorter (a grown song lasts about one phrase more than written)
    const L = lengthOf(opts.length), cut = L && opts.lengthHeard ? phrase * beats * 60 / bpm : 0;
    if (!L) {
      bars = Math.max(2, Math.round(P.range(lo, hi) * 60 / (beats * 60 / bpm) / dbl)) * dbl;
      while (secondsOf(bars) < 120) bars += dbl;
      while (secondsOf(bars) > 360 && bars > 2 * dbl) bars -= dbl;
    } else {
      const drawn = P.range(L[0], L[1]), sLo = L[0] * 60 - cut, sHi = L[1] * 60 - cut;
      // a range: the drawn minutes in whole double phrases, kept inside the range when a whole number of them fits;
      // exact minutes: the whole number of double phrases nearest to them
      bars = Math.max(1, Math.round((drawn * 60 - cut) / secondsOf(dbl))) * dbl;
      if (L[0] !== L[1]) {
        while (secondsOf(bars) < sLo && secondsOf(bars + dbl) <= sHi) bars += dbl;
        while (secondsOf(bars) > sHi && bars > dbl && secondsOf(bars - dbl) >= sLo) bars -= dbl;
      }
    }
  }
  const doubles = bars / dbl;
  let plan = applyPlanQuirks(shapePlan(shape, doubles, opts.fit ? Math.max(opts.energy, 0.75) : opts.energy), shape, opts);
  // a clip has no intro or outro: the groove at full energy from start to end
  if (opts.fit) plan = plan.map(p => ({ ...p, role: 'groove', target: Math.max(p.target, 0.75) }));
  // sections: consecutive double phrases with the same role; big moments take the second progression
  const mainChords = P.pick(R.progressions), liftChords = P.chance(0.5) ? pickOther(P, R.progressions, mainChords) : mainChords;
  const sections = sectionsOf(plan, { dbl, bpm, key, meter, swing, mainChords, liftChords });
  // the listener's sounds die (#50): other instruments and kits within the same styles, from its own stream
  const S = opts.sounds ? stream(`${opts.seed}:${opts.sounds}`, `sounds/${index}`) : null;
  const tracks = candidateTracks(R, meter, opts.complexity, S || P, S ? S.fork('mutation') : rng.mutation, opts);
  // composed, varied or saved material (material-generator): from the material streams, never at complexity 0
  const material = applyMaterial(tracks, R, opts.complexity, opts, { seed: opts.seed, index, key, chords: mainChords, meter, targets: plan.map(d => d.target), parts, entry: ENTRY });
  // composed drum tones and variation (random-sound-params D6): only at the session option sound 1 or more, from their own streams
  applySound(tracks, R, opts, { seed: opts.seed, index, targets: plan.map(d => d.target), entry: ENTRY });
  const usual = R.tracks.usual, hardMax = opts.complexity > 0.8 ? Math.max(R.tracks.max, 8) + 2 : Math.min(R.tracks.max, 8);
  const usualHigh = clamp(usual[1] + Math.round((opts.complexity - 0.5) * 2), usual[0], hardMax);
  const voice = voiceFor(R, opts, rng.voice, index);
  // the narrator's sound for the next songs (voice-full-controls D4): the draw stays (later draws do not move), the
  // chosen style or values go over it, and the speaker when one is set; the rack the draw picked is kept
  const narSound = soundPatch(opts.narratorSound);
  if (Object.keys(narSound).length) voice.settings = { ...voice.settings, ...narSound };
  // (voice-style-combos D5: a chosen style with no fixed speaker, on a drawn speaker that does not allow it: the speaker
  // again among those that do, from a stream of its own, only then; the style stays; none allows it: as drawn)
  const narChosen = cleanSound(opts.narratorSound);
  if (narChosen.style !== 'auto' && narChosen.style !== 'custom' && !narChosen.speaker && !allowedForDraw(voice.settings.speaker, opts.combos || undefined).includes(narChosen.style)) {
    const ok = ['', ...SPEAKERS].filter(s => allowedForDraw(s, opts.combos || undefined).includes(narChosen.style));
    if (ok.length) voice.settings = { ...voice.settings, speaker: rng.voice.fork(`combos/${index}`).pick(ok) };
  }
  // (voice-controls: the options' extra draws come from a stream of their own, so the default draws as before)
  // (a single song with the voice instrument on, from a style without one, speaks with the speakers of the styles that
  // have one: their vocabulary samples exist)
  const spokenSpeakers = [...new Set(Object.values(byId).flatMap(r => (r.spoken && r.spoken.speakers) || []))];
  const drawnSpoken = spokenFor(R, opts, voice, rng.spoken || stream(String(opts.seed), 'spoken'), stream(String(opts.seed), `spoken-more/${index}`), spokenSpeakers, recent);
  // (the Voce: traccia switch off, voice-full-controls D15: the draw still runs on its stream, the song gets no voice
  // track, so switching it on again gives the songs a session would have had)
  const spoken = opts.voices && opts.voices.track === false ? null : drawnSpoken;
  // the gestures' rate (director-fold-ring D4): the dominant style's, else its genre family's
  const gRate = gestureRate(byId[parts.dominant] || byId[parts.tempo] || R);
  return { index, parts, R, voice, spoken, bpm, meter, swing, key, shape, phrase, bars, seconds: secondsOf(bars), plan, sections, tracks, usualHigh, hardMax, mainChords, liftChords, material, gestureRate: gRate, ...(recent ? { recent } : {}) };
}

// A part takes the strong progression on a big moment, or when the listener set a high tension (#40).
export const CHARGE = 0.7;
const curveOf = (d, c) => (d && d.curves && Number.isFinite(d.curves[c]) ? d.curves[c] : null);
export const liftOf = d => LANDMARKS.includes(d.role) || curveOf(d, 'tension') >= CHARGE;
// the part before a drop with a high tension builds a charge that the drop releases
const chargeOf = (plan, d) => plan[d].role !== 'drop' && (plan[d + 1] || {}).role === 'drop' && curveOf(plan[d], 'tension') >= CHARGE;

// Sections of an energy plan: consecutive double phrases with the same role; big moments take the second
// progression. h: { dbl, bpm, key, meter, swing, mainChords, liftChords }.
export function sectionsOf(plan, h) {
  const sections = [], seen = {};
  plan.forEach(d => {
    const last = sections[sections.length - 1], chords = liftOf(d) ? h.liftChords : h.mainChords;
    if (last && last.role === d.role && last.chords === chords) { last.bars += h.dbl; return; }
    seen[d.role] = (seen[d.role] || 0) + 1;
    const name = cap(d.role) + (seen[d.role] > 1 ? ` ${seen[d.role]}` : '');
    const sec = { role: d.role, name, bars: h.dbl, bpm: h.bpm, key: h.key, chords, meter: h.meter };
    if (h.swing > 0) sec.swing = h.swing;
    sections.push(sec);
  });
  return sections;
}

// ---------- voice ----------

// Characters and limits of a voice live in src/song/format.js (the voice instrument uses them too)
export { VOICE_CHARACTERS, VOICE_LIMITS };
// the sound of a drawn character: its values, or the style's for one that is not a character ("distant")
const characterSound = c => { if (VOICE_CHARACTERS[c]) return VOICE_CHARACTERS[c]; const { speaker, ...v } = VOICE_STYLES[c] || {}; return v; };
// rack devices a voice can get, with the ranges of their values
const VOICE_DEVICES = {
  crush: { bits: [4, 9] }, coarse: { amount: [3, 14] }, phaser: { rate: [0.3, 4], depth: [0.4, 0.9] },
  tremolo: { rate: [4, 16], depth: [0.4, 0.85] }, vowel: { vowel: ['a', 'e', 'i', 'o', 'u'] }, echo: { count: [2, 4], feedback: [0.3, 0.6] },
};
// Fold on a radio voice (fm-like-effects D6): mild, so the words stay clear; drawn from a stream of its own, so the
// draws above and the music do not move. Ring is not drawn while it is on trial.
const VOICE_FOLD = { amount: [0.3, 1.2], curve: ['sharp', 'soft'] };
// The voice of one song: the style's base (its ranges widened, wider with more chaos; a speaker among the style's),
// sometimes a wild value for a knob the style leaves alone, sometimes another speaker, a character on top and one or
// two effects in its rack (#66). More chaos, more variety.
export function voiceFor(R, opts, rng, index = 0) {
  const base = { ...VOICE_DEFAULT }, v = R.voice || {}, chaos = opts.chaos ?? 0.3;
  const clampTo = (k, x) => (VOICE_LIMITS[k] ? Math.max(VOICE_LIMITS[k][0], Math.min(VOICE_LIMITS[k][1], x)) : x);
  for (const [k, x] of Object.entries(v)) {
    if (k === 'speaker' || k === 'speakers') continue;
    if (!Array.isArray(x)) { base[k] = x; continue; }
    const c = (x[0] + x[1]) / 2, h = ((x[1] - x[0]) / 2) * (1.6 + chaos);
    base[k] = round(clampTo(k, rng.range(c - h, c + h)));
  }
  const free = Object.keys(VOICE_LIMITS).filter(k => !Array.isArray(v[k]));
  for (const k of rng.shuffle(free).slice(0, rng.chance(0.3 + 0.4 * chaos) ? rng.int(1, 2) : 0)) base[k] = round(rng.range(...VOICE_LIMITS[k]));
  // (a removed speaker in a user style reads as the default voice, duplicates dropped: real-voices D3)
  const own = [...new Set((Array.isArray(v.speakers) && v.speakers.length ? v.speakers : [v.speaker ?? '']).map(speakerId))];
  base.speaker = rng.chance(0.15 + 0.3 * opts.chaos) ? rng.pick(['', ...SPEAKERS]) : rng.pick(own);
  let character = null;
  const chance = opts.voiceChance ?? 0.4 + 0.4 * opts.chaos;
  // (voice-style-combos D3: only the characters src/voices/combos.json allows for the speaker heard, the narrator's
  // (voice-combos-ui D4: the table is opts.combos when the session recorded one, else the module's table)
  // fixed speaker when one is set; one random value either way, so nothing else moves; none allowed: no character)
  // (voice-clear-optional: "clear" off for the voice heard: always a character, from its allowed styles, "distant" too)
  const heard = cleanSound(opts.narratorSound).speaker ?? base.speaker, forced = forcedStyles(heard, opts.combos || undefined);
  if (rng.chance(chance) || forced) {
    const names = allowedCharacters(heard, opts.combos || undefined);
    const taste = opts.voiceCharacters && Object.values(opts.voiceCharacters).some(w => w > 0);
    character = (taste ? pickWeighted(rng, opts.voiceCharacters, names) : names.length ? rng.pick(names) : null) || (forced ? rng.pick(forced) : (rng.next(), null));
    if (character) Object.assign(base, characterSound(character));
  }
  const rack = [];
  if (rng.chance(0.25 + 0.4 * chaos)) for (const name of rng.shuffle(Object.keys(VOICE_DEVICES)).slice(0, rng.int(1, 2))) {
    const dev = { device: name };
    for (const [k, r] of Object.entries(VOICE_DEVICES[name])) dev[k] = typeof r[0] === 'string' ? rng.pick(r) : Number.isInteger(r[0]) && Number.isInteger(r[1]) ? rng.int(r[0], r[1]) : round(rng.range(r[0], r[1]));
    rack.push(dev);
  }
  const F = rng.fork(`fold/${index}`);
  if (rack.length < 2 && F.chance(0.15 + 0.25 * chaos)) rack.push({ device: 'fold', amount: round(F.range(...VOICE_FOLD.amount)), curve: F.pick(VOICE_FOLD.curve) });
  return { settings: base, character, rack };
}

// ---------- voice instrument (voice-instrument, D7) ----------

// rhythms of a chopped word: slices of a phrase on the steps of a bar (eighths); three slices each, never on two
// neighbouring steps (voice-track-tuning D1: the denser rhythms of before chopped a whole section)
export const CHOP_RHYTHMS = ['0 ~ ~ 1 ~ ~ 2 ~', '0 ~ 1 ~ ~ ~ 2 ~', '~ ~ 0 ~ 1 ~ ~ 2', '0 ~ ~ ~ 1 ~ 2 ~'];
// voice-track-tuning: a generated chop lasts at most CHOP_BARS bars and plays every other bar; a refrain returns every 4
// or 8 bars; a song whose voice track is one refrain hears it at most REFRAIN_TIMES times
export const CHOP_BARS = 4, CHOP_EVERY = 2, REFRAIN_EVERY = [4, 8], REFRAIN_TIMES = 3;
// D5: a radio song does not use a line said by the voice tracks of the RECENT_SONGS songs before it; a style's own line
// is drawn with this chance when one is free (else the vocabulary)
export const RECENT_SONGS = 5, STYLE_LINE_SHARE = 0.5;
// the values a generated pattern of a way carries
export const extrasFor = (way, r) => ({ ...(way === 'refrain' ? { every: r.pick(REFRAIN_EVERY) } : {}), ...(way === 'chop' ? { slices: 8, rhythm: r.pick(CHOP_RHYTHMS), every: CHOP_EVERY } : {}) });
// the memory key of a line or a vocabulary entry: its English text
export const lineKeyOf = x => `en:${(typeof x === 'string' ? x : x && x.en) || ''}`;
// the keys a pattern's text says: every entry of a list, the text itself, nothing for "vocab:"
export const saidKeys = text => (Array.isArray(text) ? text.map(lineKeyOf) : text && !(typeof text === 'string' && text.startsWith('vocab:')) ? [lineKeyOf(text)] : []);
// the candidate said longest ago (recent: key → index of the last song that said it; never said counts as the oldest),
// ties drawn on the stream
export function pickFresh(r, cands, recent = null) {
  if (!cands.length) return null;
  const age = x => (recent && Object.hasOwn(recent, lineKeyOf(x)) ? recent[lineKeyOf(x)] : -1), best = Math.min(...cands.map(age));
  return r.pick(cands.filter(x => age(x) === best));
}
// A line's text for a way (voice-track-tuning D4, D5): one of the style's own lines with a chance of one half when one is
// free (not in the song, not said in the songs before), else vocabulary entries written out (a chop one, a refrain or an
// opening 2 or 3, a passage 3 or 4) not in the song, the least recently said first; when the group has no unused entry
// left, a style line not in the song. used: the keys the song says already (updated); → the text, or null when the
// lines run out
export function drawLine(r, way, { lines = [], group, used, recent = null }) {
  const own = lines.filter(x => !used.has(lineKeyOf(x))), fresh = own.filter(x => !(recent && Object.hasOwn(recent, lineKeyOf(x))));
  let text = null;
  if (fresh.length && r.chance(STYLE_LINE_SHARE)) text = pickFresh(r, fresh, recent);
  else {
    const free = (VOCABULARY[group] || []).filter(e => !used.has(lineKeyOf(e)));
    const n = way === 'chop' ? 1 : way === 'passage' ? r.int(3, 4) : r.int(2, 3), out = [];
    while (out.length < n && free.length) { const e = pickFresh(r, free, recent); out.push({ ...e }); free.splice(free.indexOf(e), 1); }
    text = out.length > 1 ? out : out.length ? out[0] : own.length ? pickFresh(r, own, recent) : null;
  }
  if (text !== null) for (const k of saidKeys(text)) used.add(k);
  return text === null ? null : typeof text === 'string' ? text : Array.isArray(text) ? text : { ...text };
}
// The voice instrument of one song, or null: drawn with the style's weight as its chance, on its own stream. One line:
// its way by the style's weights, its text a style's line for that way or vocabulary entries (drawLine: a group the
// style names, else one drawn); a speaker among the style's that is not the narrator's. A song with one phrase that is
// a refrain hears it at most 3 times (times).
// voice-controls (#77): the options (opts.voice, voice-options.js) change how often a song gets one (never, the style's
// weight, often: twice the weight up to 0.9, always), the ways it may use and how many phrases it speaks; the other
// phrases and their lines come from `more`, a stream of their own. recent (voice-track-tuning D5): the lines the songs
// before said, key → song index.
export function spokenFor(R, opts, voice, rng, more = null, speakers = [], recent = null) {
  const V = voiceOption(opts.voice);
  let sp = R.spoken;
  if (V) {
    // (Sempre, voice-full-controls D14: every song, whatever the style's weight, the complexity or the artist)
    if (V.presence === 'never' || (V.presence !== 'always' && !((opts.complexity ?? OPTION_DEFAULTS.complexity) > 0))) return null;
    // (a single song with the voice instrument on, from a style without one: every way, a vocabulary line, a speaker of
    // the styles that have one)
    if (V.presence === 'always' && !(sp && sp.weight > 0)) sp = { ...(sp || {}), ...SPOKEN_FALLBACK, speakers: speakers.length ? speakers : (sp && sp.speakers) || [] };
    const chance = !sp || !(sp.weight > 0) ? 0 : V.presence === 'always' ? 1 : V.presence === 'often' ? Math.min(0.9, sp.weight * 2) : sp.weight;
    if (!(chance > 0) || !rng.chance(chance)) return null;
  // (complexity 0 keeps the plain songs of the director's version 2: no voice instrument)
  } else if (!sp || !(sp.weight > 0) || !((opts.complexity ?? OPTION_DEFAULTS.complexity) > 0) || !rng.chance(sp.weight)) return null;
  // (ways chosen by the options: each as likely)
  const w = V && V.ways ? Object.fromEntries(V.ways.map(k => [k, 1])) : sp.ways && Object.keys(sp.ways).length ? sp.ways : { refrain: 1 }, ways = Object.keys(w).filter(k => w[k] > 0);
  if (!ways.length) return null;
  const way = rng.weighted(ways, ways.map(k => w[k]));
  // (a vocabulary chosen for the next songs, D16: its lines instead of the style's)
  if (V && VOCAB_GROUPS.includes(V.vocab)) sp = { ...sp, vocab: V.vocab, lines: {} };
  const group = VOCAB_GROUPS.includes(sp.vocab) ? sp.vocab : rng.pick(VOCAB_GROUPS);
  sp = { ...sp, vocab: group };
  const used = new Set(), text = drawLine(rng, way, { lines: (sp.lines && sp.lines[way]) || [], group, used, recent });
  const nar = speakerId(voice && voice.settings && voice.settings.speaker);
  const own = (sp.speakers || []).map(speakerId).filter(x => x && x !== nar), speaker = rng.pick(own.length ? own : SPEAKERS.filter(x => x !== nar));
  const settings = { ...VOICE_DEFAULT, gain: 0.5, room: 0.3, speaker };
  // a character now and then (more often on a chop, which may go further)
  // (only the characters the combos file allows for the speaker heard, D3 point 2; none: the plain voice)
  // (voice-clear-optional: "clear" off for the speaker heard: always a character, any allowed one when none of the way's)
  const heard = (V && cleanSound(V.sound).speaker) || speaker, forced = forcedStyles(heard, opts.combos || undefined);
  if (rng.chance(way === 'chop' ? 0.6 : 0.25 + 0.3 * (opts.chaos ?? 0.3)) || forced) {
    const ok = allowedCharacters(heard, opts.combos || undefined), list = (way === 'chop' ? ['robot', 'radio', 'dirty', 'echo'] : ['radio', 'deep', 'cathedral', 'echo', 'slow']).filter(c => ok.includes(c));
    if (list.length) Object.assign(settings, VOICE_CHARACTERS[rng.pick(list)]); else if (forced) Object.assign(settings, characterSound(rng.pick(forced))); else rng.next();
  }
  const pat = { way, text, ...extrasFor(way, rng) };
  // the voice track's sound for the next songs (D4): over the draw, the speaker when one is set
  if (V && V.sound) Object.assign(settings, soundPatch(V.sound));
  const out = { track: { id: 'words', name: 'Words', type: 'spoken', settings, patterns: { A: pat } }, way };
  const one = () => { if (way === 'refrain') pat.times = REFRAIN_TIMES; return out; };
  if (!V || !more) return one();
  // where it may speak (D7): quiet only places as before; other kinds go through the parts, also for one phrase
  const where = whereOf(V.where);
  if (!isQuietOnly(where)) { out.where = where; out.track.voiceOptions = { where }; }
  const [lo, hi] = PHRASE_RANGES[V.phrases] || [1, 1], n = more.int(lo, hi);
  if (n <= 1) { if (out.where) out.phrases = [{ key: 'A', way }]; return one(); }
  const phrases = morePhrases(sp, V, out.track.patterns, ways, w, n, more, { used, recent });
  if (phrases.length > 1 || out.where) out.phrases = phrases;
  return phrases.length > 1 ? out : one();
}
// a style with no voice instrument of its own, for a single song with the voice instrument on (voice-controls)
const SPOKEN_FALLBACK = { weight: 1, ways: Object.fromEntries(VOICE_WAYS.map(k => [k, 1])) };
// the phrases of line A among n mixed phrases (voice-track-tuning D3): at most 3, the first included, spread, never two
// in a row
export const mixedSlots = n => { const k = n <= 2 ? 1 : n <= 5 ? 2 : 3; return new Set(Array.from({ length: k }, (_, i) => Math.round(i * n / k))); };
// Several phrases (voice-controls D4): n phrases in order, [{ key, way }], each a pattern of the spoken track (A is the
// line drawn above). different: a new line each time; repeated: A every time; mixed: A at most 3 times, spread
// (mixedSlots), a new line in the other phrases. A new line: drawLine, never a line or an entry the song says already
// (used), the lines said in the songs before last (recent). The lines run out: fewer phrases (the count is a ceiling).
export function morePhrases(sp, V, patterns, ways, w, n, more, { used = null, recent = null } = {}) {
  const A = patterns.A, group = VOCAB_GROUPS.includes(sp.vocab) ? sp.vocab : more.pick(VOCAB_GROUPS);
  const said = used || new Set(saidKeys(A.text)), slots = V.kind === 'mixed' ? mixedSlots(n) : null;
  const out = [], keys = 'BCDEFGHIJKLMNOPQRSTUVWXYZ';
  let k = 0;
  for (let j = 0; j < n; j++) {
    if (j === 0 || V.kind === 'repeated' || (slots && slots.has(j))) { out.push({ key: 'A', way: A.way }); continue; }
    const way = more.weighted(ways, ways.map(x => w[x])), text = drawLine(more, way, { lines: (sp.lines && sp.lines[way]) || [], group, used: said, recent });
    if (text === null) break;
    const key = keys[k++];
    patterns[key] = { way, text, ...extrasFor(way, more) };
    out.push({ key, way });
  }
  return out;
}
// where the voice instrument plays in a directed song: a clip and the bar it comes in. A refrain is in the whole song
// (its lines only sound in the quiet sections); a passage in the first break (else the intro, else the outro); a chop
// in the first groove or drop where fewer tracks than the usual most play (it counts as a layer); an opening in the
// first section, its line ending before the next track comes in.
function spokenPlace(plan, steps, base) {
  const secs = []; let at = 0;
  for (const s of plan.sections) { secs.push({ ...s, start: at }); at += s.bars; }
  const way = plan.spoken.way, find = roles => roles.map(r => secs.find(s => s.role === r)).find(Boolean);
  if (way === 'refrain') return { start: 0, bars: plan.bars };
  if (way === 'opening') {
    // the bars before the next track comes in that the line needs (its length estimated from its words, a beat to
    // spare): the clip ends where that track enters, so the line ends before it
    const next = steps.filter(s => s.at > 0 && s.add !== undefined).sort((a, b) => a.at - b.at)[0];
    if (!next) return { start: 0, bars: secs[0].bars };
    const t = plan.spoken.track.patterns.A.text, wordsOf = typeof t === 'string' ? (t.startsWith('vocab:') ? 3 : t.split(/\s+/).length) : Array.isArray(t) ? t.length : String(t.en || '').split(/\s+/).length;
    const bpb = meterSteps(plan.meter) / 4, beats = (wordsOf * 0.38 + 0.3) * plan.bpm / 60 / ((plan.spoken.track.settings || {}).tempo || 1);
    const k = Math.min(next.at, Math.ceil((beats + 1) / bpb));
    return { start: next.at - k, bars: k };
  }
  if (way === 'passage') { const s = find(['break', 'intro', 'outro']) || secs[0]; return { start: s.start, bars: s.bars }; }
  const count = bar => playing(stateAt(working(base, steps), bar).song).length;
  const s = secs.find(x => ['groove', 'drop', 'build', 'peak'].includes(x.role) && count(x.start) < plan.usualHigh) || secs.find(x => x.role !== 'intro' && x.role !== 'outro') || secs[0];
  return { start: s.start, bars: Math.min(CHOP_BARS, s.bars) };
}

// Where several phrases play (voice-controls D4): one clip per phrase, each in a quiet part (a phrase of the plan, 8
// bars or so, in an intro, a break or an outro, or one where few tracks play), at most one phrase per part, spread over
// the song. A refrain only speaks in an intro, a break or an outro (placeSpoken), so it goes to one of those. A phrase
// that finds no part is dropped (the count is a ceiling).
function spokenParts(plan, steps, base) {
  const len = plan.phrase, song = working(base, steps), few = Math.max(2, Math.floor(plan.usualHigh / 2));
  const where = plan.spoken.where || null, roleOf = k => (plan.plan[Math.floor(k / 2)] || {}).role;
  let parts = Array.from({ length: Math.ceil(plan.bars / len) }, (_, k) => ({ start: k * len, named: ['intro', 'break', 'outro'].includes(roleOf(k)) }));
  if (!where) parts = parts.filter(p => p.named || playing(stateAt(song, p.start).song).length <= few);
  else {
    // (where, voice-full-controls D7: quiet parts as above, busy ones with three quarters of the usual most tracks or
    // a drop or a peak, medium the rest; the kinds allowed, quiet first, each kind spread over the song)
    parts = parts.map((p, k) => { const n = playing(stateAt(song, p.start).song).length; return { ...p, kind: p.named || n <= few ? 'quiet' : n >= plan.usualHigh * 0.75 || ['drop', 'peak'].includes(roleOf(k)) ? 'busy' : 'medium' }; })
      .filter(p => where.includes(p.kind));
  }
  const list = plan.spoken.phrases, N = list.length;
  let chosen = parts.length <= N ? parts.map((_, i) => i) : Array.from({ length: N }, (_, j) => Math.round(j * (parts.length - 1) / Math.max(1, N - 1)));
  if (where && parts.length > N) {
    chosen = [];
    for (const kind of ['quiet', 'medium', 'busy']) {
      const idx = parts.map((p, i) => (p.kind === kind ? i : -1)).filter(i => i >= 0), need = N - chosen.length;
      if (need <= 0) break;
      chosen.push(...(idx.length <= need ? idx : Array.from({ length: need }, (_, j) => idx[Math.round(j * (idx.length - 1) / Math.max(1, need - 1))])));
    }
    chosen.sort((a, b) => a - b);
  }
  const fits = (ph, p) => ph.way !== 'refrain' || p.named || (!!where && p.kind !== 'quiet'), taken = new Set(), clips = [];
  list.forEach((ph, j) => {
    if (j >= chosen.length) return;
    let i = chosen[j];
    if (taken.has(i) || !fits(ph, parts[i])) {
      // the nearest free part it fits in, not one kept for a later phrase
      const later = chosen.slice(j + 1);
      i = parts.map((_, x) => x).filter(x => !taken.has(x) && !later.includes(x) && fits(ph, parts[x])).sort((a, b) => Math.abs(a - i) - Math.abs(b - i) || a - b)[0];
      if (i === undefined) return;
    }
    taken.add(i);
    const p = parts[i];
    clips.push({ start: p.start, bars: Math.min(ph.way === 'chop' ? CHOP_BARS : len, plan.bars - p.start), pattern: ph.key });
  });
  return clips.sort((a, b) => a.start - b.start);
}

// ---------- moves ----------

const KIND_OF_ADD = { drums: 'add-drums', bass: 'add-bass', arp: 'add-lead', hook: 'add-lead', pad: 'add-pad', guitar: 'add-guitar', texture: 'add-texture', riser: 'add-riser' };
const SPACE = ['delay', 'reverb'], DIRT = ['distort', 'crush', 'phaser'];

// the most tracks a steered song plays at once, at every bar (the riser and the voices not counted): the console's
// cap (radio-arrangement D4), held by the director too (after-tests-oct28 D8)
export const TRACK_CAP = 12;
// whether a track counts toward the cap: the riser marks a moment, the voices (the Narrator and the voice track) speak
// over the music (radio-arrangement D4)
export const countsToCap = t => t.type !== 'riser' && t.type !== 'voice' && t.type !== 'spoken';
const countedOn = state => playing(state).filter(countsToCap);
// every move allowed on a boundary, given the current state
export function candidateMoves(state, ctx, blocked, rng) {
  const out = [], on = playing(state), byId = id => state.tracks.find(t => t.id === id), room = countedOn(state).length < TRACK_CAP;
  for (const t of state.tracks) {
    if (t.type === 'voice' || t.type === 'riser' || t.type === 'spoken' || blocked.has(t.id)) continue;
    const isOn = !t.mute;
    if (!isOn) { if (on.length < ctx.hardMax && room) out.push({ kind: KIND_OF_ADD[t.type], track: t.id, step: { add: t.id } }); continue; }
    const drumsOn = on.filter(x => x.type === 'drums').length;
    // (tracks the listener added stay until the song's final outro, radio-arrangement D4)
    if (on.length > 1 && !(ctx.protect && ctx.protect.has(t.id))) out.push({ kind: 'strip', track: t.id, step: { remove: t.id }, lastDrum: t.type === 'drums' && drumsOn === 1 });
    const cur = (t.clips[0] || {}).pattern, pats = Object.keys(t.patterns);
    if (pats.length > 1) out.push({ kind: 'variation', track: t.id, step: { pattern: { track: t.id, to: pats[(pats.indexOf(cur) + 1) % pats.length] } } });
    const s = t.settings || {};
    if (MELODIC.includes(t.type) && Number.isFinite(s.cutoff)) {
      if (s.cutoff < 6000) out.push({ kind: 'brighter', track: t.id, step: { set: { track: t.id, cutoff: Math.round(Math.min(8000, s.cutoff * 1.6)) } } });
      if (s.cutoff > 300) out.push({ kind: 'darker', track: t.id, step: { set: { track: t.id, cutoff: Math.round(Math.max(200, s.cutoff / 1.6)) } } });
    }
    if (['bass', 'guitar', 'drums'].includes(t.type)) {
      const d = s.drive || 0;
      if (d < 2.5) out.push({ kind: 'dirtier', track: t.id, step: { set: { track: t.id, drive: round(Math.min(3, d + 0.7)) } } });
      if (d > 0) out.push({ kind: 'cleaner', track: t.id, step: { set: { track: t.id, drive: round(Math.max(0, d - 0.7)) } } });
    }
    if (MELODIC.includes(t.type)) {
      const have = (byId(t.id).rack || []).map(d => d.device);
      // held pads clip with distortion: they only get space or colour; distortion stays gentle (the default 2 clips held chords)
      const free = [...SPACE, ...DIRT].filter(d => !have.includes(d) && !(t.type === 'pad' && d === 'distort'));
      if (free.length && have.length < 2) {
        const dev = rng.pick(free), extra = dev === 'distort' ? { amount: 0.8 } : dev === 'crush' ? { bits: 8 } : {};
        out.push({ kind: SPACE.includes(dev) ? 'more-space' : 'dirtier', track: t.id, step: { rack: { track: t.id, device: dev, ...extra } } });
      }
      if (have.length) out.push({ kind: 'cleaner', track: t.id, step: { unrack: { track: t.id, device: have[0] } } });
    }
  }
  return out;
}

// the song as the director sees it while writing: every track muted until a step adds it
const working = (base, steps) => ({ ...base, build: steps });
const measure = (song, bar, ctx) => energyOf(stateView(song, bar).song, ctx);

const stepIds = s => [...['add', 'remove'].flatMap(k => (s[k] === undefined ? [] : Array.isArray(s[k]) ? s[k] : [s[k]])), ...['set', 'pattern', 'rack', 'unrack'].filter(k => s[k]).map(k => s[k].track)];

// Writes the steps of a planned song: phrase by phrase, moves toward the target energy.
// steer (radio steering, #24, steering.js): keep = steps before the boundary "from", kept as they are;
// forced = { boundary: [moves] } taken before the ordinary ones; locked = track ids no move may touch.
// protect (radio-arrangement D4) = [{ id, at }] tracks the listener added on bar `at`: the director never strips them
// before the song's final outro, and one that sat out a break or a charge comes back on the next phrase.
// hold (D11) = [[from, to]] bars around the listener's risers, where the director places no riser of its own.
export function directSong(plan, opts, rng, comments, steer = {}) {
  const { phrase, bars, R } = plan;
  const { keep = [], from = 0, forced = {}, locked = [], protect = [], hold = [] } = steer;
  const ctx = { usual: plan.usualHigh, weights: R.energy, hardMax: plan.hardMax };
  // the closing run of outros: from its first double phrase the listener's tracks leave with the rest
  let outroFrom = plan.plan.length;
  while (outroFrom > 0 && plan.plan[outroFrom - 1].role === 'outro') outroFrom--;
  const guard = new Set(protect.map(p => p.id));
  const voice = { id: 'voice', name: 'Narrator', type: 'voice', settings: plan.voice.settings, patterns: {}, clips: [] };
  if (plan.voice.rack && plan.voice.rack.length) voice.rack = plan.voice.rack;
  const base = { tracks: [...plan.tracks.map(t => ({ ...t, mute: true, clips: [{ start: 0, bars, pattern: 'A' }] })), voice] };
  if (plan.spoken) base.tracks.splice(base.tracks.length - 1, 0, { ...JSON.parse(JSON.stringify(plan.spoken.track)), mute: true, clips: [{ start: 0, bars, pattern: 'A' }] });
  // the effect gestures placed on the song's first writing (plan.gestures, director-fold-ring): a rewrite leaves their
  // steps out of the director's view and puts them back at the end, so its moves are the ones the song had
  const gKeys = new Set((plan.gestures || []).flatMap(g => g.steps.map(x => JSON.stringify(x))));
  const steps = keep.filter(s => !gKeys.has(JSON.stringify(s))).map(s => ({ ...s })), phrases = [], moved = new Map(); // track id → boundary index of its last move
  const M = rng.moves;
  let lastKind = '', lastSay = -Infinity, brokeDrums = [], waitDrums = [];
  // the memory of the loop, from the kept steps
  for (const s of steps) { for (const id of stepIds(s)) moved.set(id, Math.floor(s.at / phrase)); if (s.say) lastSay = Math.max(lastSay, s.at); }
  if (from > 0) {
    const st = stateView(working(base, steps), from * phrase).song, added = new Set(steps.flatMap(s => stepIds(s)));
    brokeDrums = st.tracks.filter(t => t.type === 'drums' && t.mute && added.has(t.id)).map(t => t.id);
  }
  const boundaries = bars / phrase;
  const say = (kind, at) => { lastSay = at; return pickPhrase(kind, comments); };
  // the listener's "+" and "−" on the half-phrase start after boundary k (console-add-waves D6): on their bar, after the
  // moves of the phrase start, as the listener's (keys k + 0.5 of forced; a song without them is written as before)
  const half = k => {
    const fs = forced[k + 0.5];
    if (!fs || !fs.length) return;
    const at = (k + 0.5) * phrase;
    for (const f of fs) {
      const ids = f.tracks || [f.track];
      if (ids.some(id => locked.includes(id) && !f.mixer)) continue;
      steps.push({ at, ...f.step, by: 'listener' });
      ids.forEach(id => moved.set(id, k));
    }
  };
  // (a rewrite from a half-phrase start: the steps of its phrase start are kept, its own moves go on its bar)
  if (from % 1) half(Math.floor(from));
  for (let k = Math.ceil(from); k < boundaries; k++) {
    const at = k * phrase, d = Math.floor(k / 2), { role, target } = plan.plan[d];
    const isDouble = k % 2 === 0, prevRole = d > 0 ? plan.plan[d - 1].role : null;
    // the listener's curves for this part (#40): set ones are soft targets next to energy
    const part = plan.plan[d], lift = liftOf(part), charge = chargeOf(plan.plan, d), released = d > 0 && role === 'drop' && chargeOf(plan.plan, d - 1);
    const setCurves = ['density', 'brightness', 'tension'].filter(c => curveOf(part, c) !== null);
    const curveGap = song => {
      if (!setCurves.length) return 0;
      const m = curveParts(stateView(song, at).song, { lift });
      return setCurves.reduce((a, c) => a + (c === 'density' ? Math.abs(m.density - curveOf(part, c)) / Math.max(3, plan.usualHigh) : Math.abs(m[c] - curveOf(part, c))), 0);
    };
    const landmark = isDouble && role !== prevRole && LANDMARKS.includes(role);
    const nextRole = k % 2 === 1 && d + 1 < plan.plan.length ? plan.plan[d + 1].role : null;
    // tracks that cannot move now: moved on the previous boundary, or needed by a big event on the next one
    const blocked = new Set([...[...moved].filter(([, b]) => b === k - 1).map(([id]) => id), ...locked]);
    ctx.protect = d < outroFrom ? guard : null;
    // the listener's risers: the director's riser stays out of their bars (and the phrase around them)
    const held = hold.some(([a, b]) => at >= a - phrase && at <= b + phrase);
    // a listener's kept step on this boundary (a vary, radio-variation) holds its track there
    for (const s of keep) if (s.by === 'listener' && s.pattern && s.at === k * phrase) stepIds(s).forEach(id => blocked.add(id));
    if (nextRole === 'break' || nextRole === 'drop') base.tracks.filter(t => t.type === 'drums').forEach(t => blocked.add(t.id));
    const hardEnd = has(opts, 'hard-endings') && boundaries > 2;
    if (hardEnd && k === boundaries - 2) base.tracks.forEach(t => blocked.add(t.id));
    const chosen = [];
    const take = move => { chosen.push(move); steps.push({ at, ...move.step }); (move.tracks || [move.track]).forEach(id => { moved.set(id, k); blocked.add(id); }); };
    let state = stateView(working(base, steps), at).song;
    // the listener's moves come first on their boundary (they ignore the one-move-per-track rule, not the locks)
    // (a track the listener brings in here is not taken out by the break or the charge of the same boundary)
    const brought = new Set();
    // (a "+" on the half-phrase start just before this boundary, console-add-waves D6, counts as brought in here: it
    // plays at least the phrase it enters, so the break or the charge of this boundary leaves it in, added-tracks-play)
    // (read from protect, which holds every listener track with its bar, so a later rewrite from this boundary keeps it)
    for (const p of protect) if (p.at === at - phrase / 2) brought.add(p.id);
    for (const f of forced[k] || []) {
      if (f.mixer && f.step && f.step.add !== undefined) [].concat(f.step.add).forEach(id => brought.add(id));
      const ids = f.tracks || [f.track];
      if (ids.some(id => locked.includes(id) && !f.mixer)) continue;
      take({ ...f, by: 'listener' }); steps[steps.length - 1].by = 'listener';
    }
    state = stateView(working(base, steps), at).song;
    // the listener's tracks that sat out a break or a charge come back on the next phrase (D4)
    if (protect.length && k > 0 && role !== 'break' && !(charge && !isDouble) && d < outroFrom) {
      // (only as many as fit under the cap at this bar, in the order they came in; the others wait for a later phrase, D8)
      const back = protect.filter(p => p.at < at && !locked.includes(p.id) && (state.tracks.find(t => t.id === p.id) || {}).mute).map(p => p.id).slice(0, Math.max(0, TRACK_CAP - countedOn(state).length));
      if (back.length) { take({ kind: 'back', phrase: KIND_OF_ADD[(state.tracks.find(t => t.id === back[0]) || {}).type] || 'drop', track: back[0], tracks: back, step: { add: back }, quiet: true }); state = stateView(working(base, steps), at).song; }
    }

    if (k === 0 && !(forced[0] || []).length) {
      // start: the first one or two instruments in the usual entry order
      const order = state.tracks.filter(t => t.type !== 'voice' && t.type !== 'riser' && t.type !== 'spoken').sort((a, b) => ENTRY.indexOf(a.type) - ENTRY.indexOf(b.type));
      let first = order.slice(0, has(opts, 'slow-builds') ? 1 : target > 0.35 || order.length < 3 ? 2 : 1).map(t => t.id);
      const tex = has(opts, 'texture-first') && order.find(t => t.type === 'texture');
      if (tex && !first.includes(tex.id)) first = [...first.slice(0, 1), tex.id];
      if (first.length) take({ kind: 'song-start', track: first[0], tracks: first, step: { add: first } });
    } else if (hardEnd && k === boundaries - 1) {
      const all = playing(state).filter(t => t.type !== 'voice').map(t => t.id);
      if (all.length) take({ kind: 'song-end', track: all[0], tracks: all, step: { remove: all } });
    } else if (landmark && role === 'break') {
      // (a locked drum sits out the break too and comes back at the drop, after-tests-oct28 D7; the lock keeps its sound
      // and pattern. Locked tracks of the other instruments play through, radio-arrangement D12)
      const drums = playing(state).filter(t => t.type === 'drums' && !brought.has(t.id)).map(t => t.id);
      if (drums.length && playing(state).length > drums.length) { brokeDrums = drums; take({ kind: 'break', track: drums[0], tracks: drums, step: { remove: drums } }); }
    } else if (landmark && role === 'drop' && brokeDrums.length) {
      // (as many as fit under the cap; the others come back on a later phrase where they fit, D8)
      const muted = brokeDrums.filter(id => state.tracks.find(t => t.id === id).mute), back = muted.slice(0, Math.max(0, TRACK_CAP - countedOn(state).length));
      if (back.length) take({ kind: 'drop', track: back[0], tracks: back, step: { add: back } });
      waitDrums = muted.filter(id => !back.includes(id));
      brokeDrums = [];
    } else if (waitDrums.length && role !== 'break' && !charge && k > 0 && d < outroFrom) {
      const muted = waitDrums.filter(id => (state.tracks.find(t => t.id === id) || {}).mute), back = muted.slice(0, Math.max(0, TRACK_CAP - countedOn(state).length));
      if (back.length) take({ kind: 'drop', track: back[0], tracks: back, step: { add: back }, quiet: true });
      waitDrums = muted.filter(id => !back.includes(id));
    }
    const riser = base.tracks.find(t => t.type === 'riser');
    // the charge before a drop: the riser from the first phrase, fewer drums on the last one (the drop brings them back)
    if (charge && k > 0) {
      state = stateView(working(base, steps), at).song;
      const r = riser && state.tracks.find(t => t.id === riser.id);
      if (isDouble && r && r.mute && !locked.includes(riser.id) && !held) take({ kind: 'add-riser', track: riser.id, step: { add: riser.id } });
      if (!isDouble) {
        // (locked drums too, after-tests-oct28 D7: the drop brings them back)
        const drums = playing(state).filter(t => t.type === 'drums' && !brought.has(t.id));
        if (drums.length) { const out = drums[drums.length - 1].id; brokeDrums = [...new Set([...brokeDrums, out])]; take({ kind: 'charge', track: out, step: { remove: out } }); }
      }
      state = stateView(working(base, steps), at).song;
    }
    // riser: in the phrase before a big moment, out in the phrase after it
    if (riser && !blocked.has(riser.id) && !held) {
      const r = state.tracks.find(t => t.id === riser.id);
      if (r.mute && nextRole && nextRole !== role && LANDMARKS.includes(nextRole) && nextRole !== 'break') take({ kind: 'add-riser', track: riser.id, step: { add: riser.id } });
      else if (!r.mute && moved.get(riser.id) === k - 2) take({ kind: 'strip', track: riser.id, step: { remove: riser.id }, quiet: true });
    }
    // ordinary moves toward the target
    state = stateView(working(base, steps), at).song;
    const gap = Math.abs(measure(working(base, steps), at, ctx) - target);
    let want = (k === 0 ? 0 : 1) + (gap > 0.2 ? 1 : 0) + (landmark && gap > 0.35 ? 1 : 0) - chosen.filter(c => !c.quiet && c.kind !== 'charge').length + (k === 0 ? 0 : 0);
    if (k > 0 && setCurves.length && curveGap(working(base, steps)) > 0.25) want++;
    if (charge && k > 0) want = Math.max(want, 1);
    // an artist's pace: busy artists add a move, calm ones sometimes let a phrase go by
    if (opts.pace !== undefined && k > 0) { if (opts.pace > 0.7) want++; else if (opts.pace < 0.3 && gap < 0.15 && M.chance(0.6)) want = 0; }
    const slow = has(opts, 'slow-builds') && k > 0 && k < boundaries / 2;
    if (slow) want = Math.min(want, 1);
    if (hardEnd && k >= boundaries - 2) want = 0;
    for (let i = 0; i < want; i++) {
      state = stateView(working(base, steps), at).song;
      const e0 = energyOf(state, ctx);
      let cands = candidateMoves(state, ctx, blocked, M);
      // after the intro, below the usual count of tracks, the first move adds one (taste rule: 4 to 5 layers)
      // (not when the listener asked for fewer tracks, #40)
      const fewer = curveOf(part, 'density') !== null && curveOf(part, 'density') < R.tracks.usual[0];
      if (k >= 2 && i === 0 && !fewer && playing(state).length < R.tracks.usual[0] && !['break', 'outro'].includes(role)) {
        const adds = cands.filter(c => c.step.add !== undefined);
        if (adds.length) cands = adds;
      }
      if (!cands.length) break;
      // (the listener's added tracks sit on top of the usual count: the director does not strip its own tracks to make
      // room for them, so a "+" is not undone by the next phrase, radio-arrangement D4; fix-31 sf3)
      const mine = ctx.protect ? playing(state).filter(t => ctx.protect.has(t.id) && countsToCap(t)).length : 0;
      let best = null;
      for (const c of cands) {
        const e = measure(working(base, [...steps, { at, ...c.step }]), at, ctx);
        let score = -Math.abs(e - target);
        if (c.kind === lastKind) score -= 0.03;
        const count = playing(stateView(working(base, [...steps, { at, ...c.step }]), at).song).length;
        const high = Math.max(plan.usualHigh + mine, curveOf(part, 'density') ?? 0);
        if (count > high) score -= 0.08 * (count - high);
        // below the usual count, prefer adding, and in the usual entry order (drums, bass, pads, …)
        const low = fewer ? curveOf(part, 'density') : R.tracks.usual[0], before = playing(state).length;
        if (k > 0 && before < low && c.step.add !== undefined) score += 0.06 + 0.03 * (1 - ENTRY.indexOf(state.tracks.find(t => t.id === c.track).type) / ENTRY.length);
        if (k > 0 && count < low && c.step.remove !== undefined) score -= 0.06;
        if (c.lastDrum && role !== 'break') score -= 0.3;
        if (Math.abs(e0 - target) < 0.08 && ['variation', 'more-space', 'brighter', 'darker', 'dirtier', 'cleaner'].includes(c.kind)) score += 0.04;
        if (opts.moveWeights && opts.moveWeights[c.kind]) score += 0.015 * opts.moveWeights[c.kind];
        if (slow && c.step.add !== undefined) score += 0.5;
        if (setCurves.length) score -= curveGap(working(base, [...steps, { at, ...c.step }]));
        if (charge) score += { darker: 0.05, dirtier: 0.05, brighter: -0.05, cleaner: -0.05 }[c.kind] || 0;
        if (released && isDouble) score += { brighter: 0.06, darker: -0.06 }[c.kind] || 0;
        score += M.range(0, 0.02);
        if (!best || score > best.score) best = { ...c, score };
      }
      take(best);
      lastKind = best.kind;
    }
    // the cap at every bar (after-tests-oct28 D8): with the listener's tracks the director may keep more than 12 playing
    // where it would have stripped some before; its own tracks leave, the last that came in first (never a listener's
    // track before the final outro, where they leave with the rest, nor a locked one or one brought in on this
    // boundary). Songs with no commands never reach it
    {
      state = stateView(working(base, steps), at).song;
      let over = countedOn(state).length - TRACK_CAP;
      if (over > 0) {
        const entry = id => { const i = steps.findIndex(x => stepIds(x).includes(id) && (x.add !== undefined)); return i < 0 ? -1 : i; };
        const out = countedOn(state).filter(t => !(d < outroFrom && guard.has(t.id)) && !locked.includes(t.id) && !brought.has(t.id) && !chosen.some(c => c.step && c.step.add !== undefined && [].concat(c.step.add).includes(t.id))).sort((x, y) => entry(y.id) - entry(x.id)).slice(0, over).map(t => t.id);
        if (out.length) take({ kind: 'strip', track: out[0], tracks: out, step: { remove: out }, quiet: true });
      }
    }
    // comment: always on the start, big events and the song end; about half of the other boundaries; never closer than 8 bars
    const main = chosen.find(c => !c.quiet) || chosen[0];
    const isEnd = k === boundaries - 2;
    let said = null;
    const talk = curveOf(part, 'voice') ?? opts.talk ?? OPTION_DEFAULTS.talk;
    if (main && talk > 0 && at - lastSay >= 8) {
      // (a listener's move may name the phrase it says: an added instrument, another sound)
      const kind = isEnd ? 'song-end' : main.phrase || main.kind;
      if (k === 0 || isEnd || ['break', 'drop'].includes(kind) || comments.chance(Math.min(1, 1.1 * talk))) said = say(kind, at);
    }
    if (said) { const first = steps.find(s => s.at === at); first.say = said; }
    phrases.push({ bar: at, role, target: round(target), moves: chosen.map(c => `${c.kind} ${(c.tracks || [c.track]).join('+')}`), say: said ? said.en : null });
    half(k);
  }
  // the voice instrument (voice-instrument): it comes in on the bar its clip starts (kept steps stay as they are)
  if (plan.spoken) {
    const sp = base.tracks.find(t => t.type === 'spoken');
    // several phrases (voice-controls): a clip each in the quiet parts; the patterns no clip uses are left out
    if (plan.spoken.phrases) {
      sp.clips = spokenParts(plan, steps, base);
      const keys = new Set(sp.clips.map(c => c.pattern));
      sp.patterns = Object.fromEntries(Object.entries(sp.patterns).filter(([k]) => keys.has(k)));
      if (sp.clips.length && sp.clips[0].start >= from * phrase && !steps.some(s => s.add === sp.id)) steps.push({ at: sp.clips[0].start, add: sp.id });
    } else {
      const c = spokenPlace(plan, steps, base);
      sp.clips = [{ start: c.start, bars: c.bars, pattern: 'A' }];
      // an opening line ends before the next track that comes in
      if (plan.spoken.way === 'opening') { const next = steps.filter(s => s.at > 0 && s.add !== undefined).sort((a, b) => a.at - b.at)[0]; if (next) sp.patterns = { A: { ...sp.patterns.A, before: [].concat(next.add)[0] } }; }
      if (c.start >= from * phrase && !steps.some(s => s.add === sp.id)) steps.push({ at: c.start, add: sp.id });
    }
    // (the step that brings it in goes in bar order, as a steering rewrite sorts the steps: voice-full-controls, now that
    // every style may draw a voice track)
    steps.sort((a, b) => a.at - b.at);
  }
  // tracks never added would play from the start: leave them out; the others need no base mute
  const used = new Set(steps.flatMap(s => (s.add === undefined ? [] : Array.isArray(s.add) ? s.add : [s.add])));
  // the effect gestures (director-fold-ring): placed once, on the song's first writing, from their own stream; their
  // steps go after the director's on the same bar
  if (plan.gestures === undefined) plan.gestures = placeGestures(plan, steps, base, opts, { locked, guard });
  if (plan.gestures.length) {
    const add = gestureSteps(plan.gestures, working(base, steps), from * phrase, bars, used, locked);
    if (add.length) { steps.push(...add); steps.splice(0, steps.length, ...steps.map((x, i) => [x, i]).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(([x]) => x)); }
  }
  const tracks = base.tracks.filter(t => t.type === 'voice' || used.has(t.id)).map(({ mute, ...t }) => t);
  return { tracks, steps, phrases, ctx };
}

// ---------- titles and session ----------

function titleOf(styles, byId, rng) {
  const words = n => { const out = []; for (let i = 0; i < 20 && out.length < n; i++) { const r = byId[rng.pick(styles)], lang = rng.pick(['en', 'it', 'es']), w = rng.pick(r.words[lang]); if (!out.includes(w)) out.push(w); } return out; };
  return words(rng.chance(0.3) ? 1 : 2).join(' ');
}

// One song of the session: plan, steps, the v2 song and its session entry.
// memory: { recent, uses } of the session (sessionMemory, voice-track-tuning D5, D6)
function makeSong({ parts, byId, prev, opts, rng, index, seed, memory = null }) {
  const recent = memory ? memory.recent : null;
  const plan = planSong({ parts, byId, prev, opts, rng, index, recent });
  const styles = stylesOf(parts), id = `endless-${slug(seed)}-${index + 1}`;
  // my phrases (my-phrases D4): with a snapshot of the collection (opts.mine, never with Mai), the vocabulary lines of
  // the voice track become phrases of mine, written out in the plan's track (steering rewrites from it), drawn on
  // streams of their own after every other draw of the plan. In a session (D6) the use counts add the times each
  // phrase was written into the songs before, and the phrases of the 5 songs before are left out while others are free
  const mine = opts.mine && memory ? withSessionUses(opts.mine, memory.uses) : opts.mine;
  const mineUsed = mine && plan.spoken ? mineSpokenTrack(plan.spoken.track, mine, id, styles, { recent }) : [];
  const { tracks, steps, phrases, ctx } = directSong(plan, opts, rng, rng.comments);
  const title = titleOf(styles, byId, rng.titles);
  const names = lang => styles.map(id => byId[id].name[lang]).join(' + ');
  const song = {
    format: FORMAT, version: VERSION, id, title,
    style: { en: `Endless · ${names('en')} · ${plan.key} · ${plan.bpm} BPM · ${plan.shape}`, it: `Endless · ${names('it')} · ${plan.key} · ${plan.bpm} BPM · ${plan.shape}` },
    tags: { styles }, origin: 'endless',
    sections: plan.sections.map(({ role, ...s }) => s), tracks, build: steps,
  };
  // the build style of the style that gives the drums (switch-styles): the song opens with it in Compose
  const bs = byId[parts.drums] && byId[parts.drums].buildStyle, pf = byId[parts.drums] && byId[parts.drums].profile;
  if (bs) song.buildStyle = bs;
  // and its performance profile (performance-profiles)
  if (pf) song.profile = pf;
  // the narrator style of the voice part's style (voice-instrument): poetic images instead of explanations
  if (plan.R.narrator !== undefined && opts.complexity > 0) song.narrator = JSON.parse(JSON.stringify(plan.R.narrator));
  // the narrator's phrases of mine (explaining and poetic) go with the song, so the song on air, Replay and a saved
  // session say the same lines after the collection changes (the narration draws them, build.js narratorMine)
  if (opts.mine) {
    const list = mine.list.filter(p => (Array.isArray(p.kinds) ? p.kinds : [p.kind]).some(k => k === 'explain' || k === 'poetic') && (!(p.styles || []).length || p.styles.some(x => styles.includes(x))));
    if (list.length) song.mine = { share: mine.share, lang: mine.lang, list };
    if (mineUsed.length) song.mineUsed = mineUsed;
  }
  // measured energy of the final song at each phrase
  for (const p of phrases) p.energy = round(measure(song, p.bar, ctx));
  const entry = { id: song.id, title, parts, styles, bars: plan.bars, seconds: Math.round(plan.seconds), bpm: plan.bpm, key: plan.key, meter: plan.meter, shape: plan.shape, phrase: plan.phrase, tracks: tracks.filter(t => t.type !== 'voice' && t.type !== 'spoken').length, voice: { speaker: plan.voice.settings.speaker, character: plan.voice.character }, usualHigh: plan.usualHigh, hardMax: plan.hardMax, phrases };
  if (plan.spoken && tracks.some(t => t.type === 'spoken')) entry.spoken = plan.spoken.way;
  // (several phrases, voice-controls: how many clips speak)
  if (plan.spoken && plan.spoken.phrases && tracks.some(t => t.type === 'spoken')) entry.phrasesSpoken = tracks.find(t => t.type === 'spoken').clips.length;
  // which tracks play composed, varied or saved material (material-generator)
  if (Object.keys(plan.material || {}).length) entry.material = { ...plan.material };
  // what its voice track says (voice-track-tuning D5, D6): the keys of its lines and entries, the phrases of mine
  const said = songSaid(song);
  if (said.length) entry.said = said;
  if (mineUsed.length) entry.mineUsed = [...mineUsed];
  // its effect gestures (director-fold-ring): kind, tracks and bars, for reports and listening notes
  if ((plan.gestures || []).length) entry.gestures = plan.gestures.map(g => ({ kind: g.kind, tracks: [...g.tracks], start: g.start, end: g.end }));
  return { song, entry, plan };
}

// ---------- the session's memory of voice lines (voice-track-tuning D5, D6) ----------
// the keys a song's voice tracks say: en:<text> for every line and entry, mine:<id> for the phrases of mine written in
export function songSaid(song) {
  const out = new Set();
  for (const t of (song && song.tracks) || []) if (t.type === 'spoken') for (const p of Object.values(t.patterns || {})) for (const k of saidKeys(p && p.text)) out.add(k);
  for (const id of (song && song.mineUsed) || []) out.add(`mine:${id}`);
  return [...out];
}
// the memory of song i: recent, { key: index of the last of the RECENT_SONGS songs before that said it }; uses, { id:
// times a phrase of mine was written into the songs before } (every song before, not only the recent ones)
export function sessionMemory(entries, i) {
  const recent = {}, uses = {};
  entries.slice(0, i).forEach((e, k) => {
    if (k >= i - RECENT_SONGS) for (const key of e.said || []) recent[key] = k;
    for (const id of e.mineUsed || []) uses[id] = (uses[id] || 0) + 1;
  });
  return { recent, uses };
}
// a snapshot of my phrases with the session's counts added
export const withSessionUses = (mine, uses) => (!mine || !uses || !Object.keys(uses).length ? mine : { ...mine, list: mine.list.map(p => (uses[p.id] ? { ...p, uses: (p.uses || 0) + uses[p.id] } : p)) });

// A session that makes one song at a time (the radio, docs/ENDLESS.md "Incremental sessions").
// next(options) generates the next song with the options given (styles, chaos, energy, complexity);
// the random streams and the variety history carry over between calls, so the same seed and the same
// sequence of options always give the same songs. Without a seed, a new one is drawn and kept in .seed.
// lead (#29): an entry the session starts after (leadEntry, a song from Compose): the first song is planned
// after it (harmony, transition), the generated songs keep the same indexes and random streams.
// extra (invented-styles D9): styles a song may use (a trial style, the styles a saved session embeds) that the artist
// exploration never draws from, so every other draw stays as without them; addStyle(recipe) adds one to a session on air
export function createSession(recipes, seed, { lead = null, extra = [] } = {}) {
  if (seed === undefined || seed === null || seed === '') seed = freshSeed();
  const byId = Object.fromEntries(recipes.map(r => [r.id, withDefaults(r)]));
  const known = Object.keys(byId);
  const addStyle = r => { if (r && r.id && !known.includes(r.id)) byId[r.id] = withDefaults(r); };
  for (const r of extra || []) addStyle(r);
  const rng = makeRng(seed), entries = [];
  return {
    seed: String(seed),
    entries,
    lead,
    addStyle,
    get count() { return entries.length; },
    next(options) {
      // a style invented for a compilation segment (invented-styles D11) comes with the options
      if (options && options.inventedStyle) addStyle(options.inventedStyle);
      // with an artist, this song's styles and values come from the artist's taste
      const drawn = options && options.artist ? artistSongOptions(options.artist, known, rng.artist) : null;
      const { inventedStyle: _inv, ...given } = options || {};
      const opts = { ...OPTION_DEFAULTS, ...given, ...(drawn || {}), seed };
      // renamed styles (clear-names): saved sessions and settings may hold old ids
      if (opts.styles) opts.styles = opts.styles.map(styleId);
      const unknown = (opts.styles || []).filter(id => !byId[id]);
      if (!opts.styles || !opts.styles.length || unknown.length) throw new Error(`unknown or missing styles: ${unknown.join(', ') || 'none'}`);
      const selected = opts.styles.map(id => byId[id]), i = entries.length;
      // parts: avoid the style-per-part combination of the last three songs when another one is possible
      const recent = entries.slice(-3).map(e => partsKey(e.parts));
      // an artist's dominant style comes first; without an artist the selection rotates song by song
      const at = drawn ? 0 : i;
      let parts = mixParts(selected, opts.chaos, at, rng.plan);
      for (let t = 0; t < 12 && recent.includes(partsKey(parts)) && selected.length > 1 && opts.chaos > 0; t++) parts = mixParts(selected, opts.chaos, at, rng.plan);
      const before = i > 0 ? entries[i - 1] : lead;
      const { song, entry, plan } = makeSong({ parts, byId, prev: before, opts, rng, index: i, seed, memory: sessionMemory(entries, i) });
      // the transition from the song before to this one (it needs both tempos)
      if (before) before.transition = planTransition(before, entry, opts, rng.transition);
      if (drawn) entry.artist = { id: options.artist.id, name: options.artist.name, chaos: opts.chaos, energy: opts.energy, complexity: opts.complexity, talk: opts.talk, pace: opts.pace, quirks: opts.quirks };
      // the profile the song plays with (radio-profiles D1): written only when it is not Classic, so Classic sessions
      // keep their entries as they were (compProfiles: the compilation setup's weights, when a compilation plays)
      const pr = songProfileOnAir(i, { seed, choice: opts.profile, compilation: opts.compProfiles || null, artist: options && options.artist, style: byId[parts.drums] });
      if (pr.profile !== 'classic') entry.profile = pr.profile;
      entries.push(entry);
      // a clip (#5) starts full: every track comes in on the first bar
      // (a voice line stays where it was)
      if (opts.fit && song.build) song.build = song.build.flatMap(st => {
        if (st.add === undefined || st.remove || st.set || st.pattern || st.at === 0) return [st];
        const { say, voice, ...rest } = st;
        return say ? [{ ...rest, at: 0 }, { at: st.at, say, ...(voice ? { voice } : {}) }] : [{ ...rest, at: 0 }];
      }).sort((x, y) => x.at - y.at);
      // plan and options stay with the song for steering (#24): the radio rewrites the song from them
      return { song, entry, plan, opts };
    },
  };
}

// The entry of a song the radio continues from (#29): what the next song needs to follow it (tempo and key of
// its last section, meter, length).
export function leadEntry(song) {
  const secs = song.sections || [], last = secs[secs.length - 1] || {}, bars = secs.reduce((a, s) => a + s.bars, 0);
  const bpm = Math.round(last.bpmEnd || last.bpm || song.bpm || 120), meter = last.meter || song.meter || '4/4';
  const seconds = secs.reduce((a, s) => a + s.bars * (meterSteps(s.meter || meter) / 4) * 60 / (s.bpm || bpm), 0);
  return { id: song.id, title: song.title, lead: true, parts: {}, styles: [], bars, seconds: Math.round(seconds), bpm, key: last.key || song.key || 'A', meter, shape: null, phrase: 8, phrases: [], sections: secs };
}

// Styles close to a song (#29): the known styles of its tags; else the styles of its genres closest in tempo;
// else the one to three styles closest in tempo and meter. Deterministic.
export function stylesNear(song, recipes) {
  const tags = song.tags || {}, byId = Object.fromEntries(recipes.map(r => [r.id, withDefaults(r)]));
  const tagged = (tags.styles || []).map(styleId).filter(id => byId[id]);
  if (tagged.length) return tagged;
  const e = leadEntry(song), dist = R => (e.bpm < R.tempo[0] ? R.tempo[0] - e.bpm : e.bpm > R.tempo[1] ? e.bpm - R.tempo[1] : 0) + (R.meters.includes(e.meter) ? 0 : 30);
  const rank = list => list.map(r => byId[r.id]).sort((a, b) => dist(a) - dist(b) || (a.id < b.id ? -1 : 1));
  const genres = tags.genres || [];
  const ofGenre = rank(recipes.filter(r => genres.includes(r.genre)));
  if (ofGenre.length) return ofGenre.slice(0, 2).map(r => r.id);
  const all = rank(recipes), best = dist(all[0]);
  return all.filter(r => dist(r) <= best + 4).slice(0, 3).map(r => r.id);
}

// Generates a whole session: songs until the length is reached, all with the same options.
// recipes: valid recipes (all known styles); options: styles (ids), chaos, energy, complexity, minutes, seed.
export function generateSession(recipes, options) {
  const opts = { ...OPTION_DEFAULTS, ...options };
  const ses = createSession(recipes, opts.seed), songs = [];
  let seconds = 0;
  while (seconds < opts.minutes * 60 && songs.length < 200) {
    const { song, entry } = ses.next(opts);
    songs.push(song); seconds += entry.seconds;
  }
  const session = { format: SESSION_FORMAT, version: 1, seed: ses.seed, options: { styles: opts.styles, chaos: opts.chaos, energy: opts.energy, complexity: opts.complexity, talk: opts.talk, minutes: opts.minutes, transition: opts.transition, harmony: opts.harmony, ...(sessionSource(opts) !== 'mix' ? { material: sessionSource(opts) } : {}), ...(opts.userPatterns ? { userPatterns: opts.userPatterns } : {}), ...(opts.artist ? { artist: opts.artist } : {}), ...(opts.profile !== OPTION_DEFAULTS.profile ? { profile: opts.profile } : {}), ...(voiceOption(opts.voice) ? { voice: voiceOption(opts.voice) } : {}), ...(opts.sound ? { sound: opts.sound } : {}) }, seconds: Math.round(seconds), songs: ses.entries };
  return { session, songs };
}

export { PART_NAMES };
