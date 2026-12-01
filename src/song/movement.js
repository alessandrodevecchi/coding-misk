// Movement devices of the rack (sound-modulation, #95): Sweep ("Apertura"), LFO ("Oscillazione"), Pump ("Pompa") and
// Gate ("Gate ritmico", D13).
// They move a melodic track's sound over time, inside held notes and across bars. Strudel reads effect values at each
// note's onset, so only modulators built at the onset move inside a note: the writer uses the filter LFO (lpsync,
// lpdepth, lpshape), the generic LFO and envelope (.lfo(), .env(), always with an absolute depth `da`) and the
// sidechain (duck on the kick lines). No random value: every device is a pure function of its arguments and the song
// time. The compiler (compile.js) asks moveFor() for each clip piece, passes the code after the other rack devices,
// then applyMove() adds the base values a modulator needs and drops the earlier calls a Sweep replaces.
import { PADS } from '../music.js';

const r0 = x => String(Math.round(x));
const r3 = x => String(Math.round(x * 1000) / 1000);
const r5 = x => String(Math.round(x * 100000) / 100000);
export const MOVE_TYPES = ['bass', 'guitar', 'arp', 'hook', 'pad', 'code'];
export const MOVE_MAX = 2;
// the devices a track counts in its two movement devices
const MOVE_NAMES = 'sweep, lfo, pump, gate, path';
// the control each target writes
export const MOVE_CONTROL = { filter: 'lpf', hpf: 'hpf', room: 'room', delay: 'delay', pan: 'pan' };
// the calls an LFO on volume writes (the Tremolo device's): it takes them out of the line before it (D12)
export const TREMOLO_CALLS = ['tremolosync', 'tremolodepth', 'tremoloshape', 'tremolophase'];
const FREQ = t => t === 'filter' || t === 'hpf';
// Sweep's from and to per target, and their defaults when the target changes
export const SWEEP_RANGE = { filter: [60, 18000, 10], hpf: [60, 18000, 10], room: [0, 1, 0.05], delay: [0, 1, 0.05] };
export const SWEEP_DEFAULTS = { filter: { from: 400, to: 4000, curve: 'exp' }, hpf: { from: 60, to: 1200, curve: 'exp' }, room: { from: 0, to: 0.6, curve: 'linear' }, delay: { from: 0, to: 0.5, curve: 'linear' } };
// rates in bars (LFO) and in bars per dip (Pump without a kick)
const BAR_LABELS = { 0.0625: ['1/16 bar', '1/16 battuta'], 0.125: ['1/8 bar', '1/8 battuta'], 0.25: ['1/4 bar', '1/4 battuta'], 0.5: ['1/2 bar', '1/2 battuta'], 1: ['1 bar', '1 battuta'], 2: ['2 bars', '2 battute'], 4: ['4 bars', '4 battute'] };
const barLabels = list => Object.fromEntries(list.map(v => [v, { en: BAR_LABELS[v][0], it: BAR_LABELS[v][1] }]));
const TARGET_LABELS = { filter: { en: 'Filter', it: 'Filtro' }, hpf: { en: 'High-pass', it: 'Passa-alto' }, room: { en: 'Reverb send', it: 'Mandata riverbero' }, delay: { en: 'Delay send', it: 'Mandata delay' }, pan: { en: 'Pan', it: 'Panorama' }, volume: { en: 'Volume (tremolo)', it: 'Volume (tremolo)' }, pitch: { en: 'Pitch (vibrato)', it: 'Intonazione (vibrato)' } };
// Path (D14): targets, their ranges, the limits
export const PATH_TARGETS = ['filter', 'hpf', 'volume', 'room', 'delay', 'pan'];
export const PATH_RANGE = { filter: [60, 18000], hpf: [60, 18000], volume: [0, 1], room: [0, 1], delay: [0, 1], pan: [0, 1] };
const PATH_LABELS = { filter: TARGET_LABELS.filter, hpf: TARGET_LABELS.hpf, volume: { en: 'Volume', it: 'Volume' }, room: TARGET_LABELS.room, delay: TARGET_LABELS.delay, pan: TARGET_LABELS.pan };
export const PATH_PER_BAR = 16, PATH_MAX_POINTS = 256, PATH_MAX_SONG = 8;
const pickLabels = keys => Object.fromEntries(keys.map(k => [k, TARGET_LABELS[k]]));
// the filter LFO's depth: lpdepth is a share of the cutoff, peak to peak (superdough createFilter: depth × frequency,
// centred), clamped to 30-20000 Hz; depth 1 sways from 0.1 to 1.9 times the cutoff
export const LPDEPTH_SCALE = 1.8;
// the base a generic modulator needs when the line holds no value for its control (D3)
export const MOVE_CENTRE = { pan: 0.5, room: 0.001, delay: 0.001 };
// vibrato (D12): depth 1 is half a semitone up and down (Strudel's vibmod is in semitones)
export const VIB_SCALE = 0.5;
// phase (D11): how late the wave starts, a share of its period (of a step for the Gate). Strudel's phaseoffset moves the
// wave earlier, so the code holds 1 - phase; phase 0 writes nothing
const PHASE_ARG = ['phase', 'num', 0, 0, 0.95, 0.05];
export const phaseOffset = p => { const x = ((1 - (Number(p) || 0)) % 1 + 1) % 1; return Math.round(x * 100000) / 100000; };
const poKey = p => (phaseOffset(p) ? `, phaseoffset: ${r5(phaseOffset(p))}` : '');
// the Gate's presets (D13): 16 steps a bar, x open and . closed
export const GATE_PRESETS = {
  'x.x.x.x.x.x.x.x.': { en: 'Eighths', it: 'Ottavi' }, '..x...x...x...x.': { en: 'Offbeats', it: 'Controtempo' },
  'xx.xx.x.xx.xx.x.': { en: 'Trance A', it: 'Trance A' }, 'x.xx.xx.x.xx.xx.': { en: 'Trance B', it: 'Trance B' }, 'x..x..x..x..x.x.': { en: 'Dotted', it: 'Puntato' },
};
export const GATE_MAX_RUNS = 6;

