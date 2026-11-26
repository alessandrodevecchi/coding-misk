## Why

A design study of 2026-11-26 drew the stage as thin monochrome lines on a small black screen, with dot-matrix digits and one accent colour. The owner liked that stage and wants it as a way of drawing every visual, not as one more visual (`#95`).

## What Changes

- **A new render, "Lines"** (it: "Linee"), in the Render menu after Terminal: the finished frame of any look becomes thin lines on a black screen. Light shapes keep a thin outline, thin bright strokes (waves, beams, grids) stay single lines, faint detail becomes dim grey lines, and only the hottest light takes the one accent colour.
- **Dot-matrix digits:** the bar counter and the tempo drawn in a 5×7 dot font in a corner of the screen, with four beat dots, the current beat in the accent colour.
- **Everywhere the stage goes,** like the other passes: page stage, full screen, session video, fast video, fragments (9:16) and live output; Settings' render for videos and fragments lists it too.
- **Theme colours:** neon a black screen with warm white lines and an orange accent; hardware the amber LCD (amber lines, a warm white accent). The light app theme keeps the stage dark (existing rule), which gives the study's light body with a black screen.
- **Same architecture as the other passes:** a pure function of the frame, a work size from the picture's size (density, light form), the 1080p budget.
- Guide card, i18n, knowledge and both render-style checks extended.

## Capabilities

### Modified Capabilities

- `render-styles`: a seventh render, Lines.

## Impact

`src/music.js` (RENDERS), `src/visuals/render-styles.js` (the pass and the digits), `src/visuals/density.js` (work size), `src/guide.js`, `docs/DESIGN-SYSTEM.md`, `docs/knowledge/`, `tools/check-render-styles.mjs`, `tools/check-render-styles.cjs`, `tools/measure-render-density.cjs`.
