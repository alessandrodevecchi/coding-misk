# Design

## Context

- The Mixer (`renderSteer`, `src/radio/radio.js`) lists the tracks playing now and the locked silent ones: name (a button that opens the track card, `console-track-card` D1), a volume slider (`data-mix-vol`, queued on `change`), M and the lock. One card at a time (`cardOpen`), placed right after its row.
- Neon and light lay the Mixer out as rows in a grid of 280 px columns. The hardware theme on desktop turns it into a strip of vertical faders (`hardware-compact` D8, R3), with rows again under 560 px (R5). The card is a full-width child of the strip's flex, so it splits the strip.
- Opening or closing a card calls `renderSteer(true)`: the whole console is rebuilt (groups, queue, saved patterns panel). The console's timing work (#82) keeps rebuilds rare, since a rebuild while a press is in flight costs a long task.
- The study (`notes/ui-analisi-2026-11-26/mixer-scheda/`) measured V1 (strip, card below the strip, header and marker) and V3 (rows with an LCD value, card under its row) at 1300 and 390 px.

## Goals / Non-Goals

Goals: the two views with a switch, several open cards, the hardware colours fixed, no more console rebuilds than today.

Non-goals: V2 (card beside the strip, rejected in the study: too narrow with 4 or more channels); new controls in the card; changing how the volume is sent.

## Decisions

### D1. The view switch

- A small icon button (`.btn.small.icon`, the saved patterns panel's `sp-view` look) after the Mixer's title, `id="mix-view"`. In Strip it shows the rows icon and says «Show as rows»; in Rows the sliders icon and «Show as a strip».
- The choice is stored in `coding-misk-radio-mixer-view` (`strip` or `rows`), like the other console view choices. Default `strip` at every width and in every theme (the owner's choice; the study recommended rows on a phone, the switch keeps them one press away).
- The Mixer box carries `data-view`; the layout is CSS only, the markup of a row is the same in both views.

### D2. Several open cards

- `cardsOpen` (a list of track ids) replaces `cardOpen`. A name toggles its own card only; the others stay open.
- Strip: the cards go below the whole strip in strip order (the order of the channels, not of opening). Rows: each card right after its row.
- A card closes, as before, when its track gets locked or leaves the Mixer; all close on another song.
- Escape inside a card (or on its name) closes that card and puts the focus on its name. The I key presses «New sound» in the card that holds the focus, else in the card opened last; with none open it opens the lead's card (console-track-card D8).
- The chips' paint on the console's tick (`paintCard`) and the pattern drawings (`cardPaintPv`) go over every open card.

### D3. Strip (V1)

- A channel: the name on top, the fader turned a quarter (the plain slider in a 96 × 22 px box rotated -90°, as R3; its events do not change), the value under it, M and the lock at the bottom; 66 px wide (58 px under 560 px). The strip wraps when the channels do not fit.
- The value (`.mix-val`, an `<output>`) shows the level with two decimals and follows the slider while it moves (`input`); the volume is still sent on `change`. Hardware: an amber LCD (`--lcd-bg`, `--lcd-fg`, VT323). Neon and light: the theme's small mono text.
- An open channel is lit: a tint and an inset border in the accent (`--a1`). Under its fader a marker (a small triangle button, `data-card-go`) says «Go to the card of {track}»; a click scrolls its card into view and focuses its close button.
- Each card in Strip has a header: «CH n» (the channel's place in the strip, from 1) and the track's name in the accent, and a ✕ (`data-card-close`) that closes it and focuses its name.

### D4. Rows (V3)

- A row is a grid: name (96 px, 76 px under 560 px), the horizontal fader taking the free width, the value, M and the lock. Rows stack in one column (at most 760 px wide on desktop), the card under its row, without a header (the row above it is its header).
- Hardware rows use the theme's horizontal fader skin and the LCD value; neon and light the native slider.

### D5. Colours in the hardware theme

- Global UI follows the visual's accent (`--a1`): the card's border, the open name, the header's «CH n» and name, the lit channel, the marker, the waiting chip and the Movement mark use `--a1` instead of the green `--led` (the LED green stays for activity LEDs and the lock's waiting ring).
- LCD values are amber: the Movement knob's value (`.tc-knob-v`, «820 Hz») and the Mixer's values are amber LCD text.

### D6. Timing (#82)

- The console's render key leaves the Mixer's cards and view out. A second key (`mixKey`: the view, the open cards and what they show) decides a Mixer-only redraw: when only it changed, `renderSteer` rebuilds the Mixer box and nothing else (the groups, the queue and the saved patterns panel keep their nodes).
- Open, close, the marker and the switch call that Mixer-only redraw directly. The card's own actions (New sound, chips, locks, New pattern) keep their path (a press already changes the queue, which rebuilds the console as before).
- So opening or closing a card costs one Mixer redraw (a few rows and the cards) instead of a console rebuild: fewer rebuilds than today, never more.

## Risks / Trade-offs

- Several cards open make the Mixer long; each has its ✕ and the marker jumps to it.
- The strip on a phone wraps after 5 or 6 channels and the vertical fader is 96 px for a thumb: the rows are one press away.
- A Mixer-only redraw while a slider is held would drop the drag: the console's existing guard (`dragging`, the knob hold) still blocks it, and the Mixer redraw runs only from a click or a key.