// args as in rack.js: [name, kind, default, min, max, step] or [name, 'choice', default, [values], labels]
export const MOVE_DEVICES = {
  sweep: { kind: 'move', label: { en: 'Sweep', it: 'Apertura' }, knob: 'to',
    args: [['target', 'choice', 'filter', ['filter', 'hpf', 'room', 'delay'], pickLabels(['filter', 'hpf', 'room', 'delay'])],
      ['from', 'num', 400, 0, 18000, 10], ['to', 'num', 4000, 0, 18000, 10],
      ['bars', 'choice', 8, [1, 2, 4, 8, 16]],
      ['curve', 'choice', 'exp', ['exp', 'linear'], { exp: { en: 'Exponential', it: 'Esponenziale' }, linear: { en: 'Linear', it: 'Lineare' } }],
      ['repeat', 'choice', 'once', ['once', 'loop'], { once: { en: 'Once', it: 'Una volta' }, loop: { en: 'Loop', it: 'In ciclo' } }]],
    // the slider range of from and to follows the target (Hz for the filters, 0-1 for the sends)
    argRange: (name, a) => (name === 'from' || name === 'to' ? SWEEP_RANGE[a.target] || SWEEP_RANGE.filter : null) },
  lfo: { kind: 'move', label: { en: 'LFO', it: 'Oscillazione' }, knob: 'depth',
    args: [['target', 'choice', 'filter', ['filter', 'pan', 'room', 'delay', 'volume', 'pitch'], pickLabels(['filter', 'pan', 'room', 'delay', 'volume', 'pitch'])],
      ['rate', 'choice', 0.5, [0.0625, 0.125, 0.25, 0.5, 1, 2, 4], barLabels([0.0625, 0.125, 0.25, 0.5, 1, 2, 4])],
      ['depth', 'num', 0.4, 0, 1, 0.05],
      ['shape', 'choice', 'sine', ['sine', 'tri', 'saw', 'ramp', 'square'], { sine: { en: 'Sine', it: 'Sinusoide' }, tri: { en: 'Triangle', it: 'Triangolo' }, saw: { en: 'Saw down', it: 'Dente giù' }, ramp: { en: 'Ramp up', it: 'Rampa su' }, square: { en: 'Square', it: 'Quadra' } }], PHASE_ARG],
  },
  pump: { kind: 'move', label: { en: 'Pump', it: 'Pompa' }, knob: 'depth',
    args: [['depth', 'num', 0.6, 0, 1, 0.05], ['recover', 'num', 0.15, 0.05, 0.5, 0.01],
      ['rate', 'choice', 0.25, [0.25, 0.125, 0.0625], barLabels([0.25, 0.125, 0.0625])], PHASE_ARG] },
  // Gate (D13): the gain dips on the closed steps of 16 per bar, inside held notes; `steps` args are a 16-step string
  gate: { kind: 'move', label: { en: 'Rhythmic gate', it: 'Gate ritmico' }, knob: 'depth',
    args: [['pattern', 'steps', 'x.x.x.x.x.x.x.x.', GATE_PRESETS], ['depth', 'num', 0.8, 0, 1, 0.05],
      ['smooth', 'choice', 0.1, [0, 0.1, 0.25, 0.5], { 0: { en: 'Hard', it: 'Netta' }, 0.1: { en: 'Short', it: 'Breve' }, 0.25: { en: 'Medium', it: 'Media' }, 0.5: { en: 'Soft', it: 'Morbida' } }],
      PHASE_ARG] },
  // Path (D14): a value that follows [bar, value] points from the song's start, inside held notes, through a bus
  // amount (live knobs D16): how strongly the path moves around its centre, 1 as written
  path: { kind: 'move', label: { en: 'Path', it: 'Percorso' }, knob: 'amount',
    args: [['target', 'choice', 'filter', PATH_TARGETS, PATH_LABELS], ['points', 'points', []],
      ['smooth', 'choice', 'linear', ['linear', 'step'], { linear: { en: 'Lines', it: 'Linee' }, step: { en: 'Steps', it: 'Gradini' } }],
      ['amount', 'num', 1, 0, 2, 0.05]] },
};
export const isMove = d => !!(d && MOVE_DEVICES[d.device]);
const argsOf = d => Object.fromEntries(MOVE_DEVICES[d.device].args.map(([k, , def]) => [k, d[k] ?? def]));
// a device's identity on a track: its kind, and for a movement device also its target (pump and gate: one a track), so
// a path on the volume and a path on the filter are two devices (build steps, steering, waypoints, the validator)
export const moveKey = d => (d.device === 'pump' || d.device === 'gate' ? d.device : `${d.device}|${argsOf(d).target}`);
export const sameDevice = (a, b) => !!a && !!b && a.device === b.device && (!isMove(a) || moveKey(a) === moveKey(b));
// what an unrack step names to remove one device: its kind, with the target for a movement device that has one
export const deviceRef = d => (isMove(d) && moveKey(d) !== d.device ? { device: d.device, target: argsOf(d).target } : { device: d.device });
// the movement devices of a rack that play, in rack order, with their values
// (a Sweep's or an LFO's recorded gesture, knobs-in-note K3, rides along as `path`)
export const movesOf = rack => (Array.isArray(rack) ? rack : []).filter(d => isMove(d) && d.on !== false).map(d => ({ device: d.device, ...argsOf(d), ...(d.device !== 'path' && d.path ? { path: d.path } : {}) }));

// value of a Sweep at x bars from its start (0…bars)
const sweepAt = (a, x) => {
  const p = Math.max(0, Math.min(1, x / a.bars));
  return a.curve === 'exp' && FREQ(a.target) && a.from > 0 && a.to > 0 ? a.from * (a.to / a.from) ** p : a.from + (a.to - a.from) * p;
};
const fmtOf = target => (FREQ(target) ? r0 : r3);
// "<a!3 b c>" for a list of values per bar, rotated so its first value falls on bar `start` (music.js rle and rotate)
const rleList = (vals, start) => {
  const n = vals.length, rot = vals.map((_, j) => vals[((j - start) % n + n) % n]);
  const out = [];
  for (let i = 0; i < n;) { let j = i; while (j < n && rot[j] === rot[i]) j++; out.push(j - i > 1 ? `${rot[i]}!${j - i}` : rot[i]); i = j; }
  return out.length === 1 ? null : `"<${out.join(' ')}>"`;
};

// A pad that holds one chord per bar: a legato preset (or an idea that holds), no steps, no note device that cuts it
const CUTTERS = ['seg', 'ply', 'echo', 'off', 'degrade'];
export function heldPad(type, st, rack) {
  if (type !== 'pad' || !st || !st.pad) return false;
  if ((Array.isArray(rack) ? rack : []).some(d => d && d.on !== false && CUTTERS.includes(d.device))) return false;
  const p = st.pad;
  if (p.steps) return false;
  if (p.idea) return !!p.idea.hold;
  const pp = PADS[p.preset] || PADS.pad;
  return !pp[1];
}

// The code of a Sweep for a clip piece. ctx: { a, b } the piece's bars, clipStart, clipBars, barSec, held, steps
export function sweepCode(a, ctx) {
  const c = MOVE_CONTROL[a.target] || 'lpf', fmt = fmtOf(a.target), exp = a.curve === 'exp' && FREQ(a.target) && a.from > 0 && a.to > 0;
  if (ctx.held) {
    // one value per bar at the onset, and an envelope that climbs inside the bar to where the next bar starts (D4)
    const bars = ctx.clipBars, base = [], step = [];
    for (let j = 0; j < bars; j++) {
      const x = a.repeat === 'loop' ? j % a.bars : Math.min(j, a.bars);
      const v = sweepAt(a, x), next = a.repeat === 'once' && j >= a.bars ? v : sweepAt(a, x + 1);
      base.push(fmt(v)); step.push(fmt(next - v));
    }
    const bl = rleList(base, ctx.clipStart), sl = rleList(step, ctx.clipStart);
    const da = sl || step[0];
    return `.${c}(${bl || base[0]})${da === '0' ? '' : `.env({ c: '${c}', a: ${r3(ctx.barSec)}, s: 1, da: ${da} })`}`;
  }
  // notes shorter than a bar: a ramp sampled at each onset, aligned to the clip's start, whose last sixteenth reaches
  // `to` (the FM rise's riseTop)
  const n = Math.max(2, (ctx.steps || 16) * a.bars), k = n / (n - 1);
  const top = exp ? a.from * (a.to / a.from) ** k : a.from + (a.to - a.from) * k;
  const off = ((ctx.clipStart % a.bars) + a.bars) % a.bars;
  const ramp = `saw.slow(${a.bars}).${exp ? 'rangex' : 'range'}(${fmt(a.from)}, ${fmt(top)})${off ? `.late(${off})` : ''}`;
  if (a.repeat === 'loop' || ctx.clipBars <= a.bars) return `.${c}(${ramp})`;
  // once, on a clip longer than the sweep: the ramp for `bars` bars, then `to`
  const sel = rleList(Array.from({ length: ctx.clipBars }, (_, j) => (j < a.bars ? '0' : '1')), ctx.clipStart);
  return `.${c}(${sel}.pick([${ramp}, ${fmt(a.to)}]))`;
}

// Strudel's tremolo (D12): the rack's Tremolo device and an LFO on volume write it the same way. sync: waves per bar
export const tremoloCode = (sync, depth, shape = null, phase = 0) =>
  `.tremolosync(${r3(sync)}).tremolodepth(${r3(depth)})${shape ? `.tremoloshape("${shape}")` : ''}${phaseOffset(phase) ? `.tremolophase(${r5(phaseOffset(phase))})` : ''}`;

