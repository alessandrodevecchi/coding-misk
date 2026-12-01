// Song format v2: sections, a free list of tracks, patterns per track, clips in bars.
// Reference: docs/SONG-FORMAT.md. Used by the app, the compiler and tools/song.mjs.
import { DEFAULT, ROWS, cloneState, normalizeState } from '../music.js';

export const FORMAT = 'coding-misk/song';
export const VERSION = 2;

// Song library tags (#34): a fixed, broad list of genres. Every style recipe declares one of them;
// a song's genres are those of its styles plus the ones it names itself. Names are in src/i18n.js.
export const GENRES = ['techno', 'trance', 'house', 'synthwave', 'drum-and-bass', 'industrial', 'rock', 'metal', 'hip-hop', 'pop', 'jazz', 'country', 'ambient', 'experimental'];
export const TAG_KINDS = ['genres', 'styles', 'free'];
// where a song comes from: "endless" for songs made by the director (kept when saved from the radio)
export const ORIGINS = ['endless'];

// Fields that belong to the pattern (what and when a track plays); everything else in the
// channel state is a track setting (how it sounds). Guitar keeps its preset in `pattern`.
// `idea` (idea-model, #70): the part as a small musical idea (a cell, sequencer steps, degrees, chords, a seeded random
// source, a shared progression, prepared variants), written in its shortest form; see src/song/ideas.js
export const PATTERN_FIELDS = {
  drums: ['rows', 'idea'],
  bass: ['preset', 'steps', 'notes', 'idea'],
  guitar: ['preset', 'steps', 'idea'],
  arp: ['preset', 'speed', 'steps', 'notes', 'idea'],
  hook: ['preset', 'steps', 'notes', 'idea'],
  pad: ['preset', 'steps', 'idea'],
  texture: ['rhythm', 'idea'],
  riser: [],
  code: ['code'],
  voice: [],
  // voice instrument (voice-instrument, #39): a pattern is a line (text, way to speak, and the values of its way)
  spoken: ['text', 'way', 'every', 'slices', 'rhythm', 'before'],
};
export const TYPES = Object.keys(PATTERN_FIELDS);
// a voice track speaks the comments of a live build: these are its settings
// pitch and tempo are independent: tempo 0.5 lasts twice as long at the same pitch, pitch 2 is an octave up at the same length
// speaker: '' is the default system voice, or one of SPEAKERS (song/build.js): samples in say_<lang>_<speaker>/ for a
// language the speaker speaks (SPEAKER_LANGS), else the default voice's say_<lang>/; a removed speaker reads as ''
export const VOICE_DEFAULT = { gain: 0.6, pitch: 1, tempo: 1, cutoff: 18000, hpf: 0, drive: 0, room: 0.2, delay: 0, speaker: '' };
// Characters that take a voice away from its base (docs/ENDLESS.md "Voice"), for the narrator and the voice
// instrument. Each one overrides a few settings; the rest stays as it is.
export const VOICE_CHARACTERS = {
  radio: { cutoff: 3200, hpf: 900, drive: 1.2, room: 0.15 },
  robot: { pitch: 0.7, drive: 3.5, hpf: 400, delay: 0.1 },
  deep: { pitch: 0.55, tempo: 0.75, cutoff: 6000, room: 0.4 },
  bright: { pitch: 1.35, tempo: 1, hpf: 500, room: 0.35 },
  cathedral: { room: 0.95, delay: 0.25, tempo: 0.7, cutoff: 9000 },
  echo: { delay: 0.6, room: 0.5 },
  dirty: { drive: 4.5, hpf: 700, pitch: 0.8 },
  slow: { tempo: 0.55, pitch: 0.85, room: 0.6 },
};
// how far a voice knob may go (still understandable: the volume is applied after the effects)
export const VOICE_LIMITS = { pitch: [0.45, 1.5], tempo: [0.5, 1.15], drive: [0, 5.5], hpf: [0, 1600], cutoff: [1800, 18000], room: [0, 0.98], delay: [0, 0.7] };
// Voice styles (voice-full-controls D3): full sets of the seven sound keys, one list for both voices. A style never
// changes the speaker or the volume. Each is VOICE_DEFAULT with the character of the same name on top (plus
// "distant"), so a style and a drawn character with the same name sound the same (check:spoken asserts it).
export const VOICE_SOUND_KEYS = ['pitch', 'tempo', 'cutoff', 'hpf', 'drive', 'room', 'delay'];
export const VOICE_STYLES = {
  clear: { pitch: 1, tempo: 1, cutoff: 18000, hpf: 0, drive: 0, room: 0.2, delay: 0 },
  radio: { pitch: 1, tempo: 1, cutoff: 3200, hpf: 900, drive: 1.2, room: 0.15, delay: 0 },
  distant: { pitch: 0.95, tempo: 0.9, cutoff: 4500, hpf: 300, drive: 0, room: 0.8, delay: 0.3 },
  robot: { pitch: 0.7, tempo: 1, cutoff: 18000, hpf: 400, drive: 3.5, room: 0.2, delay: 0.1 },
  deep: { pitch: 0.55, tempo: 0.75, cutoff: 6000, hpf: 0, drive: 0, room: 0.4, delay: 0 },
  bright: { pitch: 1.35, tempo: 1, cutoff: 18000, hpf: 500, drive: 0, room: 0.35, delay: 0 },
  cathedral: { pitch: 1, tempo: 0.7, cutoff: 9000, hpf: 0, drive: 0, room: 0.95, delay: 0.25 },
  echo: { pitch: 1, tempo: 1, cutoff: 18000, hpf: 0, drive: 0, room: 0.5, delay: 0.6 },
  dirty: { pitch: 0.8, tempo: 1, cutoff: 18000, hpf: 700, drive: 4.5, room: 0.2, delay: 0 },
  slow: { pitch: 0.85, tempo: 0.55, cutoff: 18000, hpf: 0, drive: 0, room: 0.6, delay: 0 },
};
export const VOICE_STYLE_IDS = Object.keys(VOICE_STYLES);
// The effects of a voice's settings, as [control, value] pairs in the order the code writes them (voices-pick, #82): the
// radio, Compose, the voice instrument and the Voci tab's test bench all play this one chain. speed changes length and
// pitch together; the phase vocoder (stretch) then moves the pitch alone, to pitch / tempo. superdough 1.3.0 reads
// stretch as an offset, not a factor: its PhaseVocoderProcessor (worklets.mjs) shifts by stretch + 1 at 0 and above and
// by 1 + stretch / 4 below 0, so a shift f is written f - 1 (f >= 1) or 4 (f - 1) (f < 1). Before voices-pick the
// shift itself was written, so every stretched style came out higher (deep: about 2.5 times the pitch it meant).
const r3 = x => Math.round(x * 1000) / 1000;
export const stretchOf = f => r3(f >= 1 ? f - 1 : 4 * (f - 1));
export function voiceFxPairs(v) {
  const shift = r3(v.pitch / v.tempo), out = [];
  if (v.tempo !== 1) out.push(['speed', r3(v.tempo)]);
  if (shift !== 1) out.push(['stretch', stretchOf(shift)]);
  if (v.cutoff < 18000) out.push(['lpf', v.cutoff]);
  if (v.hpf > 0) out.push(['hpf', v.hpf]);
  if (v.drive > 0) out.push(['distort', v.drive]);
  if (v.delay > 0) out.push(['delay', v.delay], ['delaysync', 0.1875], ['delayfeedback', 0.4]);
  if (v.room > 0) out.push(['room', v.room]);
  return out;
}
// the chain as code: .speed(0.75).stretch(-1.067)…
export const voiceFxCode = v => voiceFxPairs(v).map(([k, x]) => `.${k}(${x})`).join('');
// the chain as a superdough value (the Voci tab plays a line without a pattern): lpf and hpf under superdough's names
const SUPERDOUGH_NAME = { lpf: 'cutoff', hpf: 'hcutoff' };
export const voiceFxValue = v => Object.fromEntries(voiceFxPairs(v).map(([k, x]) => [SUPERDOUGH_NAME[k] || k, x]));
// the style whose seven values match the settings (to 0.01; the filter to 1 Hz), else "custom"
export function styleOf(settings) {
  const v = { ...VOICE_DEFAULT, ...(settings || {}) };
  const near = (k, a, b) => Math.abs(+a - +b) <= (k === 'cutoff' || k === 'hpf' ? 1 : 0.01);
  return VOICE_STYLE_IDS.find(id => VOICE_SOUND_KEYS.every(k => near(k, v[k], VOICE_STYLES[id][k]))) || 'custom';
}
const STATE_KEY = { guitar: { preset: 'pattern' } };
const stateKey = (type, k) => (STATE_KEY[type] && STATE_KEY[type][k]) || k;
const skip = new Set(['on', 'rows']);
// settings of a type: the channel fields that are not pattern fields
export const SETTING_FIELDS = Object.fromEntries(TYPES.map(type => {
  if (type === 'code') return [type, ['visual']];
  if (type === 'voice' || type === 'spoken') return [type, Object.keys(VOICE_DEFAULT)];
  const pat = new Set(PATTERN_FIELDS[type].map(k => stateKey(type, k)));
  return [type, Object.keys(DEFAULT[type]).filter(k => !skip.has(k) && !pat.has(k))];
}));
export const SECTION_DEFAULTS = { bpm: DEFAULT.bpm, bpmEnd: null, key: DEFAULT.key, chords: DEFAULT.prog, meter: DEFAULT.meter, swing: 0, fade: 0, crash: false, breath: false, fill: false };
// visuals know these instrument names (Stage, levels, logo)
export const VISUALS = ['kick', 'snare', 'hats', 'bass', 'guitar', 'arp', 'hook', 'pad', 'fx', 'riser'];

