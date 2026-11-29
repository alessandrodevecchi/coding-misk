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
// the size each handle sets, per layout: [layout, handle] → the size it sets (its CSS variable in SIZE_VARS). The four
// handles: row (L1's stage height, L3's band height), col (L1's code width, L2's column width), splitY (L2's stage
// height inside the column, over the code) and splitX (L3's stage width inside the band, beside the code)
export const SIZE_VARS = { stageH: '--stage-h', codeW: '--code-w', sideW: '--side-w', bandH: '--band-h', splitH: '--split-h', splitW: '--split-w', pinStageH: '--pin-h', pinBandH: '--pin-h' };
export const HANDLE_SIZE = {
  l1: { row: 'stageH', col: 'codeW', splitY: null, splitX: null },
  l2: { row: null, col: 'sideW', splitY: 'splitH', splitX: null },
  l3: { row: 'bandH', col: null, splitY: null, splitX: 'splitW' },
};
// pinning (D2): L1 pins the stage, L3 the band; pinned, the row handle sets a size of its own (L1: the stage's drawing,
// L3: the band), starting at about 220 px of drawing; L2's column is always in view and has no pin
export const PIN_SIZE = { l1: 'pinStageH', l3: 'pinBandH' };
export const PIN_START = 220;
export const canPin = layout => !!PIN_SIZE[layout];
// the size the row handle sets in a layout now: the pinned size while pinned, else the layout's own
export const rowKind = (sizes, layout) => (sizes[layout] && sizes[layout].pinned && PIN_SIZE[layout]) || HANDLE_SIZE[layout].row;
// the sizes a layout uses for its CSS variables (the pinned size only while pinned)
export const kindsOf = (sizes, layout) => [...new Set([...Object.values(HANDLE_SIZE[layout]).filter(Boolean), ...(sizes[layout] && sizes[layout].pinned && PIN_SIZE[layout] ? [PIN_SIZE[layout]] : [])])];
// the stage bar's height (the band's drawing is the band minus the bar) and the room L2's column keeps for the header,
// the player bar and the code under the stage (D2)
export const BAR_H = 46, L2_KEEP = 426;
// L2: the stage inside the column from 160 to 450 px high; L3: the stage from 40 % to 75 % of the band's width, at
// least 240 px, and the code beside it at least 320 px (D1, D2)
export const SPLIT_H = [160, 450], SPLIT_W = [0.4, 0.75], SPLIT_STAGE_MIN = 240;

export const layoutOf = v => (LAYOUTS.includes(v) ? v : 'l1');
// the layout shown at a window width: the stacked form under STACK_BELOW, else the chosen one
export const effectiveLayout = (layout, width) => (width < STACK_BELOW ? 'stack' : layoutOf(layout));

const num = v => (Number.isFinite(v) && v > 0 ? Math.round(v) : null);
// per layout: its sizes (null: the starting size), the code and the stage hidden (D2), pinned and the pinned size (L1, L3)
const FLAGS = ['codeHidden', 'stageHidden', 'pinned'];
const blank = () => ({
  l1: { stageH: null, codeW: null, codeHidden: false, stageHidden: false, pinned: false, pinStageH: null },
  l2: { sideW: null, splitH: null, codeHidden: false, stageHidden: false },
  l3: { bandH: null, splitW: null, codeHidden: false, stageHidden: false, pinned: false, pinBandH: null },
});
// a stored value → the sizes of the three layouts (unknown fields dropped, sizes positive whole pixels or null: the
// layout's starting size)
export function normalizeSizes(v) {
  const out = blank();
  if (!v || typeof v !== 'object') return out;
  for (const l of LAYOUTS) {
    const s = v[l]; if (!s || typeof s !== 'object') continue;
    for (const k of Object.keys(out[l])) out[l][k] = FLAGS.includes(k) ? s[k] === true : num(s[k]);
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
  if (kind === 'stageH' || kind === 'pinStageH') return [160, Math.max(160, Math.floor(h / 2))];
  if (kind === 'bandH' || kind === 'pinBandH') return [200, Math.max(200, Math.floor(h / 2))];
  if (kind === 'splitH') return [SPLIT_H[0], Math.max(SPLIT_H[0], Math.min(SPLIT_H[1], Math.floor(h / 2), h - L2_KEEP))];
  if (kind === 'splitW') {
    const band = w - PAD, a = Math.max(SPLIT_STAGE_MIN, Math.ceil(band * SPLIT_W[0]));
    return [a, Math.max(a, Math.floor(Math.min(band * SPLIT_W[1], band - HANDLE - CODE_MIN)))];
  }
  return [0, Infinity];
}
export const clampSize = (kind, v, win) => { const [a, b] = limits(kind, win); return Math.max(a, Math.min(b, Math.round(v))); };
// the starting size of each handle (the size a double click puts back): the stage as today (42 % of the window's
// height between 240 and 460 px), the code at 42 % of the page, L2's column 520 px, L3's band 300 px (the mockup's
// measures, measures-handles.json); the splits draw the stage at 16:9: in L2 at the column's width (ctx.sideW), in L3
// at the band's drawing height (ctx.bandH less the stage bar), at least 520 px wide, within their limits
export function startSize(kind, win, ctx = {}) {
  if (kind === 'stageH') return clampSize(kind, Math.min(460, Math.max(240, win.h * 0.42)), win);
  if (kind === 'codeW') return clampSize(kind, Math.max(360, (win.w - PAD) * 0.42), win);
  if (kind === 'sideW') return clampSize(kind, 520, win);
  if (kind === 'bandH') return clampSize(kind, 300, win);
  if (kind === 'pinStageH') return clampSize(kind, PIN_START, win);
  if (kind === 'pinBandH') return clampSize(kind, PIN_START + BAR_H, win);
  if (kind === 'splitH') return clampSize(kind, (ctx.sideW || startSize('sideW', win)) * 9 / 16, win);
  if (kind === 'splitW') return clampSize(kind, Math.max(520, ((ctx.bandH || startSize('bandH', win)) - BAR_H) * 16 / 9), win);
  return 0;
}
// the size in use: the stored one within today's limits, or the starting size (a split's from the size in use of its
// column or band)
export function sizeNow(sizes, layout, kind, win) {
  const v = sizes[layout] && sizes[layout][kind];
  if (v) return clampSize(kind, v, win);
  const ctx = kind === 'splitH' ? { sideW: sizeNow(sizes, layout, 'sideW', win) } : kind === 'splitW' ? { bandH: sizeNow(sizes, layout, rowKind(sizes, layout), win) } : {};
  return startSize(kind, win, ctx);
}
