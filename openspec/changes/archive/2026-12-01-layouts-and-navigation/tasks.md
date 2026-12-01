Starting estimate: 45-60 agent hours. Each group ends in a usable state and gets a round of owner tests before the next one starts. Before group 1: record the baselines on `chore/95-integration` (task 0.1).

## 0. Baselines (about 1 h, counted in group 1)

- [x] 0.1 On `chore/95-integration`, record `tests/snapshots/radio-perf.json`: over 15 s of a radio song, rebuilds of `#radio-now` and `#radio-steer`, time in `renderNow` and `renderSteer`, the longest task and the tasks over 100 ms at 1× and with the CPU slowed 4×; a view-less curve drag. Record pictures of every tab at 1440 × 900 and 390 × 844 in neon, hardware and light for comparison (`notes/layouts/foto/prima/`).

## 1. Layout infrastructure, compact header, stage bar (11-13 h)

- [x] 1.1 `src/layout/`: the layout state (`coding-misk-layout`, L1 default), `data-layout` set by the inline script in `index.html` before the first paint, the stacked form under about 920 px, the chooser in Settings → Appearance and in the ☰ menu (D1).
- [x] 1.2 The handle component (drag, arrows 16 px and Shift 64 px, double click, separator role, accessible name), sizes per layout in `coding-misk-layout-sizes`, the limits on drag, keys, load and resize; L1's two handles (stage height, code width); `coding-misk-code-w` and `coding-misk-code-collapsed` read once (D2).
- [x] 1.3 The compact header in one row (D3): logo, the two compact mode buttons, Listen's five tabs, ☰ and gear; the Groove Lab with no header tabs (until group 2 its tabs stay a row under the header); sideways scroll of the tabs when narrow; the two-row phone form; `coding-misk-mode-tabs` and `coding-misk-tab` kept working.
- [x] 1.4 The stage bar above the stage with its three forms (labels, icons, "Show controls") measured on its own width; the HUD leaves the drawing; the captions stay (D4).
- [x] 1.5 Styles in neon, hardware, light and ALU; texts in English and Italian; drawn icons in `src/icons.js`.
- [x] 1.6 `src/settings/backup.js`: `coding-misk-layout` and `coding-misk-nav-form` in, `coding-misk-layout-sizes` and `coding-misk-section-views` out; `tools/check-backup.mjs`.
- **Checks:** new `tools/check-layouts.cjs` (each layout and the stacked form at 1440, 1280, 1024, 900 and 390 px, handles by drag and keys, limits, double click, sizes per layout, reload without a jump, stage bar forms); adapt `check-modes`, `check-player`, `check-code-follow`, `check-code-over`, `check-captions`, `check-widget-placement`, `check-stage-widgets`, `check-soul-display` (L1), `check-light-start` (CLS in each layout), `check-startup`, `check-light-theme`, `test-hardware-theme`, `check-settings` (the new row); `npm run check:guide`, `npm run check:knowledge`, `npm run build`.
- **Guide:** `modes` (header, Groove Lab), `visuals` and `captions` (the stage bar), `header-menu` (the layout chooser), a new `layouts` card.
- **Knowledge:** `visuals.md` (stage bar, stage box), `settings.md` (layout row), a layouts section in `docs/ARCHITECTURE.md` and `docs/DESIGN-SYSTEM.md` (handle, stage bar), `decisions.md` (no mirrored L2, no side menu, rule A replaced), `checks.md` (`check-layouts`).
- **Owner checklist:** switch L1, L2, L3 from the ☰ menu while a song plays; drag each handle and use the arrows; double click a handle; reload in each layout; narrow the window under 920 px; the stage bar at a wide and a narrow stage; the header in neon, hardware, light, ALU.

## 2. Navigation component on Settings and the Groove Lab, panels as data (7-10 h)

