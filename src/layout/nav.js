// One section navigation (layouts-and-navigation D6, D7): a side index or a row of tabs, the same parts in both forms
// (drawn icon, name, grey counter, accent counter, live dot, status line), the remembered view, the keyboard and the
// tab roles. The Automatic rule and the stored values are plain functions, checked in Node by tools/check-navigation.cjs.
export const NAV_FORM_KEY = 'coding-misk-nav-form';
export const VIEWS_KEY = 'coding-misk-section-views';
// told on window when the setting changes (the quick-switch icon, Settings), so every navigation takes its form again
export const NAV_EVENT = 'coding-misk-nav-form';
export const NAV_FORMS = ['auto', 'index', 'tabs'];
// D7: six views or more and the tab at least 760 px wide, or the tab at least 1200 px wide, give the index; a phone
// (the header's two-row width) always has tabs; the index is 208 px wide
export const NAV_RULE = { many: 6, manyMin: 760, wideMin: 1200, phoneMax: 640, indexW: 208 };

export const navFormOf = v => (NAV_FORMS.includes(v) ? v : 'auto');
export const nextNavForm = v => NAV_FORMS[(NAV_FORMS.indexOf(navFormOf(v)) + 1) % NAV_FORMS.length];
// the form a navigation shows → { form: 'index' | 'tabs', why }: why is 'phone', 'fixed' (Settings), 'index' or
// 'tabs' (the setting forces it), 'many' or 'wide' (Automatic gives the index), 'narrow' (Automatic gives tabs)
export function pickForm({ setting = 'auto', views = 0, width = 0, phone = false, fixed = null }) {
  if (phone) return { form: 'tabs', why: 'phone' };
  if (fixed) return { form: fixed, why: 'fixed' };
  const s = navFormOf(setting);
  if (s !== 'auto') return { form: s, why: s };
  if (views >= NAV_RULE.many && width >= NAV_RULE.manyMin) return { form: 'index', why: 'many' };
  if (width >= NAV_RULE.wideMin) return { form: 'index', why: 'wide' };
  return { form: 'tabs', why: 'narrow' };
}
// the last view of each section (D6): a stored object of section → view id, anything else dropped
export function normalizeViews(v) {
  const out = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const [k, x] of Object.entries(v)) if (typeof x === 'string' && x && typeof k === 'string') out[k] = x;
  return out;
}
// the view a section opens on: its remembered one when it still exists, else the old key's (old), else the first
export function viewToOpen(stored, section, ids, old = null) {
  const v = normalizeViews(stored)[section];
  if (ids.includes(v)) return v;
  if (ids.includes(old)) return old;
  return ids[0] || null;
}

