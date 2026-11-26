# Proposal

## Why

In the hardware theme a check box and a radio button look almost alike, so "on or off" and "one of these" are hard to tell apart, and an option lit in the visual's magenta reads like an error. Two visual studies of 2026-11-26 (`notes/ui-analisi-2026-11-26/hw-spunte/`, `hw-spunte-2/`) tried five pairs; the owner chose on 2026-11-26 (#95):

- a check box is a square key, raised when off, pressed and lit when on: filled with amber, the tick dark;
- a radio button is a round dot, and the dots of one group sit in one dark strip, so the group reads as "one of these" (the S2 strip of round 2 was misaligned and broke when a row wrapped at 390 px: fixed here);
- checks and radios are amber whatever the visual, like the LCD values;
- a Settings option «Tutto ambra» turns every accent of the HW page amber, the stage's drawings keep their colours;
- a Settings option lets check boxes be levers (slide switches) instead of keys.

## What Changes

- **HW check box, keys (default):** off a raised rubber key; on the key sinks and lights amber with a dark tick.
- **HW check box, levers (option):** a slide switch, knob left when off, right over an amber window when on.
- **HW radio:** a round socket with an amber dot when chosen; the radio rows of a group are wrapped in a `.rx-group` (`role="radiogroup"`) and one strip runs from the first dot to the last, centred on the dots, at any width.
- **Colour:** lit checks and radios use the LCD amber in HW. «Tutto ambra» (Settings → Appearance, HW only) maps `--a1` and `--a2` to amber on the page; videos, the stage's drawings, the stage widgets and the Neon code theme keep the visual's colours.
- **«Spunte: tasti / levette»** (Settings → Appearance, HW only).
- **ALU:** the same key, dot and strip in ALU's own tokens (orange key, no glow), a small CSS addition. No options.
- **Unchanged:** the Decode list's LCD selection (`.dcl-sel`), `.vswitch`, chips with `role="radio"`, neon and light.

## Capabilities

### New Capabilities

- `app/hw-checks`: how check boxes and radio buttons look in the hardware and ALU themes, and the two HW options.

### Modified Capabilities

None.

## Impact

- `src/style.css` (rules under `:root[data-ui="hw"]` and the strip), `src/theme-alu.css`, `src/main.js` (two options, the Fragments radio group, the attributes on `<html>`), `src/radio/radio.js` (the export radio group), `src/settings/settings.js`, `src/settings/sections.js`, `index.html` (the attributes before the app starts), `src/sounds/fm-draw.js` (reads the page's accent), `src/i18n.js`, `src/guide.js`.
- Checks: `tools/check-settings.cjs`, `tools/test-hardware-theme.cjs`.
- Docs: `docs/DESIGN-SYSTEM.md`, `docs/knowledge/`, DEVLOG, CHANGELOG.
