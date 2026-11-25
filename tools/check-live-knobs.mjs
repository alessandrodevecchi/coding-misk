// Live knobs, first step (sound-modulation D16, #95), no browser: the main knob of every movement device (Sweep `to`,
// LFO, Pump and Gate depth, Path amount) edits the song's device and the code follows; Path amount 1 compiles byte for
// byte as without it, other amounts scale the path around its centre (a volume path never louder); the validator; the
// radio's `knob` command on Classic radio songs (the next bar, nothing before it, a replay equal, kept by a later
// command, why not, a newer value replacing it); the track card's Movement row (knobs, labels, the drawn mark, at most
// two, off with a reason, none without a movement device); no "[object Object]", "null" or "undefined" in the code
// comments the listener's knob writes.
//   npm run check:live-knobs [-- --songs 12]
import fs from 'node:fs';
import { compileSong } from '../src/song/compile.js';
import { validateSong } from '../src/song/validate.js';
import { MOVE_DEVICES, knobOf, setKnob, moveKey, pathPoints, pathAmount, isMove } from '../src/song/movement.js';
import { validateRecipe, recipeOrder } from '../src/endless/recipe.js';
import { loadStyles } from './styles-dir.mjs';
import { createSession } from '../src/endless/director.js';
import { steerSong, whyNot, applyBar, COMMANDS, instrumentOf } from '../src/endless/steering.js';
import { stateAt, buildSteps, annotate } from '../src/song/build.js';
import { cardKnobs, moveRowHtml, knobText } from '../src/radio/track-card.js';
import { LEFT_OUT } from '../src/ai/commands.js';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
const SONGS = +arg('--songs', 12);
let failed = 0, passed = 0;
const check = (ok, name) => { if (ok) passed++; else { failed++; console.log(`FAIL  ${name}`); } };
const J = x => JSON.stringify(x);
const BAD = /\[object Object\]|\bnull\b|\bundefined\b|NaN/;

// ---------- the knobs of the devices ----------
const song = (rack, extra = []) => ({ format: 'coding-misk/song', version: 2, id: 'knobs', title: 'Knobs', sections: [{ name: 'A', bars: 8, bpm: 120 }],
  tracks: [{ id: 'drums', type: 'drums', settings: { kit: 'RolandTR909' }, patterns: { P: { rows: { bd: 'x...x...x...x...' } } }, clips: [{ section: 'A', pattern: 'P' }] },
    { id: 'pad', type: 'pad', settings: { gain: 0.3, cutoff: 2000, move: 'fisso' }, patterns: { P: { preset: 'pad' } }, clips: [{ section: 'A', pattern: 'P' }], rack }, ...extra] });
