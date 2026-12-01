// The section's help popover (ui-polish-help-voices-complexity D2): one small dialog for the page, opened by any help
// button (`[data-g-help="card id"]`: the navigation's icon, the "?" of Songs, Playlists and Decode). It shows the Guide
// card's title, "What it does" and "How to use it" (the card's short `brief` texts, else its own) and "Open in the
// Guide"; the person stays in the section. The Guide's module loads on the first click (lazy-load D3).
// Escape, a click outside, the button again, a section change (close()) and the button leaving the page close it;
// Escape and the close button give the focus back to the button.
// o: t, tx ({ en, it } → the page's text), load() → Promise of the Guide's module ({ GUIDE, guideText }),
// openGuide(id), linkIcon, closeIcon
export function createHelpPop(o) {
  const { t, tx } = o;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const pop = document.createElement('div');
  pop.id = 'help-pop'; pop.className = 'help-pop'; pop.hidden = true;
  pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-labelledby', 'help-pop-title');
  document.body.appendChild(pop);
  let cur = null, btn = null, fromKey = false, seq = 0;

  // the button of the open card: the one pressed, or (after its navigation redrew) the one with the same card that is
  // on screen
  const anchor = () => {
    if (btn && btn.isConnected && btn.offsetParent) return btn;
    const b = [...document.querySelectorAll(`[data-g-help="${CSS.escape(cur || '')}"]`)].find(x => x.offsetParent);
    if (b) { btn = b; b.setAttribute('aria-expanded', 'true'); }
    return b || null;
  };
  // under the button, its right edge on the button's when the room on the right is short; above when there is no room
  // below; always inside the window (16 px from its sides)
  function place() {
    const b = anchor(); if (!b) return close(false);
    const r = b.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const w = Math.min(360, vw - 32);
    pop.style.width = `${w}px`;
    let left = r.left; if (left + w > vw - 16) left = r.right - w; left = Math.max(16, Math.min(left, vw - 16 - w));
    const h = pop.offsetHeight, below = r.bottom + 8, above = r.top - 8 - h;
    const top = below + h > vh - 8 && above > 8 ? above : below;
    pop.style.left = `${Math.round(left + window.scrollX)}px`;
    pop.style.top = `${Math.round(top + window.scrollY)}px`;
    pop.dataset.side = top === below ? 'below' : 'above';
  }
  const row = (k, html) => (html ? `<dt>${esc(t(k))}</dt><dd>${html}</dd>` : '');
  function fill(m) {
    const c = m && m.GUIDE.find(x => x.id === cur);
    if (!c) { pop.innerHTML = `<p class="muted">${esc(t('helpNone'))}</p>`; return; }
    const b = c.brief || {}, text = v => (v ? m.guideText(tx(v)) : '');
    pop.innerHTML = `<div class="hp-head"><h3 id="help-pop-title">${esc(tx(c.title))}</h3><button type="button" class="btn icon small hp-close" data-hp-close aria-label="${esc(t('close'))}" title="${esc(t('close'))}">${o.closeIcon || '×'}</button></div>
      <dl class="hp-rows">${row('guideWhat', text(b.what || c.what))}${row('guideHow', text(b.how || c.how))}</dl>
      <button type="button" class="btn small hp-open" data-hp-guide>${o.linkIcon || ''}<span>${esc(t('helpOpenGuide'))}</span></button>`;
  }
  function open(b) {
    const id = b.dataset.gHelp, n = ++seq;
    if (btn && btn !== b) btn.setAttribute('aria-expanded', 'false');
    cur = id; btn = b;
    b.setAttribute('aria-expanded', 'true');
    pop.dataset.card = id;
    pop.innerHTML = `<p class="muted hp-wait">${esc(t('helpLoading'))}</p>`;
    pop.hidden = false;
    place();
    o.load().then(m => {
      if (n !== seq || pop.hidden) return;
      fill(m); place();
      if (fromKey) { const f = pop.querySelector('[data-hp-guide]'); if (f) f.focus({ preventScroll: true }); }
    }, () => { if (n === seq && !pop.hidden) { pop.innerHTML = `<p class="muted">${esc(t('helpNone'))}</p>`; place(); } });
  }
  function close(focus = false) {
    if (pop.hidden) return;
    pop.hidden = true; seq++;
    const b = btn; cur = null; btn = null;
    if (b) { b.setAttribute('aria-expanded', 'false'); if (focus && b.isConnected) b.focus({ preventScroll: true }); }
  }
  // (a press of Enter or Space on the button counts as from the keyboard: the focus goes to the popover's link)
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !pop.hidden) { e.preventDefault(); e.stopPropagation(); close(true); return; }
    fromKey = (e.key === 'Enter' || e.key === ' ') && !!(e.target.closest && e.target.closest('[data-g-help]'));
  }, true);
  document.addEventListener('pointerdown', () => { fromKey = false; }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-g-help]');
    if (b) { e.preventDefault(); if (!pop.hidden && cur === b.dataset.gHelp) close(); else open(b); return; }
    if (pop.contains(e.target)) {
      if (e.target.closest('[data-hp-close]')) close(true);
      else if (e.target.closest('[data-hp-guide]')) { const id = cur; close(); o.openGuide(id); }
      return;
    }
    if (!pop.hidden) close();
  });
  let raf = 0;
  const soon = () => { if (pop.hidden || raf) return; raf = requestAnimationFrame(() => { raf = 0; if (!pop.hidden) place(); }); };
  window.addEventListener('resize', soon);
  window.addEventListener('scroll', soon, { passive: true });
  return { open, close, isOpen: () => !pop.hidden, card: () => cur, el: pop };
}