// channel state of a v1 scene → pattern object (empty fields left out)
function patternOf(type, ch) {
  if (type === 'drums') {
    const rows = {};
    for (const [id] of ROWS) if (!ch.rows[id].mute && ch.rows[id].steps.includes('x')) rows[id] = ch.rows[id].steps;
    return { rows };
  }
  const p = {};
  for (const k of PATTERN_FIELDS[type]) { const v = ch[stateKey(type, k)]; if (v !== '' && v !== undefined) p[k] = v; }
  return p;
}
// the sound settings of random-sound-params (D1): objects, null by default and left out of a track until a value is set
export const SOUND_FIELDS = ['tone', 'vary'];
const settingsOf = (type, ch) => Object.fromEntries(SETTING_FIELDS[type].filter(k => !(SOUND_FIELDS.includes(k) && (ch[k] === null || ch[k] === undefined))).map(k => [k, ch[k] ?? null]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// v1 track (scenes with a full state each, as saved by older versions of the app) → v2 song.
// Lossless: it compiles to the same layers as the scene compiler did.
export function fromScenes(track) {
  const scenes = track.scenes.map(s => ({ ...s, state: normalizeState(s.state) }));
  const sections = scenes.map(s => {
    const st = s.state, sec = { name: s.name, bars: s.bars, bpm: st.bpm };
    if (st.bpmEnd !== null && st.bpmEnd !== undefined) sec.bpmEnd = st.bpmEnd;
    Object.assign(sec, { key: st.key, chords: st.prog, meter: st.meter });
    if (st.swing) sec.swing = st.swing;
    if (s.fade) sec.fade = s.fade;
    for (const k of ['crash', 'breath', 'fill']) if (s[k]) sec[k] = true;
    return sec;
  });
  // clips refer to sections by name, or by index when two sections share a name
  const names = sections.map(s => s.name), byIndex = new Set(names).size !== names.length;
  const tracks = [];
  for (const type of ['drums', 'bass', 'guitar', 'arp', 'hook', 'pad', 'texture', 'riser']) {
    const patterns = {}, clips = [];
    let settings = null;
    scenes.forEach((s, i) => {
      const ch = s.state[type];
      if (!ch.on) return;
      const pat = patternOf(type, ch);
      let key = Object.keys(patterns).find(k => same(patterns[k], pat));
      if (!key) { key = String.fromCharCode(65 + Object.keys(patterns).length); patterns[key] = pat; }
      const set = settingsOf(type, ch);
      if (!settings) settings = set;
      const diff = Object.fromEntries(Object.entries(set).filter(([k, v]) => !same(v, settings[k])));
      const clip = { section: byIndex ? i : s.name, pattern: key };
      if (Object.keys(diff).length) clip.set = diff;
      clips.push(clip);
    });
    if (clips.length) tracks.push({ id: type, type, settings, patterns, clips });
  }
  const song = { format: FORMAT, version: VERSION, id: track.id, title: track.title };
  if (track.look) song.look = track.look;
  if (track.style) song.style = track.style;
  return { ...song, sections, tracks };
}

// resolves defaults, section positions and clip positions; throws on unknown references
export function normalizeSong(song) {
  const sections = [];
  let pos = 0;
  for (const s of song.sections || []) { const sec = { ...SECTION_DEFAULTS, ...s, start: pos }; sections.push(sec); pos += sec.bars; }
  const total = pos;
  const findSection = ref => typeof ref === 'number' ? sections[ref] : sections.find(s => s.name === ref);
  const tracks = (song.tracks || []).map((tr, ti) => {
    const clips = (tr.clips || []).map((c, ci) => {
      let start = c.start, bars = c.bars;
      if (c.section !== undefined) {
        const sec = findSection(c.section);
        if (!sec) throw new Error(`tracks[${ti}].clips[${ci}]: unknown section ${JSON.stringify(c.section)}`);
        start = start ?? sec.start; bars = bars ?? (sec.start + sec.bars - start);
      }
      return { ...c, start, bars };
    }).sort((a, b) => a.start - b.start);
    return { name: tr.id, settings: {}, patterns: {}, ...tr, clips };
  });
  return { ...song, sections, tracks, total };
}

// state for one clip inside one section: section harmony + track settings + clip overrides + pattern
export function clipState(sec, tr, clip) {
  const st = cloneState(DEFAULT);
  Object.assign(st, { bpm: sec.bpm, bpmEnd: sec.bpmEnd, key: sec.key, prog: sec.chords, meter: sec.meter, swing: sec.swing });
  const type = tr.type, pat = (tr.patterns || {})[clip.pattern] || {};
  if (type === 'code' || type === 'voice' || type === 'spoken') return st;
  const ch = { ...DEFAULT[type], ...tr.settings, ...(clip.set || {}), on: true };
  if (type === 'drums') { ch.rows = Object.fromEntries(ROWS.map(([id]) => [id, { steps: (pat.rows || {})[id] || '', mute: !(pat.rows || {})[id] }])); if (pat.idea) ch.idea = pat.idea; }
  else for (const k of PATTERN_FIELDS[type]) if (pat[k] !== undefined) ch[stateKey(type, k)] = pat[k];
  // an idea without a preset: no preset name in the code comment (the sound shape stays the default preset's)
  if (pat.idea && pat.preset === undefined && PATTERN_FIELDS[type].includes('preset')) ch[stateKey(type, 'preset')] = '';
  st[type] = ch;
  return st;
}
