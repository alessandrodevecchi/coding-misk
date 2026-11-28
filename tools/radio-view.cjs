// The Radio's views in the browser checks (layouts-and-navigation D10, design "Risks": selectors in checks).
// The Radio's parts live in three views (Console, Program, History); a part in a hidden view is not visible, and the
// on-air parts in it are not drawn. follow(page) makes the page's selector methods (click, fill, isVisible, innerText,
// $eval, …) open the view that holds the selector's element for the call, then bring back the view the page was on
// (most checks read the Console inside evaluate()); a selector outside the Radio's views is left alone.
// radioView(page, id) opens a view by hand (for checks that query the page inside evaluate()).
const METHODS = ['click', 'dblclick', 'tap', 'fill', 'type', 'press', 'check', 'uncheck', 'selectOption', 'hover', 'focus', 'dispatchEvent', 'setInputFiles',
  'isVisible', 'isHidden', 'isEnabled', 'isDisabled', 'isChecked', 'innerText', 'innerHTML', 'textContent', 'inputValue', 'getAttribute',
  '$eval', '$$eval', '$', '$$', 'waitForSelector'];
// in the page: the element's view, opened when it is hidden (a Playwright-only selector throws and is left alone); an
// element not drawn yet (a part of a view never shown) is found by the selector's leading parts ("#radio-steer …")
function openOf(sel) {
  try {
    const q = s => { try { return document.querySelector(s); } catch (e) { return null; } };
    let el = q(sel);
    if (!el && !sel.includes(',')) { const parts = sel.trim().split(/\s+/); for (let k = parts.length - 1; k > 0 && !el; k--) el = q(parts.slice(0, k).join(' ')); }
    const v = el && el.closest('[data-radio-view]'), r = globalThis.codingMiskRadio;
    if (v && v.hidden && r && r.view) { const was = r.currentView; r.view(v.dataset.radioView); return was; }
    // not in the page at all while the Radio is open: a part of a view not drawn yet (drawn only when shown), so each
    // other view is tried, the Console first
    const tab = document.getElementById('tab-radio');
    // (only for selectors that name a Radio part, so a check polling for a toast does not turn the views over)
    if (!el && r && r.view && tab && !tab.hidden && /radio|steer|curve|data-cmd|profile-now|comp-|trial|hist|card|mix|sp-|lane|seed|knob|dice/i.test(sel)) {
      const was = r.currentView;
      for (const id of ['console', 'program', 'history']) { if (id === was) continue; r.view(id); if (q(sel)) return was; }
      r.view(was);
    }
  } catch (e) { /* not a CSS selector */ }
  return null;
}
function follow(page) {
  if (page.__radioViews) return page;
  page.__radioViews = true;
  for (const m of METHODS) {
    const orig = page[m];
    if (typeof orig !== 'function') continue;
    page[m] = async function (sel, ...rest) {
      if (typeof sel === 'string') {
        const was = await page.evaluate(openOf, sel).catch(() => null);
        if (was) {
          await new Promise(r => setTimeout(r, 120));
          // the view the page was on comes back after the call (most checks read the Console with evaluate())
          try { return await orig.call(page, sel, ...rest); } finally { await page.evaluate(v => globalThis.codingMiskRadio && globalThis.codingMiskRadio.view(v), was).catch(() => {}); }
        }
      }
      return orig.call(page, sel, ...rest);
    };
  }
  return page;
}
async function radioView(page, id) {
  await page.evaluate(v => globalThis.codingMiskRadio && globalThis.codingMiskRadio.view(v), id);
  await new Promise(r => setTimeout(r, 150));
}
module.exports = { follow, radioView };