// The code of an LFO (D5, D11, D12): the filter LFO for the filter (its generic form with a phase, since the filter LFO
// has no phase input), the generic LFO for pan and the sends, the tremolo for volume, the vibrato for pitch.
// ctx: { barSec (vibrato's rate in Hz), cutoff (the filter's base, for the generic form) }
export function lfoCode(a, ctx = {}) {
  const s = r3(1 / a.rate), po = poKey(a.phase);
  if (a.target === 'volume') return tremoloCode(1 / a.rate, a.depth, a.shape, a.phase);
  if (a.target === 'pitch') return `.vib(${r3(1 / (a.rate * (ctx.barSec || 2)))}).vibmod(${r3(a.depth * VIB_SCALE)})`;
  if (a.target === 'filter') {
    if (!po) return `.lpsync(${s}).lpdepth(${r3(a.depth * LPDEPTH_SCALE)}).lpshape("${a.shape}")`;
    // the same centred swing as lpdepth (a share of the cutoff, peak to peak) around the line's base cutoff
    return `.lfo({ c: 'lpf', s: ${s}, da: ${r0(a.depth * LPDEPTH_SCALE * (ctx.cutoff || 2000))}, sh: '${a.shape}'${po} })`;
  }
  const c = MOVE_CONTROL[a.target];
  // pan: the panner's value runs from -1 to 1, centred: depth 1 goes from one side to the other. Sends: from the base
  // up (dc 0), half the send's range at depth 1, so a send never goes below its own value
  return c === 'pan'
    ? `.lfo({ c: 'pan', s: ${s}, da: ${r3(2 * a.depth)}, sh: '${a.shape}'${po} })`
    : `.lfo({ c: '${c}', s: ${s}, da: ${r3(0.5 * a.depth)}, dc: 0, sh: '${a.shape}'${po} })`;
}

// Pump without a kick (D6): the gain dips at each beat (rate) and climbs back by the next one, never above the track's
// own gain: a rising ramp from -depth × gain to 0 (dc -1)
export const pumpDipCode = (a, gain) => `.lfo({ c: 'gain', s: ${r3(1 / a.rate)}, da: ${r3(a.depth * gain)}, dc: -1, sh: 'ramp'${poKey(a.phase)} })`;

// Gate (D13). The closed runs of a pattern over its shortest period (2, 4, 8 or 16 steps): { period, runs: [[start,
// length]] } in steps, a run that wraps the period's end kept whole
export function gateRuns(pattern) {
  const p = String(pattern || '');
  const period = [2, 4, 8, 16].find(n => p.slice(0, n).repeat(16 / n) === p) || 16;
  const q = p.slice(0, period), o = q.indexOf('x');
  if (o < 0 || !q.includes('.')) return { period, runs: [] };
  const runs = [];
  for (let k = 0; k < period;) {
    const i = (o + k) % period;
    if (q[i] === 'x') { k++; continue; }
    let n = 0; while (k + n < period && q[(o + k + n) % period] !== 'x') n++;
    runs.push([i, n]); k += n;
  }
  return { period, runs };
}
// The code of a Gate: per closed run, a square gain LFO (smooth 0) or two triangle LFOs whose sum is a trapezoid with
// ramps of `smooth` steps centred on the run's edges. In period units, run [u0, u1) of length C, k = 1 - C, ramp r:
// tri_k(u - a) - tri_k(u - a - r) with a = u1 - r/2 rises over r at u1 and falls over r at u0; -tri_k(v) is written as
// tri_(1-k)(v - k) - 1, and depth × gain × k (1 - k) / r on both with the offsets below keeps the sum in [-depth × gain, 0]
export function gateCode(a, gain) {
  const { period, runs } = gateRuns(a.pattern);
  // (a.bars: the pattern's 16 steps spread over that many bars; Decode's gate over two bars, held notes round 2)
  const dg = a.depth * gain, s = r3(16 / period / (Number(a.bars) || 1)), r = (Number(a.smooth) || 0) / period, ph = (Number(a.phase) || 0) / period;
  const fr = x => ((x % 1) + 1) % 1;
  return runs.map(([start, len]) => {
    const C = len / period, k = 1 - C, u1 = start / period + C + ph;
    if (!r) return `.lfo({ c: 'gain', s: ${s}, da: ${r5(dg)}, dc: -1, sh: 'square', sk: ${r5(k)}, phaseoffset: ${r5(fr(-u1))} })`;
    const al = u1 - r / 2, dep = r5(dg * k * (1 - k) / r);
    return `.lfo({ c: 'gain', s: ${s}, da: ${dep}, dc: -1, sh: 'tri', sk: ${r5(k)}, phaseoffset: ${r5(fr(-al))} })` +
      `.lfo({ c: 'gain', s: ${s}, da: ${dep}, dc: ${r5(-r / k)}, sh: 'tri', sk: ${r5(C)}, phaseoffset: ${r5(fr(-(al + r + k)))} })`;
  }).join('');
}
// Pump with a kick: the write on every kick line, one entry per pumped track ({ orbit, depth, recover })
export function duckCode(pumps) {
  if (!pumps || !pumps.length) return '';
  const one = pumps.length === 1, j = k => (one ? r3(pumps[0][k]) : `"${pumps.map(p => r3(p[k])).join(':')}"`);
  return `.duck(${one ? pumps[0].orbit : `"${pumps.map(p => p.orbit).join(':')}"`}).duckdepth(${j('depth')}).duckattack(${j('recover')})`;
}

// ---------- Path ("Percorso", D14) ----------
// A path line plays Strudel's constant sound `one` into a bus with no dry output; the moved line reads the bus with
// .bmod over a base value. The bus carries 0 to 1 (the path between its lowest and highest value), cut at every point
// and every bar line into pieces, each piece one or two notes of `one` (their gain envelopes are linear):
//   hold x:      gain x, attack E, sustain 1                       (x until the piece's end, then a release of E)
//   ramp x → y:  fall: gain x (1 - E/d), attack E, decay d - E, sustain 0   rise: gain y, attack d, sustain 1
// E is superdough's shortest release (10 ms): every note that ends at a piece's end falls to 0 over E while the next
// piece's first note rises over E, so the two sum to a straight crossfade and a held value never dips or bumps. The
// fall note's gain is scaled so the fall and the rise sum to the straight line from x to y once its attack is over.
// Pieces never cross a bar line, so a start in the middle of the song, or a bus made again after a reset, follows the
// path from the next bar (or the next point).
export const PATH_EDGE = 0.01;
const PATH_GRID = 16;
const q16 = b => Math.round(b * PATH_GRID) / PATH_GRID;
const r4 = x => { const v = Math.round(x * 10000) / 10000; return String(v === 0 ? 0 : v).replace(/^0\./, '.').replace(/^-0\./, '-.'); };
// the points of a path as numbers, bars on the sixteenth grid, sorted (the validator reports what is off), scaled by
// its amount (pathAmount)
export const pathPoints = a => pathAmount((Array.isArray(a && a.points) ? a.points : [])
  .filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
  .map(([b, v]) => [q16(Math.max(0, b)), v]).sort((x, y) => x[0] - y[0]), a && a.target, a && a.amount);
