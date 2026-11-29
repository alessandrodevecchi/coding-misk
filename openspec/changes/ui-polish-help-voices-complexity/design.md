## Context

- Analysis and mockups: `notes/ui-analisi-2026-11-29/analisi.md` (measures at 1440 × 900 in L1, L2, L3 and at 390 px), `confronto/index.html`, pictures in `prima/`. Approved options: section help A with B's popover, Voices B, complexity row A (owner, 2026-11-29).
- **"?" today:** `ensureHelp()` in `src/main.js` adds a `.g-help` button to each tab's `.intro` (the intro becomes a flex row, which splits the Lessons intro and its drawn keys into columns); Compose (`index.html`), the Radio strip and the Decode strip draw their own (`data-own`). A click calls `openGuide()`, which leaves the section. `virtual:guide-help` maps each tab to its first Guide card; the Guide's texts load only when asked (lazy-load D3).
- **Navigation:** `createNav()` in `src/layout/nav.js` draws `.snav-row` with the list and the quick-switch icon (not on a phone, not in Settings).
- **Voices:** the console's Voice group is `voiceGroup()` in `src/radio/radio.js`, redrawn with the console when its key changes; the Voices group of Program and of the New song panel is `voicesGroup()` in `src/radio/song-controls.js`. Their inner parts are `<details data-vfold>`, remembered in `coding-misk-voice-folds` by a `toggle` listener in `src/main.js` (present means open).
- **Complexity:** `more-complex` and `less-complex` are drawn after the second instrument row; `arrCount` is a paragraph at the bottom of the group. Keys `+` and `-` (`KEYS_OF`).

## Goals / Non-Goals

Goals: the approved options, no extra height, no rebuild of the console on a fold, the same texts in both languages. Non-goals: see the proposal.

## Decisions

### D1. One help icon on the navigation

- `createNav()` takes `help()` → a Guide card id or null. When it returns one, a drawn icon button (`.snav-help`, 28 px, a circle with a question mark from `src/icons.js`) is drawn at the end of `.snav-row`, after the quick switch, in both forms and also on a phone and in Settings (the only navigation icon there). Its name is "Help for this section" and it carries `data-g-help`.
- Card per section: Radio `radio`, Compose `compose`, Settings `settings`, the Groove Lab the card of the open view (`virtual:guide-help`), none on the Guide view.
- Sections without views: Songs and Playlists put the same icon at the end of their intro paragraph, inline; Decode in its strip with a file and at the end of its intro without one. `ensureHelp()` serves only these three.
- Removed: the "?" after Compose's title, at the end of the Radio's ON AIR strip, and next to the intros of the Groove Lab views and Settings.
- The intro is never a flex row any more: an icon in it is inline at the end of the text. The Lessons intro is one paragraph at every width (the 210 px recovered on a phone does not depend on the icon).

### D2. The popover

- One popover element for the page (`#help-pop`, `role="dialog"`, labelled by its title), placed under the icon (above it when there is no room below), inside the window at every width, at most 360 px wide (the window minus 32 px on a phone).
- Contents: the card's title, "What it does" and "How to use it", then "Open in the Guide". The texts are the card's `brief` (`{ what, how }`, each `{ en, it }`, at most 240 characters), or the card's `what` and `how` when it has none. `check:guide` requires a `brief` on every card a section's help opens when its own text is longer than 240 characters, and both languages.
- The Guide's module loads on the first click (the popover says "Loading…" meanwhile); no Guide text at startup (lazy-load D3 holds).
- A click on the icon opens or closes it; Escape, a click outside, a section change and a resize close it; Escape and the close button give the focus back to the icon. The focus goes to the popover's link when it opens from the keyboard. "Open in the Guide" closes it and opens the Guide on the card, as the old "?" did.

### D3. The collapsible head (reusable)

- `foldGroup({ id, cls, label, summary, dot, dotTip, body, open, attrs })` in `src/layout/fold-group.js` returns a `<details class="fold-group …" data-vfold="id" data-vfold-closed>` whose `<summary>` holds a chevron on the left, the name, the summary line and the dot. A native `<details>`: opening and closing only toggle the element, no code redraws anything.
- Closed: the summary line after the name (muted, one line, ellipsis) and, when `dot`, an accent dot with its tooltip. Open: the summary line hides.
- Memory: the same `coding-misk-voice-folds` object. A head marked `data-vfold-closed` stores `true` when closed (absent means open), so a head is open the first time while the inner parts keep "present means open". The listener in `src/main.js` reads the mark; drawing reads `foldClosed(id)`.
- Keyboard and screen readers come from `<details>` (Enter and Space on the summary, expanded state).
- Any console group can take it later by passing its html to `foldGroup` (phase 2).

### D4. Three places

| Place | id | Summary when closed | Dot |
| --- | --- | --- | --- |
| Radio → Console, Voice | `console-voice` | «Narratore acceso/spento · Traccia: come ora» (the Voice: track picks, or "come ora") | a voice command waiting on the song on air (`talk-more`, `talk-less`, `voice`, `voice-sound`, `say-live`) or a typed line waiting for its sample |
| Radio → Program, Voices | `radio-voices` | «Narratore acceso · Traccia spenta» (the two switches for the next songs) | none (these are settings, not commands) |
| Compose → New song panel, Voices | the panel's own section head (`coding-misk-new-song-folds`) | the section's summary (narrator and voice track) | none |

- **New song panel:** its Voices section already has this head (`new-song-panel`: a chevron on the left, the name, a summary of the narrator and the voice track, its state remembered in `coding-misk-new-song-folds`). A second «Voices» head inside it would fold the same thing twice, so there `voicesGroup()` is drawn without a head of its own (`fold: false`) and the section's head is the group's head. Decided while implementing (2026-11-29).
- The console's head is inside the console's html, so its open state is read from the store at each rebuild; the console key does not include it. The dot and the summary change only when the console redraws for other reasons (a command queued or cancelled is already in the key).
- The `role="group"` and the ids of `voicesGroup()` stay on the details element, so the checks' selectors still find it.

### D5. The complexity row

- A row `.arr-cx` after the instrument rows and before the Riser row: «− Simpler» then «+ More complex», each with its key drawn in a small `kbd` before the label (`aria-hidden`), `aria-keyshortcuts="-"` and `"+"`, the tooltip as today with the key. Then the count line `.arr-info` (the same text as today), moved from the bottom of the group. The warning past the recommended counts stays at the bottom.
- Layout: one flex row that wraps; under 640 px of window the count takes its own line under the buttons.

## Risks / Trade-offs

- **Console timing (`#82`).** The fold is a native toggle and stays out of the console key; the head adds two spans to the console's html. `radio-perf` against baseline `33e47e7` must not move.
- **Checks that look for the "?".** `check-lazy-load` (a "?" on every tab, the Radio's opening the Guide), `check-modes`, `check-decode`: they move to the navigation's icon and the popover's link.
- **A closed Voice group hides the typed-line field.** A shortcut that needs it is not affected (no shortcut focuses it); the dot keeps a queued voice command visible.

## Migration Plan

Nothing to migrate: the folds' object gains ids; an older build ignores them. Rollback: revert the commits.
