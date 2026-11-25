// How the chords and the bass are played (decode round 11, change decode-hit-rhythm): measures on the original's PCM
// per bar, for level B (full.js). Pure.
//
// chordHits: the chord's own tones in the 300-2500 Hz band, step by step. Per frame (a quarter of a 16th step apart),
// each bin of the chord's pitch classes counted by how far its power stands over twice the larger of its neighbours
// `side` bins away: a partial is a narrow peak, a kick, a clap, a hat or noise is smooth across a few bins (without the
// neighbours the kick's steps read as hits). A hit is a step whose first frames reach `rise` of the bar's top from at
// most `dip` of that (and at most 1/`ratio`) just before; `held`, the bar's mean over its top (a held pad 0.6-0.7, stabs
// 0.15-0.2 on the bench's songs); `tonal`, those peaks' energy over the band's whole energy (no chord, a distorted bass
// or drums alone, 0.01-0.04; stabs under a distorted bass 0.06 and over; a pad 0.3-0.6).
// bassAttack: per 16th step, the energy at the harmonics of the bar's main bass note between 150 and 1200 Hz (peaks
// over their neighbours as above), its top at the step's start over its least just before: a repeated note whose low
// band never dips, or a note under the kick, still attacks there.
import { spectrum } from './kit-measure.js';

export const CHORD_HITS = { size: 4096, window: 2048, lo: 300, hi: 2500, side: 6, frames: 4, rise: 0.35, dip: 0.6, ratio: 2, top: 6000, bend: 250 };
const pcOf = f => ((Math.round(12 * Math.log2(f / 440) + 69) % 12) + 12) % 12;
const hzOf = midi => 440 * 2 ** ((midi - 69) / 12);
const r2 = x => Math.round(x * 100) / 100;

// the peaky energy of the bins `use` (a boolean per bin from lo) of a spectrum, and the band's whole energy
// (decode held notes round 2, d16b) the strongest peak from lo to hi: its pitch in cents (MIDI × 100, parabolic
// interpolation of the log power), or null when the band is silent. A held note that bends (a siren, a vibrato) moves it
function peakCents(p, lo, hi, hz) {
  let k = -1, m = 0;
  for (let i = Math.max(lo, 1); i < hi; i++) if (p[i] > m && p[i] >= p[i - 1] && p[i] >= p[i + 1]) { m = p[i]; k = i; }
  if (k < 0 || !(m > 0)) return null;
  const a = Math.log(p[k - 1] + 1e-30), b = Math.log(p[k] + 1e-30), c = Math.log(p[k + 1] + 1e-30), d = a - 2 * b + c;
  const f = (k + (d < 0 ? (0.5 * (a - c)) / d : 0)) * hz;
  return 100 * (69 + 12 * Math.log2(f / 440));
}
function peaky(p, lo, hi, use, side) {
  let e = 0, all = 0;
  for (let k = lo; k <= hi; k++) { all += p[k]; if (use[k - lo]) e += Math.max(0, p[k] - 2 * Math.max(p[k - side] || 0, p[k + side] || 0)); }
  return [e, all];
}

// pcm, sr; a: the bar's first sample; barLen: samples per bar; pcs: the chord's pitch classes → { hits: 16 characters
// 'x' or '.', n, held, tonal }
// avoid: pitch classes left out when the chord keeps one tone without them (the bar's bass notes and their 3rd and 5th
// harmonics: a bass on the chord's root rings at its root, fifth and major third, and its hits read as the chord's)
export function chordHits(pcm, sr, a, barLen, pcs, avoid = [], rule = CHORD_HITS) {
  const kept = pcs.filter(p => !avoid.includes(p)), hz = sr / rule.size, lo = Math.ceil(rule.lo / hz), hi = Math.floor(rule.hi / hz), P = new Set(kept.length ? kept : pcs), use = [];
  for (let k = lo; k <= hi; k++) use.push(P.has(pcOf(k * hz)));
  // (decode held notes, #95: the same tones from `hi` to `top`, the upper partials a filter opens and closes)
  const hi2 = Math.floor(rule.top / hz), use2 = [];
  for (let k = hi + 1; k <= hi2; k++) use2.push(P.has(pcOf(k * hz)));
  const hop = barLen / 16 / rule.frames, e = [], up = [], cents = [];
  let te = 0, ta = 0;
  for (let f = -2; f < 16 * rule.frames; f++) {
    const p = spectrum(pcm, Math.round(a + f * hop) - rule.window / 2, rule.window, rule.size), [x, all] = peaky(p, lo, hi, use, rule.side);
    e.push(x); up.push(peaky(p, hi + 1, hi2, use2, rule.side)[0]);
    cents.push(peakCents(p, lo, hi, hz));
    if (f >= 0) { te += x; ta += all; }
  }
  const top = Math.max(...e) || 1, at = f => e[f + 2] / top, hits = [];
  for (let s = 0; s < 16; s++) {
    const f0 = s * rule.frames, peak = Math.max(at(f0), at(f0 + 1), at(f0 + 2)), before = Math.min(at(f0 - 1), at(f0 - 2));
    hits.push(peak >= rule.rise && before <= rule.dip * peak && peak >= rule.ratio * before ? 'x' : '.');
  }
  const held = e.slice(2).reduce((p, q) => p + q, 0) / (e.length - 2) / top;
  // (decode held notes, #95) how the tones move inside the bar: per 32nd of the bar (two frames), their amplitude over the
  // bar's top (`env`) and the upper partials' energy over the lower ones' in dB (`bright`); `lv`, the bar's mean energy in dB
  const abs = cents.filter(v => v !== null).sort((x, y) => x - y), med = abs.length ? abs[Math.floor(abs.length / 2)] : 0;
  const near = cents.map(v => (v !== null && Math.abs(v - med) <= rule.bend ? v : null)), env = [], bright = [], pitch = [], f0 = 2;
  for (let j = 0; j < 32; j++) {
    const k = f0 + (j * 16 * rule.frames) / 32, n = (16 * rule.frames) / 32, x = e.slice(k, k + n), u = up.slice(k, k + n);
    const ex = x.reduce((p, q) => p + q, 0) / n, eu = u.reduce((p, q) => p + q, 0) / n;
    env.push(r2(Math.sqrt(ex / top))); bright.push(Math.round(10 * Math.max(-40, Math.min(40, 10 * Math.log10((eu + 1e-12) / (ex + 1e-12))))) / 10);
    const c = near.slice(k, k + n).filter(v => v !== null);
    pitch.push(c.length ? c.reduce((p, q) => p + q, 0) / c.length : null);
  }
  // (round 2, d16b) the pitch: each 32nd's deviation from the bar's mean, in cents, null where no peak or where the
  // strongest peak is another note (more than `bend` cents from the bar's median: an arpeggio, a chord change)
  const have = pitch.filter(v => v !== null), ref = have.length ? have.reduce((p, q) => p + q, 0) / have.length : 0;
  const pitchRel = pitch.map(c => (c === null ? null : Math.round(c - ref)));
  const lv = Math.round(10 * Math.log10(Math.max(1e-12, e.slice(2).reduce((p, q) => p + q, 0) / (e.length - 2))) * 10) / 10;
  return { hits: hits.join(''), n: hits.filter(x => x === 'x').length, held: r2(held), tonal: Math.round((ta ? te / ta : 0) * 1000) / 1000, env, bright, lv, pitch: pitchRel };
}

