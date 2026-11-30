// The stage bar (layouts-and-navigation D4): the stage's controls in a bar above the drawing, in the first of three
// forms that fits one row, measured on the bar's own width: with labels ('full'), icons only ('ico', each with its
// tooltip and accessible name), or a "Show controls" button that opens them as a panel under the bar ('more').
// The measure runs when the bar's width changes and when a control shows or hides, never per frame (the readout's text
// changes every frame and has a fixed share of the row, so it never decides the form). A note marked data-fit-text
// shows its long text only when the row has room for it (data-fit long or short).
export const BAR_FORMS = ['full', 'ico', 'more'];

export function createStageBar({ bar, more, t }) {
  let form = bar.dataset.form || 'full', open = false, raf = 0;
  const fits = () => bar.scrollWidth <= bar.clientWidth + 1;
  function fit() {
    raf = 0;
    if (!bar.isConnected || !bar.clientWidth) return;
    // measure each form closed, in order; the first that fits wins
    const was = form;
    bar.removeAttribute('data-open');
    // a note with a long and a short text (data-fit-text, ly22; none today: the cable note flashes over the readout
    // since fix-30) counts with its short text while the form is picked, then shows its long text when that fits
    const notes = [...bar.querySelectorAll('[data-fit-text]')].filter(n => !n.hidden);
    for (const n of notes) n.dataset.fit = 'short';
    let pick = 'more';
    for (const f of ['full', 'ico']) { bar.dataset.form = f; if (fits()) { pick = f; break; } }
    form = pick; bar.dataset.form = form;
    for (const n of notes) {
      n.dataset.fit = 'long';
      const l = n.querySelector('[data-long]');
      if ((form !== 'more' && !fits()) || (l && l.scrollWidth > l.clientWidth + 1)) n.dataset.fit = 'short';
    }
    if (form !== 'more') open = false;
    if (open) bar.dataset.open = '';
    syncMore();
    if (was !== form) bar.dispatchEvent(new CustomEvent('stagebar-form', { detail: { form }, bubbles: true }));
  }
  const refit = () => { if (!raf) raf = requestAnimationFrame(fit); };
  function syncMore() {
    if (!more) return;
    more.setAttribute('aria-expanded', String(open));
    more.textContent = t(open ? 'stageBarLess' : 'stageBarMore');
    more.title = t('stageBarMoreTip');
  }
  if (more) more.addEventListener('click', () => { open = !open; if (open) bar.dataset.open = ''; else bar.removeAttribute('data-open'); syncMore(); });
  // the width of the bar (the stage's box in any layout, full screen, the soul display's shrink)
  let lastW = 0;
  if (window.ResizeObserver) new ResizeObserver(() => { const w = bar.clientWidth; if (w !== lastW) { lastW = w; refit(); } }).observe(bar);
  // a control shown or hidden (the Video chip, Transcript, Oscilloscope, the soul's keys, the light form's mark)
  if (window.MutationObserver) new MutationObserver(refit).observe(bar, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { open = false; bar.removeAttribute('data-open'); syncMore(); if (more) more.focus(); } });
  fit();
  return { fit: refit, form: () => form, relabel() { syncMore(); refit(); } };
}
