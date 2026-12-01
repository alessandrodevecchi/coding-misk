// Live buses of the knobs (knobs-in-note K1, K4): the hand's distance from a movement device's set value, carried by a
// ConstantSourceNode into a Strudel bus that the moved line reads with .bmod, so a note already sounding moves.
// - Knob n plays on bus KNOB_BUS + n (9 and up, after the 8 Path buses), or KNOB_BUS + n + GEN_STEP when its other
//   generation is current: when the hand lets go the song is evaluated again with the value written into it, and the
//   new notes read a fresh bus at 0 while the notes already sounding keep reading the old bus with the hand's offset
//   (no jump, the old value plus the offset being the new value). The page flips the generation right before the
//   evaluation that carries the new value (flushPending).
// - superdough's controller.reset() (Play, Stop, the end of an export) drops every bus: the nodes are connected again
//   to the new buses right after it.
// - The bus carries 0.3 × u for an offset of u: superdough's bmod divides its depth by 0.3 (the gain Strudel's `one`
//   passes), so `.bmod({ da })` moves its control by u × da.
// Exports never drive it: the render page has no driver (the `.knob` method is a stub there) and the page's real-time
// export turns it off (enabled = false) while it records.
import { KNOB_BUS } from '../song/movement.js';

export const GEN_STEP = 50;
// the bus of knob n in generation g
export const knobBus = (n, g = 0) => KNOB_BUS + n + GEN_STEP * g;

export function createLiveBus({ controller = () => globalThis.getSuperdoughAudioController(), audio = () => globalThis.getAudioContext() } = {}) {
  const knobs = new Map();
  let enabled = true, patched = null;
  const ctl = () => { try { const c = controller(); if (c && c !== patched && typeof c.reset === 'function') patch(c); return c; } catch (e) { return null; } };
  function patch(c) {
    patched = c;
    const reset = c.reset.bind(c);
    c.reset = (...a) => { const out = reset(...a); try { reconnect(); } catch (e) {} return out; };
  }
  function knob(n) {
    let k = knobs.get(n);
    if (!k) { k = { n, gen: 0, nodes: [null, null], u: 0, pending: null }; knobs.set(n, k); }
    return k;
  }
  function node(k, g) {
    if (k.nodes[g]) return k.nodes[g];
    const c = ctl(), ac = audio();
    if (!c || !ac) return null;
    const src = new ConstantSourceNode(ac, { offset: 0 });
    src.start();
    src.connect(c.getBus(knobBus(k.n, g)));
    k.nodes[g] = src;
    return src;
  }
  function reconnect() {
    const c = patched;
    if (!c) return;
    for (const k of knobs.values()) k.nodes.forEach((src, g) => {
      if (!src) return;
      try { src.disconnect(); } catch (e) {}
      src.connect(c.getBus(knobBus(k.n, g)));
      // (a reset stops every note: the older generation has nothing left to hold)
      if (g !== k.gen) src.offset.cancelScheduledValues(0), src.offset.value = 0;
    });
  }
  const put = (src, v, ms = 4) => {
    const ac = audio(), t = ac.currentTime;
    src.offset.cancelScheduledValues(t);
    src.offset.setValueAtTime(src.offset.value, t);
    src.offset.linearRampToValueAtTime(v, t + ms / 1000);
  };
  return {
    // the bus `.knob(n)` reads in the code evaluated now
    busOf: n => knobBus(n, knobs.has(n) ? knobs.get(n).gen : 0),
    // the hand's offset u (in the knob's bus unit), heard within a few ms
    set(n, u) {
      const k = knob(n), v = enabled && Number.isFinite(u) ? u : 0;
      // (a hand back on a knob released but not evaluated yet: the notes sounding keep the released offset on its bus,
      // the hand goes on the other one, which the next evaluation reads)
      if (k.pending !== null) { k.pending = null; k.gen ^= 1; }
      k.u = v;
      const src = node(k, k.gen);
      if (src) put(src, 0.3 * v);
    },
    value: n => (knobs.has(n) ? knobs.get(n).u : 0),
    // the hand let go: the next evaluation (from bar `atBar` on, 0 for the next one) reads a fresh bus
    release(n, atBar = 0) { const k = knob(n); if (k.u) k.pending = atBar; },
    // before an evaluation at bar `bar`: the released knobs flip to their other bus, set to 0
    flushPending(bar = Infinity) {
      for (const k of knobs.values()) {
        if (k.pending === null || bar < k.pending - 1) continue;
        k.pending = null; k.gen ^= 1; k.u = 0;
        const src = node(k, k.gen);
        if (src) put(src, 0, 1);
      }
    },
    // back to the set value over `ms` (a knob released with nothing evaluated after it: Stop, a refused recording)
    zero(n, ms = 50) { const k = knobs.get(n); if (!k) return; k.u = 0; k.pending = null; const src = k.nodes[k.gen]; if (src) put(src, 0, ms); },
    zeroAll(ms = 50) { for (const k of knobs.values()) { k.u = 0; k.pending = null; k.nodes.forEach(src => src && put(src, 0, ms)); } },
    get enabled() { return enabled; },
    set enabled(on) { const was = enabled; enabled = !!on; if (was && !enabled) this.zeroAll(10); },
    // (for the checks: the knobs, their generation, offset and nodes)
    get state() { return [...knobs.values()].map(k => ({ n: k.n, gen: k.gen, u: k.u, pending: k.pending, bus: knobBus(k.n, k.gen), offsets: k.nodes.map(s => (s ? s.offset.value : null)) })); },
    reconnect,
  };
}

