# Tasks

Branch `feat/95-neon-compact` from `feat/95-hw-compact`.

## 1. Measure

- [x] 1.1 Every section in neon, light and the hardware theme at 1300 and 390 px (`notes/ui-analisi-2026-11-26/neon-impl/foto.cjs`).

## 2. Layout

- [x] 2.1 N1-N2: the track panel's grouped order (`--g`), groups and one-line rows on a phone, menus on one line.
- [x] 2.2 N3: one-line rows in the section cards, rack Details, voices' Sound parts, Make rows and the pattern's Tempo.
- [x] 2.3 N4: the rack row's graph and main value on one line on a phone.
- [x] 2.4 N5-N6: the New song panel's values and the Patterns tab's menus on a phone.

## 3. Checks and docs

- [x] 3.1 Run `check-light-theme` (neon, light, hw), `test-hardware-theme`, `check-device-graphs`, `check-live-knobs`, `check-new-song`, `check-fm-lab --no-levels`, `check-steering --many`, `check-voices`, `npm run build`.
- [x] 3.2 Pictures per section, neon before | neon after | hardware, heights, in `notes/ui-analisi-2026-11-26/foto/neon-impl/` and the page in `notes/ui-analisi-2026-11-26/neon-impl/pagina/`.
- [x] 3.3 `docs/DESIGN-SYSTEM.md`, DEVLOG, CHANGELOG.

## 4. Round 2: visual groups on desktop (N7)

- [x] 4.1 Group name and size in the markup (`role="group"`, `aria-label`, `--n`), the `ctrlGrp:*` strings in both languages.
- [x] 4.2 Group boxes above 560 px in neon and light.
- [x] 4.3 Pictures and page again; `check-light-theme` (neon, light), `test-hardware-theme`, `check-new-song`, `npm run build`.
