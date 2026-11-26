# Proposal

## Why

The hardware theme costs hundreds of pixels where neon does not: a knob control is 90 px tall against 41-57 px for a slider, the Radio stacks label, value and knob (132 px against 46), a phone fits one knob per row with about 200 px empty beside it, menus wrap to two lines, and the player bar is 60 px instead of 52. The UI analysis of 2026-11-26 (`hardware.md`) tried four fixes (H1-H4); the owner approved them on 2026-11-26 with two additions: some knobs become the theme's fader where it reads better, and the empty space around knobs shrinks (#95).

## What Changes

- **H1, knob beside its label:** in the hardware theme a knob control is a grid: the knob on the left, the label and the amber display on the right. Control grids get columns of at least 150 px on desktop and 124 px on a phone, two per row on a phone. The Radio's controls lose their column layout.
- **H2, 40 px knob on a phone:** the same size as the compact rack row's knob, with a smaller display and menu text.
- **H3, menus on one line:** an amber menu never wraps; a long choice ends with an ellipsis.
- **H4, player bar back to 52 px:** the amber display gets thinner padding so it still clears the bar's edges.
- **Less empty space around knobs:** no auto margin above and below the disc, smaller gaps between the knob, the label and the display.
- **Some knobs become faders:** the track panel's Volume (and its end value) and the Patterns tab's Tempo use the hardware fader. Knobs stay the main control everywhere else.
- **Round 2, one form per section (D8):** controls grouped by meaning (Filter next to its movement), knob clusters in the track panel with Volume a knob again, fader rows on a phone, horizontal faders with an amber display in the rack, the section cards and the Make rows, vertical faders for the console mixer, plain sliders drawn as the theme's fader.
- **Unchanged:** discs, coloured rings, amber displays, LEDs, panels and screws; neon and light themes; the hidden range inputs keep state and keyboard.

## Capabilities

### New Capabilities

- `app/hardware-compact`: how the hardware theme lays out knobs, faders, menus and the player bar.

### Modified Capabilities

None.

## Impact

- `src/style.css` (rules under `:root[data-ui="hw"]` only, plus `display: contents` for the groups), `src/hardware.js` (a knob and a fader on one input), `src/main.js` and `src/library/patterns-tab.js` (`data-fader` attributes, the track panel's groups).
- Checks: `tools/test-hardware-theme.cjs` (the Volume fader, a knob drag in the new layout).
- Docs: `docs/DESIGN-SYSTEM.md` (hardware theme), DEVLOG, CHANGELOG.
