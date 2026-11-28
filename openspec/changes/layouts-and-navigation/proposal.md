## Why

The work starts too far down the page. At 1440 × 900 the first row of a tab sits at about 650 px, the radio console starts at about 2400 px and the first track of Compose at about 2800 px (interface review of 12 November, `#44`, problems 1 and 2). Every section that grew a second level of choices found its own way to show it (the Settings index, the Groove Lab tabs, the track panel's three views, the radio's folded groups), so the same idea looks different in each place.

The owner approved, on 2026-11-27, a mockup of three layouts, one section navigation and sub-views for Radio and Compose, then added decisions on top of it: a navigation setting with a quick switch (the owner works on an ultra-wide screen), Radio in three views, Compose in four, the Soul display taking the stage's place, the stage controls above the stage in every layout, resizing with limits, a compact header, and named panels as the base of custom views. This change is phase 1 of `#96`.

## What Changes

- **Three layouts** (D1): L1 as today (stage over the tab, code on the right), L2 (stage and code stacked in one column beside the tab, always in view), L3 (stage and code side by side in a band on top, the tab below at full width, its content in several columns). L1 is the default. Chosen in Settings → Appearance and in the ☰ menu. Below about 920 px of width every layout takes the stacked form.
- **Resizing** (D2): drag handles on the columns and rows of each layout, with arrow keys and a double click back to the starting size; sizes stored per layout; limits (code at least 320 px, tab at least about 560 px, stage at least about 160 px high, stage and code at most half the screen). Stage and code can be hidden, the tab cannot. In L1 and L3 the stage or the band can be pinned on top, starting at about 220 px.
- **Compact header** (D3) in every layout: one row with the logo, the Listen and Groove Lab buttons, Listen's five tabs, the menu and the gear; the Groove Lab opens its sections as views.
- **Stage bar** (D4): the stage's controls move out of the drawing into a bar above the stage, in every layout, with labels, then icons only, then behind "Show controls", whichever fits one row. No mirrored L2.
- **Soul display in L2 and L3** (D5): opening it sends the stage to size zero and the display takes its place at the same size; closing it brings the stage back. The cable plug does not work there and the bar says so. L1 unchanged.
- **One section navigation** (D6, D7): a shared component with two forms, a side index and a row of tabs, with the same drawn icons, counters, status dot, remembered view and keyboard everywhere. The Automatic form follows the mockup's rule; a new setting "Section navigation" (Automatic, Always index, Always tabs) and an icon in the navigation switch it at once. It applies to Radio, Compose and Decode; Settings and the Groove Lab always use the index; a phone always uses tabs.
- **Section strip** (D8): every section with sub-views, and Decode, gets one strip on top with the object being worked on and its main actions.
- **Panels as data** (D9): every view is made of named panels; their placement is a stored value, read at start, with today's placement as the default. No interface to change it yet.
- **Radio in three views** (D10, D11): Console (the curve of the song on air on top, compact and draggable, the console below), Program (the song on air in detail and the choices for the next songs), History. The ON AIR strip stays visible with the song's actions. The curve stays one component, moved, not copied; the redraw rate of the on-air parts and the console's long tasks do not get worse (D12).
- **Compose in four views** (D13): Arrangement (first), Growth, Voices, Song, with one track open at a time.
- **Decode** (D14): no views, the same section strip, its cards in columns when the tab is wide.
- Texts in English and Italian, Guide cards, knowledge notes, browser checks.

## Non-goals

- **Phase 2 of `#96`, custom views:** showing, hiding and reordering panels, moving them between views of the same section, ready-made sets, real drag and drop of panels, hiding and reordering the console's groups. This change only stores the placement (D9).
- The groups and dividers study, and theme phase 2 (`#96`, "Later").
- A mirrored L2 (column on the left), a side menu in place of the header, the console beside the song (P6 b), the console split into tabs per group (P6 c), the song's sections as Compose's navigation (P8 b): rejected in the mockup.
- Sub-views for Songs and Playlists. The phone redesign (P7) beyond what the stacked form and the tab row give.
- Any change to the music, the director, the steering, the growth, exports, videos, fragments or the live output's layouts.

## Capabilities

### New Capabilities

- `app/layouts`: the three layouts, the stacked form, resizing and its limits, hiding and pinning, the compact header, the stage bar, the Soul display in L2 and L3, what is stored.
- `app/section-navigation`: the shared navigation component, its two forms and the Automatic rule, the setting and the quick switch, counters, memory and keyboard, the section strip, Settings, the Groove Lab and Decode on it.
- `app/view-panels`: views made of named panels with a stored placement, the base for phase 2.
- `app/radio-views`: Radio's three views, the ON AIR strip, the single curve, the redraw and timing budget.
- `app/compose-views`: Compose's four views and the single open track.

### Modified Capabilities

- `endless/radio-view`: the Radio tab's arrangement ("controls, now playing card, code, history below the stage") and the now playing card are now split between the ON AIR strip and the three views.

## Impact

- `index.html` (header, stage bar, layout containers), `src/main.js` (layout state, handles, stage and code hiding, tab and mode switching, the Groove Lab), new `src/layout/` (layouts, sizes, handles, the navigation component, the panel registry), `src/style.css`, `src/theme-light.css`, `src/theme-alu.css`, `src/hardware.js` if a control's form changes, `src/radio/radio.js` (render split into strip, views and the curve component), the Compose markup in `index.html` and `src/main.js`, `src/decode/tab.js` (strip and columns), `src/settings/settings.js` and `src/settings/sections.js` (the index on the shared component, the two new options), `src/settings/backup.js` (new keys in or out of the backup), `src/soul/display.js`, `src/visuals/stage-video.js` (hidden from the layout state), `src/i18n.js`, `src/icons.js`, `src/guide.js`, `docs/knowledge/`, `docs/DESIGN-SYSTEM.md`, `docs/ARCHITECTURE.md`.
- Browser checks: a new `tools/check-layouts.cjs` and a new `tools/check-navigation.cjs`; adapted `check-modes`, `check-player`, `check-settings`, `check-steering`, `check-radio`, `check-add-lag`, `check-voices`, `check-soul-display`, `check-stage-video --only hidden`, `check-code-over`, `check-captions`, `check-code-follow`, `check-light-start`, `check-startup`, `check-light-theme`, `check-timeline`, `check-new-song`, `check-patterns`, `check-song-config`, `check-preview`, `check-decode`, `check-decode-library`, and every check that opens a Radio or Compose part by selector.
- No change to songs, fixtures, levels, exports, the backup format or the stored songs.
