// Contrast check of the ALU app theme's tokens (theme-alu D7), no browser: reads src/theme-alu.css and, for the light
// set and the dark variant, checks body text (7:1 on the main grounds), muted, accent, role and warning text (4.5:1),
// text on the accent fill, on the dark key and on the orange key (4.5:1), the borders of controls (3:1), the screens'
// text on the screen ground (4.5:1); the --dk-* tokens must equal neon's base values in src/style.css, so the stage,
// the video and the Neon code theme do not change in ALU. The green and orange key caps of the study are under 3:1 on
// the light recess (known, not used as the only signal) and are only printed.
// Usage: node --no-warnings tools/check-alu-theme.mjs [--table]
import fs from 'node:fs';
import { THEME_SWATCH, SWATCH_SOURCE } from '../src/theme-tiles.js';
import { UIS } from '../src/theme-pick.js';

const table = process.argv.includes('--table');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const alu = strip(fs.readFileSync(new URL('../src/theme-alu.css', import.meta.url), 'utf8'));
const style = strip(fs.readFileSync(new URL('../src/style.css', import.meta.url), 'utf8'));
let failed = 0;
const check = (ok, name, extra = '') => { if (!ok || table) console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };

const vars = (css, sel) => {
  const out = {};
  const re = /([^{}]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(css))) if (m[1].trim() === sel) for (const [, k, v] of m[2].matchAll(/--([\w-]+)\s*:\s*([^;]+);?/g)) out[k] = v.trim();
  return out;
};
const hex = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const lum = c => { const [r, g, b] = hex(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const isHex = v => /^#[0-9a-f]{3,6}$/i.test(v || '');

const light = vars(alu, ':root[data-ui="alu"]');
const dark = { ...light, ...vars(alu, ':root[data-ui="alu"][data-alu="dark"]') };
const neon = vars(style, ':root');
check(isHex(light.bg) && isHex(light.ink) && isHex(dark.bg) && dark.bg !== light.bg, 'the light and dark sets are read', `${Object.keys(light).length} tokens`);
check(vars(alu, ':root[data-ui="alu"][data-look]').a1 === 'var(--alu-a1)', 'the looks keep ALU\'s one accent');

for (const [where, T] of [['light', light], ['dark', dark]]) {
  const grounds = { bg: T.bg, panel: T.panel, panel2: T.panel2, key: T['alu-key'] };
  const need = (fg, name, min, on = grounds) => { for (const [g, c] of Object.entries(on)) { const r = ratio(fg, c); check(r >= min, `${where}: ${name} on ${g}`, `${r.toFixed(2)}:1, at least ${min}`); } };
  need(T.ink, 'ink', 7);
  for (const k of ['muted', 'a1', 'a2', 's1', 's2', 's3', 's4', 'danger', 'rec', 'info', 'charge']) need(T[k], k, 4.5);
  // pressed segments and chips: --panel on --ink; the main key: light ink on the dark key; text on an accent fill
  const fills = [['panel', 'ink', 'pressed segment'], ['alu-keydi', 'alu-keyd', 'dark key and lit clip'], ['on-accent', 'a1', 'text on the accent fill'],
    ['alu-fill-ink', 'alu-fill', 'the orange key'], ['on-accent', 's2', 'mute'], ['on-accent', 's3', 'solo']];
  for (const [fg, bg, name] of fills) { const r = ratio(T[fg], T[bg]); check(r >= 4.5, `${where}: ${name}`, `${r.toFixed(2)}:1`); }
  for (const k of ['ctl-line', 'chip-line']) need(T[k], `${k} (controls)`, 3, { bg: T.bg, panel: T.panel, panel2: T.panel2 });
  // the screens: text and dim text on the black glass, the four colours as text
  for (const k of ['alu-scr-ink', 'alu-scr-dim', 'alu-s1', 'alu-s2', 'alu-s3', 'alu-s4']) { const r = ratio(T[k], T['alu-scr']); check(r >= 4.5, `${where}: ${k} on the screen`, `${r.toFixed(2)}:1`); }
  // known from the study: the coloured caps on the recess (only printed)
  if (table) for (const k of ['alu-e1', 'alu-e2', 'alu-e3', 'alu-e4']) console.log(`info  ${where}: ${k} cap on panel2 ${ratio(T[k], T.panel2).toFixed(2)}:1 (a dark rim and a written value)`);
}
// the dark tokens equal neon's
for (const k of ['bg', 'panel', 'panel2', 'line', 'ink', 'muted', 'a1', 'a2']) check(light[`dk-${k}`] === neon[k], `--dk-${k} equals neon's --${k}`, `${light[`dk-${k}`]} vs ${neon[k]}`);
check(light['dk-s3'] === neon.s3, '--dk-s3 equals neon\'s --s3');
// the theme tiles' swatches (D14): one per theme, each value the token it copies
check(UIS.every(u => THEME_SWATCH[u] && SWATCH_SOURCE[u]), 'every theme has a swatch and its source', UIS.join());
for (const u of UIS) {
  const [file, sel, map] = SWATCH_SOURCE[u];
  const css = strip(fs.readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8'));
  const T = u === 'grafite' ? { ...vars(css, SWATCH_SOURCE.alu[1]), ...vars(css, sel) } : vars(css, sel);
  for (const [k, tok] of Object.entries(map)) check((T[tok] || '').toLowerCase() === THEME_SWATCH[u][k].toLowerCase(), `swatch ${u}.${k} equals --${tok} of ${sel}`, `${THEME_SWATCH[u][k]} vs ${T[tok]}`);
}
console.log(failed ? `${failed} failed` : 'ALU theme tokens: all passed (light and dark)');
process.exit(failed ? 1 : 0);
