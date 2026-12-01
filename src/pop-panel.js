// A small panel opened by a button (header-menu D1): the Oscilloscope panel on the stage and the top bar's theme and
// language menu. The button shows the panel's state (aria-expanded, aria-pressed); the panel closes with the button,
// its Close button, Escape and a click outside. Closed from the keyboard, focus goes back to the button.
export function popPanel({ button, panel, close, onOpen, onClose, focus }) {
  const isOpen = () => !panel.hidden;
  const set = open => {
    if (open === isOpen()) { if (open && onOpen) onOpen(); return; }
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open)); button.setAttribute('aria-pressed', String(open));
    if (open) { if (onOpen) onOpen(); if (focus) { const f = focus(); if (f) f.focus({ preventScroll: true }); } }
    else if (onClose) onClose();
  };
  const shut = () => { set(false); button.focus({ preventScroll: true }); };
  button.addEventListener('click', () => set(!isOpen()));
  if (close) close.addEventListener('click', shut);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) shut(); });
  document.addEventListener('pointerdown', e => { if (isOpen() && !panel.contains(e.target) && !button.contains(e.target)) set(false); });
  return { open: () => set(true), close: () => set(false), isOpen };
}