export const BASS_HITS = { size: 2048, window: 1024, lo: 300, hi: 1500, frames: 4 };
// per 16th step of a bar: the 300-1500 Hz band's top at the step's start over its least just before (`rise`), and that
// top over the bar's (`level`), and the step's second half's top over the bar's (`late`: on a kick's step, after its
// click) → { rise: [16], level: [16], late: [16] }
export function bassAttack(pcm, sr, a, barLen, rule = BASS_HITS) {
  const hz = sr / rule.size, lo = Math.ceil(rule.lo / hz), hi = Math.floor(rule.hi / hz), hop = barLen / 16 / rule.frames, e = [];
  for (let f = -2; f < 16 * rule.frames; f++) { const p = spectrum(pcm, Math.round(a + f * hop) - rule.window / 2, rule.window, rule.size); let x = 0; for (let k = lo; k <= hi; k++) x += p[k]; e.push(x); }
  const top = Math.max(...e.slice(2)) || 1, at = f => e[f + 2], rise = [], level = [], late = [];
  for (let s = 0; s < 16; s++) { const f0 = s * rule.frames, peak = Math.max(at(f0), at(f0 + 1)), before = Math.min(at(f0 - 1), at(f0 - 2)); rise.push(r2(Math.min(99, before > 0 ? peak / before : 99))); level.push(r2(peak / top)); late.push(r2(Math.max(at(f0 + 2), at(f0 + 3)) / top)); }
  return { rise, level, late };
}
// the pitch classes a bass note rings at in the chords' band: its own, its fifth and its major third (harmonics 1 to 5)
export const bassPcs = notes => [...new Set(notes.filter(x => x !== null && x !== undefined).flatMap(x => [0, 7, 4].map(d => (((x + d) % 12) + 12) % 12)))];

// the kick's attack per step (decode round 13, decode-round13 C): per 16th step of a bar, the rise in dB of the low band
// (90-250 Hz, the kick's body over a sub bass) and of the high band (4-12 kHz, its click) at the step's start over their
// least just before, frames of `window` samples four to a step. Read per section by the writer (writer.js fullKick): a kick
// on every beat shows the same low and high rise on one step of each beat, even where the kick test hears none under a
// loud sidechained bass (the owner's file whose true code is known: 0.95 kicks a bar in its last drop, four in the code)
export const KICK_SHAPE = { size: 2048, window: 512, low: [90, 250], high: [4000, 12000], frames: 4 };
export function kickShape(pcm, sr, a, barLen, rule = KICK_SHAPE) {
  const hz = sr / rule.size, hop = barLen / 16 / rule.frames, lo = [], hi = [];
  const band = (p, [f0, f1]) => { let e = 0; for (let k = Math.ceil(f0 / hz); k <= Math.floor(f1 / hz); k++) e += p[k]; return e; };
  for (let f = -2; f < 16 * rule.frames; f++) { const p = spectrum(pcm, Math.round(a + f * hop) - rule.window / 2, rule.window, rule.size); lo.push(band(p, rule.low)); hi.push(band(p, rule.high)); }
  const rise = e => Array.from({ length: 16 }, (_, s) => { const f0 = s * rule.frames + 2, peak = Math.max(e[f0], e[f0 + 1]), before = Math.min(e[f0 - 1], e[f0 - 2]); return Math.round(10 * Math.max(-30, Math.min(30, 10 * Math.log10(Math.max(1e-12, peak) / Math.max(1e-12, before))))) / 10; });
  return { low: rise(lo), high: rise(hi) };
}
