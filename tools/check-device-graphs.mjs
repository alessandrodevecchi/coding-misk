// Device graphs and the Envelope device (rack-graphs, #95), no browser: every device of the rack (DEVICES, the
// movement devices of MOVE_DEVICES among them) has a graph at both sizes, with no NaN, undefined or null in it; the
// graph changes when any one of the device's values changes; the Gate's step toggle and the step under a share of the
// graph; the radio's Movement row carries a mini graph per knob; the Envelope's code, its track types in the validator,
// two envelopes warned, its precedence over the instrument's envelope (one call each on the line, the device's values),
// a growth that hides or comments the envelope keeping the device's calls, a code track keeping its own text; every
// device with values has a main control for its compact row (rack-compact D2), a movement device its knob.
//   npm run check:device-graphs
import { DEVICES, deviceArgs, deviceFits, mainArg } from '../src/song/rack.js';
import { MOVE_DEVICES } from '../src/song/movement.js';
import { graphModel, graphSvg, graphHtml, gateToggled, gateStepOf, graphDevices, rackMapHtml } from '../src/widgets/device-graphs.js';
import { compileSong, HIDDEN_FNS } from '../src/song/compile.js';
import { validateSong } from '../src/song/validate.js';
import { moveRowHtml } from '../src/radio/track-card.js';