const DEV = {
  sweep: [{ device: 'sweep', target: 'filter', from: 400, to: 4000, bars: 8, curve: 'exp', repeat: 'once' }, 'to', 9000, null],
  lfo: [{ device: 'lfo', target: 'filter', rate: 0.5, depth: 0.4, shape: 'sine', phase: 0 }, 'depth', 0.9, 'lpdepth(1.62)'],
  'lfo-volume': [{ device: 'lfo', target: 'volume', rate: 0.25, depth: 0.4, shape: 'sine', phase: 0 }, 'depth', 0.8, 'tremolodepth(0.8)'],
  'lfo-pitch': [{ device: 'lfo', target: 'pitch', rate: 1, depth: 0.4, shape: 'sine', phase: 0 }, 'depth', 1, 'vibmod(0.5)'],
  pump: [{ device: 'pump', depth: 0.6, recover: 0.15, rate: 0.25, phase: 0 }, 'depth', 0.85, '0.85'],
  gate: [{ device: 'gate', pattern: 'x.x.x.x.x.x.x.x.', depth: 0.8, smooth: 0, phase: 0 }, 'depth', 0.4, null],
  path: [{ device: 'path', target: 'filter', points: [[0, 400], [8, 4000]], smooth: 'linear' }, 'amount', 0.5, null],
};
for (const [name, [d, knob, v, inCode]] of Object.entries(DEV)) {
  const k = knobOf(d);
  check(k && k.arg === knob && k.arg === MOVE_DEVICES[d.device].knob, `${name}: the main knob is ${knob} (${J(k)})`);
  const rack = [d], r2 = setKnob(rack, moveKey(d), v);
  check(r2 !== rack && r2[0][knob] === v && J({ ...r2[0], [knob]: undefined }) === J({ ...d, [knob]: undefined }), `${name}: setKnob writes ${knob} = ${v} and nothing else (${J(r2[0])})`);
  check(setKnob(r2, moveKey(d), v) === r2, `${name}: the same value leaves the rack as it is`);
  check(setKnob(rack, 'lfo|room', v) === rack, `${name}: a device the rack does not hold changes nothing`);
  const out = setKnob(rack, moveKey(d), 1e9)[0][knob];
  check(out === k.max, `${name}: a value past the range is clamped to ${k.max} (${out})`);
  const s1 = song(rack), s2 = song(r2), c1 = compileSong(s1), c2 = compileSong(s2);
  check(!validateSong(s2).errors.length, `${name}: the song with the knob turned is valid (${J(validateSong(s2).errors)})`);
  check(c1 !== c2, `${name}: the code follows the knob`);
  if (inCode) check(c2.includes(inCode) && !c1.includes(inCode), `${name}: the code holds ${inCode}`);
  check(!c2.split('\n').filter(l => l.includes('//')).some(l => BAD.test(l.slice(l.indexOf('//')))), `${name}: no [object Object], null or undefined in the code's comments`);
  check(compileSong(JSON.parse(J(s2))) === c2, `${name}: saved and read again, the same code`);
}
// Sweep's knob follows its target's range
check(J(knobOf({ device: 'sweep', target: 'room', from: 0, to: 0.6 })) === J({ arg: 'to', min: 0, max: 1, step: 0.05, value: 0.6 }), 'sweep on room: the knob from 0 to 1');
// a rack with an off device: the knob of a device that plays
check(cardKnobs({ rack: [{ device: 'lfo', target: 'pan', depth: 0.3, on: false }] }).length === 0, 'an off device has no knob');

// ---------- Path amount ----------
{
  const p = { device: 'path', target: 'volume', points: [[0, 0.2], [4, 1], [8, 0.6]], smooth: 'linear' };
  const base = compileSong(song([p]));
  check(compileSong(song([{ ...p, amount: 1 }])) === base, 'path amount 1: the code byte for byte as without it');
  check(J(pathPoints({ ...p, amount: 0.5 })) === J([[0, 0.6], [4, 1], [8, 0.8]]), `path amount 0.5 on the volume: halfway to the loudest point (${J(pathPoints({ ...p, amount: 0.5 }))})`);
  check(pathPoints({ ...p, amount: 2 }).every(([, v]) => v >= 0 && v <= 1), 'path amount 2 on the volume: clamped from 0 to 1, never louder than the loudest point');
  check(new Set(pathPoints({ ...p, amount: 0 }).map(x => x[1])).size === 1, 'path amount 0: flat');
  check(!compileSong(song([{ ...p, amount: 0 }])).includes('.s("one")'), 'path amount 0: no path line, the base alone');
  const f = { device: 'path', target: 'filter', points: [[0, 400], [8, 3600]] }, ff = pathPoints({ ...f, amount: 0.5 });
  check(ff[0][1] > 400 && ff[1][1] < 3600 && Math.abs(Math.sqrt(ff[0][1] * ff[1][1]) - 1200) < 10, `path amount 0.5 on the filter: around the geometric middle (${J(ff)})`);
  check(J(pathAmount([[0, 0.2], [4, 0.6]], 'pan', 2)) === J([[0, 0], [4, 0.7]]), 'path amount 2 on pan: around the middle, clamped');
  check(compileSong(song([{ ...p, amount: 0.5 }])) !== base, 'path amount 0.5: the code follows');
  const errs = a => validateSong(song([{ ...p, amount: a }])).errors.map(e => e.path || e);
  check(!errs(0).length && !errs(2).length && errs(2.5).length && errs('x').length, `path amount: 0 to 2 valid, 2.5 and text refused (${J(errs(2.5))})`);
  // the example songs keep their code
  for (const f of fs.readdirSync('songs/examples').filter(x => /^(07|08|09|10|11)-/.test(x))) {
    const s = JSON.parse(fs.readFileSync(`songs/examples/${f}`, 'utf8'));
    const moves = s.tracks.flatMap(t => (t.rack || []).filter(isMove));
    check(moves.length > 0, `${f}: holds movement devices`);
    for (const d of moves) check(!!knobOf(d), `${f}: ${d.device} has a knob`);
  }
}

