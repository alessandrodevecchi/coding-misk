# Tasks

Branch `feat/96-ui-polish` from `feat/96-layouts-navigation`.

## 1. Section help

- [x] 1.1 Help icon in `src/icons.js`; `help()` option and `.snav-help` in `createNav()`; Radio, Compose, the Groove Lab and Settings pass their card.
- [x] 1.2 Popover `src/layout/help-pop.js`: placement, Escape, click outside, section change, focus, "Open in the Guide", the Guide loaded on first click.
- [x] 1.3 `brief` texts on the help cards (EN and IT) and the rule in `check:guide`.
- [x] 1.4 Old "?" placements removed; Songs, Playlists and Decode inline; the intro no longer a flex row (Lessons in one piece).
- [x] 1.5 Checks that look for the "?" updated (`check-lazy-load`, `check-modes`, `check-voices`; `check-decode` needs none, its "?" stays); a popover check in `check-navigation`.

## 2. Voices collapsible

- [x] 2.1 `src/layout/fold-group.js`; the folds' listener reads `data-vfold-closed`.
- [x] 2.2 Console Voice group with summary and dot; Program through `voicesGroup()`; the New song panel keeps its section head (`fold: false`).
- [x] 2.3 Styles (neon, light, hardware); `check-voices`, `check-steering`, `check-new-song` cover close, reload and no rebuild.

## 3. Complexity row

- [x] 3.1 Row `.arr-cx` with the keys drawn, the count beside, phone layout.
- [x] 3.2 `check-steering` covers order, row and count.

## 4. Close

- [x] 4.1 Guide cards (Radio, section navigation, voices), knowledge notes, DEVLOG.
- [x] 4.2 Checks: guide, knowledge, build, layouts, navigation, radio, steering, voices, new-song, radio-perf, light theme.
- [x] 4.3 Pictures in `notes/ui-analisi-2026-11-29/dopo/`.