// The `.knob(n, { c, sc, da })` method (K4). In the page: the bus modulator on knob n's live bus (`da` the change per
// unit of the bus; without it, `dep: 1` on the control just before, for a knob typed by hand), and, when Strudel's
// transpiler gave it a widget id, a slider under its line (the editor's widget hook: registerWidget). Elsewhere (Node,
// the render page, a page without the driver): the pattern unchanged.
export function installKnob(Pattern, { live = null, registerWidget = globalThis.registerWidget, setWidget = globalThis.setWidget, onSlide = null, sliderOf = null } = {}) {
  if (!Pattern || !Pattern.prototype) return;
  const P = Pattern.prototype;
  if (!live) { if (!P.knob || P.knob.miskStub) { const f = function () { return this; }; f.miskStub = true; P.knob = f; } return; }
  const page = typeof document !== 'undefined' && typeof registerWidget === 'function' && typeof setWidget === 'function';
  if (page) registerWidget('knob');
  const els = (globalThis.miskKnobSliders ||= new Map());
  const f = function (...args) {
    const id = typeof args[0] === 'string' ? args.shift() : null;
    const n = Math.max(1, Math.round(Number(args[0]) || 1)), o = args[1] && typeof args[1] === 'object' ? args[1] : {};
    if (id && page) setWidget(id, knobSlider(id, n, els, onSlide, sliderOf));
    const cfg = { b: live.busOf(n), ...(o.c ? { c: o.c } : {}), ...(o.sc ? { sc: o.sc } : {}), ...(Number.isFinite(o.da) ? { da: o.da } : { dep: 1 }) };
    return this.bmod(cfg);
  };
  f.miskKnob = true;
  P.knob = f;
}
// the slider of a `.knob` call: the knob's offset from its set value, -1 to 1 of its range (0 in the middle, as set);
// one element per widget id, kept across evaluations. onSlide(n, u, released); sliderOf(n) → { label, u } for a device
function knobSlider(id, n, els, onSlide, sliderOf) {
  let el = els.get(id);
  if (!el) {
    el = document.createElement('div');
    el.className = 'cm-knob';
    el.innerHTML = '<label><span class="cm-knob-n"></span><input type="range" min="-1" max="1" step="0.01" value="0"></label>';
    const input = el.querySelector('input');
    const send = released => { if (onSlide) onSlide(+el.dataset.n, +input.value, released); };
    input.addEventListener('input', () => send(false));
    input.addEventListener('change', () => send(true));
    els.set(id, el);
  }
  el.dataset.n = String(n);
  const info = sliderOf ? sliderOf(n) : null, input = el.querySelector('input');
  el.querySelector('.cm-knob-n').textContent = info && info.label ? info.label : `knob ${n}`;
  // (the knob's colour in ALU, theme-alu D13: its device's on the open track, else none)
  el.dataset.kc = info && info.c ? String(info.c) : '';
  input.setAttribute('aria-label', info && info.label ? info.label : `knob ${n}`);
  if (info && Number.isFinite(info.u) && document.activeElement !== input) input.value = String(info.u);
  return el;
}
// every slider of knob n shows offset u (the card's knob moved, a recording played back)
export function showKnob(n, u) {
  const els = globalThis.miskKnobSliders;
  if (!els) return;
  for (const el of els.values()) if (el.dataset.n === String(n)) { const i = el.querySelector('input'); if (i && document.activeElement !== i) i.value = String(Math.round(u * 100) / 100); }
}
