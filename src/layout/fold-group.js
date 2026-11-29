// The collapsible head of a group (ui-polish-help-voices-complexity D3): a native <details> whose <summary> holds a
// chevron on the left, the group's name, and, when closed, a one-line summary and an accent dot (something waiting).
// Opening and closing only toggle the element: nothing is redrawn (the radio console stays as it is, #82). The state
// lives in coding-misk-voice-folds, the store of the voices' folded parts: a head marked data-vfold-closed is stored
// `true` when closed (absent: open), so it opens the first time; src/main.js's toggle listener writes it. Made for the
// Voices groups; any console group can take it later (phase 2 of #96).
export const FOLDS_KEY = 'coding-misk-voice-folds';

// whether a head was left closed (in this browser)
export function foldClosed(id) {
  try { return !!(JSON.parse(localStorage.getItem(FOLDS_KEY) || '{}') || {})[id]; } catch (e) { return false; }
}

// o: id (its key in the store), label (the name, plain text), summary (plain text shown when closed), dot (bool) and
// dotTip, body (html), cls (more classes), attrs ({ name: value } on the details), labelId (the name's id, for a
// group labelled by it), labelTip, chevron (the drawn icon), esc
export function foldGroup(o) {
  const esc = o.esc, open = !foldClosed(o.id);
  const attrs = Object.entries(o.attrs || {}).map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
  const dot = o.dot ? `<span class="fg-dot" role="img" aria-label="${esc(o.dotTip || '')}" title="${esc(o.dotTip || '')}"></span>` : '';
  return `<details class="fold-group${o.cls ? ` ${o.cls}` : ''}" data-vfold="${esc(o.id)}" data-vfold-closed${open ? ' open' : ''}${attrs}>`
    + `<summary class="fg-head">${o.chevron || ''}<span class="lbl fg-name"${o.labelId ? ` id="${esc(o.labelId)}"` : ''}${o.labelTip ? ` title="${esc(o.labelTip)}"` : ''}>${esc(o.label)}</span>`
    + `<span class="fg-sum">${esc(o.summary || '')}</span>${dot}</summary>`
    + `<div class="fg-body">${o.body}</div></details>`;
}
