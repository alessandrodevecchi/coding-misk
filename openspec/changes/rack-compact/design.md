# Design

## D1. The row

`deviceHtml` draws a `.dev-row` and a `.dev-body`. The row, left to right: the switch (`data-dev-on`), the name, the small graph (`data-dev-mini`, `graphHtml`'s `mini` size, drawn by `renderDeviceGraph` and moved by `tickGraphs`), the main control (`.dev-main`), its value, then `.dev-tools`: up, down, details (`data-dev-open`, `aria-expanded`, `aria-controls`) and remove, as drawn icons. On desktop the row is one line, about 50 px.

The record dot of the live bus (`knobs-in-note`) goes first in `.dev-tools`, before the up arrow; the grid keeps a free column for it.

## D2. Main control

Movement devices use `knob`. `DEVICES` gets `main` for the others: echo count, off semitones, ply times, degrade amount, seg steps, delay amount, reverb amount, distort amount, shape amount, crush bits, coarse amount, phaser depth, tremolo depth, vowel vowel, hpf and lpf cutoff, fm index, fold amount, ring amount, pan position, adsr sustain. `mainArg(name)` returns `knob || main || null`. A number is a range input, a choice is a menu; both keep `data-dev-arg`, so the existing handlers write the value and redraw. The movement knob keeps its drawn live mark. In the hardware theme the range becomes a 40 px knob (hardware analysis H2), so the row stays about 52 px; the other knobs keep their size.

## D3. Details

The body holds the large graph (`data-dev-graph`, `card` size; the Gate's click handler is unchanged), the other values in the existing grid, the Path's preset and summary, the order buttons on a phone, and the code line (`data-dev-code`). It is drawn even when closed (`hidden`), so `syncRack` writes the code and the graph either way; the graph's `ResizeObserver` draws it again at its width when it opens.

## D4. Open state

`localStorage['coding-misk-rack-open']` maps `<song id>:<track id>` to an array of booleans, one per rack index. Moving a device swaps its flag, removing one drops it, adding one sets it alone to true. No memory means closed. The state is not in the song file. "Open all / Close all" sets every flag; its label says "Close all" when every device is open.

## D5. Empty rack and map

An empty rack is one flex line: "Rack", the map button, "no devices" and the add menu pushed right. The map's device list and its two comparisons are two columns each (one under 560 px).

## D6. Phone

Under 560 px the row is a grid: switch, name, value and tools on the first line, the graph on the second, the main control on the third. Icons and the switch get a 44 px touch area; the up and down icons hide and two buttons in the details take their place.

## Rejected

- Variant B (graph full width under the row): more height on desktop (472 px for four devices against 224); the owner chose A.
- Open state in the song file: it is a view preference, and songs are shared.