// The component. o: host (an element the navigation fills), section (its key in coding-misk-section-views), label
// (the list's accessible name), views() → [{ id, name, icon, panel (the tab panel's id), count, changed, live,
// status, tip, attrs }], current() → the chosen view id, fixed ('index' for Settings, else null: the setting applies),
// measure() → the element whose width is "the tab's width", store, t, onSelect(id, how) (how: 'click' or 'key'),
// all: { open() → bool, set(open) } for the phone's "All" key (else the component keeps it itself), switchIcon (the
// quick switch's drawn icon), onForm(form) after the form changes, passKeys(key) → true for an arrow across the form
// that the section handles itself (left to the page), help() → the Guide card id the section's help icon opens, or
// null for none (ui-polish-help-voices-complexity D1: the icon ends the row, after the quick switch, in both forms, on
// a phone and in Settings; src/layout/help-pop.js opens its popover), helpIcon (its drawn icon).
export function createNav(o) {
  const host = o.host;
  let shownForm = null, allOpen = false, lastKey = '';
  const store = o.store;
  const setting = () => navFormOf(store.get(NAV_FORM_KEY, 'auto'));
  const phoneMq = window.matchMedia(`(max-width: ${NAV_RULE.phoneMax}px)`);
  const width = () => { const el = o.measure ? o.measure() : host.parentElement; return el ? Math.round(el.getBoundingClientRect().width) : 0; };
  const isAll = () => (o.all ? o.all.open() : allOpen);
  function state() {
    const views = o.views();
    const pick = pickForm({ setting: setting(), views: views.length, width: width(), phone: phoneMq.matches, fixed: o.fixed || null });
    return { views, ...pick };
  }
  // the quick switch's tooltip (D7): the setting, and for Automatic the form and why ("Automatic: tabs, the tab is
  // 704 px wide")
  function switchTip(s) {
    const set = setting();
    if (set !== 'auto') return o.t(`navTip:${set}`);
    return o.t(`navTipAuto:${s.why}`, { form: o.t(`navForm:${s.form}`), w: width(), n: s.views.length });
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function itemHtml(v, cur, form) {
    const sel = v.id === cur, attrs = Object.entries(v.attrs || {}).map(([k, x]) => ` ${k}="${esc(x)}"`).join('');
    const count = v.count != null && v.count !== '' ? `<span class="snav-count" title="${esc(v.countTip || '')}">${esc(v.count)}</span>` : '';
    const changed = v.changed ? `<span class="snav-changed" title="${esc(v.changedTip || '')}">${esc(v.changed)}</span>` : '';
    const dot = v.live ? `<span class="snav-dot" title="${esc(v.liveTip || '')}"></span>` : '';
    const status = v.status ? `<span class="snav-status">${esc(v.status)}</span>` : '';
    const tip = [v.tip, form === 'tabs' ? v.status : ''].filter(Boolean).join(' · ');
    const label = [v.name, v.count != null && v.count !== '' && v.countTip ? v.countTip : '', v.changed ? v.changedTip : '', v.live ? v.liveTip : '', v.status].filter(Boolean).join(', ');
    return `<button type="button" class="snav-item" role="tab" id="snav-${esc(o.section)}-${esc(v.id)}" data-view="${esc(v.id)}"${v.panel ? ` aria-controls="${esc(v.panel)}"` : ''} aria-selected="${sel}" tabindex="${sel ? 0 : -1}" aria-label="${esc(label)}"${tip ? ` title="${esc(tip)}"` : ''}${attrs}>${v.icon || ''}<span class="snav-text"><span class="snav-name">${esc(v.name)}</span>${status}</span>${count}${changed}${dot}</button>`;
  }
  // draws the navigation when what it shows changed (a cheap key over the views, the form and the language)
  function render(force = false) {
    const s = state(), cur = o.current(), phone = phoneMq.matches;
    const showAll = phone && s.views.length >= NAV_RULE.many;
    const helpId = o.help ? o.help() : null;
    const key = JSON.stringify([s.form, s.why, cur, phone, isAll(), setting(), s.views.map(v => [v.id, v.name, v.count, v.changed, v.live, v.status, v.tip]), o.label(), width() >> 4, helpId, helpId ? o.t('helpSection') : '']);
    if (!force && key === lastKey && host.firstChild) return s.form;
    lastKey = key;
    const act = host.contains(document.activeElement) ? document.activeElement : null;
    const refocus = act ? (act.dataset.view ? `.snav-item[data-view="${CSS.escape(act.dataset.view)}"]` : act.matches('.snav-switch') ? '.snav-switch' : act.matches('.snav-all') ? '.snav-all' : act.matches('.snav-help') ? '.snav-help' : null) : null;
    const sw = !o.fixed && !phone ? `<button type="button" class="snav-switch btn icon" data-nav-switch aria-label="${esc(o.t('navSwitch'))}: ${esc(switchTip(s))}" title="${esc(switchTip(s))}" data-nav-setting="${setting()}">${o.switchIcon || ''}</button>` : '';
    const help = helpId ? `<button type="button" class="snav-help btn icon" data-g-help="${esc(helpId)}" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(o.t('helpSection'))}" title="${esc(o.t('helpSection'))}">${o.helpIcon || '?'}</button>` : '';
    const tools = sw || help ? `<div class="snav-tools">${sw}${help}</div>` : '';
    const all = showAll ? `<button type="button" class="snav-all" aria-expanded="${isAll()}" data-nav-all>${o.allIcon || ''}<span>${esc(o.t('navAll'))}</span></button>` : '';
    host.dataset.form = s.form;
    host.dataset.why = s.why;
    host.classList.add('snav');
    host.classList.toggle('snav-phone', phone);
    host.classList.toggle('snav-all-open', showAll && isAll());
    host.innerHTML = `${o.head ? `<div class="snav-head">${o.head(s)}</div>` : ''}<div class="snav-row">${all}<div class="snav-list" role="tablist" aria-label="${esc(o.label())}" aria-orientation="${s.form === 'index' || (showAll && isAll()) ? 'vertical' : 'horizontal'}">${s.views.map(v => itemHtml(v, cur, s.form)).join('')}</div>${tools}</div>`;
    // the panels name their tab (tabpanel roles)
    for (const v of s.views) { const p = v.panel && document.getElementById(v.panel); if (p) { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', `snav-${o.section}-${v.id}`); } }
    if (refocus) { const f = host.querySelector(refocus); if (f) f.focus({ preventScroll: true }); }
    // no view chosen (Settings while searching): the first entry takes the focus stop
    if (!host.querySelector('.snav-item[tabindex="0"]')) { const f = host.querySelector('.snav-item'); if (f) f.tabIndex = 0; }
    // the chosen tab in view in a row that scrolls
    if (s.form === 'tabs') { const c = host.querySelector('.snav-item[aria-selected="true"]'), list = host.querySelector('.snav-list'); if (c && list && list.scrollWidth > list.clientWidth) { const l = c.offsetLeft - list.offsetLeft, r = l + c.offsetWidth; if (l < list.scrollLeft || r > list.scrollLeft + list.clientWidth) list.scrollLeft = Math.max(0, l - 24); } }
    if (s.form !== shownForm) { shownForm = s.form; if (o.onForm) o.onForm(s.form); }
    return s.form;
  }
  function select(id, how) {
    if (o.all && o.all.open() && phoneMq.matches) o.all.set(false); else allOpen = false;
    o.onSelect(id, how);
    render();
  }
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !host.contains(b)) return;
    if (b.dataset.view) return select(b.dataset.view, 'click');
    if (b.hasAttribute('data-nav-switch')) { store.set(NAV_FORM_KEY, nextNavForm(setting())); window.dispatchEvent(new CustomEvent(NAV_EVENT)); return; }
    if (b.hasAttribute('data-nav-all')) { const v = !isAll(); if (o.all) o.all.set(v); else allOpen = v; render(true); const f = host.querySelector('.snav-all'); if (f) f.focus({ preventScroll: true }); }
  });
  // D6: arrows move between views in both forms (Left and Right on tabs, Up and Down on the index), Home and End; the
  // view opens as the focus moves (the global tab-row keys in main.js see the event as handled)
  host.addEventListener('keydown', e => {
    const b = e.target.closest && e.target.closest('.snav-item'); if (!b || e.altKey || e.ctrlKey || e.metaKey) return;
    const vertical = host.querySelector('.snav-list').getAttribute('aria-orientation') === 'vertical';
    const back = vertical ? 'ArrowUp' : 'ArrowLeft', fwd = vertical ? 'ArrowDown' : 'ArrowRight';
    const items = [...host.querySelectorAll('.snav-item')], i = items.indexOf(b);
    const j = e.key === fwd ? i + 1 : e.key === back ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : null;
    // the arrows across the form do nothing (and are not left to the page's own tab-row keys or its scroll), except
    // the keys the section handles itself (o.passKeys(key): the Radio's Up and Down energy shortcuts with the focus on
    // its row of tabs while a song is on air, owner decision 5)
    if (j === null) { if (e.key.startsWith('Arrow') && !(o.passKeys && o.passKeys(e.key))) e.preventDefault(); return; }
    e.preventDefault();
    const next = items[(j + items.length) % items.length], id = next.dataset.view;
    o.onSelect(id, 'key');
    render();
    const f = host.querySelector(`.snav-item[data-view="${CSS.escape(id)}"]`); if (f) f.focus({ preventScroll: true });
  });
  // the form follows the tab's width, the phone width and the setting (also from another tab of the app)
  let ro = null, raf = 0;
  const soon = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; if (!host.hidden && host.isConnected) render(); }); };
  const target = o.measure ? o.measure() : host.parentElement;
  if (target && window.ResizeObserver) { ro = new ResizeObserver(soon); ro.observe(target); }
  phoneMq.addEventListener('change', soon);
  window.addEventListener(NAV_EVENT, () => render());
  window.addEventListener('storage', e => { if (e.key === NAV_FORM_KEY) render(); });
  return { render, form: () => state().form, state, select, setAll(v) { if (o.all) o.all.set(v); else allOpen = !!v; render(true); } };
}
