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
// Round 2 (the owner's notes d16): the Pump's rise share (a dip that climbs back over part of the period and falls again,
// a skewed triangle), the Gate (a step pattern of 2, 4, 8 or 16 steps on the 16 steps of the profile), a slow volume
// swell beside a filter LFO (breathing), a gate over two bars on the bars' absolute levels (a sound struck again every two
// bars that dies away between), and a vibrato from the tones' pitch deviation (chordPitch). Each one off by its switch.
// The fade: the bars' level (chordLv) smoothed over three bars; a section whose level moves `fade.span` dB or more,
// monotonically (correlation with the bar index `fade.trend` or more), writes the moved bars as a volume Path, values
// as shares of the loudest bar, and the section's gain raised by the path's mean loss.
import { pumpDipCode, lfoCode, gateCode, pathDevice, VIB_SCALE } from '../song/movement.js';

export const HELD_MOVE = {
  on: true, bars: 4, agree: 0.4, explain: 0.4, swing: 3, brightSwing: 1.5, floor: -30,
  // a section over a kick on every beat: the mix's own shape inside the beat (the kick, the bass) hides a sidechain's dip
  // from the general fit, so a Pump at the beat's rate whose dip starts on the kick (phase within `phase` of it) and
  // swings `swing` dB is written with a weaker fit
  kick: { on: true, agree: 0.5, explain: 0.05, swing: 3, phase: 0.15, cover: 0.75 },
  // measured depth to the device's depth (the frames of the measure smooth the dip: chosen on the modulated test songs)
  scale: { pump: 1, trem: 1, lfo: 0.42 },
  // (the tremolo is measured but not written: on the real tracks it made every average worse than the Pump and the filter
  // LFO alone, design.md; `devices: ['pump', 'trem', 'lfo']` writes it. Round 2: the Gate and the breathing swell made
  // every average of the real tracks worse and the vibrato never passed on them: measured, listed to write them
  // ('gate', 'breath', 'vib'); the gate over two bars ('long') is written)
  devices: ['pump', 'lfo', 'long'],
  // (round 2: `tail` 3 writes the fade at a section's end; off, it cost the real tracks' band 0.005 dB for no clear gain)
  fade: { on: true, span: 6, trend: 0.7, min: 0.05, maxGain: 2, tail: 0 },
  // (round 2) the Pump's rise shares tried (1: the straight ramp of before); the Gate (its fit must beat the best other
  // candidate by `margin` of explained variance); the breathing swell beside a filter LFO (16 or 32 points); the gate over
  // two bars (eighth-bar steps); the vibrato (its sine's amplitude in cents at least `cents`)
  rise: [1, 0.75, 0.5, 0.25],
  gate: { on: true, margin: 0.1, swing: 3, diff: 2, near: 1.1 },
  breath: { on: true, explain: 0.3, agree: 0.5, swing: 2 },
  long: { on: true, explain: 0.4, agree: 0.4, swing: 3, maxSwing: 12, own: 0.2, pairs: 3, share: 0.5, held: 0.12, kick: false },
  vib: { on: true, explain: 0.5, agree: 0.5, cents: 15, maxDepth: 4 },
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
// Pump (movement.js pumpDipCode: a ramp from 1 - depth up to 1 over the period, starting at its phase; with a rise share
// r < 1, superdough's triangle with that skew: up to 1 over r of the period, then down again)
const pumpAmp = (x, d) => 1 - d * (1 - x);
const pumpRise = r => (r >= 1 ? pumpAmp : (x, d) => 1 - d * (1 - (x < r ? x / r : (1 - x) / (1 - r))));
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
      // (round 2) the rise share only reshapes a Pump the straight ramp already finds: a faster rise alone fits other shapes
      const ramp = fitDb(y, pumpAmp, [8, 4], DEPTHS);
      let f = ramp ? { ...ramp, rise: 1 } : null;
      if (ramp && 1 - ramp.sse / s0 >= rule.explain && ramp.swing >= rule.swing) for (const r of (rule.rise || [1]).filter(x => x < 1)) { const g = fitDb(y, pumpRise(r), [8, 4], DEPTHS); if (g && g.sse < f.sse - 1e-9) f = { ...g, rise: r }; }
      if (f) cands.push({ kind: 'pump', explain: 1 - f.sse / s0, swing: f.swing, agree, f });
    }
    // (round 2) the Gate, away from a kick on every beat (the mix's own shape there reads as steps); its pattern must be
    // the same on the odd and the even bars
    if (rule.gate && rule.gate.on && rule.devices.includes('gate') && !ctx.kick) {
      const f = fitGate(y);
      if (f) {
        const fo = fitGate(odd, f.P), fe = fitGate(even, f.P);
        const diff = fo && fe ? [...fo.pattern].filter((c, k) => c !== fe.pattern[k]).length : 99;
        if (diff <= rule.gate.diff) cands.push({ kind: 'gate', explain: 1 - f.sse / s0, swing: f.swing, agree, f });
      }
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
  // (round 2) the vibrato, on the pitch profile
  const V = rule.vib;
  if (V && V.on && rule.devices.includes('vib')) {
    const ps = ms.filter(b => Array.isArray(b.chordPitch) && b.chordPitch.length === N && b.chordPitch.every(v => v !== null)).map(b => centred(b.chordPitch));
    // a vibrato runs free of the bar (Strudel's vib has no phase): per bar, the sine of each period that fits best at its
    // own phase; the period that explains most on average, `agree` the share of bars whose best period it is
    if (ps.length >= rule.bars) {
      const per = ps.map(p => { const s0p = p.reduce((a, v) => a + v * v, 0); return [8, 16, 32].map(P => { const f = fitSine(p, [P]); return { P, amp: f.amp, ex: s0p > 0 ? 1 - f.sse / s0p : 0 }; }); });
      const by = [8, 16, 32].map((P, j) => ({ P, explain: mean(per.map(r => r[j].ex)), amp: [...per.map(r => r[j].amp)].sort((a, b) => a - b)[Math.floor(per.length / 2)], agree: per.filter(r => r.reduce((b, x) => (x.ex > b.ex ? x : b)).P === P).length / per.length }));
      const b = by.reduce((x, y) => (y.explain > x.explain ? y : x));
      cands.push({ kind: 'vib', explain: b.explain, swing: 2 * b.amp, agree: b.agree, f: { P: b.P, amp: b.amp, phase: 0 } });
    }
  }
  // (round 2) the gate over two bars wins when most of the two-bar profile's movement is not a one-bar repeat
  const L = rule.long, lg = L && L.on && rule.devices.includes('long') && ctx.nums ? longGate(ms, bars, ctx.nums, rule, ctx) : null;
  if (lg && lg.fit.own >= L.share) return lg;
  const passes = c => c.agree >= (c.kind === 'vib' ? V.agree : rule.agree) && c.explain >= (c.kind === 'vib' ? V.explain : rule.explain) &&
    c.swing >= (c.kind === 'lfo' ? rule.brightSwing : c.kind === 'vib' ? 2 * V.cents : c.kind === 'gate' ? rule.gate.swing : rule.swing);
  let ok = cands.filter(passes);
  // the Gate fits any shape a little: it wins only by `gate.margin` over the best other candidate that passes
  const others = ok.filter(c => c.kind !== 'gate');
  if (others.length) ok = ok.filter(c => c.kind !== 'gate' || c.explain >= Math.max(...others.map(o => o.explain)) + rule.gate.margin);
  const K = rule.kick;
  if (!ok.length && K.on && ctx.kick && s0 > 0 && rule.devices.includes('pump')) {
    const f = fitDb(y, pumpAmp, [8], DEPTHS), agree = corr(odd, even), near = Math.min(f.phase, 1 - f.phase);
    const c = { kind: 'pump', explain: 1 - f.sse / s0, swing: f.swing, agree, f, kick: true };
    if (near <= K.phase && agree >= K.agree && c.explain >= K.explain && f.swing >= K.swing) ok = [c];
  }
  if (!ok.length) return lg;
  const c = ok.sort((a, b) => b.explain - a.explain)[0];
  const m = deviceOf(c, rule);
  // (round 2) breathing: a filter LFO with a slow volume swell that fits too
  const B = rule.breath;
  if (m.device === 'lfo' && m.target === 'filter' && B && B.on && rule.devices.includes('breath')) {
    const f = fitDb(y, sineAmp, [32, 16], DEPTHS), agree = corr(odd, even), ex = s0 > 0 && f ? 1 - f.sse / s0 : 0;
    if (f && ex >= B.explain && agree >= B.agree && f.swing >= B.swing) m.with = deviceOf({ kind: 'trem', f, explain: ex, agree, swing: f.swing }, rule);
  }
  return m;
}
// the device of a fitted candidate
function deviceOf(c, rule) {
  const f = c.f, fit = { explain: r3(c.explain), agree: r3(c.agree), swing: r2(c.swing), ...(c.kick ? { kick: true } : {}) };
  if (c.kind === 'pump') return { device: 'pump', rate: f.P / N, depth: r2(Math.min(0.95, f.depth * rule.scale.pump)), phase: r3(f.phase), ...(f.rise && f.rise < 1 ? { rise: f.rise } : {}), fit };
  if (c.kind === 'gate') return { device: 'gate', pattern: f.pattern, depth: r2(f.depth), smooth: f.smooth, fit };
  if (c.kind === 'trem') return { device: 'lfo', target: 'volume', rate: f.P / N, depth: r2(Math.min(1, f.depth * rule.scale.trem)), shape: 'sine', phase: r3(f.phase), fit };
  // the vibrato: its depth from the sine's amplitude in cents (vibmod is VIB_SCALE semitones at depth 1)
  if (c.kind === 'vib') return { device: 'lfo', target: 'pitch', rate: f.P / N, depth: r2(Math.min(rule.vib.maxDepth, f.amp / 100 / VIB_SCALE)), shape: 'sine', phase: r3(f.phase), fit };
  // the filter LFO: its depth from the brightness swing (dB of the upper partials over the lower ones, scaled)
  return { device: 'lfo', target: 'filter', rate: f.P / N, depth: r2(Math.max(0.05, Math.min(1, (c.swing / 12) * rule.scale.lfo))), shape: 'sine', phase: r3(f.phase), fit };
}