- [x] 2.1 The component in `src/layout/nav.js`: tabs and index forms, icons, grey and accent counters, dot, status line, the remembered view (`coding-misk-section-views`), keyboard and tab roles, sticky under the header, phone row with "All" (D6).
- [x] 2.2 The Automatic rule on the tab's width (D7), the "Section navigation" setting, the quick-switch icon and its tooltip.
- [x] 2.3 Settings on the component (index form), keeping search, "Only changed", the section reset, `coding-misk-settings-sec` and every deep link.
- [x] 2.4 The Groove Lab's nine tabs as views of the component in the form of the setting (Automatic: index in most cases, tabs on a narrow tab, scrolling sideways when they do not fit; owner decision 7), opened at once by the Groove Lab button, the old remembered tab read as the first view (D3); Guide "Show me" links open the right view.
- [x] 2.5 The panel registry and placement (`src/layout/panels.js`, `coding-misk-panels` in the backup), the normaliser at start (D9); a test without a browser.
- **Checks:** new `tools/check-navigation.cjs` (both forms, the Automatic rule at the widths of D7, the setting and the icon, counters, memory after a reload, keys, phone row, Italian); new `npm run check:panels` (normaliser, no browser); adapt `check-settings`, `check-library`, `check-patterns`, `check-voices-tab`, `check-fm-lab`, `check-sound-dice` and every check that opens Settings or a Groove Lab tab.
- **Guide:** `settings` (the navigation setting), a new `section-navigation` card, every Groove Lab card's "Show me".
- **Knowledge:** `settings.md`, a navigation note (criterion of D7) linked from `README.md`, `library.md` (Groove Lab views), `decisions.md` (criterion for sub-views).
- **Owner checklist:** the index of Settings; the Groove Lab as index and as tabs (the icon, a narrow window); the navigation icon cycling its three values; arrows on the index; a reload keeping the view; the Groove Lab at 390 px with "All".

## 3. L2 and the Soul display (6-8 h)

- [x] 3.1 L2: the column on the right with stage (16:9) and code, its two handles (column width, stage and code split; both done in the group 1 fix), the code's buttons in a menu when the column is narrow.
- [x] 3.2 The Soul display in L2 and L3: the stage to zero, the display in its box at the same size, the cable off with the bar's note, the stage back on close; L1 unchanged (D5).
- [x] 3.3 The Video look told "hidden" by the layout when the stage is hidden or at zero; L2's column counts as visible.
- **Checks:** `check-layouts` (L2 cases), `check-soul-display` (each layout: open, size, cable off, close, size back), `check-stage-video --only hidden` (hidden stage, Soul display in L2 and L3), `check-code-over` and `check-captions` at L2's stage size, `check-render-styles` light form.
- **Guide:** the Soul display's card text says what happens in L2 and L3 (no "Show me", it stays a secret); `layouts`.
- **Knowledge:** `visuals.md` (Video "hidden"), `pitfalls.md` (zero-size stage and IntersectionObserver).
- **Owner checklist:** work in L2 on Compose and Radio for a while; open and close the Soul display in L2; a stage video in L2 while scrolling the tab.

## 4. Radio in three views (6-8 h)

- [x] 4.1 The ON AIR strip with the song's actions and the "More" menu (D10).
- [x] 4.2 The curve as its own component with its own memo, mounted in Console; `renderNow` split into strip, curve and Program details, each with its signature; hidden views marked stale and drawn on show (D11).
- [x] 4.3 Program and History views with the panels of the map; the intro line to the Guide; shortcuts working in every view (owner decision 5).
- [x] 4.4 The D12 measure: `check-layouts --only radio-perf` in each layout against `tests/snapshots/radio-perf.json`.
- **Checks:** `check-steering` (all modes, `--many`, `--typed`, `--lock`), `check-radio`, `check-add-lag` (full and `--owner`), `check-voices` (radio Voices group), `check-arrangement-levels --scenario`, `check-ai`, `check-invented-chip`, `check-compilation`, `check-random`, `check-recording`, `check-transitions`, `check-track-card`; the view helper for selectors.
- **Guide:** `radio` and its sub-cards (panel, next, console, curves, seed, recording, extend): where each part lives now.
- **Knowledge:** `radio.md` (views, strip), `radio-commands.md` (shortcuts from every view), `pitfalls.md` (do not redraw hidden parts; one curve), `checks.md` (`radio-perf`).
- **Owner checklist:** a long radio session steered from the Console in L1, L2 and L3; drag the curve; press shortcuts from Program; switch views while a "+" wave waits; History replay; does the console feel as fast as before.

## 5. L3 with pin, hide and columns (7-9 h)

- [x] 5.1 L3: the band with stage and code, its two handles (band height, split) (done in group 1 and its fix).
- [x] 5.2 Pin in L1 and L3 (about 220 px, sticky, own handle); hide the stage (strip with time, bar, title) and the code, per layout (D2).
- [x] 5.3 Columns by the tab's width (container queries) for the Radio console and Program, Settings sections, the Groove Lab lists; the D7 index in L3.
- [x] 5.4 The largest stage per layout measured (Risks, render cost); the light form or a pixel cap if a render goes over budget.
- **Checks:** `check-layouts` (L3, pin, hide, columns), `check-stage-video --only hidden` (pinned stage visible, hidden stage), `measure-render-density.cjs` and `check-render-styles.cjs` at the largest stage, `check-video` (exports unchanged), `check-oscilloscope --cost`.
- **Guide:** `layouts` (pin, hide), `visuals` (hidden stage strip).
- **Knowledge:** `visuals.md` (stage size and render cost), `docs/DESIGN-SYSTEM.md` (columns rule).
- **Owner checklist:** L3 on the ultra-wide screen; pin and scroll; hide stage and code; the console in columns; renders at the largest stage.