// The Path's amount (live knobs D16): each value's distance from the centre times the amount, clamped to the target's
// range; 1 (or none) leaves the points as written. The centre: the loudest point for volume (never louder than the
// path), the geometric middle for the filters, the middle for pan, the lowest point for the sends.
export function pathAmount(pts, target = 'filter', amount = 1) {
  const k = Number(amount);
  if (!pts.length || !Number.isFinite(k) || k === 1) return pts;
  const [lo, hi] = pathSpan(pts), [rlo, rhi] = PATH_RANGE[target] || PATH_RANGE.filter, clamp = x => Math.max(rlo, Math.min(rhi, x));
  if (FREQ(target || 'filter')) {
    const c = Math.sqrt(Math.max(lo, 1) * Math.max(hi, 1));
    return pts.map(([b, v]) => [b, Math.round(clamp(c * (Math.max(v, 1) / c) ** k))]);
  }
  const c = target === 'volume' ? hi : target === 'pan' ? 0.5 : lo;
  return pts.map(([b, v]) => [b, Math.round(clamp(c + (v - c) * k) * 10000) / 10000]);
}
// The main knob of a movement device (live knobs D16): the argument it turns and its range, the Sweep's from its target
export function knobOf(d) {
  const spec = d && MOVE_DEVICES[d.device];
  if (!spec || !spec.knob) return null;
  const a = argsOf(d), arg = spec.args.find(x => x[0] === spec.knob);
  const r = spec.argRange ? spec.argRange(spec.knob, a) : null;
  const [min, max, step] = r || [arg[3], arg[4], arg[5]];
  return { arg: spec.knob, min, max, step, value: Math.max(min, Math.min(max, Number(a[spec.knob]))) };
}
// A rack with one movement device's knob set (by its identity, moveKey): the value clamped to the knob's range and
// rounded to its step; the same rack when nothing changes or the device is not there
export function setKnob(rack, key, value) {
  const list = Array.isArray(rack) ? rack : [], i = list.findIndex(d => isMove(d) && moveKey(d) === key), k = i >= 0 ? knobOf(list[i]) : null;
  if (!k || !Number.isFinite(Number(value))) return list;
  const dec = (String(k.step).split('.')[1] || '').length, v = Math.round(Math.max(k.min, Math.min(k.max, Math.round(Number(value) / k.step) * k.step)) * 10 ** dec) / 10 ** dec;
  if (list[i][k.arg] === v) return list;
  return list.map((d, j) => (j === i ? { ...d, [k.arg]: v } : d));
}
// the lowest and highest value of a path
export const pathSpan = pts => { const v = pts.map(p => p[1]); return v.length ? [Math.min(...v), Math.max(...v)] : [0, 0]; };
// the value of a path at bar t: the first point's before it, the last one's after it, straight lines (linear) or held
// values (step) between points
export function pathAt(pts, t, smooth = 'linear') {
  if (!pts.length) return 0;
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = pts.length - 1; i >= 0; i--) {
    if (pts[i][0] <= t) {
      const n = pts[i + 1];
      if (!n || smooth === 'step' || n[0] === pts[i][0]) return pts[i][1];
      return pts[i][1] + (n[1] - pts[i][1]) * (t - pts[i][0]) / (n[0] - pts[i][0]);
    }
  }
  return pts[0][1];
}
// drops each point that lies on the straight line through its neighbours within `tol` (the first and last stay)
export function thinPath(pts, tol) {
  if (pts.length <= 2) return pts.slice();
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = out[out.length - 1], c = pts[i + 1], b = pts[i];
    const line = a[1] + (c[1] - a[1]) * (b[0] - a[0]) / ((c[0] - a[0]) || 1);
    if (Math.abs(b[1] - line) > tol) out.push(b);
  }
  out.push(pts[pts.length - 1]);
  return out;
}
// A Path device from measured points (D14), for Decode and other writers: values clamped to the target's range, bars
// rounded to 1/perBar (at most 16 a bar), a repeated bar kept once (its first value), points on a straight line within
// 1 % of the span dropped, at most 256 points; null when the path is flat within 1 % (of the lowest value for the
// filters, of the range for the others)
export function pathDevice(target, points, { perBar = 4, smooth = 'linear' } = {}) {
  const range = PATH_RANGE[target];
  if (!range || !Array.isArray(points)) return null;
  const per = Math.max(1, Math.min(PATH_PER_BAR, Math.round(perBar) || 4)), fmt = FREQ(target) ? r0 : r3;
  const seen = new Set(), pts = [];
  for (const p of points.filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).sort((x, y) => x[0] - y[0])) {
    const b = Math.round(Math.max(0, p[0]) * per) / per;
    if (seen.has(b)) continue;
    seen.add(b); pts.push([b, +fmt(Math.max(range[0], Math.min(range[1], p[1])))]);
  }
  if (!pts.length) return null;
  const [lo, hi] = pathSpan(pts), span = hi - lo;
  // flat: a frequency within 1 % of its lowest value, any other value within 1 % of its range
  if (FREQ(target) ? hi <= lo * 1.01 : span <= 0.01 * (range[1] - range[0])) return null;
  let tol = 0.01 * span, out = thinPath(pts, tol);
  while (out.length > PATH_MAX_POINTS) { tol *= 2; out = thinPath(pts, tol); }
  return { device: 'path', target, points: out, ...(smooth === 'step' ? { smooth: 'step' } : {}) };
}

// The presets of a Path's Compose card (D14: the card shows a path read-only; points come from the song file, a writer
// or one of these): over the first or last 8 bars (fewer on a shorter span) of the bars [s, e) the track plays
export const PATH_PRESETS = {
  fadein: { en: 'Fade in', it: 'Entrata in dissolvenza' }, fadeout: { en: 'Fade out', it: 'Uscita in dissolvenza' },
  open: { en: 'Filter opens', it: 'Filtro che si apre' }, close: { en: 'Filter closes', it: 'Filtro che si chiude' },
};
export function pathPreset(name, s, e) {
  const n = Math.max(1, Math.min(8, e - s));
  const pts = { fadein: ['volume', [[s, 0], [s + n, 1]]], fadeout: ['volume', [[e - n, 1], [e, 0]]], open: ['filter', [[s, 400], [s + n, 4000]]], close: ['filter', [[e - n, 4000], [e, 400]]] }[name];
  return pts ? { device: 'path', target: pts[0], points: pts[1] } : null;
}

