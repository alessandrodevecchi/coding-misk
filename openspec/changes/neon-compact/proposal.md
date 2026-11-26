# Proposal

## Why

After the hardware theme's second round (`hardware-compact` D8) the owner compared it with neon on a phone (2026-11-26): neon is now much longer. In the Hook track panel every setting takes a whole row with its label above, so the panel is 719 px tall at 390 px against 376 px in the hardware theme. The same happens in the section view, the voices' Sound parts, the New song panel and the Patterns tab. The owner wants the same per-section criterion applied to neon (and to light, which shares neon's layout), each choice with its reason, and neon's look kept (#95).

## What Changes

- **Track panel:** neon and light use the hardware theme's groups by meaning. On desktop the grid of four stays, in the groups' order, so Filter movement sits next to Filter. On a phone each group is a block; a value is one row (label, ↗, slider, value), two menus share a row, a lone menu sits beside its label.
- **Lists of rows with one value:** the section view's cards, the rack's Details, the voices' Sound parts, the Make rows' Energy and the pattern's Tempo show label, slider and value on one line.
- **Rack row on a phone:** the small graph and the main value share a line.
- **New song panel on a phone:** Chaos, Energy and Complexity one row each.
- **Patterns tab on a phone:** two menus per row.
- **Menus** in a control stay on one line.
- **Unchanged:** neon's and light's colours, sliders, chips and cards; the hardware theme; the Radio's controls, mixer and track card, Settings, the FM lab and Decode, which are already one line per value or explained rows.

## Capabilities

### New Capabilities

- `app/neon-compact`: how neon and light lay out the controls of each section.

### Modified Capabilities

None.

## Impact

- `src/style.css` (rules under `:root:not([data-ui="hw"])`), `src/main.js` (each grouped control carries its place in the grouped order, `--g`).
- Checks: the hardware checks must not change; the light theme's contrast check covers the new layout.
- Docs: `docs/DESIGN-SYSTEM.md`, DEVLOG, CHANGELOG.
