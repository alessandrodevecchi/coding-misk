# Proposal

## Why

The owner's study of 2026-11-26 (Mixer and track card, hardware theme) showed that with the vertical faders of `hardware-compact` D8 (R3) the open track card breaks the strip: the card enters after the open channel, the channels after it fall 516 px lower and the levels can no longer be compared. The card has no header, so it is not clear which channel it belongs to. The owner chose to have both layouts the study proposed, with a small switch (#95):

- **V1, strip:** the faders side by side, the strip always whole; the card below the whole strip with a header «CH n · name».
- **V3, rows:** one row per track (name, fader, value, M, lock), the card under its row (today's row behaviour).

The study also found, in the hardware theme, two colours in the card (green LED border, pink buttons and «on air» chip) where the theme's rule asks for one accent, and the Movement knob's value («820 Hz») green instead of amber like every other LCD value.

## What Changes

- **View switch:** a small icon button beside the Mixer's title (the same kind as the saved patterns panel's rows and cards switch) chooses Strip or Rows. The choice is remembered in this browser. Strip is the default on desktop and on a phone, in every theme.
- **Strip (V1):** vertical faders side by side in every theme (the hardware fader skin in HW, the theme's slider in neon and light), each with its value under it (an amber LCD in HW). Opening a track lights its channel and puts a marker under its fader; its card opens below the whole strip with a header «CH n · name» and a close button.
- **Several cards open at once:** a name opens its card without closing the others. The open cards stack below the strip in strip order, each with its header; every open channel is lit and marked; a click on a channel's marker scrolls to its card. In Rows each card stays under its row.
- **Rows (V3):** one row per track with name, horizontal fader, value (amber LCD in HW), M and lock; the card under its row.
- **Hardware card colours:** the card's border, the open name, its header and the marks follow the visual's accent (`--a1`), like its buttons and chips; the Movement knob's value is an amber LCD value.
- **Timing (#82):** opening and closing a card, and the view switch, redraw only the Mixer, never the whole console.

## Capabilities

### New Capabilities

- `app/mixer-views`: the console Mixer's two views, the open cards and their colours.

### Modified Capabilities

None (console-track-card D1 "closes any other" is replaced by this change's D2).

## Impact

- `src/radio/radio.js` (Mixer markup, open cards as a list, a Mixer-only redraw, the view switch), `src/style.css` (strip and rows in every theme, the card's header, hardware colours), `src/i18n.js`, `src/guide.js` (the Radio console card, both languages).
- Checks: `tools/check-track-card.cjs` (several cards, the switch, both views), the console chain (`check-steering`, `check-add-lag --quick`, `check-arrangement-levels`), `test-hardware-theme`, `check-light-theme`, `check:guide`.
- Docs: `docs/DESIGN-SYSTEM.md`, DEVLOG, CHANGELOG.
