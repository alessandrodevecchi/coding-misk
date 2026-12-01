// Panels as data (layouts-and-navigation D9): every view of Radio, Compose and Decode is made of named panels, each
// with a stable id, its section, its default view and its default order. The placement is a stored value
// (coding-misk-panels, in the backup) that phase 2 of #96 will let the person change; in this change only the
// normaliser at start writes it. Pure: checked in Node by tools/check-panels.mjs (npm run check:panels).
export const PANELS_KEY = 'coding-misk-panels';
export const PANELS_FORMAT = 1;
// each section's views in their order (Radio D10, Compose D13, Decode D14: no views, one "main")
export const SECTION_VIEWS = {
  radio: ['console', 'program', 'history'],
  compose: ['arrangement', 'growth', 'voices', 'song'],
  decode: ['main'],
};
// the registry: [id, section, default view], the default order is the order here (the map in design.md; Compose's
// open track right under the timeline, so both show in the tab's first screen: compose-views "First visit")
const ROWS = [
  ['radio.curve', 'radio', 'console'], ['radio.console', 'radio', 'console'],
  ['radio.now', 'radio', 'program'], ['radio.compilation', 'radio', 'program'], ['radio.next', 'radio', 'program'], ['radio.how', 'radio', 'program'], ['radio.voices', 'radio', 'program'], ['radio.custom', 'radio', 'program'], ['radio.seed', 'radio', 'program'],
  ['radio.history', 'radio', 'history'],
  ['compose.timeline', 'compose', 'arrangement'], ['compose.track', 'compose', 'arrangement'], ['compose.section', 'compose', 'arrangement'],
  ['compose.growth', 'compose', 'growth'],
  ['compose.voices', 'compose', 'voices'],
  ['compose.song', 'compose', 'song'], ['compose.new-song', 'compose', 'song'],
  ['decode.tracks', 'decode', 'main'], ['decode.options', 'decode', 'main'], ['decode.export', 'decode', 'main'],
];
export const PANELS = ROWS.map(([id, section, view], order) => Object.freeze({ id, section, view, order }));
const BY_ID = new Map(PANELS.map(p => [p.id, p]));
export const panelOf = id => BY_ID.get(id) || null;

// the placement with nothing stored: every panel in its default view, in the default order
export function defaultPlacement() {
  const sections = {};
  for (const [sec, views] of Object.entries(SECTION_VIEWS)) {
    sections[sec] = {};
    for (const v of views) sections[sec][v] = PANELS.filter(p => p.section === sec && p.view === v).map(p => p.id);
  }
  return { format: PANELS_FORMAT, sections };
}

// a stored placement → { placement, dropped, restored, changed }: unknown ids, ids of another section (a panel never
// leaves its section) and repeats are dropped; unknown views are dropped; a panel missing from its section goes back to
// its default view, after the panels of that view that come before it in the default order, so nothing else moves
export function normalizePlacement(stored) {
  const def = defaultPlacement();
  if (!stored || typeof stored !== 'object' || !stored.sections || typeof stored.sections !== 'object') return { placement: def, dropped: [], restored: [], changed: stored != null };
  const out = { format: PANELS_FORMAT, sections: {} }, dropped = [], restored = [];
  for (const [sec, views] of Object.entries(SECTION_VIEWS)) {
    const src = stored.sections[sec] && typeof stored.sections[sec] === 'object' ? stored.sections[sec] : {}, seen = new Set();
    out.sections[sec] = {};
    for (const v of views) {
      const list = Array.isArray(src[v]) ? src[v] : [];
      out.sections[sec][v] = [];
      for (const id of list) {
        const p = typeof id === 'string' ? BY_ID.get(id) : null;
        if (!p || p.section !== sec || seen.has(id)) { dropped.push({ id, section: sec, view: v }); continue; }
        seen.add(id); out.sections[sec][v].push(id);
      }
    }
    for (const v of Object.keys(src)) if (!views.includes(v)) for (const id of Array.isArray(src[v]) ? src[v] : []) dropped.push({ id, section: sec, view: v });
    for (const p of PANELS.filter(x => x.section === sec && !seen.has(x.id))) {
      const list = out.sections[sec][p.view];
      let at = 0;
      list.forEach((id, i) => { const q = BY_ID.get(id); if (q.view === p.view && q.order < p.order) at = i + 1; });
      list.splice(at, 0, p.id);
      restored.push(p.id);
    }
  }
  for (const sec of Object.keys(stored.sections)) if (!SECTION_VIEWS[sec]) dropped.push({ section: sec });
  const changed = JSON.stringify(out) !== JSON.stringify(stored);
  return { placement: out, dropped, restored, changed };
}
// the panels a view shows, in order
export const viewPanels = (placement, section, view) => ((placement.sections[section] || {})[view] || []).slice();
// where a panel shows: { section, view, index } or null
export function placeOf(placement, id) {
  for (const [section, views] of Object.entries(placement.sections)) for (const [view, list] of Object.entries(views)) { const i = list.indexOf(id); if (i >= 0) return { section, view, index: i }; }
  return null;
}
// at start (D9): the stored placement read and normalised; written back only when something was stored and it changed
export function loadPlacement(store) {
  const v = store.get(PANELS_KEY, null), r = normalizePlacement(v);
  if (v != null && r.changed) store.set(PANELS_KEY, r.placement);
  return r.placement;
}
