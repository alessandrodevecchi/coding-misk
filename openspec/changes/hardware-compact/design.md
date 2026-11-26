# Design

## D1. Knob beside its label (H1)

A `.ctrl` whose range input became a knob (`.ctrl:has(> .knob:not(.off))`) is a two-column grid in the hardware theme: the knob in column 1, the `.row` (label, ramp, lock, die, display) in column 2, left aligned and allowed to wrap. Anything else in the control (the ramp's end value, a note) spans both columns under them. `.ctrls`, `.drumctrls` and `.dev-args` use `repeat(auto-fill, minmax(150px, 1fr))`; under 560 px `minmax(124px, 1fr)`, so a 390 px phone fits two per row. The Radio's `.ctrls.three` and `.ctrls.four` keep their fixed column counts (about 110 px a column on a phone, 140 on desktop): the label and its die sit on top, the knob and the display side by side under them, instead of label, display and knob in a column. A knob spanning both lines was tried on desktop and dropped: the label and the die overlapped in 140 px.

## D2. Less space around a knob

The disc's `8px auto 2px` margin becomes 6 px on every side, exactly the ring that overhangs it. The row's gap becomes 2 px vertical and 6 px horizontal. A knob control on desktop is then 62 px tall (was 90), 52 px on a phone.

## D3. 40 px knob on a phone (H2)

Under 560 px every hardware knob is 40 px with the shorter pointer of the compact rack row (`.dev-main .knob`), the display 15 px and menus 17 px. The ring, the focus outline and the 52 px touch target (disc plus ring) stay.

## D4. Menus on one line (H3)

Amber menus get `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`. The full name stays in the open list and the option's text.

## D5. Player bar at 52 px (H4)

The bar goes back to 52 px. The amber display keeps 2 px vertical padding and the middle column a 2 px gap, so the title line, the seek bar and the display's border fit inside 52 px without touching the bar's top edge.

## D6. Knobs that become faders

The hardware fader (`data-fader="h"`, `attachFader` in `src/hardware.js`) drives the hidden input the same way a knob does. It is used where a value is a level or a long range read at a glance, never as the default:

| Control | Where | Why a fader |
| --- | --- | --- |
| Volume, and its end value when ↗ is on | Compose track panel, every track | A level: on a desk a channel's level is a fader; its position reads at a glance against the other tracks' panels, and it is the first value of every panel. |
| Tempo (60-200 BPM) | Patterns tab, the pattern's settings | A long range in 1 BPM steps: the fader's position shows the tempo, and a 150 px slot is finer to set than a knob's 180 px vertical drag. |

Already faders and unchanged: the voices' Sound parts (voice-full-controls D17), the New song panel (D10), the FM lab amount.

Knobs stay for tone and movement values (filter, resonance, drive, grit, reverb, delay, FM), the Radio's Chaos, Energy, Complexity and Narrator, the arranger's Swing, the Energy of Compose and Patterns, the rack devices and the radio track card: they are the theme's identity and H1 already makes them short.

A fader control (`.ctrl:has(> .fader)`) keeps the row on top (label, ↗, display) and the fader at full width under it, with a 2 px gap: about 50 px tall.

## D7. Compact rack row

The compact row's knob (`.dev-main .knob`, 40 px, no vertical margin) is unchanged; D3 uses the same size and pointer, so the row and the details look alike on a phone.

## Rejected

- Faders for every knob: the owner wants knobs to stay the main control.
- A fader for the Radio's Chaos, Energy and Complexity: they are the Radio's signature knobs and H1 already removes their 132 px column.
- The Radio console's mixer volumes: they are plain sliders (`data-no-knob`) in both themes and belong to the console's own layout; out of scope here.
