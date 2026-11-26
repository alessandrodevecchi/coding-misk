# Design

## Context

Neon (and light, which only changes neon's colours) uses native sliders: a value is a label and its value on one line, the slider full width under it, about 52 px. On desktop the track panel's grid fits four per row, so the panel is short (110-195 px). On a phone the grid falls to one column and every setting takes a row with its label above: the Hook panel is 719 px, the hardware theme's 376 px. The hardware theme's round 2 (`hardware-compact` D8) chose a form per section; this change does the same for neon with sliders instead of knobs.

## N0. The criterion

The hardware theme's R1 holds as it is; the other rules are read for sliders.

- **R1, meaning first.** Controls that act on the same thing form one group (Sound, Voice, Filter, Colour, Space, the `.cgrp` groups of D8), and a menu sits next to the value it modifies.
- **S1, one line per value.** A value is label, slider and value on one line (with ↗ or a die between the label and the slider when the control has one). The slider takes the free width. It replaces the label above a full-width slider wherever values come as a list.
- **S2, two menus per row.** Two menus that follow each other share a row on a phone, each with its label above; a lone menu sits beside its label.
- **S3, keep what is already one line.** A section whose values already read one per line (the Radio's three values, the console mixer, a slider in a bar, Decode's tracks) stays as it is.
- **S4, the look stays.** Neon's colours, native sliders, chips and cards; only placement changes. Colours stay the theme's tokens: lit states follow the visual's accent.

## N1-N6. Per section

| Section | Controls | Desktop (1300 px) | Phone (390 px) | Why |
| --- | --- | --- | --- | --- |
| Compose track panel: drums, bass, arp, hook, pad, guitar, texture, riser (N1, N2, N7) | source menus, 1-8 values | each group a light box with its name, groups side by side and wrapping (N7); menus on one line | groups under a thin line; values one row each; two menus per row, a lone menu beside its label | R1, S1, S2. Desktop is already short; the grouped order puts Filter movement next to Filter. On a phone the list is long and the rows halve it. |
| Compose track panel: voice and spoken | style, speaker, 8 values | the same boxes; the speaker menu on one line (was four lines) | the same | R1, S1, S2 |
| Section view cards (N3) | up to three values per track, a list of cards | label, slider, value on one line, three per line | one per line | S1: a list of rows |
| Rack, compact row (N4) | switch, name, small graph, main value, tools | unchanged (one line) | the graph and the main value share the second line | S1, S3: the graph had a line to itself with 170 px empty beside it |
| Rack, Details (N3) | a device's other values | label, slider, value rows, two columns when they fit | one column | S1 |
| Make row and the Patterns tab's New row (N3) | buttons and Energy | Energy on one line | the same | S1: a single value in a row of buttons |
| New song panel (N5) | Chaos, Energy, Complexity with dice | three per line (unchanged) | one row each: label, die, slider, value | S1; desktop S3 |
| Voices, Sound parts (N3) | style, speaker, seven values | rows of label, slider, value, two columns | one column | S1 |
| Patterns tab, pattern settings (N6) | Sound, Key, Chords, Mode, Tempo, Beat | Tempo on one line | two menus per row, Tempo and Beat on their own rows | S1, S2 |
| Song settings (name, bars, entry, BPM, key, chords, meter, Swing) | menus and one value | unchanged; menus on one line | unchanged (already two per row) | S2, S3 |
| Radio: Chaos, Energy, Complexity | three values | unchanged (46 px, three per line) | unchanged | S3 |
| Radio: voice blocks | a switch, a value, a menu | unchanged | unchanged | S3 |
| Radio console mixer | one level per playing track | unchanged (rows) | unchanged | S3: already one line per track; vertical faders are the hardware theme's (R3) |
| Radio track card | sound and pattern keys | unchanged | unchanged | S3 |
| Settings, oscilloscope panel | rows with an explanation each | unchanged | unchanged | S3: the label sits beside its control and its note |
| FM lab, Decode, player bar | one value in a row, track rows, a bar | unchanged | unchanged | S3 |

## N7. Visual groups on desktop (round 2)

The owner saw round 1 on 2026-11-26: sizes were even and the panel shorter, but on desktop the controls read as one block, with no sign of which belong together, while the hardware theme and neon on a phone show the groups. Above 560 px each `.cgrp` is now a box: a 1 px `--line` border, a faint `--panel2` fill, 8 px radius, its name in small capitals in `--a2` (the visual's accent, like the rest of the UI) and 8 px between boxes. A box starts at 128 px per control (`--n`, set in the markup) and grows to fill its line, so small groups share a line (Colour and Space, Sound and Filter on a pad) and a box never takes its width from the longest menu choice. The name is the group's `aria-label` (`role="group"`), so a screen reader hears it too. Cost: the Hook panel is 289 px at 1300 px (195 in round 1, 245 in the hardware theme).

## How

- **Groups in neon:** round 1 kept the groups `display: contents` on desktop (N7 replaced it with boxes). Each grouped control carries `--g`, its place in the grouped order (`ctrlGroupsHtml`), and neon orders the grid with it (`--o`, the old order, stays as a fallback). Under 560 px a group becomes a two-column grid under a thin `--line` border; a value row is a grid of label (96 px), ↗ or pin, slider and value (52 px); the ramp's end value is a second row in the same columns.
- **One-line rows:** `display: contents` on the control's `.row`, so the label, the output and the input are placed in one grid row; nothing in the markup moves and the inputs keep their events.
- **Rack row:** under 560 px the row's areas become `"sw name name tools" "g g k k"` and the small graph is 100 px.
- **Scope:** every rule is under `:root:not([data-ui="hw"])`; the hardware theme's rules and pictures do not change.

## Rejected

- **Two sliders per row on a phone, stacked label above:** about the same height as one row per value, a slider half as wide and harder to drag, and a value in a pair is harder to find than in a list.
- **Only the grouped order on desktop (round 1):** shorter, but the owner could not see which controls belong together (N7).
- **Vertical sliders for the console mixer in neon:** the hardware theme's R3 belongs to its desk look; neon's rows already take one line per track.
