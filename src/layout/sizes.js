// The layouts' state without the DOM (layouts-and-navigation D1, D2): the three layouts, the stored sizes per layout,
// their limits by window size, the starting sizes and the migration of the code column's old keys. Checked in Node by
// tools/check-layouts.cjs --only data.
export const LAYOUTS = ['l1', 'l2', 'l3'];
export const LAYOUT_KEY = 'coding-misk-layout';
export const SIZES_KEY = 'coding-misk-layout-sizes';
// the old code column keys, read once into L1's sizes (D2)
export const OLD_CODE_W = 'coding-misk-code-w', OLD_CODE_HIDDEN = 'coding-misk-code-collapsed';
// below this window width every layout shows the stacked form: stage, tab and code in one column (D1)
export const STACK_BELOW = 920;
// the page's side padding (16 px each side), a handle's track and the tab's minimum width (D2)
export const PAD = 32, HANDLE = 20, TAB_MIN = 560, CODE_MIN = 320;
// the size each handle sets, per layout: [layout, size] → the CSS variable and the axis (x: a column, y: a row)
export const SIZE_VARS = { stageH: '--stage-h', codeW: '--code-w', sideW: '--side-w', bandH: '--band-h' };
export const HANDLE_SIZE = { l1: { row: 'stageH', col: 'codeW' }, l2: { row: null, col: 'sideW' }, l3: { row: 'bandH', col: null } };

export const layoutOf = v => (LAYOUTS.includes(v) ? v : 'l1');
// the layout shown at a window width: the stacked form under STACK_BELOW, else the chosen one
export const effectiveLayout = (layout, width) => (width < STACK_BELOW ? 'stack' : layoutOf(layout));

const num = v => (Number.isFinite(v) && v > 0 ? Math.round(v) : null);
const blank = () => ({ l1: { stageH: null, codeW: null, codeHidden: false }, l2: { sideW: null, codeHidden: false }, l3: { bandH: null, codeHidden: false } });
// a stored value → the sizes of the three layouts (unknown fields dropped, sizes positive whole pixels or null: the
// layout's starting size)
export function normalizeSizes(v) {
  const out = blank();
  if (!v || typeof v !== 'object') return out;
  for (const l of LAYOUTS) {
    const s = v[l]; if (!s || typeof s !== 'object') continue;
    for (const k of Object.keys(out[l])) out[l][k] = k === 'codeHidden' ? s[k] === true : num(s[k]);
  }
  return out;
}
// the first start after the change: no sizes stored yet, the old code width becomes L1's code width and the old hidden
// code the hidden code of every layout (D2, Migration Plan). get(key) → the stored value or null
export function migrateSizes(get) {
  const cur = get(SIZES_KEY);
  if (cur && typeof cur === 'object') return { sizes: normalizeSizes(cur), migrated: false };
  const out = blank(), w = num(get(OLD_CODE_W)), hidden = get(OLD_CODE_HIDDEN) === true;
  if (w) out.l1.codeW = w;
  for (const l of LAYOUTS) out[l].codeHidden = hidden;
  return { sizes: out, migrated: true };
}
// the limits of a size at a window size (D2): code at least 320 px and at most half the window, the tab at least 560 px
// (it wins when the window shrinks); the stage at least 160 px high (the band, with its bar, 200 px) and at most half
// the window's height
export function limits(kind, win) {
  const w = win.w, h = win.h;
  if (kind === 'codeW' || kind === 'sideW') return [CODE_MIN, Math.max(CODE_MIN, Math.floor(Math.min(w / 2, w - PAD - HANDLE - TAB_MIN)))];
  if (kind === 'stageH') return [160, Math.max(160, Math.floor(h / 2))];
  if (kind === 'bandH') return [200, Math.max(200, Math.floor(h / 2))];
  return [0, Infinity];
}
export const clampSize = (kind, v, win) => { const [a, b] = limits(kind, win); return Math.max(a, Math.min(b, Math.round(v))); };
// the starting size of each handle (the size a double click puts back): the stage as today (42 % of the window's
// height between 240 and 460 px), the code at 42 % of the page, L2's column 520 px, L3's band 300 px (the mockup's
// measures, measures-handles.json)
export function startSize(kind, win) {
  if (kind === 'stageH') return clampSize(kind, Math.min(460, Math.max(240, win.h * 0.42)), win);
  if (kind === 'codeW') return clampSize(kind, Math.max(360, (win.w - PAD) * 0.42), win);
  if (kind === 'sideW') return clampSize(kind, 520, win);
  if (kind === 'bandH') return clampSize(kind, 300, win);
  return 0;
}
// the size in use: the stored one within today's limits, or the starting size
export const sizeNow = (sizes, layout, kind, win) => { const v = sizes[layout] && sizes[layout][kind]; return v ? clampSize(kind, v, win) : startSize(kind, win); };
