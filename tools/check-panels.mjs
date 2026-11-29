// Panels as data (layouts-and-navigation D9, task 2.5), no browser: the registry, the default placement, the normaliser
// (unknown ids, missing ids, a panel moved to another section, repeats, unknown views), the backup carrying the
// placement. Usage: npm run check:panels
import { PANELS, SECTION_VIEWS, PANELS_KEY, defaultPlacement, normalizePlacement, viewPanels, placeOf, loadPlacement } from '../src/layout/panels.js';
import { makeBackup } from '../src/settings/backup.js';

let failed = 0, passed = 0;
const check = (ok, name, extra = '') => { if (ok) passed++; else failed++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra && !ok ? ` (${extra})` : ''}`); };
const J = JSON.stringify;

const ids = PANELS.map(p => p.id);
check(new Set(ids).size === ids.length, 'every panel id is unique');
check(PANELS.every(p => SECTION_VIEWS[p.section] && SECTION_VIEWS[p.section].includes(p.view) && p.id.startsWith(`${p.section}.`)), 'every panel names its section and one of its views, its id starts with the section');
check(Object.values(SECTION_VIEWS).flatMap((vs, i) => vs.map(v => PANELS.some(p => p.section === Object.keys(SECTION_VIEWS)[i] && p.view === v))).every(Boolean), 'every view has at least one panel');

// the spec's default placement
const def = defaultPlacement();
check(J(viewPanels(def, 'radio', 'console')) === J(['radio.curve', 'radio.console']), 'default: the Radio Console view shows the curve then the console', J(viewPanels(def, 'radio', 'console')));
check(viewPanels(def, 'radio', 'program')[0] === 'radio.now' && viewPanels(def, 'radio', 'program').includes('radio.next'), 'default: Program shows the song on air then the choices for the next songs', J(viewPanels(def, 'radio', 'program')));
check(J(viewPanels(def, 'radio', 'history')) === J(['radio.history']), 'default: History shows the history');
check(J(viewPanels(def, 'compose', 'arrangement')) === J(['compose.timeline', 'compose.track', 'compose.section']) && J(viewPanels(def, 'compose', 'voices')) === J(['compose.voices']), 'default: Compose Arrangement and Voices as in the map');
check(def.format === 1 && J(normalizePlacement(null).placement) === J(def) && !normalizePlacement(null).changed, 'nothing stored: the default placement, nothing to write');
check(J(normalizePlacement(def).placement) === J(def) && !normalizePlacement(def).changed, 'the default placement normalises to itself');

// unknown and missing panels
{
  const s = defaultPlacement();
  s.sections.radio.program = ['radio.seed', 'radio.gone', 'radio.now', 'radio.next', 'radio.how', 'radio.voices', 'radio.custom'];
  const r = normalizePlacement(s);
  const prog = viewPanels(r.placement, 'radio', 'program');
  check(!prog.includes('radio.gone') && r.dropped.some(d => d.id === 'radio.gone'), 'a panel that no longer exists is dropped', J(prog));
  check(prog.includes('radio.compilation') && r.restored.includes('radio.compilation'), 'a panel left out shows in its default view', J(prog));
  check(J(prog.filter(x => x !== 'radio.compilation')) === J(['radio.seed', 'radio.now', 'radio.next', 'radio.how', 'radio.voices', 'radio.custom']), 'nothing else moves', J(prog));
  check(prog.indexOf('radio.compilation') === prog.indexOf('radio.now') + 1, 'the missing panel goes after the ones that come before it in the default order', J(prog));
  check(r.changed, 'the normaliser says it changed');
}
// a panel in another section
{
  const s = defaultPlacement();
  s.sections.radio.console = ['radio.console'];
  s.sections.compose.arrangement = ['radio.curve', 'compose.timeline', 'compose.section', 'compose.track'];
  const r = normalizePlacement(s), at = placeOf(r.placement, 'radio.curve');
  check(at && at.section === 'radio' && at.view === 'console' && !viewPanels(r.placement, 'compose', 'arrangement').includes('radio.curve'), 'the Radio curve put in a Compose view shows in its default Radio view', J(at));
  check(J(viewPanels(r.placement, 'radio', 'console')) === J(['radio.curve', 'radio.console']), 'and before the console, as by default', J(viewPanels(r.placement, 'radio', 'console')));
}
// a panel moved to another view of its section stays there (phase 2 will write such placements)
{
  const s = defaultPlacement();
  s.sections.radio.console = ['radio.console'];
  s.sections.radio.program = ['radio.curve', ...s.sections.radio.program];
  const r = normalizePlacement(s);
  check(placeOf(r.placement, 'radio.curve').view === 'program' && !r.changed, 'a panel in another view of its own section stays where it is');
}
// repeats, unknown views and sections, junk
{
  const s = defaultPlacement();
  s.sections.radio.history = ['radio.history', 'radio.history', 42];
  s.sections.radio.extra = ['radio.seed'];
  s.sections.nope = { x: ['nope.y'] };
  const r = normalizePlacement(s);
  check(J(viewPanels(r.placement, 'radio', 'history')) === J(['radio.history']) && !('extra' in r.placement.sections.radio) && !('nope' in r.placement.sections), 'repeats, a number, an unknown view and an unknown section are dropped', J(r.placement.sections.radio));
  check(viewPanels(r.placement, 'radio', 'program').filter(x => x === 'radio.seed').length === 1, 'a panel from an unknown view is shown once, in its own view');
  check(J(normalizePlacement('junk').placement) === J(def) && J(normalizePlacement({ format: 1 }).placement) === J(def), 'a stored value of the wrong shape reads as the default placement');
}
// at start: written back only when something was stored and it changed
{
  const mem = {}, store = { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v; } };
  loadPlacement(store);
  check(!(PANELS_KEY in mem), 'at start with nothing stored, nothing is written');
  mem[PANELS_KEY] = { format: 1, sections: { radio: { console: ['radio.console', 'radio.lost'] } } };
  const p = loadPlacement(store);
  check(J(mem[PANELS_KEY]) === J(p) && !J(p).includes('radio.lost') && placeOf(p, 'radio.curve').view === 'console', 'at start a stored placement is normalised and written back', J(mem[PANELS_KEY].sections.radio));
}
// the backup carries the placement (D9: phase 2 makes it the person's own views)
{
  const b = makeBackup([[PANELS_KEY, defaultPlacement()]]);
  check(PANELS_KEY in b.data, 'the placement is in the backup');
}
console.log(failed ? `\n${failed} failed, ${passed} passed` : `\nall ${passed} passed`);
process.exit(failed ? 1 : 0);