## 6. Decode (2-3 h)

- [x] 6.1 The Decode strip (file, tempo, "Play this", "Open in Compose") and the cards in columns on a wide tab (D14).
- **Checks:** `check-decode` (with `--refine`, `--export`), `check-decode-library`, `check-beat-tracker`, `check-layouts` (Decode in L3 in one screen).
- **Guide:** `decode` (the strip).
- **Knowledge:** `decode.md`.
- **Owner checklist:** a file open in Decode in L1 and L3; Play this and Open in Compose from the strip; the library panel.

## 7. Compose in four views (6-8 h)

- [x] 7.1 The Compose strip and the four views with the panels of the map (D13); Arrangement first.
- [x] 7.2 One open track (the other two views stay in the switch, owner decision 3), the section's track count and the edit scope in view.
- [x] 7.3 Links into a view: Guide "Show me", the voice track's "Open the track", New song, a song opened from Songs, Radio or Decode.
- [x] 7.4 Columns in L3 (tracks on two columns above about 1200 px).
- **Checks:** `check-timeline`, `check-new-song`, `check-voices`, `check-patterns --row`, `check-song-config`, `check-preview`, `check-sound-dice`, `check-hand`, `check-growth-background`, `check-device-graphs`, `check-knobs-in-note`, `check-live-knobs`, `check-modulation`, `check-continue`, `check-test-fixes`, `check-layouts` (Compose in each layout).
- **Guide:** `compose` and its sub-cards, `new-song`, `crescendo`, `growth-shapes`, `growing`, `voice-instrument`, `voices`, `my-phrases`, `hand`: the view that holds each part.
- **Knowledge:** `songs.md` and `live-build.md` (where the parts are), `voice.md` (the Voices view), `growth-shapes.md`.
- **Owner checklist:** make a song from New song to Save in the four views; a voice track from the Voices view; one track open at a time; Compose in L2 and L3.

## 8. Close (counted in the groups)

- [x] 8.1 `npm run knowledge`, `npm run check:knowledge`, `npm run check:guide`, `npm run build`; pictures after (`notes/layouts/foto/dopo/`); DEVLOG entry in Italian per group; the owner's checklist updated by topic.

## 9. Fixes after the tests, round 30 (2026-11-30)

- [x] 9.1 The ↺ icon drawn again: an anticlockwise arc with its head pointing the way the arc moves (`RESET_CONFIG`).
- [x] 9.2 The Compose strip's two state marks as one badge with a dot, each with its small ↺ (`#dirty-mark`, `#cfg-mark`, `#cfg-reset-quick`).
- [x] 9.3 The stage bar keeps the song's readout with the Soul display in place; «No cable here» flashes for about 2 s only on a try at the cable (dp6).
- [x] 9.4 No hover and no pressed state on a disabled key (`disabled` or `aria-disabled`), in every theme (dp1).
- [x] 9.5 «Song on air from the start» always in the Radio strip, disabled before the first bar (dp10).
- [x] 9.6 The help icon of Songs, Playlists and Decode like the navigation's, top right of the head row (un1; spec in `ui-polish-help-voices-complexity`).
- [x] 9.7 The Console arrangement's two instrument groups named, a line between them when they wrap (ui8, option B).
- [x] 9.8 A card knob or a Mixer fader turned with the keys keeps the focus through the console's rebuild (found while checking pl5).
- **Checks:** `check-settings`, `check-song-config`, `check-timeline`, `check-light-theme --theme alu|grafite`, `check:alu-theme`, `check:guide`, `check:knowledge`, `check-soul-display`, `check-navigation --only help`, `check-steering`, build.
- [x] 9.9 One key for the Arrangement's view, with the icon and name of the view in use (A1).
- [x] 9.10 The Radio knob row: every part inside its column and section (ALU: die and number stacked, as many columns as fit); a browser check of the boxes.
- [x] 9.11 The screw hidden with the stage.

## 10. Fixes after the tests, round 30b (2026-11-30)

- [x] 10.1 One ↺ for every revert (`REVERT`, `RESET_CONFIG`): anticlockwise arc, filled head centred on the end of the arc (R2a).
- [x] 10.2 The Compose state marks on their own row under the strip, shown only while one shows (B1).
- [x] 10.3 A third label in the Console arrangement, «Build» («Crescita»), over the complexity and riser rows.
- [x] 10.4 A hidden stage's strip keeps a 12 px gap under it in L1, L2 and L3; in L3 the band grows by the strip so the code keeps the band's height (fx30-16).