// The path line of one Path (D14): the bus's notes for the whole song. opts: { bus, total (bars), barSec (seconds of
// each bar), label (the line's comment) } → a `$:` line, or null for a flat path (its base alone holds the value)
export function pathLine(a, { bus, total, barSec, label = '' }) {
  const pts = pathPoints(a), [lo, hi] = pathSpan(pts), span = hi - lo;
  if (!pts.length || !(span > 0) || !(total > 0)) return null;
  const smooth = a.smooth === 'step' ? 'step' : 'linear', E = PATH_EDGE;
  const v = t => (pathAt(pts, t, smooth) - lo) / span;
  const A = [], B = [];
  for (let k = 0; k < total; k++) {
    const sec = Array.isArray(barSec) ? barSec[k] || barSec[barSec.length - 1] : barSec;
    const cuts = [...new Set([k, ...pts.map(p => p[0]).filter(b => b > k && b < k + 1), k + 1])].sort((x, y) => x - y);
    const pieces = [];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const x = v(cuts[i]), y = smooth === 'step' ? x : v(cuts[i + 1]), w = Math.round((cuts[i + 1] - cuts[i]) * PATH_GRID);
      const last = pieces[pieces.length - 1];
      // two held pieces of the same value are one
      if (last && last.x === last.y && x === y && last.y === x) { last.w += w; continue; }
      pieces.push({ x, y, w });
    }
    const fa = [], fb = [];
    for (const { x, y, w } of pieces) {
      const d = w / PATH_GRID * sec;
      if (Math.abs(x - y) < 1e-6 || d <= 2 * E) {
        const h = (x + y) / 2;
        fa.push([h > 0 ? `${r4(h)}:${r4(E)}:0:1` : '~', w]); fb.push(['~', w]);
      } else {
        fa.push([x > 0 ? `${r4(x * (1 - E / d))}:${r4(E)}:${r4(d - E)}:0` : '~', w]);
        fb.push([y > 0 ? `${r4(y)}:${r4(d)}:0:1` : '~', w]);
      }
    }
    A.push(barTokens(fa)); B.push(barTokens(fb));
  }
  const la = cycleList(A), lb = B.every(x => x === '~') ? null : cycleList(B);
  return `$: ${lb ? `stack(${la}, ${lb})` : la}.as("gain:attack:decay:sustain").s("one").bus(${bus}).dry(0)${label ? `  // ${label}` : ''}`;
}
// one bar's notes: "[a@4 ~@12]", rests merged, a single note alone
function barTokens(list) {
  const m = [];
  for (const [t, w] of list) { const l = m[m.length - 1]; if (l && l[0] === '~' && t === '~') l[1] += w; else m.push([t, w]); }
  if (m.length === 1) return m[0][0];
  return `[${m.map(([t, w]) => (w === 1 ? t : `${t}@${w}`)).join(' ')}]`;
}
// a value per bar as "<a!3 b>" (one value alone as "a")
function cycleList(vals) {
  const out = [];
  for (let i = 0; i < vals.length;) { let j = i; while (j < vals.length && vals[j] === vals[i]) j++; out.push(j - i > 1 ? `${vals[i]}!${j - i}` : vals[i]); i = j; }
  return out.length === 1 && !out[0].includes('!') ? `"${out[0]}"` : `"<${out.join(' ')}>"`;
}
// The moved line's code for one Path (D14): the base and the bus modulator. Filters, sends and pan: the base at the
// path's lowest value (a send at least .001 so its node exists) and an absolute depth `da` of the span (pan's panner
// runs from -1 to 1: twice the span). Volume: the line's postgain times the lowest share (at least .001), and a depth
// relative to it (`dep`, span / share), so the path scales whatever postgain the line plays (shapes, a guitar's gate)
// and stays apart from the gain a Gate or a Pump dips. superdough's bmod divides its depth by .3, the gain `one`'s
// notes pass at: the bus's 0 to 1 arrives as 0 to 1 times the depth. A base value must come before its bmod on the
// line: superdough reads a postgain set after the bmod with the wrong depth (measured 4 to 8 times too deep), so the
// volume's calls go together at the line's end, before its orbit.
export function pathMove(a, bus) {
  const pts = pathPoints(a);
  if (!pts.length) return null;
  const [lo, hi] = pathSpan(pts), span = hi - lo, flat = !(span > 0);
  if (a.target === 'volume') {
    const m = Math.max(lo, 0.001);
    return { code: '', post: `.mul(postgain(${r4(m)}))${flat ? '' : `.bmod({ b: ${bus}, c: 'postgain', dep: ${r4(span / m)} })`}`, base: {}, replace: [] };
  }
  const c = MOVE_CONTROL[a.target] || 'lpf';
  const send = c === 'room' || c === 'delay';
  const b = send ? Math.max(lo, 0.001) : lo, fmt = FREQ(a.target) ? r0 : r3;
  const da = c === 'pan' ? 2 * span : hi - b;
  return { code: `.${c}(${fmt(b)})${flat ? '' : `.bmod({ b: ${bus}, c: '${c}', da: ${fmt(da)} })`}`, base: {}, replace: [c] };
}
// the paths of a song on buses 1 to 8 in track order and rack order, whether or not the track plays (so a track that
// comes in later never moves another's bus): [{ track (index), device (index in the rack), bus }]
// A recorded gesture (knobs-in-note K3) takes a bus among them, in the same order: { …, gesture: true }
export function pathBuses(tracks) {
  const out = [];
  (tracks || []).forEach((tr, ti) => (Array.isArray(tr && tr.rack) ? tr.rack : []).forEach((d, di) => {
    if (!d || d.on === false || !MOVE_TYPES.includes(tr.type) || out.length >= PATH_MAX_SONG) return;
    if (d.device === 'path') out.push({ track: ti, device: di, bus: out.length + 1 });
    else if (hasGesture(d)) out.push({ track: ti, device: di, bus: out.length + 1, gesture: true });
  }));
  return out;
}

// The movement of one clip piece of a track. ctx: { st (the clip's state), a, b, clipStart, clipBars, barSec, steps,
// kick (the section plays a kick), rack, paths ({ target: bus } of the track's Paths) } → { code, base: { control:
// value }, replace: [control], post, keep: [control] } or null; keep: the controls a Path's base writes, which a growth
// never hides or comments out (its bmod needs them); post: calls that go at the end of the line, before its orbit (a volume
// path's postgain, after any postgain the line sets)
export function moveFor(type, rack, ctx) {
  const moves = movesOf(rack);
  if (!moves.length || !MOVE_TYPES.includes(type)) return null;
  const ch = (ctx.st && ctx.st[type]) || {};
  const held = heldPad(type, ctx.st, rack);
  let code = '', post = '';
  const base = {}, replace = [], keep = [];
  for (const m of moves) {
    if (m.device === 'path') {
      const bus = ctx.paths && ctx.paths[m.target];
      const pm = bus ? pathMove(m, bus) : null;
      if (pm) { code += pm.code; replace.push(...pm.replace); keep.push(...pm.replace); post += pm.post || ''; }
      continue;
    }
    const cutoff = Math.min(Number.isFinite(ch.cutoff) ? ch.cutoff : 18000, 18000);
    // knobs-in-note: a recorded gesture's bus and the page's live knob, right after the device's own calls
    const lm = liveMap(m, cutoff), gb = lm && m.path && ctx.gestures ? ctx.gestures[moveKey(m)] : null, kn = lm && ctx.knobs ? ctx.knobs[moveKey(m)] : null;
    const extra = (gb ? gestureCode(m, gb, lm, ctx.gesturePts && ctx.gesturePts[moveKey(m)]) : '') + (kn && LIVE ? knobCode(kn, lm) : '');
    if (m.device === 'sweep') { code += sweepCode(m, { ...ctx, held }) + extra; replace.push(MOVE_CONTROL[m.target] || 'lpf'); }
    if (m.device === 'lfo') {
      const c = MOVE_CONTROL[m.target];
      // (superdough makes the filter's LFO only for a depth above 0: a bus on its depth needs one, so a knob or a
      // gesture at depth 0 writes the smallest depth, a sway of a few hertz)
      const lm0 = extra && m.target === 'filter' && !(m.depth > 0) ? { ...m, depth: 0.001 } : m;
      code += lfoCode(lm0, { barSec: ctx.barSec, cutoff }) + extra;
      // volume and pitch need no base (the tremolo and the vibrato make their own nodes); an LFO on volume takes the
      // Tremolo device's calls out of the line before it
      if (m.target === 'volume') replace.push(...TREMOLO_CALLS);
      else if (!c) { /* pitch */ }
      // the track's own value when it has one, else the device's centre
      else if (c === 'lpf') base.lpf = r0(cutoff);
      else if ((c === 'room' || c === 'delay') && Number(ch[c]) > 0) base[c] = r3(ch[c]);
      else base[c] = r3(MOVE_CENTRE[c]);
    }
    if (m.device === 'pump' && !ctx.kick) code += pumpDipCode(m, lineGain(type, ch, ctx));
    if (m.device === 'gate') code += gateCode(m, lineGain(type, ch, ctx));
  }
  // a Sweep wins over an LFO on the same control's base
  for (const c of replace) delete base[c];
  return code || post ? { code, base, replace, post, keep } : null;
}
// the gain the line plays at (a Pump's dip and a Gate go down from it): the track's (the lower end of a ramp), the
// guitar's fixed .gain(.8) before its post gain, a code track's own .gain(n) or 1
function lineGain(type, ch, ctx) {
  const own = [ch.gain, ch.gainEnd].filter(Number.isFinite);
  const g = type === 'guitar' ? 0.8 : type === 'code' ? codeGain(ctx.code) : own.length ? Math.min(...own) : 1;
  return Number.isFinite(g) && g > 0 ? g : 1;
}
const codeGain = code => { const m = /\.gain\(\s*([\d.]+)\s*\)/.exec(String(code || '')); return m ? +m[1] : 1; };

