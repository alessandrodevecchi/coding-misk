// Device graphs (rack-graphs, #95): a small drawn graph for every rack device, built from its values, with a playhead
// that follows the song. D1: a pure model per device (graphModel) and an SVG string (graphSvg), so the graphs are built
// and compared in Node (check:device-graphs). D2: no loop of their own: the app's transport frame calls tickGraphs(bar)
// and every host of the page (a live HTMLCollection of `.dgraph`) moves its playhead; hosts out of view are skipped.
// A host carries its device and context as JSON (data-dg), so a card rebuilt by Compose or the radio needs no call.
import { DEVICES, deviceArgs, foldGain } from '../song/rack.js';
import { pathPoints, pathSpan, pathAt } from '../song/movement.js';
import { fmWave } from '../sounds/fm-lab.js';
import { getLang, tx, t } from '../i18n.js';

const frac = x => x - Math.floor(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const r2 = x => Math.round(x * 100) / 100, n1 = x => x.toFixed(1);
const FREQ = t => t === 'filter' || t === 'hpf';
const hz = v => (v >= 1000 ? `${Math.round(v / 100) / 10} kHz` : `${Math.round(v)} Hz`);
const pc = v => `${Math.round(v * 100)}%`;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// the graphs' few words, in both languages (kept here: they are drawn, not interface strings)
const W = {
  open: ['open', 'aperto'], closed: ['closed', 'chiuso'], bar: ['bar', 'batt.'], bars: ['bars', 'battute'], end: ['end', 'fine'],
  before: ['before', 'prima'], after: ['after', 'dopo'], low: ['low', 'grave'], high: ['high', 'acuto'], left: ['L', 'S'], right: ['R', 'D'],
  released: ['note released', 'nota lasciata'], thin: ['thin', 'sottile'], full: ['full', 'pieno'], loud: ['loud', 'forte'], soft: ['soft', 'piano'],
  up: ['up', 'su'], down: ['down', 'giù'], more: ['more', 'più'], base: ['base', 'base'], input: ['in', 'entrata'], output: ['out', 'uscita'],
  centre: ['centre', 'centro'], slow: ['slow motion: 8 bars', 'movimento lento: 8 battute'], fast: ['fast motion: 1 bar', 'movimento veloce: 1 battuta'],
  graph: ['Graph', 'Grafico'], perBar: ['per bar', 'per battuta'], song: ['song', 'brano'],
};
const w = k => (W[k] ? W[k][getLang() === 'it' ? 1 : 0] : k);
const barsText = n => (n === 1 ? `1 ${w('bar').replace('.', '')}` : `${n} ${w('bars')}`);

// ---------- shapes shared with the sound ----------
const WAVE = { sine: u => 0.5 + 0.5 * Math.sin(2 * Math.PI * u), tri: u => { const f = frac(u); return f < 0.5 ? 2 * f : 2 - 2 * f; }, saw: u => 1 - frac(u), ramp: u => frac(u), square: u => (frac(u) < 0.5 ? 1 : 0) };
// a seeded noise 0…1 (the reverb's tail)
const rnd = i => frac(Math.sin(i * 12.9898 + 4.1) * 43758.5453);
// biquad magnitudes (RBJ) at f for a cutoff fc and a Q
const lpMag = (f, fc, Q) => { const r = f / fc; return 1 / Math.sqrt((1 - r * r) ** 2 + (r / Q) ** 2); };
const hpMag = (f, fc, Q) => { const r = f / fc; return (r * r) / Math.sqrt((1 - r * r) ** 2 + (r / Q) ** 2); };
const dB = m => clamp((20 * Math.log10(Math.max(m, 1e-6)) + 36) / 60, 0, 1);
const logF = u => 20 * 1000 ** u, uOf = f => Math.log(f / 20) / Math.log(1000);
// the formants of the vowel filter (F1, F2, F3 in Hz, a typical voice)
const FORMANTS = { a: [800, 1150, 2900], e: [400, 1600, 2700], i: [350, 1700, 2700], o: [450, 800, 2830], u: [325, 700, 2530] };
// four notes of a bar (step, pitch 0-6) the note devices' diagrams start from
const BASE = [[0, 2], [4, 3], [8, 1], [12, 4]];

// ---------- models ----------
// time model: { kind: 'time', win (bars), lo, hi, f(x), ghost?, ticks, beats, beatDots, shade, mid, points, xl, yl,
//   head(pos) → x in the window }; static model: { kind: 'static', draw(z, pos) → SVG, anim }; steps model:
//   { kind: 'steps', rows: [[label, notes]] }. ctx: { type, bars (song bars), bpm, starts (clip starts), lang }
// the name of a movement device's target, as its menu shows it
const targetName = (dev, target) => { const arg = (DEVICES[dev] || { args: [] }).args.find(x => x[0] === 'target'); return arg && arg[4] && arg[4][target] ? tx(arg[4][target]) : String(target || ''); };
const since = (pos, starts) => { const s = (starts || []).filter(x => x <= pos + 1e-9); return s.length ? pos - Math.max(...s) : pos; };
const sixteenths = n => Array.from({ length: n + 1 }, (_, i) => i / n);
const BAR_X = [[0, '1'], [0.25, '2'], [0.5, '3'], [0.75, '4'], [1, '']];
const MOVE = {
  sweep: (a, ctx) => {
    const exp = a.curve === 'exp' && FREQ(a.target) && a.from > 0 && a.to > 0, fm = FREQ(a.target) ? hz : v => String(r2(v));
    const bars = Number(a.bars) || 8, win = bars * 2, step = bars >= 8 ? bars / 4 : 1;
    const at = x => { const p = a.repeat === 'loop' ? frac(x / bars) : Math.min(x / bars, 1); return exp ? a.from * (a.to / a.from) ** p : a.from + (a.to - a.from) * p; };
    return { win, lo: Math.min(a.from, a.to), hi: Math.max(a.from, a.to), f: at, tag: targetName('sweep', a.target),
      ticks: Array.from({ length: Math.floor(win / step) + 1 }, (_, i) => i * step), xl: [[0, `${w('bar')} 1`], [bars, `${bars + 1}`], [win, `${win + 1}`]],
      yl: [fm(Math.max(a.from, a.to)), fm(Math.min(a.from, a.to))],
      head: pos => { const x = since(pos, ctx.starts); return a.repeat === 'loop' ? x % win : Math.min(x, win); } };
  },
  lfo: a => {
    const rate = Number(a.rate) || 0.5, win = clamp(rate * 2, 1, 8), shape = a.target === 'pitch' ? 'sine' : a.shape, phase = a.target === 'pitch' ? 0 : Number(a.phase) || 0;
    const Y = { filter: ['open', 'closed'], hpf: ['thin', 'full'], pan: ['right', 'left'], room: ['more', 'base'], delay: ['more', 'base'], volume: ['loud', 'soft'], pitch: ['up', 'down'] }[a.target] || ['up', 'down'];
    return { win, lo: 0, hi: 1, mid: true, f: x => 0.5 + ((WAVE[shape] || WAVE.sine)(x / rate - phase) - 0.5) * a.depth,
      ticks: win <= 1 ? sixteenths(4) : Array.from({ length: win + 1 }, (_, i) => i), xl: [[0, '0'], [win, barsText(win)]], yl: Y.map(w),
      head: pos => pos % win };
  },
  pump: (a, ctx) => {
    const bar = 240 / (ctx.bpm || 120), rate = Number(a.rate) || 0.25, rs = Math.min(1, a.recover / (rate * bar)), ph = Number(a.phase) || 0;
    return { win: 1, lo: 0, hi: 1, ticks: sixteenths(16), beats: Array.from({ length: Math.round(1 / rate) }, (_, i) => i * rate),
      f: x => { const p = frac(x / rate - ph); return p < rs ? 1 - a.depth * (1 - p / rs) ** 2 : 1; },
      xl: BAR_X, yl: ['100%', '0'], head: pos => frac(pos) };
  },
  gate: a => {
    const pat = String(a.pattern || 'x.x.x.x.x.x.x.x.'), ph = Number(a.phase) || 0, r = Number(a.smooth) || 0;
    const open = i => (pat[((Math.floor(i) % 16) + 16) % 16] === 'x' ? 1 : 1 - a.depth);
    const shade = []; for (let i = 0; i < 16; i++) if (pat[i] !== 'x') shade.push([(i + ph) / 16, (i + 1 + ph) / 16]);
    return { win: 1, lo: 0, hi: 1, ticks: sixteenths(16), shade, beats: [0, 0.25, 0.5, 0.75], beatDots: false, steps: { phase: ph },
      f: x => { const c = x * 16 - ph; if (!r) return open(c); let s = 0; for (let k = 0; k <= 10; k++) s += open(c - r / 2 + r * k / 10); return s / 11; },
      xl: BAR_X, yl: [w('open'), w('closed')], head: pos => frac(pos) };
  },
  path: (a, ctx) => {
    const raw = pathPoints({ ...a, amount: 1 }), pts = pathPoints(a), [p0, p1] = pathSpan(raw), [q0, q1] = pathSpan(pts);
    const last = pts.length ? pts[pts.length - 1][0] : 0, win = Math.max(1, ctx.bars || Math.ceil(last) + 4);
    const fm = FREQ(a.target) ? hz : a.target === 'pan' ? (v => (v < 0.45 ? `${w('left')} ${Math.round((0.5 - v) * 200)}` : v > 0.55 ? `${w('right')} ${Math.round((v - 0.5) * 200)}` : w('centre'))) : pc;
    const lo = Math.min(p0, q0), hi = Math.max(p1, q1);
    return { win, lo, hi, tag: a.tag || targetName('path', a.target), f: x => pathAt(pts, x, a.smooth), ghost: Number(a.amount ?? 1) !== 1 ? x => pathAt(raw, x, a.smooth) : null,
      points: pts, ticks: Array.from({ length: Math.floor(win / 4) + 1 }, (_, i) => i * 4),
      xl: [[0, '1'], ...(win >= 32 ? [[Math.round(win / 2), String(Math.round(win / 2) + 1)]] : []), [win, w('end')]], yl: [fm(hi), fm(lo)],
      head: pos => Math.min(pos, win) };
  },
};

// the frame of a static graph: x from 0 to 1, y from 0 (bottom) to 1
const line = (z, fn, n = 160, cls = 'dg-curve') => { let d = ''; for (let i = 0; i <= n; i++) { const u = i / n; d += `${i ? 'L' : 'M'}${n1(z.X(u))} ${n1(z.Y(clamp(fn(u), -0.04, 1.04)))}`; } return `<path class="${cls}" d="${d}"/>`; };
const area = (z, fn, n = 160) => { let d = ''; for (let i = 0; i <= n; i++) { const u = i / n; d += `${i ? 'L' : 'M'}${n1(z.X(u))} ${n1(z.Y(clamp(fn(u), 0, 1)))}`; } return `<path class="dg-area" d="${d}L${n1(z.X(1))} ${n1(z.Y(0))}L${n1(z.X(0))} ${n1(z.Y(0))}Z"/>`; };
const text = (z, x, y, s, anchor = 'start', cls = '') => (z.mini ? '' : `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}"${cls ? ` class="${cls}"` : ''}>${esc(s)}</text>`);
const vline = (z, u, cls = 'dg-mark') => `<line class="${cls}" x1="${n1(z.X(u))}" x2="${n1(z.X(u))}" y1="${n1(z.Y(1))}" y2="${n1(z.Y(0))}"/>`;
const hline = (z, v, cls = 'dg-mid') => `<line class="${cls}" x1="${n1(z.X(0))}" x2="${n1(z.X(1))}" y1="${n1(z.Y(v))}" y2="${n1(z.Y(v))}"/>`;
const corner = (z, s) => text(z, z.X(1) - 3, z.Y(1) + 9, s, 'end');

// the transfer curves (x in -1…1): superdough's distort (k = expm1(amount)), Strudel's shape, the fold (sharp: a
// triangle fold; soft: a sine fold), each with the identity line for comparison
const distortCurve = amount => { const k = Math.expm1(amount); return x => ((1 + k) * x) / (1 + k * Math.abs(x)); };
const shapeCurve = amount => { const a = Math.min(amount, 0.99), k = (2 * a) / (1 - a); return x => ((1 + k) * x) / (1 + k * Math.abs(x)); };
const foldCurve = (amount, curve) => { const g = foldGain(amount, 'sharp'); return curve === 'soft' ? x => Math.sin((Math.PI / 2) * g * x) : x => { const y = frac((g * x + 1) / 4) * 4; return y < 2 ? y - 1 : 3 - y; }; };
const transfer = (fn, label) => z => `${hline(z, 0.5, 'dg-grid')}${vline(z, 0.5, 'dg-grid')}${line(z, u => u, 2, 'dg-ghost')}${line(z, u => 0.5 + 0.5 * fn(2 * u - 1), 200)}${text(z, z.X(0) + 3, z.Y(1) + 9, `${w('input')} →`)}${corner(z, label)}`;

const STATIC = {
  lpf: a => {
    const fc = a.cutoff, Q = a.reso ? Math.max(0.707, a.reso) : 1;
    return z => `${area(z, u => dB(lpMag(logF(u), fc, Q)))}${hline(z, dB(1), 'dg-mid')}${vline(z, uOf(fc), 'dg-mark')}${line(z, u => dB(lpMag(logF(u), fc, Q)), 200)}${text(z, z.X(0) + 3, z.Y(0) - 3, w('low'))}${text(z, z.X(1) - 3, z.Y(0) - 3, w('high'), 'end')}${corner(z, `${hz(fc)}${a.reso ? ` · Q ${a.reso}` : ''}`)}`;
  },
  hpf: a => {
    const fc = a.cutoff, Q = a.reso ? Math.max(0.707, a.reso) : 1;
    return z => `${area(z, u => dB(hpMag(logF(u), fc, Q)))}${hline(z, dB(1), 'dg-mid')}${vline(z, uOf(fc), 'dg-mark')}${line(z, u => dB(hpMag(logF(u), fc, Q)), 200)}${text(z, z.X(0) + 3, z.Y(0) - 3, w('low'))}${text(z, z.X(1) - 3, z.Y(0) - 3, w('high'), 'end')}${corner(z, `${hz(fc)}${a.reso ? ` · Q ${a.reso}` : ''}`)}`;
  },
  // taps: the note, then the echoes at `time` bars apart, each `feedback` times the one before, the first at `amount`
  delay: a => {
    const n = 7, win = Math.max(0.5, a.time * (n + 0.5));
    return z => {
      let h = '';
      for (let k = 0; k < n; k++) {
        const u = (0.03 + k * a.time) / win, v = k ? a.amount * a.feedback ** (k - 1) : 1;
        if (u > 1) break;
        h += `<line class="${k ? 'dg-tap' : 'dg-tap0'}" x1="${n1(z.X(u))}" x2="${n1(z.X(u))}" y1="${n1(z.Y(0))}" y2="${n1(z.Y(v * 0.92))}"/><circle class="${k ? 'dg-dot1' : 'dg-dot2'}" cx="${n1(z.X(u))}" cy="${n1(z.Y(v * 0.92))}" r="${z.mini ? 1.5 : 2.6}"/>`;
      }
      return h + corner(z, `${+(a.time * 16).toFixed(2)}/16 · ${r2(a.feedback)}`);
    };
  },
  // the tail: a grain that fades, longer with the size, higher with the amount
  reverb: a => {
    const tau = 0.06 + a.size * 0.38, top = 0.15 + 0.8 * a.amount;
    return z => {
      let h = '';
      for (let i = 0; i < 90; i++) { const u = 0.05 + i / 95, v = top * Math.exp(-(u - 0.05) / tau) * (0.45 + 0.55 * rnd(i)); h += `<line class="dg-grain" x1="${n1(z.X(u))}" x2="${n1(z.X(u))}" y1="${n1(z.Y(0))}" y2="${n1(z.Y(v))}"/>`; }
      return `${h}<line class="dg-tap0" x1="${n1(z.X(0.03))}" x2="${n1(z.X(0.03))}" y1="${n1(z.Y(0))}" y2="${n1(z.Y(0.95))}"/>${line(z, u => (u < 0.05 ? 0 : top * Math.exp(-(u - 0.05) / tau)), 120)}${corner(z, `${r2(a.amount)} · ${r2(a.size)}`)}`;
    };
  },
  distort: a => transfer(distortCurve(a.amount), String(r2(a.amount))),
  shape: a => transfer(shapeCurve(a.amount), String(r2(a.amount))),
  fold: (a, ctx) => transfer(foldCurve(Array.isArray(a.steps) && a.steps.length ? Math.max(...a.steps) : a.amount, a.curve), `${r2(Array.isArray(a.steps) && a.steps.length ? Math.max(...a.steps) : a.amount)}`),
  // the stepped wave: a sine at 0.84 of full scale quantized to 2^bits levels, the sine dashed under it; past 3 bits the
  // window narrows around the zero crossing (a magnifier, its factor written) so the steps stay visible
  crush: a => {
    const st = 2 / 2 ** a.bits, span = Math.min(2, 12 / (2 ** a.bits * Math.PI * 0.84)), zoom = Math.round(2 / span);
    const x = u => 0.84 * Math.sin(2 * Math.PI * (span < 2 ? (u - 0.5) * span : u * 2)), top = span < 2 ? Math.max(0.84 * Math.sin(Math.PI * Math.min(span, 0.5)), st) : 0.84;
    const y = v => 0.5 + 0.45 * v / top;
    return z => `${line(z, u => y(x(u)), 160, 'dg-ghost')}${line(z, u => y(Math.round(x(u) / st) * st), 600)}${corner(z, `${a.bits} bit${zoom > 1 ? ` · zoom ×${zoom}` : ''}`)}`;
  },
  coarse: a => {
    const N = 96, s = u => 0.5 + 0.42 * Math.sin(4 * Math.PI * u);
    return z => `${line(z, s, 160, 'dg-ghost')}${line(z, u => s(Math.floor(u * N / a.amount) * a.amount / N), 600)}${corner(z, `÷${a.amount}`)}`;
  },
  // the notches that move through the spectrum at `rate` sweeps a second, deeper with the depth
  phaser: (a, ctx) => {
    const bar = 240 / (ctx.bpm || 120);
    const at = p => { const s = Math.sin(2 * Math.PI * a.rate * p * bar), c1 = 0.36 + 0.14 * a.depth * s, c2 = 0.64 + 0.14 * a.depth * s; return u => 0.85 - (0.25 + 0.6 * a.depth) * (Math.exp(-(((u - c1) / 0.045) ** 2)) + Math.exp(-(((u - c2) / 0.045) ** 2))); };
    return Object.assign(z => `${line(z, at(z.pos || 0), 200)}${text(z, z.X(0) + 3, z.Y(0) - 3, w('low'))}${text(z, z.X(1) - 3, z.Y(0) - 3, w('high'), 'end')}${corner(z, `${r2(a.rate)} Hz`)}`, { anim: true });
  },
  // a point between left and right; with motion it travels (Strudel's sine: 8 bars slow, 1 bar fast)
  pan: a => {
    const period = a.motion === 'slow' ? 8 : a.motion === 'fast' ? 1 : 0;
    const at = p => (period ? 0.5 + 0.5 * Math.sin(2 * Math.PI * p / period) : a.position);
    return Object.assign(z => { const v = at(z.pos || 0), y = z.Y(0.5);
      return `<line class="dg-track" x1="${n1(z.X(0.04))}" x2="${n1(z.X(0.96))}" y1="${n1(y)}" y2="${n1(y)}"/>${vline(z, 0.5, 'dg-mid')}${period ? `<line class="dg-range" x1="${n1(z.X(0.04))}" x2="${n1(z.X(0.96))}" y1="${n1(y)}" y2="${n1(y)}"/>` : ''}<circle class="dg-dot1" cx="${n1(z.X(0.04 + 0.92 * v))}" cy="${n1(y)}" r="${z.mini ? 3 : 6}"/>${text(z, z.X(0) + 2, y + 4, w('left'))}${text(z, z.X(1) - 2, y + 4, w('right'), 'end')}${period ? text(z, z.X(0.5), z.Y(0) - 2, w(period === 8 ? 'slow' : 'fast'), 'middle') : ''}`; }, { anim: !!period });
  },
  // the formant peaks of the vowel on a log axis from 100 Hz to 5 kHz
  vowel: a => {
    const F = FORMANTS[a.vowel] || FORMANTS.a, u = f => Math.log(f / 100) / Math.log(50), g = (x, c, s) => Math.exp(-(((x - c) / s) ** 2));
    const fn = x => 0.08 + 0.8 * g(x, u(F[0]), 0.05) + 0.6 * g(x, u(F[1]), 0.045) + 0.3 * g(x, u(F[2]), 0.04);
    return z => `${area(z, fn)}${line(z, fn, 200)}${F.map(f => vline(z, u(f), 'dg-mark')).join('')}${text(z, z.X(0) + 3, z.Y(0) - 3, '100 Hz')}${text(z, z.X(1) - 3, z.Y(0) - 3, '5 kHz', 'end')}${corner(z, a.vowel.toUpperCase())}`;
  },
  // the FM lab's wave (fm-groove-lab D5) on a sine carrier at the device's index (the top of a rise)
  fm: a => {
    const card = { carrier: 'sine', fm: { wave: a.wave, harmonicity: a.harmonicity, index2: a.index2, harmonicity2: a.harmonicity2, decay: a.decay, sustain: a.sustain } };
    const index = a.rise ? a.rise.to : a.index, vals = fmWave(card, index, { cycles: 2, points: 240, at: 0.15 });
    return z => `${hline(z, 0.5, 'dg-grid')}${line(z, u => 0.5 + 0.42 * Math.sin(4 * Math.PI * u), 120, 'dg-ghost')}${line(z, u => 0.5 + 0.42 * vals[Math.round(u * (vals.length - 1))], 239)}${corner(z, `${r2(index)} · ${a.harmonicity}`)}`;
  },
  // the note times a sine at freq (Ring, fm-like-effects D3): 1 - amount + amount · sin, on a 110 Hz note's 3 cycles
  ring: a => {
    const k = a.freq * 3 / 110, s = u => Math.sin(6 * Math.PI * u), m = u => 1 - a.amount + a.amount * Math.sin(2 * Math.PI * k * u);
    return z => `${hline(z, 0.5, 'dg-grid')}${line(z, u => 0.5 + 0.42 * s(u), 160, 'dg-ghost')}${line(z, u => 0.5 + 0.42 * s(u) * m(u), 700)}${corner(z, `${a.freq} Hz · ${r2(a.amount)}`)}`;
  },
  // the envelope: attack up to 1, decay to the sustain, held, release to 0 after the note is let go
  adsr: a => {
    const hold = Math.max(0.3, (a.attack + a.decay) * 0.5), tot = a.attack + a.decay + hold + a.release;
    const p = [[0, 0], [a.attack, 1], [a.attack + a.decay, a.sustain], [a.attack + a.decay + hold, a.sustain], [tot, 0]];
    return Object.assign(z => {
      const X = t => z.X(t / tot), d = p.map(([t, v], i) => `${i ? 'L' : 'M'}${n1(X(t))} ${n1(z.Y(v * 0.94))}`).join('');
      const lab = ['A', 'D', 'S', 'R'].map((k, i) => text(z, (X(p[i][0]) + X(p[i + 1][0])) / 2, z.h - 3, k, 'middle', 'dg-ink')).join('');
      return `<line class="dg-mark" x1="${n1(X(p[3][0]))}" x2="${n1(X(p[3][0]))}" y1="${n1(z.Y(1))}" y2="${n1(z.Y(0))}"/>${text(z, X(p[3][0]) + 3, z.Y(1) + 9, w('released'))}<path class="dg-area" d="${d}Z"/><path class="dg-curve" d="${d}"/>${z.mini ? '' : p.map(([t, v]) => `<circle class="dg-pt" cx="${n1(X(t))}" cy="${n1(z.Y(v * 0.94))}" r="2.6"/>`).join('')}${lab}`;
    }, { bottom: true });
  },
};

// note devices: the four notes of a bar before and after; [step, pitch, opacity, right channel, length in steps]
const NOTES = {
  echo: a => BASE.flatMap(([s, p]) => [[s, p], ...Array.from({ length: a.count - 1 }, (_, k) => [s + (k + 1) * a.time * 16, p, a.feedback ** (k + 1)])]),
  off: (a, ctx) => { const up = ['bass', 'guitar', 'arp', 'hook', 'pad', 'code'].includes(ctx.type) ? Math.round(a.semitones / 6) : 0; return BASE.flatMap(([s, p]) => [[s, p], [s + a.time * 16, clamp(p + up, 0, 6), 0.75, true]]); },
  ply: a => BASE.flatMap(([s, p]) => Array.from({ length: a.times }, (_, j) => [s + (j * 4) / a.times, p, 1, false, 4 / a.times])),
  // the notes a drop takes away: a fixed order, so the same amount always shows the same notes (eighths)
  degrade: a => { const order = [5, 2, 7, 0, 3, 6, 1, 4], gone = new Set(order.slice(0, Math.round(a.amount * 8))); return Array.from({ length: 8 }, (_, i) => [i * 2, [2, 3, 1, 4][i % 4], gone.has(i) ? 0.15 : 1, false, 2]); },
  rev: () => BASE.map(([s, p]) => [12 - s, p]),
  jux: () => [...BASE.map(([s, p]) => [s, p]), ...BASE.map(([s, p]) => [12 - s, p, 0.6, true])],
  seg: a => Array.from({ length: a.steps }, (_, i) => [i * 16 / a.steps, 3, 0.9, false, 16 / a.steps]),
};
const BEFORE = { degrade: () => Array.from({ length: 8 }, (_, i) => [i * 2, [2, 3, 1, 4][i % 4], 1, false, 2]), seg: () => [[0, 3, 0.9, false, 16]] };

// The model of a device: dev is the rack entry ({ device, …values }); ctx: { type, bars, bpm, starts } → a model, or
// null for an unknown device
export function graphModel(dev, ctx = {}) {
  const name = dev && dev.device, spec = DEVICES[name];
  if (!spec) return null;
  // (a recorded gesture's curve, knobs-in-note K3, is a path with a tag of its own)
  const a = dev.tag ? { ...deviceArgs(dev), tag: dev.tag } : deviceArgs(dev);
  if (MOVE[name]) return { kind: 'time', ...MOVE[name](a, ctx) };
  if (name === 'tremolo') return { kind: 'time', win: 1, lo: 0, hi: 1, ticks: sixteenths(16), f: x => 1 - a.depth * WAVE.sine(x * a.rate - 0.25), xl: [[0, '1'], [1, `${a.rate} ${w('perBar')}`]], yl: [w('loud'), w('soft')], head: pos => frac(pos) };
  if (NOTES[name]) return { kind: 'steps', rows: [[w('before'), (BEFORE[name] || (() => BASE))(a)], [w('after'), NOTES[name](a, ctx)]] };
  if (STATIC[name]) { const draw = STATIC[name](a, ctx); return { kind: 'static', draw, anim: !!draw.anim }; }
  return null;
}

// sizes: card (Compose; w follows the host), mini (radio, 96 × 30, no text)
export const GRAPH_SIZES = { card: { w: 360, h: 78, l: 44, r: 6, t: 6, b: 16 }, steps: { w: 360, h: 58, l: 44, r: 6, t: 4, b: 4 }, mini: { w: 96, h: 30, l: 1, r: 1, t: 3, b: 3 } };

// The SVG of a model at a size and width; label: the graph's accessible name
export function graphSvg(m, size = 'card', { width = null, label = '', pos = 0 } = {}) {
  if (!m) return '';
  const base = GRAPH_SIZES[m.kind === 'steps' && size === 'card' ? 'steps' : size] || GRAPH_SIZES.card;
  const z = { ...base, w: width && size !== 'mini' ? Math.max(200, Math.round(width)) : base.w, mini: size === 'mini', pos };
  if (m.kind === 'time' && size !== 'mini' && m.yl && m.yl.some(s => String(s).length > 6)) z.l = 52;
  if (m.kind === 'static' && size !== 'mini') { z.l = 4; z.r = 4; z.b = m.draw.bottom ? 14 : 4; }
  const pw = z.w - z.l - z.r, ph = z.h - z.t - z.b, bot = z.h - z.b;
  let h = `<rect class="dg-bg" x="${z.l}" y="${z.t}" width="${pw}" height="${ph}" rx="3"/>`;
  if (m.kind === 'time') {
    const X = x => z.l + (x / m.win) * pw, norm = v => (m.hi > m.lo ? (v - m.lo) / (m.hi - m.lo) : 0.5), Y = v => z.t + (1 - norm(v)) * ph;
    const n = z.mini ? 96 : Math.min(720, pw * 2);
    for (const [s, e] of m.shade || []) { const x0 = X(clamp(s, 0, 1) * m.win), x1 = X(clamp(e, 0, 1) * m.win); h += `<rect class="dg-shade" x="${n1(x0)}" y="${z.t}" width="${n1(Math.max(0, x1 - x0))}" height="${ph}"/>`; if (e > 1) h += `<rect class="dg-shade" x="${n1(X(0))}" y="${z.t}" width="${n1(X((e - 1) * m.win) - X(0))}" height="${ph}"/>`; }
    if (!z.mini) for (const x of m.ticks || []) h += `<line class="dg-grid" x1="${n1(X(x))}" x2="${n1(X(x))}" y1="${z.t}" y2="${bot}"/>`;
    for (const x of m.beats || []) { h += `<line class="dg-beat" x1="${n1(X(x))}" x2="${n1(X(x))}" y1="${z.t}" y2="${bot}"/>`; if (m.beatDots !== false) h += `<circle class="dg-kick" cx="${n1(X(x) + (z.mini ? 1.5 : 0))}" cy="${n1(z.mini ? bot - 1.5 : bot - 4)}" r="${z.mini ? 1.3 : 2.4}"/>`; }
    if (m.mid) h += `<line class="dg-mid" x1="${z.l}" x2="${z.w - z.r}" y1="${n1(Y(0.5 * (m.lo + m.hi)))}" y2="${n1(Y(0.5 * (m.lo + m.hi)))}"/>`;
    const path = fn => { let d = ''; for (let i = 0; i <= n; i++) { const x = (i / n) * m.win; d += `${i ? 'L' : 'M'}${n1(X(x))} ${n1(Y(fn(x)))}`; } return d; };
    if (m.ghost) h += `<path class="dg-ghost" d="${path(m.ghost)}"/>`;
    const d = path(m.f);
    h += `<path class="dg-area" d="${d}L${n1(X(m.win))} ${bot}L${n1(X(0))} ${bot}Z"/><path class="dg-curve" d="${d}"/>`;
    if (m.points && !z.mini) for (const [b, v] of m.points) if (b <= m.win) h += `<circle class="dg-pt" cx="${n1(X(b))}" cy="${n1(Y(v))}" r="2.4"/>`;
    if (!z.mini) {
      if (m.tag) h += `<text class="dg-tag" x="${z.w - z.r - 4}" y="${z.t + 10}" text-anchor="end">${esc(m.tag)}</text>`;
      if (m.yl) h += `<text x="${z.l - 4}" y="${z.t + 8}" text-anchor="end">${esc(m.yl[0])}</text><text x="${z.l - 4}" y="${bot}" text-anchor="end">${esc(m.yl[1])}</text>`;
      for (const [x, s] of m.xl || []) h += `<text class="dg-ax" x="${n1(X(x))}" y="${z.h - 3}" text-anchor="${x === 0 ? 'start' : x >= m.win ? 'end' : 'middle'}">${esc(s)}</text>`;
    }
    h += `<line class="dg-head" x1="${z.l}" x2="${z.l}" y1="${z.t}" y2="${bot}" visibility="hidden"/><circle class="dg-hdot" cx="${z.l}" cy="${bot}" r="${z.mini ? 2.2 : 3.6}" visibility="hidden"/>`;
  } else if (m.kind === 'static') {
    z.X = u => z.l + u * pw; z.Y = v => z.t + (1 - v) * ph;
    h += `<g class="dg-body">${m.draw(z)}</g>`;
  } else {
    // two rows of 16 steps, beats marked, notes as bars at their pitch
    const rows = m.rows, rh = (ph - 4) / rows.length, cw = pw / 16;
    rows.forEach(([lab, notes], r) => {
      const y0 = z.t + 2 + r * rh;
      for (let i = 1; i < 16; i++) h += `<line class="${i % 4 ? 'dg-grid' : 'dg-gridb'}" x1="${n1(z.l + i * cw)}" x2="${n1(z.l + i * cw)}" y1="${n1(y0 + 1)}" y2="${n1(y0 + rh - 1)}"/>`;
      if (!z.mini) h += `<text x="${z.l - 4}" y="${n1(y0 + rh / 2 + 3)}" text-anchor="end">${esc(lab)}</text>`;
      for (const [s, p, o = 1, right = false, len = 1.6] of notes) {
        if (s >= 16) continue;
        h += `<rect class="${right ? 'dg-n2' : 'dg-n1'}" x="${n1(z.l + s * cw + 1)}" y="${n1(y0 + rh - 4 - (p + 0.5) * ((rh - 6) / 7))}" width="${n1(Math.max(2, Math.min(16 - s, len) * cw - 2))}" height="${n1(Math.max(2.5, (rh - 6) / 7 - 1))}" rx="1" opacity="${r2(o)}"/>`;
      }
    });
  }
  return `<svg class="dg dg-${size}" viewBox="0 0 ${z.w} ${z.h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(label)}">${h}</svg>`;
}

// the graph of a rack entry as a host element's HTML (the radio's mini graphs, Compose's cards)
export const graphData = (dev, ctx = {}) => JSON.stringify({ dev, ctx });
// (a recorded gesture's curve is drawn as a path with its own tag and label, knobs-in-note K3)
const labelOf = dev => { const spec = DEVICES[dev.device]; return `${w('graph')}: ${dev.label || (spec ? tx(spec.label) : dev.device)}`; };
export function graphHtml(dev, ctx = {}, size = 'mini', extra = '') {
  const m = graphModel(dev, ctx);
  if (!m) return '';
  return `<div class="dgraph dgraph-${size}${m.kind === 'time' && dev.device === 'gate' && size !== 'mini' ? ' dgraph-gate' : ''}" data-dg="${esc(graphData(dev, ctx))}" data-dg-size="${size}"${extra}>${graphSvg(m, size, { label: labelOf(dev) })}</div>`;
}

// ---------- hosts in the page ----------
const hosts = typeof document !== 'undefined' ? document.getElementsByClassName('dgraph') : [];
let io = null, ro = null;
const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// (re)draw a host when its data, its width or the language changed
function paint(host) {
  const data = host.dataset.dg || '', size = host.dataset.dgSize || 'card', width = size === 'mini' ? null : host.clientWidth || null;
  const key = `${data}|${width ? Math.round(width / 4) : ''}|${getLang()}`;
  if (host._dgKey === key) return false;
  let parsed; try { parsed = JSON.parse(data); } catch (e) { return false; }
  const m = graphModel(parsed.dev, parsed.ctx || {});
  host._dgKey = key; host._dg = m; host._dgW = width; host._dgX = null; host._dgOff = Number((parsed.ctx || {}).offset) || 0;
  host.innerHTML = graphSvg(m, size, { width, label: labelOf(parsed.dev || {}) });
  host._dgHead = host.querySelector('.dg-head'); host._dgDot = host.querySelector('.dg-hdot'); host._dgBody = host.querySelector('.dg-body');
  return true;
}
// Compose: a card's graph for a rack entry, drawn now (the host is in the page, so its width is known)
export function renderDeviceGraph(host, dev, ctx = {}) {
  if (!host) return;
  const data = graphData(dev, ctx);
  if (host.dataset.dg !== data) host.dataset.dg = data;
  paint(host);
}
// the radio: one value of a mini graph's device changed (its knob), drawn on the next frame
export function setGraphArg(host, name, value) {
  if (!host || !host.dataset.dg) return;
  try { const o = JSON.parse(host.dataset.dg); o.dev = { ...o.dev, [name]: value }; host.dataset.dg = JSON.stringify(o); paint(host); } catch (e) {}
}
// a Gate's pattern with step j opened or closed, or null when it would leave no open or no closed step (D13)
export function gateToggled(pattern, j) {
  const cur = String(pattern || '').split('');
  if (cur.length !== 16 || !(j >= 0 && j < 16)) return null;
  cur[j] = cur[j] === 'x' ? '.' : 'x';
  return cur.includes('x') && cur.includes('.') ? cur.join('') : null;
}
// the pattern step drawn at a share u (0…1) of a Gate graph's width: the steps move right with the phase
export const gateStepOf = (m, u) => (m && m.steps && u >= 0 && u < 1 ? ((Math.floor(u * 16 - m.steps.phase) % 16) + 16) % 16 : -1);
// the step of a Gate's graph under a pointer's x (clientX), or -1
export function gateStepAt(host, clientX) {
  const svg = host && host.querySelector('svg'), m = host && host._dg;
  if (!svg || !m || !m.steps) return -1;
  const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, z = GRAPH_SIZES.card, l = m.yl && m.yl.some(s => String(s).length > 6) ? 52 : z.l;
  const x = ((clientX - r.left) / r.width) * vb.width, u = (x - l) / (vb.width - l - z.r);
  return gateStepOf(m, u);
}

// One frame (D2), from the app's transport loop: bar is the song's position in bars while it plays, null when stopped.
// With reduced motion the playhead jumps once a beat and the moving pictures stay still.
let lastAnim = 0;
export function tickGraphs(bar) {
  if (!hosts.length) return;
  const red = reduce(), pos = bar === null || bar === undefined || !Number.isFinite(bar) ? null : red ? Math.floor(bar * 4) / 4 : bar;
  const now = typeof performance !== 'undefined' ? performance.now() : 0, animNow = !red && pos !== null && now - lastAnim > 33;
  if (animNow) lastAnim = now;
  if (!io && typeof IntersectionObserver === 'function') io = new IntersectionObserver(es => { for (const e of es) e.target._dgVis = e.isIntersecting; });
  // (a new width, in view or not, draws the graph again at that width: its text keeps its size)
  if (!ro && typeof ResizeObserver === 'function') ro = new ResizeObserver(es => { for (const e of es) if (e.target.isConnected && Math.abs((e.target._dgW || 0) - e.target.clientWidth) > 4) paint(e.target); });
  for (let i = 0; i < hosts.length; i++) {
    const h = hosts[i];
    if (!h._dgSeen) { h._dgSeen = true; h._dgVis = true; if (io) io.observe(h); if (ro && h.dataset.dgSize !== 'mini') ro.observe(h); }
    // (out of view: skipped while playing; stopping still hides its playhead)
    if (!h._dgVis && (pos !== null || h._dgX === null)) continue;
    if (h._dgKey === undefined || (h.dataset.dgSize !== 'mini' && h.clientWidth && Math.abs((h._dgW || 0) - h.clientWidth) > 4)) paint(h);
    const m = h._dg;
    if (!m) continue;
    if (m.kind === 'static' && m.anim && h._dgBody && (animNow || (pos === null && h._dgPos !== null))) {
      const size = h.dataset.dgSize || 'card', base = GRAPH_SIZES[size], z = { ...base, w: h._dgW && size !== 'mini' ? Math.max(200, Math.round(h._dgW)) : base.w, mini: size === 'mini', pos: pos || 0 };
      z.l = size === 'mini' ? base.l : 4; z.r = size === 'mini' ? base.r : 4; z.b = size === 'mini' ? base.b : 4;
      z.X = u => z.l + u * (z.w - z.l - z.r); z.Y = v => z.t + (1 - v) * (z.h - z.t - z.b);
      h._dgBody.innerHTML = m.draw(z); h._dgPos = pos;
    }
    if (m.kind !== 'time' || !h._dgHead) continue;
    if (pos === null) { if (h._dgX !== null) { h._dgHead.setAttribute('visibility', 'hidden'); h._dgDot.setAttribute('visibility', 'hidden'); h._dgX = null; } continue; }
    const x = m.head(Math.max(0, pos - (h._dgOff || 0)));
    if (x === h._dgX) continue;
    if (h._dgX === null) { h._dgHead.setAttribute('visibility', 'visible'); h._dgDot.setAttribute('visibility', 'visible'); }
    h._dgX = x;
    const svg = h.firstElementChild, vb = svg && svg.viewBox.baseVal, size = h.dataset.dgSize || 'card';
    if (!vb) continue;
    const z = GRAPH_SIZES[size] || GRAPH_SIZES.card, l = size !== 'mini' && m.yl && m.yl.some(s => String(s).length > 6) ? 52 : z.l;
    const pw = vb.width - l - z.r, ph = vb.height - z.t - z.b, px = l + (clamp(x, 0, m.win) / m.win) * pw;
    const v = m.f(clamp(x, 0, m.win)), norm = m.hi > m.lo ? (v - m.lo) / (m.hi - m.lo) : 0.5;
    h._dgHead.setAttribute('x1', n1(px)); h._dgHead.setAttribute('x2', n1(px));
    h._dgDot.setAttribute('cx', n1(px)); h._dgDot.setAttribute('cy', n1(z.t + (1 - norm) * ph));
  }
}
// the devices with a graph (every device of the rack: check:device-graphs)
export const graphDevices = () => Object.keys(DEVICES).filter(k => graphModel({ device: k }, { type: 'pad', bars: 32, bpm: 120 }));

// ---------- the movement map (rack-graphs D4) ----------
// drawn icons of the five movement devices (the mockup's), in the text colour
const ICON = { sweep: '<path d="M3 18C9 18 13 15 19 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="3" cy="18" r="1.8" fill="currentColor"/><circle cx="19" cy="4" r="1.8" fill="currentColor"/>',
  lfo: '<path d="M2 11c2.5-8 5.5-8 8 0s5.5 8 8 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  pump: '<path d="M2 5h1v11C5 9 6 5 10 5h1v11c2-7 3-11 7-11h2" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  gate: '<path d="M2 5h4v12h3V5h4v12h3V5h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  path: '<path d="M2 17l6-6 5 3 7-10" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="8" cy="11" r="1.8" fill="currentColor"/><circle cx="13" cy="14" r="1.8" fill="currentColor"/>' };
export const moveIcon = k => `<svg viewBox="0 0 22 22" width="18" height="18" aria-hidden="true">${ICON[k] || ''}</svg>`;
// the "i" of the map's button
export const INFO_ICON = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="4.8" r="1" fill="currentColor"/><path d="M8 7.2v4.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
// small examples drawn with the graphs: an "Eighths" gate, a fade in over 16 bars, a pump
const EX = { gate: { device: 'gate', pattern: 'x.x.x.x.x.x.x.x.', depth: 0.8, smooth: 0 }, path: { device: 'path', target: 'volume', points: [[0, 0], [16, 1]] }, pump: { device: 'pump' } };
export function rackMapHtml() {
  const row = k => `<li><span class="rm-ico">${moveIcon(k)}</span><b>${esc(tx(DEVICES[k].label))}</b> <span>${esc(t(`rackMap${k[0].toUpperCase()}${k.slice(1)}`))}</span></li>`;
  const ex = (k, label) => `<figure class="rm-ex"><figcaption>${esc(label)}</figcaption>${graphHtml(EX[k], { bars: 24 }, 'mini')}</figure>`;
  return `<div class="rack-map" role="dialog" aria-label="${esc(t('rackMapTitle'))}" hidden>
    <div class="rm-head"><b>${esc(t('rackMapTitle'))}</b><button type="button" class="mini" data-rack-map-close aria-label="${esc(t('rackMapClose'))}"><svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M2 2l6 6M8 2L2 8" stroke="currentColor" stroke-width="1.6"/></svg></button></div>
    <p class="rm-intro">${esc(t('rackMapIntro'))}</p><ul class="rm-list">${['sweep', 'lfo', 'pump', 'gate', 'path'].map(row).join('')}</ul>
    <div class="rm-q"><b>${esc(t('rackMapQ1'))}</b><div class="rm-exs">${ex('gate', tx(DEVICES.gate.label))}${ex('path', tx(DEVICES.path.label))}</div><p class="rm-rule">${esc(t('rackMapA1'))}</p></div>
    <div class="rm-q"><b>${esc(t('rackMapQ2'))}</b><div class="rm-exs">${ex('pump', tx(DEVICES.pump.label))}${ex('gate', tx(DEVICES.gate.label))}</div><p class="rm-rule">${esc(t('rackMapA2'))}</p></div>
    <p class="rm-note">${esc(t('rackMapNote'))}</p></div>`;
}
