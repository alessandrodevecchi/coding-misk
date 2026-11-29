// The page's layout (layouts-and-navigation D1, D2): the chosen layout on <html data-layout>, the sizes of the layout
// in use as CSS variables, the handles that change them, the code and the stage hidden per layout, the stage (L1) or the
// band (L3) pinned on top, the chooser's buttons.
// The inline script in index.html applies the stored layout and sizes before the first paint; this module keeps them.
import { LAYOUTS, LAYOUT_KEY, SIZES_KEY, SIZE_VARS, HANDLE_SIZE, layoutOf, effectiveLayout, migrateSizes, normalizeSizes, clampSize, limits, sizeNow, canPin, rowKind, kindsOf } from './sizes.js';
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
  const flag = (k, on) => { if (on) root.dataset[k] = ''; else delete root.dataset[k]; };
  function apply() {
    const e = eff(), s = sizes[layout], vals = {};
    for (const kind of kindsOf(sizes, layout)) if (s[kind]) vals[SIZE_VARS[kind]] = clampSize(kind, s[kind], win());
    for (const v of new Set(Object.values(SIZE_VARS))) if (vals[v]) root.style.setProperty(v, `${vals[v]}px`); else root.style.removeProperty(v);
    root.dataset.layout = layout;
    root.dataset.layoutNow = e;
    flag('codeHidden', s.codeHidden);
    flag('stageHidden', s.stageHidden);
    // pinned only where it means something: L1 and L3 beside the tab (never in the stacked form)
    flag('pinned', !!s.pinned && canPin(layout));
    pinOn = !!s.pinned && canPin(layout) && e === layout;
    for (const h of handles) h.sync();
    syncButtons();
    pinBlock();
  }
  // the pinned block's height (the stage row or the band with its handle) for what sticks under it in the tab (D6:
  // the strip and the navigation stay under the header and under a pinned stage): --pin-block on <html>
  let pinOn = false, pinRo = null;
  const rig = document.getElementById('rig'), rowHandle = document.getElementById('stage-resize');
  function pinBlock() {
    if (!pinOn) { root.style.removeProperty('--pin-block'); return; }
    const top = (layout === 'l3' ? rig : document.getElementById('stagerow')) || rig;
    if (!top) return;
    const h = Math.round(top.getBoundingClientRect().height + (rowHandle && !rowHandle.hidden ? rowHandle.getBoundingClientRect().height : 0));
    root.style.setProperty('--pin-block', `${h}px`);
  }
  if (window.ResizeObserver) { pinRo = new ResizeObserver(() => { if (pinOn) pinBlock(); }); for (const el of [rig, document.getElementById('stagerow')]) if (el) pinRo.observe(el); }
  // the stage bar's pin and hide buttons, and the hidden stage's "Show the stage" (D2, D4)
  const pinBtn = document.getElementById('stage-pin'), hideBtn = document.getElementById('stage-hide'), showBtn = document.getElementById('stage-show');
  function syncButtons() {
    const s = sizes[layout];
    if (pinBtn) {
      pinBtn.hidden = !canPin(layout) || eff() === 'stack';
      pinBtn.setAttribute('aria-pressed', String(!!s.pinned));
      const tip = t(s.pinned ? 'stageUnpin' : 'stagePin'); pinBtn.title = tip; pinBtn.setAttribute('aria-label', tip);
    }
    if (hideBtn) { const tip = t('stageHide'); hideBtn.title = tip; hideBtn.setAttribute('aria-label', tip); }
    if (showBtn) showBtn.title = t('stageShowTip');
  }

  // the handles of the layout chosen (HANDLE_SIZE): the row (L1's stage height, L3's band height), the column (L1's
  // code width, L2's column width) and the splits between the stage and the code (L2's stage height in the column,
  // L3's stage width in the band); a handle with no size in this layout is hidden, and so are the splits and the
  // column handle while the code is hidden
  const handles = [];
  const kindOf = slot => (slot === 'row' ? rowKind(sizes, layout) : (HANDLE_SIZE[layout] || {})[slot]);
  const LABEL = { stageH: 'stageResize', codeW: 'codeResize', sideW: 'sideResize', bandH: 'bandResize', splitH: 'splitResizeH', splitW: 'splitResizeW', pinStageH: 'stageResize', pinBandH: 'bandResize' };
  // which way a size grows: the code column when its handle moves left, every other size when its handle moves right
  // or down (the stage over the code, the stage beside it)
  const SIGN = { row: 1, col: -1, splitY: 1, splitX: 1 };
  // which handles rest: the column handle while the code is hidden; the splits while the stage or the code is hidden;
  // the row handle while the stage is hidden (the strip has no size to set), except L3's band, which still holds the
  // code under the strip
  function activeSlot(slot) {
    const s = sizes[layout];
    if (slot === 'col') return !s.codeHidden;
    if (slot === 'row') return !s.stageHidden || (layout === 'l3' && !s.codeHidden);
    return !s.codeHidden && !s.stageHidden;
  }
  function wire(el, slot, axis) {
    if (!el) return;
    handles.push(createHandle(el, {
      axis,
      sign: SIGN[slot],
      active: () => !!kindOf(slot) && eff() !== 'stack' && activeSlot(slot),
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
  if (pinBtn) pinBtn.addEventListener('click', () => api.setPinned(!sizes[layout].pinned));
  if (hideBtn) hideBtn.addEventListener('click', () => { api.setStageHidden(true); if (showBtn) showBtn.focus({ preventScroll: true }); });
  if (showBtn) showBtn.addEventListener('click', () => { api.setStageHidden(false); if (hideBtn) hideBtn.focus({ preventScroll: true }); });
  apply(); syncChooser();

  const api = {
    layout: () => layout,
    now: eff,
    setLayout,
    sizes: () => normalizeSizes(sizes),
    codeHidden: () => sizes[layout].codeHidden,
    setCodeHidden(v) { sizes[layout].codeHidden = !!v; save(); apply(); },
    // the stage hidden to a strip (D2), per layout; told to the page (misk-stage) so the Video look and the stage bar follow
    stageHidden: () => sizes[layout].stageHidden,
    setStageHidden(v) { sizes[layout].stageHidden = !!v; save(); apply(); onChange({ layout, now: eff(), stage: true }); },
    // pinned on top (L1: the stage, L3: the band); false in L2 and in the stacked form
    pinned: () => pinOn,
    setPinned(v) { if (!canPin(layout)) return; sizes[layout].pinned = !!v; save(); apply(); onChange({ layout, now: eff(), pin: true }); },
    // texts of the handles and the chooser after a language change
    relabel() { for (const h of handles) h.sync(); syncChooser(); syncButtons(); },
    LAYOUTS,
  };
  return api;
}
