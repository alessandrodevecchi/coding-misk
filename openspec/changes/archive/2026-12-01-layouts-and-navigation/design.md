## Context

- **Shell today** (`index.html`): a header (logo, ☰ menu, gear), the stage row (`#stagerow` with `#stagewrap`: the stage canvas, `#stage-over`, the captions `#say` and the HUD drawn over the stage: readout, look and render pickers, the Video chip, Transcript, Code over, Oscilloscope, stage widgets, full screen, the Soul controls), then `.work` with `main` (the two mode buttons Listen and Groove Lab, the tab row, the tab sections) and the code column `#codecol` (resizable 320 px to half the window, `coding-misk-code-w`; collapsible, `coding-misk-code-collapsed`; full screen). The player bar `.pbar` is fixed at the bottom.
- **Mockup approved** on 2026-11-27 (`notes/ui-analisi-2026-11-27/sottoschede/`, measures in `tools/measures-*.json`, its "Why" panel with the criteria and the estimates) after the layout review (`redesign-review/sintesi.md`) and the review of 12 November (P3, P5, P6, P8). The owner's later decisions take precedence over the mockup; they are D1 to D14 below. The mockup's header (six main tabs, no mode buttons) is replaced by D3, chosen on 2026-11-28 after a page comparing four header forms (`notes/ui-analisi-2026-11-28/testata/`).
- **Settings index** (`settings-index`, `#44`) already shows one section at a time with an index, counters, search, "Only changed" and a remembered section (`coding-misk-settings-sec`). It is the model for the shared component.
- **Radio today** (`src/radio/radio.js`, `render()`): one grid with the controls card (`.radio-ctrls`) and the now playing card (`#radio-now`), then the console (`#radio-steer`) and the history. `#radio-now` holds the song's details, the energy curve and the curve lanes (`curvePanel`, draggable), Coming next and the song after.
- **Redraw limits today** (found in `DEVLOG.md` and the code):
  - The player's tick runs every animation frame (`songTick` from `transport()` in `src/main.js`, about 60 times a second). `radio.tick(cyc)` calls `renderNow(cyc)` at most every 250 ms (`S.lastCard`), so four times a second.
  - Since 2026-11-05 (`fix/82-typed-line-decode`), `renderNow` compares a signature of what the card shows (`nowSig`: song, plan, curves, queue, next song, bar, card settings, first row of Coming next) and, when it is the same, only moves the position line and the past shade of the curves (`movePos`). Measured then over a 15 s CPU profile: 58 rebuilds of `#radio-now` became 7; `renderNow` 39 ms became 12 ms (165 ms became 39 ms with the CPU slowed 4×).
  - `renderNow` calls `renderSteer()` each time; the console is rebuilt only when its key changes (song, version, phrase, playing tracks, pending commands, locks, scope, …); the Mixer and the saved patterns' use counts have keys of their own. A drag on a curve (`dragging`) and a knob held in the last 1.2 s stop both redraws.
  - `TYPE_FRAME_MS` (`1000 / 30 - 2`, about 31 ms) in `src/main.js` limits the code editor's typing to 30 updates a second. It does not apply to the on-air card or the curve. The owner's memory of "about 30 fps" for the on-air block is this typing limit; the on-air card's limit is the 4 Hz tick with the signature.
  - The player bar and the "Play this" slots are refreshed every frame (`renderPlayerBar`, `refreshPlayHere`), outside the radio's card.
- **Compose today** (`#tab-componi`): the arranger card (song row with Save and the other actions, "Play this", the New song panel, the timeline or sections switch, the growth fieldset `#live-style-wrap` with the voices `#live-voices`, the timeline `.arr-scroll`, the section tools and settings, the flags, the song bar) and the track panel (`#track-panel`) with three views: the selected track, every track of the section, the section rack (`coding-misk-panel`).
- **Video look:** `src/visuals/stage-video.js` decides "hidden" with an IntersectionObserver on the stage plus the page's visibility, so a video stops decoding when the stage scrolls away.
- **Soul display** (`src/soul/display.js`): a bay beside the stage with the screw, the shell, the views and the SCART cable that can be dragged to override the stage.

