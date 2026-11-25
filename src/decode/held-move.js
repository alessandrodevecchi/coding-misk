// Held notes that move (decode held notes, #95 step 4). A section of held chords is written flat, with one movement
// device measured from the original (Pump, tremolo, filter LFO: type, rate, phase and depth), and the chords track may
// get a volume Path over the bars where a held pad fades in or out. Pure: it reads the bars' chordEnv, chordBright and
// chordLv (hit-measure.js chordHits) and writes the device's code with the movement module's own code (movement.js).
//
// The measure (per section of held chords, its bars with a chord measured):
//   - each bar's envelope in dB over its own mean (chordEnv: the chord tones' amplitude per 32nd of the bar), averaged
//     over the bars: the section's profile; the same on the odd and the even bars, whose correlation says whether the
//     movement repeats (`agree`);
//   - each candidate is a template on the 32 points, fitted by a grid of phases and depths: the Pump (a dip that climbs
//     back over its period, a beat or an eighth; the movement module's kickless dip), the tremolo (a sine on volume, 2,
//     4 or 8 waves a bar), and on the brightness profile (chordBright) the filter LFO (a sine, 1/4, 1/2 or 1 bar);
//   - a candidate is written when it explains `explain` of the profile's variance and swings `swing` dB or more (the
//     filter LFO: `brightSwing` of the upper partials' share); the best one wins, else the notes stay flat.
// The fade: the bars' level (chordLv) smoothed over three bars; a section whose level moves `fade.span` dB or more,
// monotonically (correlation with the bar index `fade.trend` or more), writes the moved bars as a volume Path, values
// as shares of the loudest bar, and the section's gain raised by the path's mean loss.
import { pumpDipCode, tremoloCode, lfoCode, pathDevice } from '../song/movement.js';

