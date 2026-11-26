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

## D6. Knobs that become faders (replaced by D8)

Round 1. The owner's feedback of 2026-11-26 replaced it with D8: the track panel's Volume is a knob again (a lone fader among knobs read badly); the Patterns tab's Tempo stays a fader under D8's R4.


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

## D8. One form per section (round 2)

The owner saw two options for the Pad's track panel (A: menus on top and one cluster of knobs; B: menus on top and vertical faders) and the compact rack with horizontal faders. Both were tidier, but grouping all menus together and all values together split controls that belong together (Filter and Filter movement). The rule is per section: each place is understood on its own and gets the form that fits what it holds.

### The criterion

- **R1, meaning first.** Controls that act on the same thing form one group: *Sound* (the source menus and the Volume), *Filter* (Filter, its Movement, Reso, Low cut), *Voice* (Pitch, Tempo), *Colour* (Drive, Grit, FM, Vowel), *Space* (Reverb, Delay, Width). A menu sits next to the value it modifies. Inside a group the form comes second.
- **R2, knob cluster.** One to four continuous values of different kinds, mixed with menus, are knobs: 42 px, label above, amber display under (option A). Knobs stay the theme's identity. A lone knob among setting menus keeps the side form (knob, then label and display).
- **R3, vertical faders.** Three or more values of the same kind side by side, read against each other (track levels), are vertical faders: a mixer strip. Desktop only.
- **R4, horizontal fader with display.** A single value in a row of buttons, or a list of rows each holding a value, is a horizontal fader with the amber display: label, fader, display on one line. It costs little height.
- **R5, phone.** Under 560 px a knob cluster becomes one horizontal fader row per value (label, fader, display) inside its group, a menu becomes one row (label, menu), and a vertical strip goes back to rows. Two knob columns leave half the width empty; a fader uses it and is easier to drag with a thumb.
- **R6, kept as they are.** A value in a dense bar (player bar and radio volume) keeps its small knob; a knob next to its own graph (radio track card Movement row) stays.

### Per section

| Section | Controls | Desktop | Phone | Why |
| --- | --- | --- | --- | --- |
| Compose track panel: drums, bass, arp, hook, pad, guitar, texture | source menus, 2-6 values | groups by meaning, knob clusters (A) | groups, fader rows and menu rows | R1, R2, R5 |
| Compose track panel: voice and spoken | speaker, style, 8 values | groups Sound, Voice, Filter, Colour, Space, knobs | fader rows | R1, R2, R5 |
| Compose track panel: riser | Volume, two menus | Sound group, knob | fader row | R1, R2, R5 |
| Rack, compact row | one main value per device, a list of rows | horizontal fader + display | the same, the fader takes the free width | R4 |
| Rack, Details | a device's other values | rows (label, fader, display), two columns when they fit | one column | R4 |
| Section view cards | up to three values per track, a list of cards | horizontal faders with display, three on a line | one per line | R4 |
| Song settings (BPM, key, chords, meter, Swing) | menus and one value | Swing knob, side form (unchanged) | unchanged | R2 |
| Make row (Compose a part) and the Patterns tab's New row | buttons and Energy | horizontal fader + display | the same | R4 |
| Patterns tab, pattern settings | menus and Tempo | Tempo fader (unchanged) | unchanged | R4 |
| New song panel | rows with one value each | faders (unchanged) | unchanged | R4 |
| Voices, Sound parts | rows | faders (unchanged) | unchanged | R4 |
| FM lab | the FM amount | fader (unchanged) | unchanged | R4 |
| Radio: Chaos, Energy, Complexity | three values of different kinds | knobs (unchanged, D1) | unchanged | R2, identity |
| Radio: voice blocks | presence and a menu | knob (unchanged) | unchanged | R2 |
| Radio track card, Movement row | a knob beside its graph | knob (unchanged) | unchanged | R6 |
| Radio console mixer | one level per playing track | vertical faders, a strip | rows with horizontal faders | R3, R5 |
| Settings, oscilloscope panel, Decode crossfader | lists of plain sliders | the slider drawn as the theme's fader, layout unchanged | the same | R4 |
| Player bar and radio volume | one value in a bar | small knob (unchanged) | unchanged | R6 |

### How

- **Groups:** the track panel's controls are wrapped in `.cgrp[data-grp]` boxes. Outside the hardware theme a group is `display: contents` and each control keeps its old place with `order: var(--o)`, so neon and light look as before.
- **Forms:** a range input with `data-fader="h"` is a horizontal fader everywhere; `data-fader="phone"` (track panel values) gets both a knob and a fader, and the theme's CSS shows the knob above 560 px and the fader under it. Both drive the same hidden input, so drag, wheel (knob), keyboard and the display stay the same.
- **Plain sliders** (`data-no-knob`): the hardware theme draws the native slider's track and thumb as the fader's slot and cap; the console mixer's sliders are turned a quarter (`transform: rotate(-90deg)`) on desktop, since `writing-mode` does not turn a slider drawn with `appearance: none`. Their events do not change.

## D9. One height per make row

The owner's feedback of 2026-11-26 on the Patterns tab's New row: the New key was as short as the fader, the number as tall as the style menu, and the menu alone had its label above. In the hardware theme the make rows (the Patterns tab's New row, Compose's Compose a part and sound dice rows, the New song quick row) now share one height, `--row-h`: keys, the number's amber display, the Energy display and the menus are 30 px tall on desktop and 34 px under 560 px (36 px in the New song row, whose keys are full size); the fader's cap sits centred on the same line. Labels are inline in the compact rows (`#`, Energy and Style as label then control); in the New song row they stay above, left aligned, and the keys line up with the controls' bottom edge. Under 560 px Energy and Style each take a full line with a 64 px label column.

## Rejected

- Faders for every knob: the owner wants knobs to stay the main control.
- Only knobs (option A) or only vertical faders (option B) everywhere: grouping by form split related controls (round 2).
- A Volume fader among knobs in the track panel (round 1, D6): the one fader in a knob cluster read as a mistake.
- A fader for the Radio's Chaos, Energy and Complexity: they are the Radio's signature knobs and H1 already removes their 132 px column.
- The Radio console's mixer as hardware faders driven by `attachFader`: its volume is queued on `change`, a plain slider skinned by CSS keeps the console's events as they are (D8).