// ---------- the Movement row ----------
{
  const tt = (k, o = {}) => `${k}${Object.keys(o).length ? J(o) : ''}`, esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), tx = l => l.it;
  const tr = { id: 'pad1', type: 'pad', rack: [{ device: 'delay', amount: 0.3 }, { device: 'pump', depth: 0.6 }, { device: 'lfo', target: 'filter', depth: 0.4 }] };
  const h = moveRowHtml(tr, { t: tt, tx, esc, mark: '<svg class="ico ico-knob-live"></svg>' });
  check((h.match(/type="range"/g) || []).length === 2 && h.includes('data-card-knob="pad1"') && h.includes('data-dev="pump"') && h.includes('data-dev="lfo|filter"'), 'Movement row: one knob per movement device');
  check(h.includes('Pompa · arg_depth') && h.includes('Oscillazione · arg_depth') && h.includes('ico-knob-live') && h.includes('cardMovement') && !/Live\b/.test(h), 'Movement row: labels by device and knob, the drawn mark, no "Live" text');
  check(!h.includes('disabled'), 'Movement row: knobs on while the radio plays');
  check(h.includes('value="0.6"') && h.includes('>60%<'), 'Movement row: each knob at the set value');
  const off = moveRowHtml(tr, { t: tt, tx, esc, why: 'paused' });
  check((off.match(/ disabled data-why="paused"/g) || []).length === 2 && off.includes('knobWhy:paused'), 'Movement row: paused, every knob off with its reason');
  check(moveRowHtml({ id: 'b', type: 'bass', rack: [{ device: 'delay' }] }, { t: tt, tx, esc }) === '', 'Movement row: none without a movement device');
  const three = { id: 'p', type: 'pad', rack: [{ device: 'pump' }, { device: 'lfo', target: 'pan' }, { device: 'sweep', target: 'filter' }] };
  check(cardKnobs(three).length === 2, 'Movement row: at most two knobs');
  check(moveRowHtml({ id: 'q', type: 'pad', rack: [{ device: 'path', target: 'filter', points: [[0, 400], [4, 800]] }] }, { t: tt, tx, esc }).includes('arg_pathAmount'), 'Movement row: a Path shows its Strength knob');
  check(knobText({ arg: 'to', value: 4000 }, 'filter') === '4000 Hz' && knobText({ arg: 'depth', value: 0.35 }) === '35%', 'knob values: Hz for a filter Sweep, % for the rest');
}

