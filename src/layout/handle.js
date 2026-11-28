// One handle component for the layouts (layouts-and-navigation D2): a focusable separator that sets a size by dragging,
// by 16 px with the arrow keys (Shift: 64 px), back to the starting size on a double click; it names itself and says its
// value and range. While it moves, a small tip shows the size in pixels.
// opts: axis 'x' (a column, Left / Right) or 'y' (a row, Up / Down); sign: +1 when the size grows with the pointer's
// coordinate, -1 when it shrinks; active() whether the handle works in the layout shown; label(), value(), range(),
// start(); set(px) while moving, commit() at the end, reset() on a double click.
export const STEP = 16, BIG_STEP = 64;

export function createHandle(el, o) {
  el.setAttribute('role', 'separator');
  el.setAttribute('aria-orientation', o.axis === 'x' ? 'vertical' : 'horizontal');
  el.tabIndex = 0;
  el.classList.add('lay-handle', o.axis === 'x' ? 'v' : 'h');
  let tip = el.querySelector('.lay-tip');
  if (!tip) { tip = document.createElement('span'); tip.className = 'lay-tip'; tip.setAttribute('aria-hidden', 'true'); el.appendChild(tip); }
  const showTip = on => { el.classList.toggle('on', on); if (on) tip.textContent = `${Math.round(o.value())} px`; };
  function sync() {
    const on = o.active();
    el.hidden = !on;
    if (!on) return;
    const [a, b] = o.range(), v = o.value();
    el.setAttribute('aria-label', o.label());
    el.setAttribute('aria-valuemin', String(a));
    el.setAttribute('aria-valuemax', String(b));
    el.setAttribute('aria-valuenow', String(Math.round(v)));
    if (el.classList.contains('on')) tip.textContent = `${Math.round(v)} px`;
  }
  el.addEventListener('pointerdown', e => {
    if (!o.active() || e.button !== 0) return;
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch (er) { /* a synthetic pointer */ }
    const p0 = o.axis === 'x' ? e.clientX : e.clientY, v0 = o.value();
    document.body.classList.add('lay-dragging', o.axis === 'x' ? 'lay-drag-x' : 'lay-drag-y');
    showTip(true);
    let raf = 0, last = v0;
    const move = ev => { last = v0 + o.sign * ((o.axis === 'x' ? ev.clientX : ev.clientY) - p0); if (!raf) raf = requestAnimationFrame(() => { raf = 0; o.set(last); sync(); }); };
    const up = () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; o.set(last); }
      el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      document.body.classList.remove('lay-dragging', 'lay-drag-x', 'lay-drag-y');
      showTip(false); o.commit(); sync();
    };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
  el.addEventListener('keydown', e => {
    if (!o.active()) return;
    const keys = o.axis === 'x' ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 };
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault(); const [a, b] = o.range();
      // Home: the smallest size, End: the largest
      o.set(e.key === 'Home' ? a : b); o.commit(); sync(); return;
    }
    if (!(e.key in keys)) return;
    e.preventDefault();
    o.set(o.value() + keys[e.key] * o.sign * (e.shiftKey ? BIG_STEP : STEP)); o.commit(); sync();
  });
  el.addEventListener('dblclick', () => { if (o.active()) { o.reset(); sync(); } });
  el.addEventListener('focus', () => showTip(true));
  el.addEventListener('blur', () => showTip(false));
  sync();
  return { sync, el };
}