export const HELD_MOVE = {
  on: true, bars: 4, agree: 0.4, explain: 0.4, swing: 3, brightSwing: 1.5, floor: -30,
  // a section over a kick on every beat: the mix's own shape inside the beat (the kick, the bass) hides a sidechain's dip
  // from the general fit, so a Pump at the beat's rate whose dip starts on the kick (phase within `phase` of it) and
  // swings `swing` dB is written with a weaker fit
  kick: { on: true, agree: 0.5, explain: 0.05, swing: 3, phase: 0.15, cover: 0.75 },
  // measured depth to the device's depth (the frames of the measure smooth the dip: chosen on the modulated test songs)
  scale: { pump: 1, trem: 1, lfo: 0.42 },
  // (the tremolo is measured but not written: on the real tracks it made every average worse than the Pump and the filter
  // LFO alone, design.md; `devices: ['pump', 'trem', 'lfo']` writes it)
  devices: ['pump', 'lfo'],
  fade: { on: true, span: 6, trend: 0.7, min: 0.05, maxGain: 2 },
};
const r2 = x => Math.round(x * 100) / 100, r3 = x => Math.round(x * 1000) / 1000;
const N = 32;
const mean = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const frac = x => ((x % 1) + 1) % 1;
const corr = (a, b) => { const ma = mean(a), mb = mean(b); let s = 0, sa = 0, sb = 0; for (let i = 0; i < a.length; i++) { s += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return sa > 0 && sb > 0 ? s / Math.sqrt(sa * sb) : 0; };

// a bar's envelope in dB over its own mean
function barDb(env, floor) {
  const d = env.map(x => 20 * Math.log10(Math.max(10 ** (floor / 20), x)));
  const m = mean(d);
  return d.map(x => x - m);
}
const centred = a => { const m = mean(a); return a.map(x => x - m); };
const profileOf = list => Array.from({ length: N }, (_, k) => mean(list.map(p => p[k])));

// the templates: value at point k (its centre, (k + 0.5) / 32 of the bar) for a period of P points and a phase φ (a
// share of the period: where the wave starts)
const xOf = (k, P, ph) => frac((k + 0.5) / P - ph);
// Pump (movement.js pumpDipCode: a ramp from 1 - depth up to 1 over the period, starting at its phase)
const pumpAmp = (x, d) => 1 - d * (1 - x);
// tremolo and LFO (a sine starting at its phase, from the middle up)
const sineAmp = (x, d) => 1 - d / 2 + (d / 2) * Math.sin(2 * Math.PI * x);
const dbT = (amp, P, ph, d) => centred(Array.from({ length: N }, (_, k) => 20 * Math.log10(Math.max(1e-3, amp(xOf(k, P, ph), d)))));

// the best fit of a template family on a dB profile: { P, phase, depth, sse }
function fitDb(y, amp, periods, depths) {
  let best = null;
  for (const P of periods) {
    const phases = 2 * P;
    for (let q = 0; q < phases; q++) for (const d of depths) {
      const z = dbT(amp, P, q / phases, d);
      let sse = 0; for (let k = 0; k < N; k++) sse += (y[k] - z[k]) ** 2;
      if (!best || sse < best.sse) best = { P, phase: q / phases, depth: d, sse, swing: Math.max(...z) - Math.min(...z) };
    }
  }
  return best;
}
// a sine on a linear profile (the brightness): amplitude and phase per period by the DFT → the best { P, phase, amp, sse }
function fitSine(y, periods) {
  let best = null;
  const s0 = y.reduce((a, v) => a + v * v, 0);
  for (const P of periods) {
    const w = (2 * Math.PI) / P;
    let s = 0, c = 0;
    for (let k = 0; k < N; k++) { s += y[k] * Math.sin(w * (k + 0.5)); c += y[k] * Math.cos(w * (k + 0.5)); }
    const A = (2 / N) * Math.hypot(s, c);
    // y ≈ A sin(w t + θ), θ = atan2(c, s); a sine starting at phase φ: sin(2π (t / P - φ)) → φ = -θ / 2π
    const phase = frac(-Math.atan2(c, s) / (2 * Math.PI));
    const sse = Math.max(0, s0 - (N / 2) * A * A);
    if (!best || sse < best.sse) best = { P, phase, amp: A, sse };
  }
  return best;
}
const DEPTHS = Array.from({ length: 19 }, (_, i) => r2(0.05 * (i + 1)));

// The movement of a section's held chords: bars (the bar objects of the section that play) → { device, …, fit } or null
// a section whose bars hold a kick on every beat (the model's kick row on steps 0, 4, 8 and 12) on `kick.cover` of them
export const onKick = (bars, rule = HELD_MOVE) => bars.length > 0 && bars.filter(b => { const r = (b.drums && b.drums.bd) || ''; return [0, 4, 8, 12].every(j => r[j] === 'x'); }).length >= rule.kick.cover * bars.length;
export function heldMove(bars, rule = HELD_MOVE, ctx = {}) {
  if (!rule.on) return null;
  const ms = bars.filter(b => Array.isArray(b.chordEnv) && b.chordEnv.length === N && Array.isArray(b.chordBright));
  if (ms.length < rule.bars) return null;
  const dbs = ms.map(b => barDb(b.chordEnv, rule.floor)), y = profileOf(dbs);
  const odd = profileOf(dbs.filter((_, i) => i % 2)), even = profileOf(dbs.filter((_, i) => !(i % 2)));
  const s0 = y.reduce((a, v) => a + v * v, 0);
  const cands = [];
  if (s0 > 0) {
    const agree = corr(odd, even);
    if (rule.devices.includes('pump')) {
      const f = fitDb(y, pumpAmp, [8, 4], DEPTHS);
      if (f) cands.push({ kind: 'pump', explain: 1 - f.sse / s0, swing: f.swing, agree, f });
    }
    if (rule.devices.includes('trem')) {
      const f = fitDb(y, sineAmp, [16, 8, 4], DEPTHS);
      if (f) cands.push({ kind: 'trem', explain: 1 - f.sse / s0, swing: f.swing, agree, f });
    }
  }
  if (rule.devices.includes('lfo')) {
    const bs = ms.map(b => centred(b.chordBright)), yb = profileOf(bs);
    const sb = yb.reduce((a, v) => a + v * v, 0);
    if (sb > 0) {
      const f = fitSine(yb, [8, 16, 32]);
      const agree = corr(profileOf(bs.filter((_, i) => i % 2)), profileOf(bs.filter((_, i) => !(i % 2))));
      cands.push({ kind: 'lfo', explain: 1 - f.sse / sb, swing: 2 * f.amp, agree, f });
    }
  }
  let ok = cands.filter(c => c.agree >= rule.agree && c.explain >= rule.explain && c.swing >= (c.kind === 'lfo' ? rule.brightSwing : rule.swing));
  const K = rule.kick;
  if (!ok.length && K.on && ctx.kick && s0 > 0 && rule.devices.includes('pump')) {
    const f = fitDb(y, pumpAmp, [8], DEPTHS), agree = corr(odd, even), near = Math.min(f.phase, 1 - f.phase);
    const c = { kind: 'pump', explain: 1 - f.sse / s0, swing: f.swing, agree, f, kick: true };
    if (near <= K.phase && agree >= K.agree && c.explain >= K.explain && f.swing >= K.swing) ok = [c];
  }
  if (!ok.length) return null;
  const c = ok.sort((a, b) => b.explain - a.explain)[0], f = c.f, fit = { explain: r3(c.explain), agree: r3(c.agree), swing: r2(c.swing), ...(c.kick ? { kick: true } : {}) };
  if (c.kind === 'pump') return { device: 'pump', rate: f.P / N, depth: r2(Math.min(0.95, f.depth * rule.scale.pump)), phase: r3(f.phase), fit };
  if (c.kind === 'trem') return { device: 'lfo', target: 'volume', rate: f.P / N, depth: r2(Math.min(1, f.depth * rule.scale.trem)), shape: 'sine', phase: r3(f.phase), fit };
  // the filter LFO: its depth from the brightness swing (dB of the upper partials over the lower ones, scaled)
  return { device: 'lfo', target: 'filter', rate: f.P / N, depth: r2(Math.max(0.05, Math.min(1, (c.swing / 12) * rule.scale.lfo))), shape: 'sine', phase: r3(f.phase), fit };
}

// the mean power left by a device on the gain (a Pump's dip, a tremolo's), to raise the section's gain by
export function moveLoss(m) {
  if (!m || (m.device === 'lfo' && m.target !== 'volume')) return 1;
  const amp = m.device === 'pump' ? pumpAmp : sineAmp, xs = Array.from({ length: 64 }, (_, i) => (i + 0.5) / 64);
  return mean(xs.map(x => amp(x, m.depth) ** 2));
}

// the code of a measured device on a held chord's line at `gain` (its final gain) with a cutoff `cutoff`
export function heldMoveCode(m, gain, cutoff = 2000) {
  if (!m) return '';
  if (m.device === 'pump') return pumpDipCode({ depth: m.depth, rate: m.rate, phase: m.phase }, gain);
  return lfoCode({ target: m.target, rate: m.rate, depth: m.depth, shape: m.shape || 'sine', phase: m.phase }, { cutoff });
}

// The fade of a section's held chords: bars (the bar objects in order) and their song bar numbers → { values: [share per
// bar], loss } or null
export function fadeOf(bars, nums, rule = HELD_MOVE) {
  const F = rule.fade;
  if (!rule.on || !F.on || bars.length < rule.bars) return null;
  const lv = bars.map(b => (Number.isFinite(b.chordLv) ? b.chordLv : null));
  if (lv.some(x => x === null)) return null;
  const sm = lv.map((_, i) => { const w = lv.slice(Math.max(0, i - 1), i + 2).sort((a, b) => a - b); return w[Math.floor(w.length / 2)]; });
  const hi = Math.max(...sm), lo = Math.min(...sm);
  if (hi - lo < F.span) return null;
  if (Math.abs(corr(sm, nums)) < F.trend) return null;
  const values = sm.map(x => Math.max(F.min, r3(10 ** ((x - hi) / 20))));
  return { values, nums, loss: mean(values.map(v => v * v)) };
}

// the volume Path of the fades of a track: [{ nums, values }] → a Path device or null (between fades, and before and
// after them, the value 1)
export function fadePath(fades) {
  const at = new Map();
  for (const f of fades) f.nums.forEach((b, i) => at.set(b, f.values[i]));
  const pts = [];
  for (const b of [...at.keys()].sort((x, y) => x - y)) {
    const v = at.get(b);
    if (!at.has(b - 1)) { if (b > 0) pts.push([b - 1 / 16, 1]); pts.push([b, v]); }
    pts.push([b + 0.5, v]);
    if (!at.has(b + 1)) pts.push([b + 1 - 1 / 16, v], [b + 1, 1]);
  }
  return pts.length ? pathDevice('volume', pts, { perBar: 16 }) : null;
}
