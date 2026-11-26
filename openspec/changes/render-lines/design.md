## Context

Render styles (`widget-render-styles`, `denser-renders`) are passes over the finished frame in `src/visuals/render-styles.js`: the frame is scaled down on the GPU to a work picture, read back, changed by a pure pixel function and drawn back over the canvas. Work sizes come from `src/visuals/density.js` and depend only on the picture's size, the ratio, the Density and the light form. ASCII and Terminal are drawn natively on the widget looks; every other render is a pass on every look.

## Decisions

**D1. Name and place.** Key `lines`, shown "Lines" (en) and "Linee" (it), last in `RENDERS`. Not native: a pass on every look, the widget looks and "Claude" included. The name is neutral; the study's source brand is never named in the repo.

**D2. Lines from light, one pass.** The work picture's light `L` (the look's gain and black point, the 1-bit light table) minus its 5×5 box blur `B` (two sliding sums, integers): `v = L − B`.
- `v` above the strong threshold: a line in ink; in the accent colour when `L` itself is near full light (the hottest strokes: a wave, the sun's rim, a flash).
- `v` above the faint threshold only: a dim grey line (the study's grey grid lines). The dark side of a bright stroke stays ground, so lines get no halo.
- else the screen's ground.
A thin bright stroke gives one line (not two edges as a gradient would), a large bright shape gives its outline, a flat area stays black: sparse by construction. No state, no random numbers.

**D3. Work size.** A line about 1.6 logical pixels wide at every output: the work pixel is `1.6 × dpr × density` device pixels (×1.5 in the light form), at least 1 device pixel, the work picture capped at 0.6 M pixels (`LINES_CAP`). A 1080p video (ratio 1.5) works at 800×450, a 9:16 fragment at 253×450. The picture goes back with bilinear smoothing, (bilinear), so the lines stay smooth rather than blocky.

**D4. Colours** (`LINE_COLOURS`): neon ground `#0a0a0a`, ink `#f0f0ea`, faint `#2c2c2a`, accent `#ff6a2b`; hardware ground `#1b1306`, ink `#ffb347`, faint `#4a3412`, accent `#fff0d0`. The light app theme draws the stage as neon (the stage stays dark).

**D5. Dot-matrix readout.** After the pass, from the frame's information (`info()`, the same as Terminal's): the bar and the song's bars (`33/64`) and the tempo (`124`) in a 5×7 dot font, four beat dots with the current one in the accent colour, at the bottom right (bottom left when Code over takes the right side). Dot pitch: the short side in device pixels / 135, at least 2. On a small plate (the ground, a faint rounded border), drawn once on a small canvas and copied while it stays the same. Nothing drawn without a bar.

**D6. Budget.** The pass at 1080p within 4 ms over Normal (the budget of 1-bit, LED, ASCII and Terminal); the phone light form within 12 ms with the CPU slowed 4×. The automatic light form applies as for the other passes.

## Risks

- Busy looks (Pixel's dither, Edgerunners' halftone) give more lines than the calm ones; the faint threshold keeps their texture grey, not white.
- Text on the widget looks becomes outlined letters; readable at 1080p, less so on a small stage.
