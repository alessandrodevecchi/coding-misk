# Proposal

## Why

The rack with graphs (`rack-graphs`) shows every device open: four devices make the rack 870 px tall on desktop and 1355 px on a phone (1216 and 2046 px in the hardware theme), and the default song opens four tracks with a rack. The owner compared three shapes in the UI analysis of 2026-11-26 (P9) and chose variant A, "compact row", on 2026-11-26 (#95).

## What Changes

- **Compact row:** each device is one row: on/off switch, name, a small live graph (the graphs' `mini` size, with its playhead), the device's main control with its value, and drawn icons for up, down, details and remove.
- **Details:** the details icon opens the device under its row: the large graph with its labels (the Gate's clickable steps there), the other values, presets and the Strudel code. Each device remembers whether it is open, per song and track, in the browser.
- **New device opens:** a device just added opens and the others of the rack close. The rack's header has one "Open all / Close all" command.
- **Main control for every device:** movement devices keep their main knob (`knob`); every other device with values gets one (`main`), for example Envelope → Sustain, Low-pass → Cutoff, Echo → Count. Devices with no values (Reverse, Stereo reverse) show "no values".
- **Empty rack on one row:** the title, the map button, "no devices" and the add menu share one line.
- **Smaller module map:** two columns and the two comparisons side by side, still inside the page.
- **Phone:** the row wraps to name, graph and knob lines with 44 px controls; the order arrows move into the details.
- **Hardware theme:** the main knob is a small knob in the row.
- **Out of scope:** variant B (graph at full width under the row), the radio track card, the record dot of the live bus (`knobs-in-note`, its place in the row is reserved).

## Capabilities

### New Capabilities

- `app/rack-compact`: the compact row, details and their memory, the main control of every device, the empty rack, Open all / Close all.

### Modified Capabilities

- `app/device-graphs` (open change `rack-graphs`): a movement graph sits in the details (large) and in the row (small) instead of under the main knob.

## Impact

- `src/main.js` (device row, details, open state, empty rack, header command), `src/song/rack.js` (`main` of each device), `src/style.css`, `src/i18n.js`, `src/guide.js`.
- Checks: `tools/check-device-graphs.cjs` and `tools/check-live-knobs.cjs` open the details where they need them and check the row; `check:device-graphs` checks that every device with values has a main control.
- Docs: knowledge (`decisions`), DEVLOG, CHANGELOG.