// ---------- the knob command on radio songs ----------
check(COMMANDS.knob && COMMANDS.knob.bar === true && !!LEFT_OUT.knob, 'the knob command acts on the next bar and is left out of the assistant with a reason');
const RECIPES = loadStyles().filter(r => !validateRecipe(r).errors.length).sort((a, b) => recipeOrder(a.id).localeCompare(recipeOrder(b.id)));
const trackAt = (s, id, bar) => stateAt(s, bar).song.tracks.find(t => t.id === id);
let songs = 0;
for (let i = 0; i < SONGS * 4 && songs < SONGS; i++) {
  const style = RECIPES[i % RECIPES.length].id, seed = `knob-${i}`, g = createSession(RECIPES, seed).next({ styles: [style], chaos: 0.3, energy: 0.6, complexity: 0.5, talk: 0.5 }), P = g.plan, ph = P.phrase;
  const at = 2 * ph;
  if (at + 4 * ph >= P.bars) continue;
  const tr = stateAt(g.song, at).song.tracks.find(t => !t.mute && ['pad', 'bass', 'arp', 'hook'].includes(t.type));
  if (!tr) continue;
  songs++;
  const what = `${style} ${seed} ${tr.id} (${tr.type})`;
  // the track gets a Pump and an LFO from the card's sound (a sound command), then the knob turns the LFO on a later bar
  const lfo = { device: 'lfo', target: 'filter', rate: 0.5, depth: 0.4, shape: 'sine', phase: 0 }, pump = { device: 'pump', depth: 0.6, recover: 0.15, rate: 0.25, phase: 0 };
  const rack = [...(tr.rack || []).filter(d => !isMove(d)), lfo, pump];
  const snd = { kind: 'sound', track: tr.id, n: 1, set: {}, rack, at };
  const s1 = steerSong({ song: g.song, plan: P, opts: g.opts, commands: [snd], seed, n: 0 });
  const now = at + 3.4, kat = applyBar('knob', now, P);
  check(kat === at + 4, `${what}: the knob acts on the next bar (${kat})`);
  const knob = { kind: 'knob', track: tr.id, dev: 'lfo|filter', value: 0.85, at: kat };
  check(whyNot(knob, s1.song, P, now) === null, `${what}: the knob can apply (${whyNot(knob, s1.song, P, now)})`);
  check(whyNot({ ...knob, dev: 'sweep|hpf' }, s1.song, P, now) === 'not-playing', `${what}: a device the track does not hold: not-playing`);
  check(whyNot({ ...knob, track: 'nope' }, s1.song, P, now) === 'not-playing', `${what}: a track the song does not hold: not-playing`);
  const r = steerSong({ song: g.song, plan: P, opts: g.opts, commands: [snd, knob], seed, n: 0 });
  const dAt = trackAt(r.song, tr.id, kat).rack.find(d => d.device === 'lfo'), dBefore = trackAt(r.song, tr.id, kat - 1).rack.find(d => d.device === 'lfo');
  check(dAt && dAt.depth === 0.85, `${what}: the LFO's depth 0.85 from bar ${kat} (${J(dAt)})`);
  check(dBefore && dBefore.depth === 0.4, `${what}: the depth before bar ${kat} unchanged`);
  check(J(trackAt(r.song, tr.id, kat).rack.find(d => d.device === 'pump')) === J(pump), `${what}: the other device unchanged`);
  check(J(steerSong({ song: g.song, plan: P, opts: g.opts, commands: [snd, knob], seed, n: 0 }).song) === J(r.song), `${what}: a replay gives the same song`);
  const later = steerSong({ song: g.song, plan: P, opts: g.opts, commands: [snd, knob, { kind: 'energy-up', at: 4 * ph }], seed, n: 0 });
  const kept = trackAt(later.song, tr.id, 4 * ph + 1);
  if (kept && kept.rack) check(kept.rack.some(d => d.device === 'lfo' && d.depth === 0.85), `${what}: the depth kept after a later energy command`);
  const two = steerSong({ song: g.song, plan: P, opts: g.opts, commands: [snd, knob, { ...knob, value: 0.2, at: kat + 1 }], seed, n: 0 });
  check(trackAt(two.song, tr.id, kat + 1).rack.find(d => d.device === 'lfo').depth === 0.2 && trackAt(two.song, tr.id, kat).rack.find(d => d.device === 'lfo').depth === 0.85, `${what}: a second turn on a later bar`);
  const same = steerSong({ song: g.song, plan: P, opts: g.opts, commands: [snd, { ...knob, value: 0.4 }], seed, n: 0 });
  check(J(same.song) === J(s1.song), `${what}: a knob at the set value adds nothing`);
  // the code: compiled with the new depth from that bar; the listener's comments clean
  const steps = buildSteps(r.song), comments = [];
  steps.forEach((st, k) => { if (st.by === 'listener') comments.push(...annotate('// ========== x ==========\nx', r.song, k + 1, 'it').split('\n').filter(l => l.startsWith('//')), ...annotate('// ========== x ==========\nx', r.song, k + 1, 'en').split('\n').filter(l => l.startsWith('//'))); });
  check(comments.some(l => /lfo|oscillazione/i.test(l)) && !comments.some(l => BAD.test(l)), `${what}: the knob's code comment, no [object Object], null or undefined (${comments.filter(l => /lfo|oscill/i.test(l)).slice(0, 1)})`);
  // (the radio plays each step's state: the song as it is on the knob's bar)
  const st = stateAt(r.song, kat).song, full = compileSong({ ...st, build: undefined });
  check(full.includes('lpdepth(1.53)') && !BAD.test(full.split('\n').filter(l => l.trim().startsWith('//')).join('\n')), `${what}: the compiled song holds the new depth`);
}
check(songs >= Math.min(8, SONGS), `radio songs tested (${songs})`);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
