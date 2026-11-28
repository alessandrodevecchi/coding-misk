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
      const mine = hs.row === kind || hs.col === kind, val = mine && sizes[layout][kind] ? clampSize(kind, sizes[layout][kind], win()) : null;
      if (val) root.style.setProperty(v, `${val}px`); else root.style.removeProperty(v);
    }
    root.dataset.layout = layout;
    root.dataset.layoutNow = e;
    if (sizes[layout].codeHidden) root.dataset.codeHidden = ''; else delete root.dataset.codeHidden;
    for (const h of handles) h.sync();
  }

  // the two handles of the layout chosen: the row (L1's stage height, L3's band height) and the column (L1's code
  // width, L2's column width); a handle with no size in this layout is hidden
  const handles = [];
  const kindOf = axis => (HANDLE_SIZE[layout] || {})[axis === 'y' ? 'row' : 'col'];
  const LABEL = { stageH: 'stageResize', codeW: 'codeResize', sideW: 'sideResize', bandH: 'bandResize' };
  function wire(el, axis) {
    if (!el) return;
    handles.push(createHandle(el, {
      axis,
      // the code column grows when its handle moves left; the stage and the band grow when theirs moves down
      sign: axis === 'x' ? -1 : 1,
      active: () => !!kindOf(axis) && eff() !== 'stack' && !(axis === 'x' && sizes[layout].codeHidden),
      label: () => t(LABEL[kindOf(axis)] || 'codeResize'),
      value: () => sizeNow(sizes, layout, kindOf(axis), win()),
      range: () => limits(kindOf(axis), win()),
      set: v => { const k = kindOf(axis); if (!k) return; sizes[layout][k] = clampSize(k, v, win()); apply(); },
      commit: () => save(),
      reset: () => { const k = kindOf(axis); if (!k) return; sizes[layout][k] = null; apply(); save(); },
      start: () => startSize(kindOf(axis), win()),
    }));
  }
  wire(document.getElementById('stage-resize'), 'y');
  wire(document.getElementById('code-resize'), 'x');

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
