# Proposal

## Why

The UI analyses of 2026-11-12 and 2026-11-26 (#44, P1) found buttons that mix drawn icons with about 25 text symbols (▶ ■ ❚❚ ⏮ ⏭ ⬇ ✂ ⚙ ⚗ ☰ ▦ ▣ ★ ◉ ▲ ▼ ⇥), which every system draws its own way and some draw as emoji; 36 control heights and 12 radii; disabled buttons at opacity 0.4 (contrast 3.45:1); text down to 7 px; "bar 1 / 222" in the Italian player bar; no skip link, no `main`, no `h1`, and arrow keys only on some tab rows. The owner approved P1 on 2026-11-26 (#95).

## What Changes

- **Drawn icons:** the text symbols on buttons become drawn icons from `src/icons.js` (one 16 × 16 grid, stroke about 1.5, `currentColor`). Labels in `src/i18n.js` lose their leading symbol; the icon is drawn next to the text. Tooltips and accessible names no longer start with a symbol.
- **Three control heights:** small 28 px (dense rows, timeline, chips), normal 36 px (every action and field), large 44 px (Play and controls on a phone). Icons 14, 16 and 18 px.
- **Four radii:** 4 px controls, 8 px rows and inner boxes, 14 px cards, full for pills and Play. Marks under 4 px (bars, LEDs, steps) are not controls and keep theirs.
- **Six text sizes:** 30, 17, 14, 13, 12, 11 px, as CSS tokens; no interface text under 11 px. Readouts that imitate a device (LCDs, the Soul display) keep their own.
- **Uniform states:** hover, keyboard focus (the app's ring, `--a2`), primary, on (`aria-pressed`: accent border and a light accent fill) and disabled (no fill, muted text at full opacity, contrast at least 4.5:1) for buttons, chips and player buttons.
- **One word per thing:** the Italian player bar says "battuta 1 / 222", like the stage.
- **Keyboard:** "Skip to content" as the first Tab stop, the tab column is the page's `main`, one `h1` (visually hidden) that names the open tab, Left / Right / Home / End on every row of tabs (`role="tablist"`) and on the two mode buttons.
- **Out of scope:** the shell layout (P3), one place to play (P4: the duplicate Play in Decode and the Radio's transport stay), the compact rack's own icons (already drawn), device imitations (Soul shells, LCDs, pads).

## Capabilities

### New Capabilities

- `app/controls-polish`: drawn icons on buttons, control heights, radii, text sizes, uniform states, skip link, `main`, `h1`, arrow keys on tab rows.

## Impact

- `src/style.css`, `src/theme-light.css` (tokens, sizes, states), `src/icons.js` (new icons), `index.html` (skip link, `main`, `h1`, icons in static buttons), `src/i18n.js` (labels without symbols, `skipToContent`, Italian `pbBar`), the modules that render the affected buttons (`src/main.js`, `src/radio/radio.js`, `src/library/*.js`, `src/sounds/browser.js`, `src/decode/*.js`, `src/video/video.js`), `src/guide.js` (cards that name the symbols).
- No module moves and no change to boot or imports (parallel work: `perf/95-lazy-load`, `feat/95-knobs-in-note`).
- Checks: browser checks that find buttons by a symbol in their text are updated; `check:guide`, `check-light-theme`, `check-device-graphs`, `check-live-knobs`, `check-settings`, `check-player` pass.
