// The code that leaves the app (knobs-in-note K2, K5). Pure text in, text out: checked in Node (check:live-knobs).
// - «Copia codice» keeps the code as the app shows it: the app's calls (the code widgets `._hitgrid()` and
//   `._tonecloud()`, the live knobs `.knob(…)`) commented out in place, so pasted back into a code track they are there
//   to uncomment (copiedCode).
// - «Apri su strudel.cc» carries only what strudel.cc plays (strudelCcCode): the knobs and the app widgets left out
//   (a knob's set value is already the line's own value), the decoded top line's `vox(…)`/`melody(…)` group and its
//   prelude left out, and one comment on the first line saying what went. Every name the link's code calls is in the
//   pinned list of strudel.cc's functions (docs/strudel/strudelcc.json, checked by check:live-knobs). No message on
//   screen: the comment line is the only note (open question 3, owner 2026-11-26).
import { commentAppWidgets, stripAppWidgets } from '../widgets/app-widgets.js';

// a `.knob(n)` or `.knob(n, { … })` call (one level of brackets inside), commented out or not
const KNOB = /\.knob\((?:[^()]|\([^()]*\))*\)/g;
const KNOB_COMMENTED = /\/\* \.knob\((?:[^()]|\([^()]*\))*\) \*\//g;
export const hasKnob = code => /\.knob\(/.test(String(code || ''));
// the knob calls as block comments in place (`… .lpshape("sine")/* .knob(1, { c: 'lpdepth', da: 3240 }) */.mask(…)`)
const KNOB_OPEN = /(?<!\/\* )\.knob\((?:[^()]|\([^()]*\))*\)/g;
export const commentKnobs = code => (typeof code === 'string' && hasKnob(code) ? code.replace(KNOB_OPEN, m => `/* ${m} */`) : code);
// «Copia codice» (a call already commented out stays as it is)
const WIDGET_OPEN = /(?<!\/\* )\._(?:hitgrid|tonecloud)\((?:[^()]|\([^()]*\))*\)/g;
export const copiedCode = code => commentKnobs(typeof code === 'string' ? code.replace(WIDGET_OPEN, m => commentAppWidgets(m)) : code);

// the decoded top line (decode-refine D6): its prelude line and its group at the end of the code
const VOX_LINE = /^const vox = \(\) => silence, melody = \(\) => silence\n/m;
const VOX_GROUP = /\n*\/\/ =+ (vox|melody) =+\n[\s\S]*$/;
export const STRUDEL_CC_NOTE = '// coding-misk:';
// «Apri su strudel.cc»: the code without what strudel.cc cannot run, and a first comment line when something went
export function strudelCcCode(code) {
  let out = String(code || '');
  const gone = [];
  if (hasKnob(out)) { out = out.replace(KNOB_COMMENTED, '').replace(KNOB, ''); gone.push('knobs'); }
  // (an app widget already commented out by an earlier step goes too)
  const commented = /\/\* \._(?:hitgrid|tonecloud)\((?:[^()]|\([^()]*\))*\) \*\//g;
  if (commented.test(out) || stripAppWidgets(out) !== out) { out = stripAppWidgets(out.replace(commented, '')); gone.push('app widgets'); }
  if (VOX_GROUP.test(out) || VOX_LINE.test(out)) { out = out.replace(VOX_GROUP, '\n').replace(VOX_LINE, ''); gone.push('the vox and melody lines'); }
  // (a continuation line left with nothing on it)
  out = out.split('\n').filter(l => !/^\s+$/.test(l)).join('\n');
  return gone.length ? `${STRUDEL_CC_NOTE} ${listText(gone)} removed for strudel.cc\n${out}` : out;
}
const listText = a => (a.length < 2 ? a[0] : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
