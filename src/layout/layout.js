// The page's layout (layouts-and-navigation D1, D2): the chosen layout on <html data-layout>, the sizes of the layout
// in use as CSS variables, the handles that change them, the code column hidden per layout, the chooser's buttons.
// The inline script in index.html applies the stored layout and sizes before the first paint; this module keeps them.
import { LAYOUTS, LAYOUT_KEY, SIZES_KEY, SIZE_VARS, HANDLE_SIZE, layoutOf, effectiveLayout, migrateSizes, normalizeSizes, clampSize, limits, sizeNow, startSize } from './sizes.js';
import { createHandle } from './handle.js';

export function createLayout({ store, t, root = document.documentElement, onChange = () => {} }) {
  let layout = layoutOf(store.get(LAYOUT_KEY, 'l1'));
  const m = migrateSizes(k => store.get(k, null));
  let sizes = m.sizes;
  if (m.migrated) store.set(SIZES_KEY, sizes);
  const win = () => ({ w: window.innerWidth, h: window.innerHeight });
  const eff = () => effectiveLayout(layout, window.innerWidth);
  const save = () => store.set(SIZES_KEY, sizes);

  // the sizes of the layout in use as CSS variables on <html> (the stored ones within the window's limits; a size never
  // set keeps the CSS starting size); the other layouts' variables go
  function apply() {
    const e = eff(), hs = HANDLE_SIZE[layout] || {};
    for (const [kind, v] of Object.entries(SIZE_VARS)) {
      const mine = Object.values(hs).includes(kind), val = mine && sizes[layout][kind] ? clampSize(kind, sizes[layout][kind], win()) : null;
      if (val) root.style.setProperty(v, `${val}px`); else root.style.removeProperty(v);
    }
    root.dataset.layout = layout;
    root.dataset.layoutNow = e;
    if (sizes[layout].codeHidden) root.dataset.codeHidden = ''; else delete root.dataset.codeHidden;
    for (const h of handles) h.sync();
  }

  // the handles of the layout chosen (HANDLE_SIZE): the row (L1's stage height, L3's band height), the column (L1's
  // code width, L2's column width) and the splits between the stage and the code (L2's stage height in the column,
  // L3's stage width in the band); a handle with no size in this layout is hidden, and so are the splits and the
  // column handle while the code is hidden
  const handles = [];
  const kindOf = slot => (HANDLE_SIZE[layout] || {})[slot];
  const LABEL = { stageH: 'stageResize', codeW: 'codeResize', sideW: 'sideResize', bandH: 'bandResize', splitH: 'splitResizeH', splitW: 'splitResizeW' };
  // which way a size grows: the code column when its handle moves left, every other size when its handle moves right
  // or down (the stage over the code, the stage beside it)
  const SIGN = { row: 1, col: -1, splitY: 1, splitX: 1 };
  function wire(el, slot, axis) {
    if (!el) return;
    handles.push(createHandle(el, {
      axis,
      sign: SIGN[slot],
      active: () => !!kindOf(slot) && eff() !== 'stack' && !(slot !== 'row' && sizes[layout].codeHidden),
      label: () => t(LABEL[kindOf(slot)] || 'codeResize'),
      value: () => sizeNow(sizes, layout, kindOf(slot), win()),
      range: () => limits(kindOf(slot), win()),
      set: v => { const k = kindOf(slot); if (!k) return; sizes[layout][k] = clampSize(k, v, win()); apply(); },
      commit: () => save(),
      reset: () => { const k = kindOf(slot); if (!k) return; sizes[layout][k] = null; apply(); save(); },
      start: () => { const k = kindOf(slot), keep = sizes[layout][k]; sizes[layout][k] = null; const v = sizeNow(sizes, layout, k, win()); sizes[layout][k] = keep; return v; },
    }));
  }
  wire(document.getElementById('stage-resize'), 'row', 'y');
  wire(document.getElementById('code-resize'), 'col', 'x');
  wire(document.getElementById('split-resize-y'), 'splitY', 'y');
  wire(document.getElementById('split-resize-x'), 'splitX', 'x');

  function syncChooser() {
    for (const b of document.querySelectorAll('[data-layout-pick]')) b.setAttribute('aria-pressed', String(b.dataset.layoutPick === layout));
  }
  function setLayout(l) {
    l = layoutOf(l); if (l === layout) return;
    layout = l; store.set(LAYOUT_KEY, l);
    apply(); syncChooser(); onChange({ layout, now: eff() });
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-layout-pick]'); if (b) setLayout(b.dataset.layoutPick); });
  let lastEff = eff();
  window.addEventListener('resize', () => { apply(); const e = eff(); if (e !== lastEff) { lastEff = e; onChange({ layout, now: e }); } });
  // another tab of the app changed the layout or the sizes
  window.addEventListener('storage', e => {
    if (e.key === LAYOUT_KEY) { layout = layoutOf(store.get(LAYOUT_KEY, 'l1')); apply(); syncChooser(); onChange({ layout, now: eff() }); }
    if (e.key === SIZES_KEY) { sizes = normalizeSizes(store.get(SIZES_KEY, null)); apply(); }
  });
  apply(); syncChooser();

  return {
    layout: () => layout,
    now: eff,
    setLayout,
    sizes: () => normalizeSizes(sizes),
    codeHidden: () => sizes[layout].codeHidden,
    setCodeHidden(v) { sizes[layout].codeHidden = !!v; save(); apply(); },
    // texts of the handles and the chooser after a language change
    relabel() { for (const h of handles) h.sync(); syncChooser(); },
    LAYOUTS,
  };
}
