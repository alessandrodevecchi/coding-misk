// The code column's buttons in a menu when the column is narrow (layouts-and-navigation 3.1). Measured on the column's
// own width (ResizeObserver), never by the layout's name: L2's column at its narrowest, L1's code at 320 px, L3's code
// beside a wide stage; never in the stacked form. Below CODE_MENU_BELOW the less used buttons (Follow edits, full screen, Save as a new version,
// "from where I was", Open in strudel.cc, Copy, Save the code to the song) move into a panel opened by the "⋯" button
// in the column's head; the label, the hand tag, "Resume live build", "Back" and the collapse button stay in the head.
// The buttons are moved, not copied: their listeners, their hidden state and their ids stay the same.
export const CODE_MENU_BELOW = 440;

export function createCodeMenu({ col, btn, menu, items }) {
  // each button's place in the page, kept by a comment node so it goes back exactly there
  const homes = items.filter(Boolean).map(el => { const mark = document.createComment(`home:${el.id}`); el.before(mark); return { el, mark }; });
  let narrow = false, open = false;
  function setOpen(v) {
    open = !!v && narrow;
    // right under the "⋯" button (the head can take two rows while the code is played by hand)
    if (open) menu.style.top = `${btn.offsetTop + btn.offsetHeight + 6}px`;
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  }
  function apply(n) {
    if (n === narrow) return;
    narrow = n;
    if (n) col.dataset.codeMenu = ''; else delete col.dataset.codeMenu;
    btn.hidden = !n;
    for (const h of homes) { if (n) menu.appendChild(h.el); else h.mark.after(h.el); }
    setOpen(false);
  }
  function measure() {
    const w = col.clientWidth;
    // the full-screen code is never narrow, nor the stacked form's (the code at the page's width under the tab, with
    // room for its rows); a hidden column (48 px) keeps its form (only the collapse button shows)
    if (col.classList.contains('full') || document.documentElement.dataset.layoutNow === 'stack') return apply(false);
    if (document.documentElement.hasAttribute('data-code-hidden') || !w) return;
    apply(w < CODE_MENU_BELOW);
  }
  if (window.ResizeObserver) new ResizeObserver(measure).observe(col);
  // the full screen toggles a class without always changing the observed size first
  if (window.MutationObserver) new MutationObserver(measure).observe(col, { attributes: true, attributeFilter: ['class'] });
  btn.addEventListener('click', e => { e.stopPropagation(); setOpen(!open); if (open) { const f = menu.querySelector('button:not([hidden]), a:not([hidden])'); if (f) f.focus(); } });
  // a button in the menu closes it (the switch "from where I was" keeps it open: it is a setting, not an action)
  menu.addEventListener('click', e => { const b = e.target.closest('button, a'); if (b && !b.classList.contains('led')) setOpen(false); });
  document.addEventListener('click', e => { if (open && !menu.contains(e.target) && e.target !== btn) setOpen(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { setOpen(false); btn.focus(); } });
  measure();
  return { narrow: () => narrow, open: () => open, setOpen, measure };
}