// The Gate on a 32-point dB profile: per period of 2, 4, 8 or 16 steps (two points a step), the folded steps below the
// midpoint of the period's lowest and highest closed; depth and smoothing (0 or 1 step) fitted → { pattern, depth,
// smooth, sse, swing } or null
function gateTemplate(closed, d, smooth, n) {
  // amplitude per point: 1 open, 1 - d closed; smoothing: each point averaged with its neighbours over one step
  const steps = closed.length, per = n / steps;
  const hard = Array.from({ length: n }, (_, k) => (closed[Math.floor(k / per)] ? 1 - d : 1));
  const amp = smooth ? hard.map((_, k) => mean([-1, 0, 1].map(j => hard[(k + j + n) % n]))) : hard;
  return centred(amp.map(a => 20 * Math.log10(Math.max(1e-3, a))));
}
function fitGate(y, only = null, rule = HELD_MOVE) {
  const steps = Array.from({ length: 16 }, (_, j) => (y[2 * j] + y[2 * j + 1]) / 2);
  const per = [];
  for (const P of only ? [only] : [2, 4, 8, 16]) {
    let best = null;
    const fold = Array.from({ length: P }, (_, j) => mean(steps.filter((_, k) => k % P === j)));
    const lo = Math.min(...fold), hi = Math.max(...fold), mid = (lo + hi) / 2, q = fold.map(v => v < mid);
    if (!q.some(Boolean) || q.every(Boolean)) continue;
    const closed = Array.from({ length: 16 }, (_, k) => q[k % P]);
    for (const smooth of [0, 1]) for (const d of DEPTHS) {
      const z = gateTemplate(closed, d, smooth, N);
      let sse = 0; for (let k = 0; k < N; k++) sse += (y[k] - z[k]) ** 2;
      if (!best || sse < best.sse) best = { P, pattern: closed.map(c => (c ? '.' : 'x')).join(''), depth: d, smooth, sse, swing: Math.max(...z) - Math.min(...z) };
    }
    if (best) per.push(best);
  }
  if (!per.length) return null;
  // the shortest period whose fit is near the best (a longer pattern fits any noise a little better)
  const top = Math.min(...per.map(f => f.sse));
  return per.find(f => f.sse <= top * rule.gate.near + 1e-9);
}

