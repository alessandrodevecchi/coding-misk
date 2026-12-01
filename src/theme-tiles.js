// The theme picker as preview tiles (theme-alu D14): one grid, three tiles per row, rows added as themes are added,
// used by the ☰ "Theme and language" panel (data-uitheme) and by Settings → Appearance (data-set-ui). Each tile is a
// button with aria-pressed, a small swatch in the colours of the theme it stands for and the theme's name.
// The swatches cannot read another theme's custom properties (they live on <html> only while that theme is on), so
// they copy the tokens here; npm run check:alu-theme compares each value with the token it copies (SWATCH_SOURCE).
import { UIS } from './theme-pick.js';

// ground, panel, text and accent of each theme
export const THEME_SWATCH = {
  neon: { bg: '#0d0818', panel: '#160f26', ink: '#f3ecff', accent: '#ff4fa3' },
  hw: { bg: '#141416', panel: '#26262a', ink: '#e9e6de', accent: '#ffb347' },
  light: { bg: '#f5f3f8', panel: '#ffffff', ink: '#15111d', accent: '#b80f62' },
  alu: { bg: '#e6e6e2', panel: '#f3f3f0', ink: '#111110', accent: '#ff5a1f' },
  grafite: { bg: '#141414', panel: '#1d1d1c', ink: '#f0f0ea', accent: '#ff6a2b' },
};
// where each value comes from: [css file under src/, selector, token per swatch key] (for the token check)
export const SWATCH_SOURCE = {
  neon: ['style.css', ':root', { bg: 'bg', panel: 'panel', ink: 'ink', accent: 'a1' }],
  hw: ['style.css', ':root[data-ui="hw"]', { bg: 'bg', panel: 'panel', ink: 'ink', accent: 'lcd-fg' }],
  light: ['theme-light.css', ':root[data-ui="light"]', { bg: 'bg', panel: 'panel', ink: 'ink', accent: 'a1' }],
  alu: ['theme-alu.css', ':root[data-ui="alu"]', { bg: 'bg', panel: 'panel', ink: 'ink', accent: 'alu-fill' }],
  grafite: ['theme-alu.css', ':root[data-ui="alu"][data-alu="dark"]', { bg: 'bg', panel: 'panel', ink: 'ink', accent: 'alu-fill' }],
};

// the theme's name as the picker shows it (LIGHT and GRAFITE are translated)
export const themeName = (ui, t) => (ui === 'light' ? t('uiLight') : ui === 'grafite' ? t('uiGrafite') : ui.toUpperCase());
const I18N = { light: 'uiLight', grafite: 'uiGrafite' };
const CHECK = '<svg class="tt-check" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.3 5 8.7l4.6-5.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// attr: the tiles' attribute (data-uitheme or data-set-ui); cur: the active theme; t: strings;
// labelledby: the id of the row's label, or label: the group's name; i18n: put data-i18n on the translated names (static panel, renderStatic)
export function themeTiles({ attr, cur, t, labelledby = '', label = '', i18n = false }) {
  const tiles = UIS.map(ui => {
    const s = THEME_SWATCH[ui], key = i18n && I18N[ui] ? ` data-i18n="${I18N[ui]}"` : '';
    return `<button type="button" class="theme-tile" ${attr}="${ui}" aria-pressed="${ui === cur}">`
      + `<span class="tt-sw" aria-hidden="true" style="--tt-bg:${s.bg};--tt-panel:${s.panel};--tt-ink:${s.ink};--tt-accent:${s.accent}"><i class="tt-dot"></i><i class="tt-l1"></i><i class="tt-l2"></i>${CHECK}</span>`
      + `<span class="tt-name"${key}>${esc(themeName(ui, t))}</span></button>`;
  }).join('');
  return `<div class="theme-tiles" role="group"${labelledby ? ` aria-labelledby="${labelledby}"` : label ? ` aria-label="${esc(label)}"` : ''}>${tiles}</div>`;
}
