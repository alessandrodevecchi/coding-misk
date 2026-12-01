// Compose in four views (layouts-and-navigation D13): Arrangement, Growth, Voices and Song on the shared section
// navigation (D6, D7: the Automatic / Always index / Always tabs setting), the strip above them (D8), each view made of
// the panels its placement names (D9: the panels are elements of #tab-componi with data-panel, moved into their view
// once at start; ids and listeners stay). The last view is remembered in coding-misk-section-views (Arrangement the
// first time). reveal(el) opens the view that holds an element, for the links into Compose (task 7.3).
import { createNav, VIEWS_KEY, normalizeViews, viewToOpen } from './nav.js';
import { SECTION_VIEWS, viewPanels } from './panels.js';

export const COMPOSE_VIEWS = SECTION_VIEWS.compose;

// o: root (#tab-componi), store, t, placement, icons ({ view: svg }), switchIcon, allIcon, info(id) → the navigation's
// extras for a view (count, countTip, status, live, liveTip), onShow(id) after a view is shown
export function createComposeViews(o) {
  const { root, store, t } = o, ids = COMPOSE_VIEWS;
  // the panels into their views, in the placement's order (a panel never leaves its section: the normaliser saw to it)
  for (const v of ids) {
    const box = root.querySelector(`#cp-v-${v}`);
    for (const id of viewPanels(o.placement, 'compose', v)) { const el = root.querySelector(`[data-panel="${id}"]`); if (el && box) box.appendChild(el); }
  }
  let cur = viewToOpen(store.get(VIEWS_KEY, null), 'compose', ids);
  const nav = createNav({
    host: root.querySelector('#cp-nav'), section: 'compose', label: () => t('composeViews'), store, t, switchIcon: o.switchIcon, allIcon: o.allIcon, help: o.help, helpIcon: o.helpIcon,
    measure: () => root,
    views: () => ids.map(id => ({ id, name: t(`cpView:${id}`), tip: t(`cpViewTip:${id}`), icon: (o.icons || {})[id] || '', panel: `cp-v-${id}`, ...(o.info ? o.info(id) || {} : {}) })),
    current: () => cur, onSelect: id => show(id), onForm: f => { root.dataset.nav = f; },
  });
  // the strip's height, for the row of tabs that sticks under it
  const strip = root.querySelector('#cp-strip');
  if (strip && window.ResizeObserver) new ResizeObserver(() => root.style.setProperty('--cpstrip-h', `${strip.offsetHeight}px`)).observe(strip);
  // a view shown: the others hidden, the choice remembered; the page scrolled so the view starts under the strip and
  // the navigation when they stick (scroll: false for a link that scrolls to its own target)
  function show(id, { scroll = true } = {}) {
    if (!ids.includes(id)) return;
    cur = id;
    try { store.set(VIEWS_KEY, { ...normalizeViews(store.get(VIEWS_KEY, null)), compose: id }); } catch (e) { /* storage off */ }
    for (const v of root.querySelectorAll('[data-cp-view]')) v.hidden = v.dataset.cpView !== id;
    nav.render();
    if (o.onShow) o.onShow(id);
    const v = root.querySelector(`#cp-v-${id}`);
    if (scroll && v && !root.hidden) {
      const stick = Math.max(...[strip, root.dataset.nav === 'tabs' ? root.querySelector('#cp-nav') : null].filter(Boolean).map(x => x.getBoundingClientRect().bottom));
      const top = v.getBoundingClientRect().top;
      if (top < stick) window.scrollBy(0, top - stick - 8);
    }
  }
  const viewOf = el => { const v = el && el.closest && el.closest('[data-cp-view]'); return v ? v.dataset.cpView : null; };
  // the view that holds an element (or a selector) opened first; the element itself is left to the caller
  function reveal(el) {
    const node = typeof el === 'string' ? root.querySelector(el) || document.querySelector(el) : el;
    const v = viewOf(node);
    if (v && v !== cur) show(v, { scroll: false });
    return v;
  }
  show(cur, { scroll: false });
  return { show, reveal, viewOf, get view() { return cur; }, render: () => nav.render(), nav };
}