// The gate over two bars: each bar's envelope in dB at its own level (chordLv), the bars paired from even song bars
// (the LFO's cycle starts on bar 0) where both hold the same chord, the two-bar profile fitted with a gate of 16 eighth-bar steps; written as a Gate
// over two bars when it explains `long.explain`, the pairs agree (odd and even pairs), it swings `long.swing` to
// `long.maxSwing` dB and at least `long.own` of its movement is not a one-bar repeat
function absDb(b, floor) {
  const e = b.chordEnv, p = mean(e.map(x => x * x));
  return e.map(x => 20 * Math.log10(Math.max(10 ** (floor / 20), x)) + b.chordLv - 10 * Math.log10(Math.max(1e-12, p)));
}
function longGate(ms, bars, nums, rule, ctx = {}) {
  const L = rule.long, at = new Map();
  // (night of 26/11, the false gates of fresh-lead-110 and radio-bench-c) not over a kick on every beat (the drums' own
  // two-bar pattern reads as a gate), and only where the chord tones are held `long.held` of the bar on average (a lead's
  // or an arpeggio's notes read as steps)
  if (L.kick === false && ctx.kick) return null;
  if (Number.isFinite(L.held) && mean(ms.map(b => Number(b.chordHeld) || 0)) < L.held) return null;
  bars.forEach((b, i) => { if (ms.includes(b) && Number.isFinite(b.chordLv)) at.set(nums[i], b); });
  const pairs = [];
  // (only pairs that hold one chord: a progression's chords read at different levels, a step every bar that is no movement)
  for (const [n, b] of at) if (n % 2 === 0 && at.has(n + 1) && b.chord && b.chord === at.get(n + 1).chord) pairs.push(centred([...absDb(b, rule.floor), ...absDb(at.get(n + 1), rule.floor)]));
  if (pairs.length < L.pairs) return null;
  const y = profileOf2(pairs), s0 = y.reduce((a, v) => a + v * v, 0);
  if (!(s0 > 0)) return null;
  const agree = corr(profileOf2(pairs.filter((_, i) => i % 2)), profileOf2(pairs.filter((_, i) => !(i % 2))));
  // the fit on 64 points, steps of an eighth of a bar (4 points)
  const steps = Array.from({ length: 16 }, (_, j) => mean(y.slice(4 * j, 4 * j + 4)));
  const lo = Math.min(...steps), hi = Math.max(...steps), closed = steps.map(v => v < (lo + hi) / 2);
  if (!closed.some(Boolean) || closed.every(Boolean)) return null;
  let best = null;
  for (const smooth of [0, 1]) for (const d of DEPTHS) {
    const z = gateTemplate(closed, d, smooth, 64);
    let sse = 0; for (let k = 0; k < 64; k++) sse += (y[k] - z[k]) ** 2;
    if (!best || sse < best.sse) best = { depth: d, smooth, sse, swing: Math.max(...z) - Math.min(...z) };
  }
  const explain = 1 - best.sse / s0;
  if (explain < L.explain || agree < L.agree || best.swing < L.swing) return null;
  // the share of the two-bar profile's movement that a one-bar repeat (the two halves' mean, twice) leaves
  // (a profile that mostly repeats every bar is no movement over two bars; a swing over `maxSwing` is notes dying away)
  const fold = Array.from({ length: 32 }, (_, k) => (y[k] + y[k + 32]) / 2), own = y.reduce((a, v, k) => a + (v - fold[k % 32]) ** 2, 0) / s0;
  if (own < L.own || best.swing > L.maxSwing) return null;
  return { device: 'gate', bars: 2, pattern: closed.map(c => (c ? '.' : 'x')).join(''), depth: r2(best.depth), smooth: best.smooth, fit: { explain: r3(explain), agree: r3(agree), swing: r2(best.swing), own: r3(own), long: true } };
}
const profileOf2 = list => Array.from({ length: 64 }, (_, k) => mean(list.map(p => p[k])));