let failed = 0, passed = 0;
const check = (ok, name, extra = '') => { if (ok) passed++; else { failed++; console.log(`FAIL  ${name}${extra ? ` (${extra})` : ''}`); } };
const BAD = /NaN|undefined|null|Infinity|\[object/;
const CTX = { type: 'pad', bars: 48, bpm: 124, starts: [0, 16] };

// ---------- every device has a graph ----------
const all = [...new Set([...Object.keys(DEVICES), ...Object.keys(MOVE_DEVICES)])];
check(graphDevices().length === Object.keys(DEVICES).length, 'graphDevices lists every device of the rack', `${graphDevices().length} of ${Object.keys(DEVICES).length}`);
// values that make each argument matter (a path needs points, FM's second ratio needs a second index)
const BASE = { path: { target: 'volume', points: [[0, 0.2], [8, 1], [16, 0.5]] }, fm: { index2: 1 } };
for (const k of all) {
  const dev = { device: k, ...(BASE[k] || {}) };
  const m = graphModel(dev, CTX);
  check(!!m, `${k}: a graph model`);
  if (!m) continue;
  const card = graphSvg(m, 'card', { width: 360, label: k }), mini = graphSvg(m, 'mini', { label: k });
  check(card.startsWith('<svg') && card.length > 300 && !BAD.test(card), `${k}: the card graph draws, clean`, card.match(BAD) ? card.match(BAD)[0] : String(card.length));
  check(mini.startsWith('<svg') && !BAD.test(mini) && /viewBox="0 0 96 30"/.test(mini), `${k}: the mini graph draws, clean`);
  check(graphSvg(m, 'card', { width: 400 }) !== graphSvg(m, 'card', { width: 360 }), `${k}: the card graph follows its width`);
  // each value changes the graph
  const spec = DEVICES[k] || MOVE_DEVICES[k], a = deviceArgs(dev);
  for (const arg of spec.args) {
    const [name, kind, def] = arg, cur = a[name];
    let alt;
    if (kind === 'num') { const r = spec.argRange && spec.argRange(name, a), lo = r ? r[0] : arg[3], hi = r ? r[1] : arg[4]; alt = cur === hi ? lo : hi; }
    else if (kind === 'choice') alt = arg[3].find(v => v !== cur && !(k === 'gate' && name === 'smooth' && Number(v) === Number(cur)));
    else if (kind === 'steps') alt = Object.keys(arg[3]).find(v => v !== cur);
    else if (kind === 'points') alt = [[0, 0.5], [4, 0.9], [24, 0.1]];
    if (alt === undefined) { check(false, `${k}.${name}: another value to try`); continue; }
    const s0 = graphSvg(graphModel(dev, CTX), 'card', { width: 360 }), s1 = graphSvg(graphModel({ ...dev, [name]: alt }, CTX), 'card', { width: 360 });
    check(s0 !== s1, `${k}.${name}: the graph changes with the value (${JSON.stringify(cur)} → ${JSON.stringify(alt)})`);
  }
}
// the movement graphs are time graphs with a playhead; the others are not, but Tremolo
for (const k of Object.keys(MOVE_DEVICES)) { const m = graphModel({ device: k, ...(BASE[k] || {}) }, CTX); check(m.kind === 'time' && typeof m.head === 'function' && Number.isFinite(m.head(5.3)), `${k}: a time graph with a playhead`); }
// the playhead's place: Pump and Gate a bar, a Sweep from its clip's start (held at the end once), a Path the song
const sw = graphModel({ device: 'sweep', bars: 4 }, CTX), pu = graphModel({ device: 'pump' }, CTX), pa = graphModel({ device: 'path', ...BASE.path }, CTX);
check(Math.abs(pu.head(7.25) - 0.25) < 1e-9, 'Pump: the playhead within the bar');
check(sw.head(17) === 1 && sw.head(30) === 8, 'Sweep once: the playhead from the clip start, held at the window\'s end', `${sw.head(17)} ${sw.head(30)}`);
check(graphModel({ device: 'sweep', bars: 4, repeat: 'loop' }, CTX).head(26) === 2, 'Sweep loop: the playhead goes round');
check(pa.head(30) === 30 && pa.win === 48, 'Path: the playhead over the whole song');
// a Pump's beats follow its rate; the Gate shades its closed steps
check(pu.beats.length === 4 && graphModel({ device: 'pump', rate: 0.125 }, CTX).beats.length === 8, 'Pump: a beat mark per dip');
check(graphModel({ device: 'gate', pattern: 'x.x.x.x.x.x.x.x.' }, CTX).shade.length === 8, 'Gate: one shaded span per closed step');
// the Path draws the written line when Strength is not 1
check(!pa.ghost && !!graphModel({ device: 'path', ...BASE.path, amount: 0.5 }, CTX).ghost, 'Path: the dashed written line only when Strength is not 1');
// the note devices: two rows of 16 steps
check(['echo', 'off', 'ply', 'degrade', 'rev', 'jux', 'seg'].every(k => graphModel({ device: k }, CTX).kind === 'steps'), 'note devices: step diagrams');

// ---------- the Gate's steps ----------
check(gateToggled('x.x.x.x.x.x.x.x.', 0) === '..x.x.x.x.x.x.x.', 'Gate: a toggle closes an open step');
check(gateToggled('x.x.x.x.x.x.x.x.', 1) === 'xxx.x.x.x.x.x.x.', 'Gate: a toggle opens a closed step');
check(gateToggled('x...............', 0) === null && gateToggled('.xxxxxxxxxxxxxxx', 0) === null, 'Gate: a toggle never leaves no open or no closed step');
const gm = graphModel({ device: 'gate' }, CTX), gp = graphModel({ device: 'gate', phase: 0.5 }, CTX);
check(gateStepOf(gm, 0.01) === 0 && gateStepOf(gm, 0.99) === 15 && gateStepOf(gm, 1.2) === -1, 'Gate: the step under a share of the graph');
check(gateStepOf(gp, 0.01) === 15 && gateStepOf(gp, 0.04) === 0, 'Gate: the steps move right with the phase');

// ---------- HTML for the page ----------
const h = graphHtml({ device: 'pump' }, CTX, 'mini');
check(/class="dgraph dgraph-mini"/.test(h) && /data-dg="\{&quot;dev&quot;/.test(h), 'graphHtml: a host with its device as data');
check(/class="dgraph dgraph-card dgraph-gate"/.test(graphHtml({ device: 'gate' }, CTX, 'card')), 'graphHtml: the Gate\'s card graph is clickable');
const map = rackMapHtml();
check((map.match(/class="dgraph /g) || []).length === 4 && /rack-map/.test(map) && !BAD.test(map), 'the movement map: four small graphs, clean');
const trk = { id: 'pad', type: 'pad', rack: [{ device: 'pump', depth: 0.6 }, { device: 'path', target: 'volume', points: [[0, 0], [8, 1]] }], clips: [{ start: 0, bars: 8 }] };
const o = { t: x => x, tx: x => (x && x.en) || x, esc: x => String(x), mark: '' };
const row = moveRowHtml(trk, { ...o, graph: { offset: 32, bars: 64, bpm: 124 } });
check((row.match(/class="dgraph dgraph-mini"/g) || []).length === 2 && /&quot;offset&quot;:32/.test(row), 'radio Movement row: a mini graph beside each knob, with the song\'s start');
check(!/dgraph/.test(moveRowHtml(trk, o)), 'radio Movement row: no graph without the option');

// ---------- the Envelope ----------
check(!!DEVICES.adsr && DEVICES.adsr.kind === 'sound', 'Envelope: a sound device of the rack');
check(DEVICES.adsr.code(deviceArgs({ device: 'adsr' })) === '.attack(0.01).decay(0.2).sustain(0.6).release(0.3)', 'Envelope: the default code');
check(DEVICES.adsr.code(deviceArgs({ device: 'adsr', attack: 1.5, release: 2 })) === '.attack(1.5).decay(0.2).sustain(0.6).release(2)', 'Envelope: its values in the code');
check(['bass', 'guitar', 'arp', 'hook', 'pad', 'code'].every(t => deviceFits('adsr', t)) && !['drums', 'voice', 'spoken', 'texture', 'riser'].some(t => deviceFits('adsr', t)), 'Envelope: on melodic tracks only');
check(deviceFits('delay', 'drums'), 'other devices fit every track');
const song = (tracks) => ({ format: 'coding-misk/song', version: 2, id: 'env', title: 'Env', sections: [{ name: 'A', bars: 8, bpm: 120, chords: 'notturna' }], tracks });
const drums = { id: 'drums', type: 'drums', settings: { kit: 'RolandTR909' }, patterns: { P: { rows: { bd: 'x...x...x...x...' } } }, clips: [{ section: 'A', pattern: 'P' }] };
const bass = (rack, extra = {}) => ({ id: 'bass', type: 'bass', settings: {}, patterns: { P: { preset: 'rolling' } }, clips: [{ section: 'A', pattern: 'P' }], rack, ...extra });
const pad = (rack, extra = {}) => ({ id: 'pad', type: 'pad', settings: {}, patterns: { P: { preset: 'pad' } }, clips: [{ section: 'A', pattern: 'P' }], rack, ...extra });
const errs = s => { const r = validateSong(s); return { errors: r.errors || [], warnings: r.warnings || [] }; };
let v = errs(song([{ ...drums, rack: [{ device: 'adsr' }] }]));
check(v.errors.some(e => /tracks\[0\]\.rack\[0\]/.test(e.path || e) && /melodic|bass, guitar/.test(e.msg || e.message || JSON.stringify(e))), 'validator: an Envelope on drums is an error at its path', JSON.stringify(v.errors).slice(0, 200));
v = errs(song([drums, bass([{ device: 'adsr', attack: 0.5 }])]));
check(!v.errors.length, 'validator: an Envelope on a bass is fine', JSON.stringify(v.errors).slice(0, 200));
v = errs(song([drums, bass([{ device: 'adsr', attack: 3 }])]));
check(v.errors.some(e => /attack/.test(JSON.stringify(e))), 'validator: an attack out of range is an error');
v = errs(song([drums, bass([{ device: 'adsr' }, { device: 'adsr', decay: 1 }])]));
check(v.warnings.some(w => /envelopes/.test(JSON.stringify(w))), 'validator: two Envelopes warn');
// precedence: the instrument's own envelope calls leave the lines that carry the device
const block = (code, id) => { const a = code.indexOf(`========== ${id}`); const b = code.indexOf('\n// ==========', a + 5); return code.slice(a, b < 0 ? code.length : b); };
const count = (txt, fn) => (txt.match(new RegExp(`\\.${fn}\\(`, 'g')) || []).length;
const plain = compileSong(song([drums, bass([]), pad([])]));
check(count(block(plain, 'bass'), 'decay') >= 1 && count(block(plain, 'pad'), 'attack') + count(block(plain, 'pad'), 'release') >= 1, 'the instrument writes its own envelope without the device');
const withEnv = compileSong(song([drums, bass([{ device: 'adsr', decay: 0.5, sustain: 0.8 }]), pad([{ device: 'adsr', attack: 1.5 }])]));
for (const id of ['bass', 'pad']) {
  const b = block(withEnv, id), lines = b.split('\n').filter(l => /\.attack\(/.test(l));
  check(lines.length >= 1, `${id}: the device's envelope on its line`);
  const layer = b.split(/\n(?=[_S]?\$:)/).filter(x => /\.attack\(/.test(x));
  check(layer.every(x => HIDDEN_FNS.env.every(fn => count(x, fn) === 1)), `${id}: one attack, decay, sustain and release on each layer with the device`, layer.map(x => HIDDEN_FNS.env.map(fn => count(x, fn)).join('')).join(' '));
}
check(/\.attack\(0\.01\)\.decay\(0\.5\)\.sustain\(0\.8\)\.release\(0\.3\)/.test(block(withEnv, 'bass')), 'bass: the device\'s values win');
check(/\.attack\(1\.5\)/.test(block(withEnv, 'pad')), 'pad: the device\'s attack');
// a growth that hides or comments the envelope keeps the device's calls
const hidden = compileSong(song([drums, bass([{ device: 'adsr', decay: 0.5 }], { hidden: ['env'] })]));
check(HIDDEN_FNS.env.every(fn => count(block(hidden, 'bass'), fn) >= 1) && /\.decay\(0\.5\)/.test(block(hidden, 'bass')), 'hidden env: the device\'s calls stay');
const hiddenNo = compileSong(song([drums, bass([], { hidden: ['env'] })]));
check(count(block(hiddenNo, 'bass'), 'decay') === 0, 'hidden env without the device: the instrument\'s envelope is hidden as before');
const commented = compileSong(song([drums, bass([{ device: 'adsr', decay: 0.5 }], { commented: ['env'] })]));
check(block(commented, 'bass').split('\n').some(l => /\.decay\(0\.5\)/.test(l.split('//')[0])), 'commented env: the device\'s calls stay in the chain');
// a code track keeps its own text, the device's calls come later
const code = compileSong(song([drums, { id: 'code', type: 'code', settings: {}, patterns: { P: { code: 'note("c3 e3").s("sawtooth").decay(.1).gain(.4)' } }, clips: [{ section: 'A', pattern: 'P' }], rack: [{ device: 'adsr', decay: 0.7 }] }]));
const cb = block(code, 'code');
check(/\.decay\(\.1\)/.test(cb) && cb.indexOf('.decay(.1)') < cb.indexOf('.decay(0.7)'), 'code track: its own decay stays, the device\'s comes later');
// songs without the device: the same code as before the change is check:code's job (tests/snapshots)

// ---------- the compact row's main control (rack-compact D2) ----------
for (const [k, spec] of Object.entries(DEVICES)) {
  const m = mainArg(k), arg = spec.args.find(x => x[0] === m);
  if (!spec.args.length) check(m === null, `${k}: no values, no main control`, String(m));
  else check(!!arg && ['num', 'choice'].includes(arg[1]), `${k}: a main control that is a number or a choice`, String(m));
  if (spec.kind === 'move') check(m === spec.knob, `${k}: the main control is the movement knob`, String(m));
}

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
