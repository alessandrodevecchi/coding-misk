## Why

The UI analysis of 2026-11-29 (`#96`, on the new UI of `layouts-and-navigation`) found three small problems:

- **The section "?"** sits in six different places (after Compose's title, at the end of the Radio's ON AIR strip, next to the intro elsewhere), pushes intro lines onto an extra line (about 21 px), and splits the Lessons intro into narrow columns: 294 px instead of 84 on a phone. A click leaves the section for the Guide.
- **The Voice groups** are the tallest part of the Radio console after Arrangement (269 px of 1443 at 1440 × 900), and the Program view's Voices group takes about 446 px of its right column; a person who does not use voices scrolls past them every time.
- **«More complex» and «Simpler»** close the second row of instruments in the Arrangement group: at about 800 px of tab «Simpler» wraps alone onto a third row; on a wide tab they read complex → simple, the reverse of the instruments' − then +; the track count sits at the bottom of the group, far from the buttons that change it.

The owner approved the analysis' recommended options on 2026-11-29: A with B's popover for the "?", B for the Voices, A for the complexity row.

## What Changes

- **Section help** (D1, D2): one drawn help icon at the end of the section navigation row, next to the quick-switch icon, in Radio, Compose, the Groove Lab and Settings; in sections without views (Songs, Playlists, Decode) at the end of the intro line or in the strip. A click opens a small popover with "What it does" and "How to use it" (short texts kept on the Guide card, both languages) and "Open in the Guide"; Escape and a click outside close it, and the person stays in the section. The old "?" placements go. The Lessons intro stays one paragraph at every width.
- **Voices collapsible** (D3, D4): one collapsible head, the same in the Radio console's Voice group and the Program view's Voices group; the New song panel's Voices section already has this head, so it keeps it and gets no second one inside: a chevron on the left, the name, and when closed a summary line and an accent dot when a voice command is waiting. Open the first time, then remembered per place in `coding-misk-voice-folds`. Opening and closing never rebuild the console. Built as a reusable part, so all console groups can use it later (phase 2 of `#96`).
- **Complexity row** (D5): a row of its own under the instrument rows of the Arrangement group, before the Riser: «− Simpler» then «+ More complex», with the key drawn on each button (− and +, unchanged), and the count line «N tracks play · usually up to 5 · at most 12» beside them. On a phone the count goes under the buttons.
- Texts in English and Italian, Guide cards, browser checks.

## Non-goals

- Collapsible heads for the other console groups (phase 2 of `#96`), Compose's Voices view (already a view), the Groove Lab's Voices section.
- A help button in the header (option C), a selector for complexity (option C).
- Any change to the commands, the steering, the shortcuts or the director.

## Capabilities

### New Capabilities

- `app/section-help`: the help icon on the navigation and its popover.
- `app/voices-fold`: the collapsible head of the Voices groups.
- `app/complexity-row`: the complexity buttons and the track count on their own row.

### Modified Capabilities

- None in `openspec/specs/`; the section navigation of `layouts-and-navigation` (not archived yet) gains the help icon.

## Impact

- `src/layout/nav.js` (help icon), a new `src/layout/help-pop.js` (popover), a new `src/layout/fold-group.js` (collapsible head), `src/main.js` (help wiring, the Groove Lab, Songs and Playlists, the folds' store), `src/radio/radio.js` (console Voice group, complexity row, Radio help), `src/radio/song-controls.js` (Voices group), `src/layout/compose-views.js`, `src/settings/settings.js`, `src/decode/tab.js`, `index.html`, `src/style.css`, `src/theme-light.css`, `src/i18n.js`, `src/guide.js` (short help texts), `tools/check-guide.mjs`.
- Checks: `check-lazy-load`, `check-modes`, `check-navigation`, `check-steering`, `check-voices`, `check-new-song`, `check-radio`, `check-layouts` (with `radio-perf`), `check-light-theme`.
- No new storage key: the folds use `coding-misk-voice-folds` (left out of the backup, as today).