// the earlier calls of `names` taken out of a text (balanced brackets), as compile.js stripFns
const strip = (text, names) => {
  let out = text;
  for (const n of names) for (let at = out.indexOf(`.${n}(`); at >= 0; at = out.indexOf(`.${n}(`, at)) {
    let depth = 0, k = at + n.length + 1;
    for (; k < out.length; k++) { if (out[k] === '(') depth++; else if (out[k] === ')' && --depth === 0) break; }
    out = out.slice(0, at) + out.slice(k + 1);
  }
  return out;
};
// Base values and replaced calls on the lines of one clip piece (D3, D4): on each layer that carries the movement code,
// the calls of the controls a Sweep writes are taken out before it (a code track keeps its own code: the later call
// wins there), and a base value goes before it for each control the layer does not write yet
export function applyMove(lines, move, { code = false } = {}) {
  if (!move || (!move.code && !move.post)) return lines;
  const out = lines.slice();
  // a volume path alone: its calls before the orbit of every layer
  if (!move.code) return out.map(l => { const o = l.indexOf('.orbit('); return o >= 0 ? l.slice(0, o) + move.post + l.slice(o) : l; });
  for (let i = 0; i < out.length; i++) {
    const at = out[i].indexOf(move.code);
    if (at < 0) continue;
    let mv = move;
    let s = i;
    while (s > 0 && !/^[_S]?\$:/.test(out[s])) s--;
    if (!code && mv.replace.length) {
      for (let k = s; k < i; k++) out[k] = strip(out[k], mv.replace);
      const pos = out[i].indexOf(mv.code);
      out[i] = strip(out[i].slice(0, pos), mv.replace) + out[i].slice(pos);
    }
    // (a gesture or a live knob on an LFO's depth names its LFO by its index on the line: the .lfo calls before it)
    if (mv.code.includes(LFO_ID)) {
      const p0 = out[i].indexOf(mv.code), head = out.slice(s, i).join('\n') + out[i].slice(0, p0);
      let n = (head.match(/\.lfo\(/g) || []).length;
      const own = mv.code.split(LFO_ID);
      const body = own.map((part, k) => { if (k === own.length - 1) return part; n += (part.match(/\.lfo\(/g) || []).length; return `${part}${n - 1}`; }).join('');
      out[i] = out[i].slice(0, p0) + body + out[i].slice(p0 + mv.code.length);
      mv = { ...mv, code: body };
    }
    const pos = out[i].indexOf(mv.code), before = out.slice(s, i).join('\n') + out[i].slice(0, pos);
    const add = Object.entries(mv.base).filter(([c]) => !before.includes(`.${c}(`)).map(([c, v]) => `.${c}(${v})`).join('');
    if (add) out[i] = out[i].slice(0, pos) + add + out[i].slice(pos);
    // a volume path's postgain goes before the line's orbit, after any postgain the line sets (a guitar's gate)
    if (mv.post) {
      const end = out[i].indexOf(mv.code) + mv.code.length, o = out[i].indexOf('.orbit(', end - 1);
      const p1 = o >= 0 ? o : end;
      out[i] = out[i].slice(0, p1) + mv.post + out[i].slice(p1);
    }
  }
  return out;
}

// The validator's rules for movement devices (rack.js checkRack): where they go, how many, the Sweep's ranges and what
// it replaces
export function checkMoves(rack, p, err, warn, type = null, settings = {}) {
  const moves = rack.map((d, i) => [d, i]).filter(([d]) => isMove(d));
  if (!moves.length) return;
  if (type && !MOVE_TYPES.includes(type)) for (const [d, i] of moves) err(`${p}[${i}]`, `${d.device} moves melodic tracks only (${MOVE_TYPES.join(', ')})`);
  moves.forEach(([, i], k) => { if (k >= MOVE_MAX) err(`${p}[${i}]`, `at most ${MOVE_MAX} movement devices (${MOVE_NAMES}) on a track`); });
  const seen = new Set();
  for (const [d, i] of moves) {
    const a = argsOf(d), key = moveKey(d);
    if (seen.has(key)) err(`${p}[${i}]`, d.device === 'pump' || d.device === 'gate' ? `at most one ${d.device} on a track` : `at most one ${d.device} on ${a.target}`);
    if ((d.device === 'gate' && seen.has('pump')) || (d.device === 'pump' && seen.has('gate'))) err(`${p}[${i}]`, 'a gate and a pump both dip the gain: use one of them on a track');
    seen.add(key);
    if (d.path && d.device !== 'path') checkGesture(d, `${p}[${i}]`, err, warn);
    if (d.device === 'gate') {
      const n = gateRuns(a.pattern).runs.length;
      if (n > GATE_MAX_RUNS) warn(`${p}[${i}].pattern`, `${n} closed runs that do not repeat: each is one or two LFOs on every note, heavy on the CPU (at most ${GATE_MAX_RUNS} advised)`);
      continue;
    }
    if (d.device === 'path') { checkPath(d, `${p}[${i}]`, err, warn); if (rack.some((x, j) => j < i && isMove(x) && x.device === 'sweep' && argsOf(x).target === a.target)) err(`${p}[${i}]`, `a path and a sweep both write the ${a.target}: use one of them`); continue; }
    if (d.device === 'sweep' && rack.some((x, j) => j < i && isMove(x) && x.device === 'path' && argsOf(x).target === a.target)) err(`${p}[${i}]`, `a path and a sweep both write the ${a.target}: use one of them`);
    if (d.device === 'lfo' && a.target === 'pitch') {
      if (a.shape !== 'sine') warn(`${p}[${i}].shape`, 'the vibrato is always a sine: shape does nothing on pitch');
      if (a.phase) warn(`${p}[${i}].phase`, 'the vibrato starts with each note: phase does nothing on pitch');
    }
    if (d.device === 'lfo' && a.target === 'volume' && d.on !== false && rack.some(x => x && x.device === 'tremolo' && x.on !== false)) warn(`${p}[${i}]`, 'the lfo on volume replaces the tremolo device on its lines');
    if (d.device !== 'sweep') continue;
    const [lo, hi] = SWEEP_RANGE[a.target] || SWEEP_RANGE.filter;
    for (const k of ['from', 'to']) if (typeof a[k] === 'number' && (a[k] < lo || a[k] > hi)) err(`${p}[${i}].${k}`, `a number from ${lo} to ${hi} for target ${a.target}`);
    if (d.curve === 'exp' && !FREQ(a.target)) warn(`${p}[${i}].curve`, `a sweep on ${a.target} is linear`);
    const s = settings || {};
    if (d.on !== false && a.target === 'filter' && ((s.cutoffEnd !== null && s.cutoffEnd !== undefined && s.cutoffEnd !== s.cutoff) || (s.move && s.move !== 'fisso'))) warn(`${p}[${i}]`, 'the sweep replaces the track\'s cutoff ramp (cutoffEnd or a moving filter) on its lines');
    if (d.on !== false && (a.target === 'room' || a.target === 'delay') && Number(s[a.target]) > 0) warn(`${p}[${i}]`, `the sweep replaces the track's own ${a.target} on its lines`);
  }
}

// A Path's points (D14): [bar, value] pairs, bars from the song's start increasing on the sixteenth grid, at most 16 a
// bar and 256 in all, values in the target's range
// (range: other bounds for the values, a gesture's offsets)
export function checkPath(d, p, err, warn, own = null) {
  const pts = d.points, range = own || PATH_RANGE[d.target || 'filter'] || PATH_RANGE.filter;
  if (!Array.isArray(pts) || !pts.length) { err(`${p}.points`, 'a list of [bar, value] points, for example [[0, 400], [8, 4000]]'); return; }
  if (pts.length > PATH_MAX_POINTS) err(`${p}.points`, `${pts.length} points: at most ${PATH_MAX_POINTS} on a path`);
  const perBar = new Map();
  let prev = -Infinity, offGrid = false;
  pts.forEach((pt, k) => {
    if (!Array.isArray(pt) || pt.length !== 2 || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) { err(`${p}.points[${k}]`, 'a [bar, value] pair of numbers'); return; }
    const [b, v] = pt;
    if (b < 0) err(`${p}.points[${k}]`, 'a bar from 0 (the song\'s start)');
    else if (b <= prev) err(`${p}.points[${k}]`, 'bars must increase from one point to the next');
    if (v < range[0] || v > range[1]) err(`${p}.points[${k}]`, own ? `an offset from ${range[0]} to ${range[1]} (the knob's range)` : `a value from ${range[0]} to ${range[1]} for target ${d.target || 'filter'}${d.target === 'volume' ? ' (a share of the track\'s gain)' : ''}`);
    if (Math.abs(b * PATH_GRID - Math.round(b * PATH_GRID)) > 1e-6) offGrid = true;
    const bar = Math.floor(b); perBar.set(bar, (perBar.get(bar) || 0) + 1);
    prev = Math.max(prev, b);
  });
  for (const [bar, n] of perBar) if (n > PATH_PER_BAR) { err(`${p}.points`, `${n} points in bar ${bar + 1}: at most ${PATH_PER_BAR} a bar`); break; }
  if (offGrid) warn(`${p}.points`, 'bars are rounded to the sixteenth (1/16 of a bar)');
}

// The preview of a device's code on its Compose card: the code of a clip of 8 bars at 120 BPM from bar 1
export function movePreview(d, type) {
  const a = { device: d.device, ...argsOf(d) };
  if (a.device === 'sweep') return sweepCode(a, { clipStart: 0, clipBars: Math.max(8, a.bars), barSec: 2, held: type === 'pad', steps: 16 });
  if (a.device === 'lfo') return lfoCode(a, { barSec: 2, cutoff: 2000 });
  if (a.device === 'gate') return gateCode(a, 1);
  if (a.device === 'path') { const pm = pathMove(a, 1); return pm ? pm.code + (pm.post || '') : ''; }
  return `${duckCode([{ orbit: 'n', depth: a.depth, recover: a.recover }]).replace('.duck(n)', '.duck(…)')} · ${pumpDipCode(a, 1)}`;
}

// ---------- Knobs inside the note (knobs-in-note, step 6 of #95) ----------
// A Sweep on a filter and an LFO on the filter or the pitch move a note already sounding: the moved line reads a bus
// with .bmod over the device's own calls. Two kinds of bus:
// - the live bus (K1): the page's ConstantSourceNode carries the hand's distance from the set value while the knob is
//   held (src/sounds/live-bus.js). Only the page's code reads it, through `.knob(n, { … })` (K4); Node, the render page,
//   exports and copied code never drive it (the method is a stub there, and copied code comments it out).
// - a recorded gesture (K3): the device's `path` of offsets from the set value, played like a Path (D14) on its own bus
//   (1 to 8, counted with the Paths), plain Strudel everywhere.
// The other movement devices (Pump and Gate read their depth at each kick or step; an LFO on pan, a send or the volume:
// Strudel clamps those LFOs to their set swing, so a turn up would be cut) act from the next note, as in step 5 (D16).
export const KNOB_BUS = 8;
// (a gesture or knob on an LFO's depth names its LFO, `lfo_<index on the line>`: applyMove writes the index here)
const LFO_ID = '§lfo§';
let LIVE = false;
// the page writes `.knob(…)` on the lines of devices with a live bus; Node and the checks never do
export const setLiveKnobs = on => { LIVE = !!on; };
export const liveKnobsOn = () => LIVE;
// How a device's knob moves a held note: the control the bus modulates (c, or the LFO's depth: sc), the change of
// that control per unit of the knob (da), and for a Sweep `sweep: true` (its bus carries the control's own change,
// computed by the page from the song's bar, divided by da). null: the knob acts from the next note.
// cutoff: the line's base cutoff (an LFO on the filter sways a share of it)
export function liveMap(m, cutoff = 2000) {
  if (!m || m.on === false) return null;
  const a = MOVE_DEVICES[m.device] ? { device: m.device, ...argsOf(m) } : m;
  if (a.device === 'sweep' && FREQ(a.target)) { const [lo, hi] = SWEEP_RANGE[a.target]; return { c: MOVE_CONTROL[a.target], da: hi - lo, sweep: true }; }
  if (a.device === 'lfo' && a.target === 'filter') return phaseOffset(a.phase) ? { c: `lfo_${LFO_ID}`, sc: 'depth', da: LPDEPTH_SCALE * cutoff } : { c: 'lpdepth', da: LPDEPTH_SCALE * cutoff };
  if (a.device === 'lfo' && a.target === 'pitch') return { c: 'vibmod', da: VIB_SCALE * 100 };
  return null;
}
export const hasLive = d => isMove(d) && d.on !== false && !!liveMap(d);
const ctlText = lm => `c: '${lm.c}'${lm.sc ? `, sc: '${lm.sc}'` : ''}`;
// the page's live knob n on a line (K4): bus KNOB_BUS + n, its depth per unit of the bus
export const knobCode = (n, lm) => `.knob(${n}, { ${ctlText(lm)}, da: ${r3(lm.da)} })`;
// the live knobs of a song, numbered from 1 in track order and rack order whether or not the track plays (a track that
// comes in later never moves another's number): [{ track, device, n }]
export function liveKnobs(tracks) {
  const out = [];
  (tracks || []).forEach((tr, ti) => (Array.isArray(tr && tr.rack) ? tr.rack : []).forEach((d, di) => {
    if (MOVE_TYPES.includes(tr && tr.type) && hasLive(d)) out.push({ track: ti, device: di, n: out.length + 1, key: moveKey(d) });
  }));
  return out;
}

// A device's recorded gesture: `path: { points: [[bar, offset], …], smooth }`, offsets from the set value in the
// knob's unit (Hz for a Sweep's `to`, the depth for an LFO)
export const hasGesture = d => !!(d && d.device !== 'path' && isMove(d) && d.path && Array.isArray(d.path.points) && d.path.points.length && liveMap(d));
export const gesturePoints = d => (d && d.path && Array.isArray(d.path.points) ? d.path.points : [])
  .filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map(([b, v]) => [q16(Math.max(0, b)), v]).sort((x, y) => x[0] - y[0]);
// a Sweep's value at song bar t, with the sweep starting again at each clip start (starts) and `to` moved by `dto`
function sweepSongAt(a, t, starts, dto = 0) {
  const s = (starts || [0]).filter(x => x <= t + 1e-9), x = t - (s.length ? Math.max(...s) : 0);
  const b = { ...a, to: a.to + dto }, xx = a.repeat === 'loop' ? x % a.bars : Math.min(x, a.bars);
  return sweepAt(b, xx);
}
export const sweepOffsetAt = (a, t, starts, dto) => sweepSongAt(a, t, starts, dto) - sweepSongAt(a, t, starts, 0);
// The points the gesture's bus plays (in the bus's unit: the control's change for a Sweep, the knob's for an LFO).
// A Sweep's gesture moves `to`, so its change of the control depends on where the sweep is: sampled at each quarter
// bar from the first point to the song's end, thinned and capped like a Path. total: the song's bars
export function gestureBusPoints(a, { starts = [0], total = 0 } = {}) {
  const pts = gesturePoints(a), smooth = a.path && a.path.smooth === 'step' ? 'step' : 'linear';
  if (!pts.length) return [];
  if (a.device !== 'sweep') return pts;
  const end = Math.max(total, pts[pts.length - 1][0] + 1), raw = [];
  for (let t = pts[0][0]; t <= end + 1e-9; t += 0.25) raw.push([t, sweepOffsetAt(a, t, starts, pathAt(pts, t, smooth))]);
  const [lo, hi] = pathSpan(raw);
  let tol = 0.01 * (hi - lo || 1), out = thinPath(raw, tol);
  while (out.length > PATH_MAX_POINTS) { tol *= 2; out = thinPath(raw, tol); }
  return out.map(([b, v]) => [b, Math.round(v)]);
}
// The gesture's line on bus `bus` (pathLine over its points) and the moved line's call: the bus's 0 to 1 is the span
// of the offsets, its dc puts the lowest offset back (bmod adds dc before its depth: (0.3 v + dc) × da / 0.3)
export function gestureLine(a, { bus, total, barSec, label = '', starts }) {
  const pts = gestureBusPoints(a, { starts, total });
  return pts.length ? pathLine({ points: pts, smooth: a.device === 'sweep' ? 'linear' : (a.path.smooth === 'step' ? 'step' : 'linear') }, { bus, total, barSec, label }) : null;
}
export function gestureCode(a, bus, lm, pts) {
  const list = pts || gesturePoints(a);
  if (!list.length) return '';
  const [lo, hi] = pathSpan(list), span = hi - lo;
  // (flat: a constant offset, written as the dc of a bus that carries nothing)
  const unit = lm.sweep ? 1 : lm.da;
  if (!(span > 0)) return `.bmod({ b: ${bus}, ${ctlText(lm)}, da: ${r4(unit)}, dc: ${r4(0.3 * lo)} })`;
  return `.bmod({ b: ${bus}, ${ctlText(lm)}, da: ${r4(span * unit)}, dc: ${r4(0.3 * lo / span)} })`;
}

// A gesture recorded by the hand (K3): samples [bar, offset] at the sixteenth, from the knob's first move to its
// release, merged with the device's earlier gesture (kept before the new one's first bar, replaced from there on),
// thinned at 1 % of the span, at most 256 points (the tolerance doubles until it fits). null when nothing moved
export function recordedPath(old, samples, smooth = 'linear') {
  const pts = (samples || []).filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map(([b, v]) => [q16(Math.max(0, b)), v]);
  if (!pts.length) return old || null;
  const seen = new Map();
  for (const p of pts) seen.set(p[0], p[1]);
  const fresh = [...seen.entries()].sort((x, y) => x[0] - y[0]);
  const from = fresh[0][0], kept = (old && Array.isArray(old.points) ? old.points : []).filter(p => p[0] < from);
  // (a first gesture starts from the set value: offset 0 until the hand moves)
  // (the earlier gesture's value just before the new one, so its curve holds up to there)
  const oldPts = old && Array.isArray(old.points) ? old.points : [], edge = Math.max(0, from - 1 / PATH_GRID);
  const lead = oldPts.length ? (edge < from && !kept.some(p => p[0] === edge) ? [[edge, pathAt(oldPts, edge, old.smooth === 'step' ? 'step' : 'linear')]] : []) : from > 0 ? [[edge, 0]] : [];
  const all = [...kept, ...lead, ...fresh];
  const [lo, hi] = pathSpan(all);
  if (!(hi - lo > 0) && !all.some(p => p[1])) return null;
  let tol = 0.01 * (hi - lo || 1), out = thinPath(all, tol);
  while (out.length > PATH_MAX_POINTS) { tol *= 2; out = thinPath(all, tol); }
  // (at most 16 points a bar: the grid holds one per sixteenth already)
  return { points: out.map(([b, v]) => [b, Math.round(v * 10000) / 10000]), smooth };
}

// The validator's rules for a gesture: a Sweep on a filter or an LFO on the filter or the pitch, a path in D14's
// format whose offsets keep the knob inside its range
export function checkGesture(d, p, err, warn) {
  if (!d || !d.path || typeof d.path !== 'object' || d.device === 'path') return;
  if (!liveMap(d)) { err(`${p}.path`, 'a recorded gesture plays on a sweep on the filter or the high-pass, or an lfo on the filter or the pitch'); return; }
  const k = knobOf(d), span = k.max - k.min;
  checkPath({ target: d.device === 'sweep' ? d.target : 'volume', points: d.path.points }, `${p}.path`, err, warn, [-span, span]);
  if (d.path.smooth !== undefined && !['linear', 'step'].includes(d.path.smooth)) err(`${p}.path.smooth`, 'linear or step');
}

// Radio knob moves into a saved song (knobs-in-note K6, open question 1: yes). The radio keeps each `knob` command as
// a listener's rack step (D16). When a radio song is saved or opened in Compose, the steps of a device with a live
// knob that change only its knob become its gesture: a path of offsets from its set value in steps (`smooth: 'step'`),
// one point per command (and 0 from the song's start), so the song plays as heard and Compose shows the moves on the
// device. Other steps stay as they are (they already play as heard), and so does a device whose gesture would pass the
// song's 8 path buses. Never while the song plays on air (D8): only on the copy saved or opened.
// A device a step brings in (the listener's New sound, the director's growth) is not on the track: its gesture would
// stay inside that step, where Compose shows neither the device nor its gesture (#96, kn7). Such a device moves onto
// the track's rack with its gesture when the song still plays as heard: the step is the first of that device on the
// track, and it comes in on bar 0 or is an LFO (depth 0 plays nothing), whose gesture then holds the depth at 0 until
// the step's bar. A Sweep that comes in later stays in its step (no value of it plays as nothing).
export function knobMovesToPaths(song) {
  if (!song || !Array.isArray(song.build) || !song.build.some(x => x && x.by === 'listener' && x.rack)) return song;
  const out = JSON.parse(JSON.stringify(song)), owner = new Map(), stepOf = new Map(), seen = new Set();
  const keyOf = (track, d) => `${track}|${moveKey(d)}`;
  for (const tr of out.tracks || []) for (const d of tr.rack || []) if (isMove(d)) owner.set(keyOf(tr.id, d), d);
  let buses = (out.tracks || []).reduce((n, tr) => n + (tr.rack || []).filter(d => d && d.on !== false && (d.device === 'path' || hasGesture(d))).length, 0);
  const strip = (d, arg) => { const { track, path, [arg]: _, ...rest } = d; return JSON.stringify(rest); };
  out.build = out.build.filter(step => {
    // (an unrack of a device kind: a later step of that kind on that track is not its first)
    // (and a knob step after it moves the device a later step brings back, not the one taken off)
    const u = step && step.unrack;
    if (u && u.track) {
      seen.add(`${u.track}|${u.device}`);
      for (const key of [...owner.keys()]) if (u.target === undefined ? key === `${u.track}|${u.device}` || key.startsWith(`${u.track}|${u.device}|`) : key === `${u.track}|${u.device}|${u.target}`) owner.delete(key);
    }
    const r = step && step.rack;
    if (!r || !isMove(r)) return true;
    const key = keyOf(r.track, r), own = owner.get(key), k = knobOf(r);
    const fits = own && k && liveMap(r) && step.by === 'listener' && strip(own, k.arg) === strip(r, k.arg);
    if (!fits) {
      if (!own && !seen.has(`${r.track}|${r.device}`)) stepOf.set(r, step);
      seen.add(`${r.track}|${r.device}`); owner.set(key, r); return true;
    }
    if (!own.path) {
      if (buses >= PATH_MAX_SONG) { owner.set(key, r); return true; }
      buses++; own.path = { points: step.at > 0 ? [[0, 0]] : [], smooth: 'step' };
    }
    const pts = own.path.points, at = q16(Math.max(0, step.at)), off = Math.round((r[k.arg] - knobOf(own).value) * 10000) / 10000;
    if (pts.length && pts[pts.length - 1][0] === at) pts[pts.length - 1][1] = off; else pts.push([at, off]);
    return false;
  });
  // the devices steps brought in, with a gesture, onto their track's rack (see above)
  for (const [d, step] of stepOf) {
    const tr = d.path && (out.tracks || []).find(x => x.id === d.track), from = q16(Math.max(0, step.at || 0));
    if (!tr || !(from === 0 || d.device === 'lfo')) continue;
    const { track, ...dev } = d, set = knobOf(dev).value, own = dev.path.points.filter(p => p[0] >= from);
    dev.path = { ...dev.path, points: from > 0 ? [[0, -set], ...(own.length && own[0][0] === from ? [] : [[from, 0]]), ...own] : own.length && own[0][0] === 0 ? own : [[0, 0], ...own] };
    tr.rack = [...(Array.isArray(tr.rack) ? tr.rack : []), dev];
    out.build = out.build.filter(x => x !== step);
  }
  return out;
}
