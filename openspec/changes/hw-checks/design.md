# Design

## D1. Check box as a key (HW default)

Off: the S1 key of the study, 18 px, rounded 3 px, a grey rubber gradient, a light top edge and a 2 px black shadow under it (raised). On: the key moves down 2 px, the shadow goes, the face fills with amber (`--on`, a radial gradient from a lighter amber) and glows; the tick is dark (`#1b1306`), drawn by `::after` as today. Disabled: 45 % opacity, as everywhere. Hover lifts the brightness; focus is a 2 px ring in the accent.

Lit amber with a dark mark reads "on" at a glance among many settings, and it matches the lit LCD look (S5 inverse).

## D2. Check box as a lever (HW option)

`data-hw-checks="levers"` on `<html>`: the S3 slide switch, 28 × 14 px, a dark slot and a ribbed knob; on, the knob slides right and the slot's left half shows amber. Wider and heavier, chosen in Settings only. Radios do not change with it.

## D3. Radio and the group strip

A radio is a round socket, 14 px, dark, with a metal ring; chosen, an amber dot with a glow (S1). The radio rows of one group are wrapped in `<div class="rx-group" role="radiogroup" aria-label>`: the radio export (5 rows) and the Fragments «A caso / Da – a» (2 rows).

The round-2 strip was drawn per row with a join measured from the gaps, its column 21 px wide while the dot sat 2 px off its centre, and the dot centred on the whole row: a row that wrapped at 390 px put its dot between two lines and stretched the strip below the last dot. Now:

- **Column:** each row has a fixed 26 px column on the left (`padding-left`); the radio stays in the flex flow with a negative left margin, so it is centred in the column and on the row's **first line** (flex lines centre per line), and wrapped lines start after the column.
- **Strip:** one `::before` on the group, positioned with CSS anchor positioning: the first radio is `--rx-a`, the last `--rx-b` (`anchor-scope` on the group keeps two groups apart). The strip runs from 4 px above the first dot to 4 px below the last, 4 px wider than the dot on each side, with fully round ends, so it is centred on the dots and ends on them at any width. A browser without anchor positioning draws the strip down the whole column of the group.

## D4. Colour and «Tutto ambra»

Checks and radios use `--on` (the LCD amber, `--lcd-fg`) in HW, never the visual's accent. Focus keeps the accent.

«Tutto ambra» (`data-hw-amber` on `<html>`, HW only) sets `--a1: #ffb347` and `--a2: #ffd27a` on `body`, not on `:root`. Every CSS rule under `body` follows; `getComputedStyle(document.documentElement)` still gives the visual's accents, which is what the videos, the stage widgets' palette and the Neon code theme read, so the stage and the files keep their colours. The FM lab's drawings belong to the page and read `body` instead. The canvas looks draw their own palettes and never read `--a1`.

## D5. Settings

Two rows in Settings → Appearance (`set-look`), shown only while the theme is HW, like the ALU variant row:

| Row | Values | Key in storage | Default |
| --- | --- | --- | --- |
| Spunte / Checks | Tasti, Levette / Keys, Levers | `coding-misk-hw-checks` | keys |
| Tutto ambra / All amber | Sì, No / Yes, No | `coding-misk-hw-amber` | no |

Both are options of the index (marked when changed, `cond` because they show only in HW) and «Ripristina» of the section clears them. The script in `index.html` sets both attributes before the app starts, so a reload does not flash. The attributes stay on `<html>` in every theme and match only with `data-ui="hw"`.

## D6. Exceptions

`.dcl-sel` (Decode list) stays an LCD box. `.vswitch` and the chips with `role="radio"` stay as they are: they are already keys side by side.

## D7. ALU

ALU has no check design yet; its kit gives the key (`--alu-key`, 2 px thickness `--alu-keyg`) and the orange fill of its toggles (`--alu-fill`). The same decisions fit and cost a few rules: a check box is the ALU key, on it sinks 2 px and fills orange with a dark tick (`--alu-fill-ink`); a radio is a round recess with an orange dot; the group strip is a groove in `--panel2` with a `--ctl-line` border, no glow. The structural strip rules are shared with HW; ALU sets only colours. No levers and no «Tutto ambra» in ALU: one orange is already its rule.