## Goals / Non-Goals

**Goals:** the work visible in the first screen of every section; one navigation that looks and behaves the same everywhere; layouts that suit a laptop and an ultra-wide screen; no section slower than today, the radio console above all; a stored panel placement ready for phase 2.

**Non-Goals:** see the proposal. In short: no custom views yet, no new music behaviour, no phone redesign beyond the stacked form.

## Decisions

### D1. Three layouts and the stacked form

| Layout       | Stage                                          | Code                               | Tab                                        | Handles                                                       |
| ------------ | ---------------------------------------------- | ---------------------------------- | ------------------------------------------ | ------------------------------------------------------------- |
| L1 (default) | on top, full width                             | right column                       | below the stage, left of the code          | stage height, code width                                      |
| L2           | top of the right column, 16:9 (then the split) | below the stage in the same column | left, full height, starts under the header | column width, stage and code split (stage 160-450 px high)    |
| L3           | band on top, left                              | band on top, right                 | below the band at full width               | band height, stage and code split (stage 40-75 % of the band) |

- The layout is stored (`coding-misk-layout`) and applied before the first paint by the inline script in `index.html` that already sets the theme (`data-layout` on `<html>`), so a reload does not jump (`check-light-start` keeps CLS under 0.1).
- Below about 920 px of window width the tab (560) and the code (320) do not fit side by side: every layout shows the stacked form (stage, tab, code in one column, as the phone today). The stored choice does not change.
- No mirrored L2 (owner's decision): the column is always on the right.
- L3 lets the tab use the full width: inside, content goes into columns by the tab's width (container queries), never by the layout's name. The same rule gives columns to a wide tab in L1 on an ultra-wide screen.

### D2. Resizing, limits, hiding and pinning

- **Handles:** one handle component (a separator with `role="separator"`, focusable) on every column and row of the layout in use. Drag moves it; arrow keys move it by 16 px (Shift: 64 px); a double click puts back the layout's starting size. Starting sizes and ranges from the mockup's measures (`measures-handles.json`): L1 stage 160-450 px high, code 320-720 px wide; L2 column 320-720 px, stage 160-450 px high; L3 band 200-450 px high.
- **Splits** (the handle between the stage and the code inside L2's column and L3's band): L2's split sets the stage's height in the column, 160-450 px and never more than half the window or less than the room the code keeps below it (about 426 px of the window for the header, the player bar and the code); it starts at 16:9 of the column's width. L3's split sets the stage's width in the band, from 40 % (at least 240 px) to 75 % of the band, the code beside it at least 320 px; it starts at 16:9 of the band's drawing height (the band less the stage bar), at least 520 px, within those limits. Each split is stored per layout with the other sizes (`splitH` in L2, `splitW` in L3) and hides while the code is hidden.
- **Limits** (checked on drag, on keys, on load and on every window resize): code at least 320 px wide; tab at least about 560 px wide; stage at least about 160 px high; stage and code at most half the window (width for columns, height for rows). When the window shrinks, the tab's minimum wins: the code narrows to 320 px, then the stacked form takes over.
- **Stored per layout** (`coding-misk-layout-sizes`: `{ l1: {…}, l2: {…}, l3: {…} }`), so switching layouts keeps each one's sizes. `coding-misk-code-w` becomes L1's code width once, then is no longer written.
- **Hiding:** the stage hides to a thin strip (time, bar, song title, a button to show it again); the code hides to a button (today's collapse). The tab never hides. Hidden states are stored per layout with the sizes; `coding-misk-code-collapsed` becomes the hidden code of every layout once.
- **Code menu:** when the code column is narrower than 440 px (measured on the column's own width, in any layout beside the tab; never in the stacked form or the full-screen code), Follow edits, full screen, Save as a new version, "from where I was", Open in strudel.cc, Copy and Save the code move into a menu opened by a "⋯" button in the code's head; the label, the hand tag, Resume, Back and the collapse button stay in the head.
- **Pinning** (L1 and L3): a pin in the stage bar keeps the stage (L1) or the band (L3) on top while the tab scrolls; pinned, it starts at about 220 px high and keeps its own handle. L2's column is always in view, so it has no pin.

### D3. Compact header with the two mode buttons

One row: the logo, the two mode buttons Listen and Groove Lab, then, while Listen is chosen, its five tabs (Compose, Songs, Decode, Playlists, Radio), the ☰ menu and the gear. It takes the place of today's header, the two large mode buttons under the stage and the tab row. The tab starts at about 70 px in L2 (250 today).

- **Mode buttons:** compact (about 32 px high, drawn icon and name, no subtitle), the chosen one filled with the accent; the hardware theme keeps their amber.
- **Listen's tabs** are the first level of navigation and stay visible while Listen is chosen: each is a separate, complex feature. Their own views (Radio, Compose) sit in the section navigation under the header.
- **Groove Lab** is a collection: choosing it shows no tabs in the header. Its nine sections (Artists, Styles, Genres, Sounds, Voices, Patterns, Guide, Strudel lessons, References) open at once as views of the section navigation (D6), in the content, in the form D7 gives them like any other section (owner decision 7): with Automatic the index in most cases (nine views, the tab at least 760 px wide), tabs on a narrow tab.
- **Memory:** each mode keeps its last place, Listen its last tab (`coding-misk-mode-tabs`, as today) and the Groove Lab its last view (`coding-misk-section-views`). The old remembered Groove Lab tab becomes the Groove Lab's view on first start.
- **Narrow window:** when Listen's tabs do not fit the row they scroll sideways in place; the logo, the buttons, the ☰ menu and the gear stay put.
- **Phone:** two rows. The first holds the logo, the two buttons, the ☰ menu and the gear; the second holds Listen's tabs or the Groove Lab's views, in one row that scrolls (the navigation's phone form, D6).
- **Rejected on 2026-11-28:** the buttons in the header with the tabs in a second row (with views under them, too many levels), one row with a small switch (the nine Groove Lab tabs overflow it), six flat tabs without the buttons (the mockup; the owner keeps the buttons).

### D4. Stage bar above the stage

- The controls drawn over the stage today (readout, look and render pickers, Video chip, Transcript, Code over, Oscilloscope, stage widgets, full screen, the Soul controls) move into a bar above the stage, never over the drawing, in every layout. The captions (`#say`) stay on the stage: they are part of the picture.
- Three forms tried in order, the first that fits one row wins: with labels, icons only (each with its tooltip and accessible name), a "Show controls" button that opens the bar as a panel. Measured on the bar's own width (ResizeObserver), not the layout.
- The bar also shows the pin (L1, L3), the hide button, and in L2 and L3 the Soul display's note (D5).

### D5. Soul display in L2 and L3

- L1: as today, the display in its bay beside the stage, with the cable.
- L2 and L3: opening the display sends the stage to size zero and puts the display in the stage's box at the same size; closing it brings the stage back at its stored size. The SCART plug does not work there (no override by dragging the cable), and the stage bar says "Cable plug: not available in this layout". The screw stays in every layout, so the secret can always be found.
- The stacked form keeps L1's bay (the stage, the tab and the code in one column). Changing the layout while the display is open moves it to its new place at once, unplugging the cable when it goes into the stage's place. The display fades in over the stage's box; the stage stops drawing once the display covers it.
- This replaces "rule A" of the review (the page shown as L1 while the display is on): the owner chose the display in place of the stage.
- While the stage is at zero, the stage counts as hidden for the Video look (see Risks).

### D6. One navigation component, two forms

- **Parts, the same everywhere:** drawn icons (20 × 20 grid, 1.6 stroke), the chosen view marked in the accent colour (a line under a tab, a line on the left of an index entry, the icon in the accent), a grey counter (how many things: songs in the history, tracks, artists), an accent counter (things changed or waiting: changed options, pending commands), a dot for a live state (on air, voice on), a status line (under the name in the index, in the tooltip on a tab).
- **Memory:** each section remembers its last view (`coding-misk-section-views`, one entry per section; Settings keeps `coding-misk-settings-sec`). Left out of the backup.
- **Keyboard:** arrow keys move between views in both forms (Left and Right on tabs, Up and Down on the index), Home and End, roving focus; the views are a `tablist` with `tabpanel`s.
- **Tabs form:** one row; tabs that do not fit it scroll sideways in place (the Groove Lab's nine views on a narrow tab), the chosen tab scrolled into view, the quick-switch icon fixed at the row's end.
- **Sticky:** the strip and the navigation stay on top while the tab scrolls, under the header and under a pinned stage.
- **Phone:** always tabs, in one row that scrolls and stays on top; with six views or more the first key "All" opens the whole list (as "Sections" in Settings today).

### D7. The navigation criterion (Automatic) and the setting

Automatic picks the form from the number of views and the tab's width:

| Case                                                                                                                                                | Form                |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 6 views or more and the tab at least 760 px wide (the Groove Lab in most cases)                                                                     | side index (208 px) |
| fewer views and the tab at least 1200 px wide (in practice L3, or L1 on a very wide screen: width is spare, height is short; saves 49 px of height) | side index          |
| every other case (Radio and Compose in L1 and L2, the Groove Lab on a narrow tab)                                                                   | tabs                |
| phone width                                                                                                                                         | tabs                |

- **Setting** "Section navigation" in Settings → Appearance: Automatic (default), Always index, Always tabs (`coding-misk-nav-form`, in the backup like the theme). It applies to Radio, Compose, Decode and the Groove Lab (Decode has no views today: the setting takes effect there when it gets them). Settings always uses the index, whatever the setting (its sections, search and counters are made for it). A phone always uses tabs.
- **Quick switch:** an icon at the end of the navigation (the tab row or the index header) cycles Automatic, Always index, Always tabs and writes the same setting; its tooltip names the current form and why (for Automatic: "Automatic: tabs, the tab is 880 px wide").
- **Criterion for sub-views** (mockup): a section gets views when, with its object open, it is longer than two screens (about 1560 px at 1440 × 900), or it has parts used at different moments. Radio and Compose meet both; Decode meets neither (about 950 px with a file open, parts used together), so it gets the strip and no views.

### D8. Section strip

One row on top of a section, above its navigation: the object being worked on and its main action. Radio: the ON AIR strip (D10). Compose: the song picker and title, the changed mark, Save, "Play this". Decode: the file, the tempo, "Play this", "Open in Compose". Settings: the search and "Only changed". Groove Lab: none. Songs and Playlists: unchanged.

### D9. Panels as data

- A panel is a named part of a view (`radio.curve`, `compose.track`, …) with a stable id, a section, a default view and a default order. The registry lives in one module (`src/layout/panels.js`); each section mounts its panels into the view the placement names.
- The placement is stored as `coding-misk-panels` (`{ format: 1, sections: { radio: { console: ['radio.curve', 'radio.console'], … } } }`), in the backup, because in phase 2 it will hold the person's own views. In this change nothing writes it except a normaliser at start: unknown ids are dropped, missing ids go back to their default place, a panel never leaves its section. Without a stored value the defaults apply.
- No interface changes the placement in this change (phase 2 of `#96`).

### D10. Radio in three views

- **ON AIR strip**, always visible above the navigation: the ON AIR lamp, the song's title with its number and bar, the pending commands as an accent counter, "Play this", Save, Open in Compose, + Playlist, Record and Export (into a "More" menu when the strip is narrow), the volume.
- **Console** (first view): the curve of the song on air on top, compact (the energy curve; the lanes folded by default as today) and draggable, then the console as it is today. Nothing changes inside the console.
- **Program:** the song on air in detail (artist, styles per part, key, tempo, meter, profile, trial or compilation tags, Coming next, the song after) and the choices for the next songs (compilation, artist, styles and dice, knobs, material, transition, harmony, profile, incoming, length, voices, Custom profile, seed).
- **History:** the songs heard, with Replay and Record from the start on top.
- The Radio's intro line goes into the Guide card (owner decision 4).

### D11. One curve component

- The curve (energy, lanes, the details toggle, the drag) becomes a component of its own with its own memo: it is rebuilt only when its data change (plan, curves, extension, commands that touch it) and between rebuilds only its position line and past shade move. It is mounted once, in the Console view. Program does not show a second curve; it shows the section and bar as text.
- The today's `#radio-now` content is split into three parts with their own memos: the strip (title, bar, counter), the curve, the Program details. The 250 ms tick and the signature rule stay; each part checks only its own signature.
- A part inside a hidden view is not drawn: it is marked stale and drawn once when its view is shown. The strip is always drawn.
- `dragging` and the held knob keep stopping every redraw of the curve and the console, as today.

### D12. Performance requirement for the Radio move

- After the move, over the same scenario, the number of rebuilds of the on-air parts and the time spent in them do not grow against a baseline taken on `chore/95-integration` before the change (today: 7 rebuilds of `#radio-now` in 15 s; the new count sums the strip, the curve and the details). Moving the position line stays a style write, no layout read.
- Long tasks do not get worse: with the CPU slowed 4 times, the longest main-thread task and the count of tasks over 100 ms while the radio plays, while a view is switched and while the curve is dragged stay within the baseline's (measured as in `#82`).
- Proof: `check-steering`, `check-radio`, `check-add-lag` (badge within 100 ms, no task over 100 ms, no "too late"), `check-voices`, and a new `--only radio-perf` step in `tools/check-layouts.cjs` that records the counts and the long tasks at 4× in each layout and compares them with `tests/snapshots/radio-perf.json` (written once from the integration branch).

### D13. Compose in four views

- **Arrangement** (first): the timeline (ruler, growth column, strip, grid, the timeline and sections switch), the section tools and settings, the flags, Play from section, Loop and Follow, and one open track (the track panel's "one track" view). From P8 b: the number of tracks playing in the chosen section and the scope of an edit ("Applies to") stay in view.
- **Growth:** the growth fieldset without the voices: profile, style, growth, duration, shape, code view, generation, comments, names, functions, options.
- **Voices:** the voices block of today (`#live-voices`, the voice track's phrase list, the narrator), so all of it closes with one click.
- **Song:** the rare actions: Save as, the New song panel, Export, Fragments, Continue in radio, Delete, Restore original.
- The strip holds the song picker, the title, the changed marks, Save and "Play this".
- One open track: the "every track" and "section summary" views stay in the track panel's switch (owner decision 3).

### D14. Decode

No views; the shared strip (file, tempo, "Play this", "Open in Compose"); its cards in two or three columns when the tab is wide (L3 or a wide L1), so a file fits one screen. If the library or the export grow past the D7 criterion, the same component adds views without a redesign.

## Map: today's parts → panel → view

### Radio (`src/radio/radio.js`, `render()` and `renderNow()`)

| Today                                                                                                                                                                                    | Panel                      | View    |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ------- |
| `.onair-bar` (lamp), `.radio-onair` ("Play this" slot, + Playlist, volume), `.radio-out` (Export, Record, video gear), `.actions` (Save, Open in Compose), title and bar of `#radio-now` | ON AIR strip (not a panel) | always  |
| `curvePanel` in `#radio-now` (energy curve, lanes, details toggle, drag)                                                                                                                 | `radio.curve`              | Console |
| `#radio-steer` (queue, assistant row, groups, Mixer, saved patterns)                                                                                                                     | `radio.console`            | Console |
| `#radio-now` without title and curve (artist, comp and trial tags, meta, profile line, parts, Coming next, song after)                                                                   | `radio.now`                | Program |
| compilation row and setup panel                                                                                                                                                          | `radio.compilation`        | Program |
| artist, styles, dice, knobs (chaos, energy, complexity), material                                                                                                                        | `radio.next`               | Program |
| `.radio-how` (transition, harmony, profile, incoming), `.radio-length`                                                                                                                   | `radio.how`                | Program |
| `voicesGroup` (voices of the next songs, Talk knob)                                                                                                                                      | `radio.voices`             | Program |
| `customPanel` (Custom profile)                                                                                                                                                           | `radio.custom`             | Program |
| `.radio-seed` seed field                                                                                                                                                                 | `radio.seed`               | Program |
| `.radio-seed` Replay and Record from start, `.radio-history`                                                                                                                             | `radio.history`            | History |
| `.intro`                                                                                                                                                                                 | Guide card                 | none    |

### Compose (`index.html` `#tab-componi`, `src/main.js`)

| Today                                                                              | Panel                       | View                                          |
| ---------------------------------------------------------------------------------- | --------------------------- | --------------------------------------------- |
| `.arr-top` song picker, title, `#dirty`, Save, `#cfg-changed`; `#sc-here`          | Compose strip (not a panel) | always                                        |
| `.arr-mode`, `.arr-scroll` (ruler, strip, grid), `.arr-tools`                      | `compose.timeline`          | Arrangement                                   |
| `.arr-scene`, `.arr-flags`, `.songbar`, the section's track count                  | `compose.section`           | Arrangement                                   |
| `#track-panel` (one track, pattern row, rack)                                      | `compose.track`             | Arrangement                                   |
| `#live-style-wrap` without `#live-voices`                                          | `compose.growth`            | Growth                                        |
| `#live-voices` (voice blocks, narrator, voice track's phrases)                     | `compose.voices`            | Voices                                        |
| `.arr-top` Save as, Export, Fragments, Continue in radio, Delete, Restore original | `compose.song`              | Song                                          |
| `#new-song`                                                                        | `compose.new-song`          | Song (opened from the strip's "New song" too) |

## Persistence

| Key                                                | Holds                                                                                         | Backup                                                         |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `coding-misk-layout`                               | `l1`, `l2` or `l3`                                                                            | in (a preference, like the theme)                              |
| `coding-misk-nav-form`                             | `auto`, `index` or `tabs`                                                                     | in                                                             |
| `coding-misk-layout-sizes`                         | per layout: sizes, stage and code hidden, pinned                                              | out (depends on the screen; `coding-misk-code-w` is out today) |
| `coding-misk-section-views`                        | last view per section                                                                         | out (working state, like `coding-misk-settings-sec`)           |
| `coding-misk-panels`                               | panel placement (D9)                                                                          | in (phase 2 makes it the person's own views)                   |
| `coding-misk-code-w`, `coding-misk-code-collapsed` | read once into `coding-misk-layout-sizes`, then left alone                                    | out, as today                                                  |
| `coding-misk-settings-sec`                         | Settings' last section, kept                                                                  | out, as today                                                  |
| `coding-misk-mode-tabs`, `coding-misk-tab`         | the mode and Listen's last tab, as today (D3)                                                 | as today                                                       |
| `coding-misk-panel`                                | the track panel's view; Arrangement opens on `one`, `full` and `all` stay reachable           | out, as today                                                  |

`tools/check-backup.mjs` gains the new keys on both sides of `SKIP`.

## Risks / Trade-offs

- **Console timing (`#82`).** The console is the part most sensitive to timing: early presses, waves, rebuilds. Moving it into a view must not add work per press or per tick. Mitigation: nothing inside the console changes; the curve leaves `renderNow` with its own memo (D11); hidden parts are not drawn; the D12 measure against a baseline; `check-add-lag` and `check-steering` in each layout. Keyboard shortcuts keep working from every Radio view (owner decision 5).
- **Video look and "hidden".** The Video look decides "hidden" with an IntersectionObserver. In L2 the stage never leaves the screen, so the video keeps decoding while the person works at the bottom of the tab: accepted (the stage is really in view). A stage hidden by the person, or sent to zero by the Soul display, may still count as intersecting (a zero-size box at the edge of the root can report true). Mitigation: the layout tells the stage video "hidden" directly when the stage is hidden or at zero; the 60 s and 30 s graces apply as today; `check-stage-video --only hidden` gains the hidden stage, the Soul display in L2 and L3, and the pinned stage.
- **Soul display, the old rule A.** Rule A (the page shown as L1 while the display is on) is replaced by D5. Risks: the display and the cable assume the bay beside the stage; in L2 and L3 the display must draw at the stage's size (a narrower box in L2, a wide low one in L3), the cable must be off, and the stored stage size must come back on close. `check-soul-display.cjs` covers each layout.
- **Render cost with a bigger stage.** Handles let the stage grow to half the window; on an ultra-wide screen L1's stage can be over 3000 px wide, and the pixel passes (1-bit, LED, ASCII, Terminal), the Oscilloscope and Code over scale with the pixels. Mitigation: measure the largest stage of each layout with `measure-render-density.cjs` and `check-render-styles.cjs` (light form at 4×); if a pass goes over its budget, the render's light form or a cap on the stage's backing pixels applies, as on slow devices today. Exports and fragments use their own sizes and do not change (`check-video`).
- **Stage bar.** Code over, captions and stage widgets compute areas from the stage's box; with the HUD out of the picture the box keeps its size but nothing covers its top any more. `check-code-over`, `check-captions`, `check-widget-placement` and `check-stage-widgets` are rerun.
- **Selectors in checks.** Many checks find Radio and Compose parts by id; ids stay, but a part in a hidden view is not visible. Mitigation: a helper in `tools/` opens the view of a selector first, used by every check.
- **Size of the change.** About 45-60 agent hours across seven groups. Each group ends in a usable state, so the owner can test after each.

## Migration Plan

- First start after the change: L1, Automatic navigation, sizes from `coding-misk-code-w` and `coding-misk-code-collapsed`, default panel placement, the first view of each section (Radio: Console; Compose: Arrangement).
- Each task group ships behind no flag: L1 stays the default until the owner picks another layout, so groups 1 and 2 change little visible beyond the header, the stage bar and the navigation.
- Rollback: the stored keys are new; an older build ignores them.

## Owner decisions on the open questions (2026-11-28)

1. **Mode buttons:** kept, in the header row, with Listen's tabs beside them and the Groove Lab as views (D3).
2. **Quick switch:** global. The icon writes the one setting for every section.
3. **Track panel in Arrangement:** all three views stay. Arrangement opens on the selected track; every track of the section and the section summary stay reachable from the track panel's switch.
4. **Radio's first view:** Console the first time, then the view remembered.
5. **Console shortcuts:** they work in every Radio view, and the strip's counter shows the pending command.
6. **Layout chooser:** Settings → Appearance and the ☰ menu only, no button in the stage bar.
7. **Groove Lab navigation** (2026-11-28, later the same day): the Groove Lab follows the same rule as Radio, Compose and Decode (D7): Automatic (default), Always index or Always tabs, the same setting and the quick-switch icon. With Automatic it gets the index in most cases and tabs on a narrow tab; tabs that do not fit one row scroll sideways. Settings stays index only.