// the mean power left by a device on the gain (a Pump's dip, a tremolo's), to raise the section's gain by
export function moveLoss(m) {
  if (!m) return 1;
  const own = (() => {
    if (m.device === 'lfo' && m.target !== 'volume') return 1;
    if (m.device === 'gate') { const c = [...m.pattern].filter(x => x === '.').length / m.pattern.length; return 1 - c + c * (1 - m.depth) ** 2; }
    const amp = m.device === 'pump' ? pumpRise(m.rise || 1) : sineAmp, xs = Array.from({ length: 64 }, (_, i) => (i + 0.5) / 64);
    return mean(xs.map(x => amp(x, m.depth) ** 2));
  })();
  return own * (m.with ? moveLoss(m.with) : 1);
}

// the code of a measured device on a held chord's line at `gain` (its final gain) with a cutoff `cutoff`
export function heldMoveCode(m, gain, cutoff = 2000, barSec = 2) {
  if (!m) return '';
  const more = m.with ? heldMoveCode(m.with, gain, cutoff, barSec) : '';
  if (m.device === 'pump') {
    const code = pumpDipCode({ depth: m.depth, rate: m.rate, phase: m.phase }, gain);
    // (round 2) a rise share under 1: superdough's triangle with that skew
    return (m.rise && m.rise < 1 ? code.replace("sh: 'ramp'", `sh: 'tri', sk: ${m.rise}`) : code) + more;
  }
  if (m.device === 'gate') return gateCode({ pattern: m.pattern, depth: m.depth, smooth: m.smooth, phase: 0, bars: m.bars || 1 }, gain) + more;
  return lfoCode({ target: m.target, rate: m.rate, depth: m.depth, shape: m.shape || 'sine', phase: m.phase }, { cutoff, barSec }) + more;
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
  if (Math.abs(corr(sm, nums)) >= F.trend) {
    const values = sm.map(x => Math.max(F.min, r3(10 ** ((x - hi) / 20))));
    return { values, nums, loss: mean(values.map(v => v * v)) };
  }
  // (round 2) the section's end: its last bars (at least `tail`) falling steadily `span` dB under the median of the
  // bars before them; the bars before stay at 1
  if (!(F.tail > 0)) return null;
  const n = sm.length;
  for (let t = n - F.tail; t >= Math.ceil(n / 2); t--) {
    const tail = sm.slice(t), head = sm.slice(0, t), ref = [...head].sort((a, b) => a - b)[Math.floor(head.length / 2)];
    if (ref - tail[tail.length - 1] < F.span || corr(tail, nums.slice(t)) > -F.trend || tail[0] < ref - F.span / 2) continue;
    const values = sm.map((x, i) => (i < t ? 1 : Math.max(F.min, Math.min(1, r3(10 ** ((x - ref) / 20))))));
    return { values, nums, loss: mean(values.map(v => v * v)) };
  }
  return null;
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
