# Tasks

Branch `feat/95-mixer-views` from `feat/95-neon-compact`.

## 1. Spec

- [x] 1.1 Proposal, design (D1-D6, several open cards), spec delta.

## 2. Mixer

- [x] 2.1 D2: `cardsOpen` list; toggle, close on lock, leave and song change; Escape and I per card; paint and drawings over every card.
- [x] 2.2 D6: Mixer-only redraw (`mixKey`), used by open, close, marker and switch.
- [x] 2.3 D1: the view button, stored choice, `data-view`.
- [x] 2.4 D3, D4: strip and rows markup and CSS in every theme, value outputs, header, marker.
- [x] 2.5 D5: hardware colours of the card and the LCD values.
- [x] 2.6 i18n (en, it) and the Guide's Radio console card.

## 3. Checks and docs

- [x] 3.1 `tools/check-track-card.cjs`: several cards, header, marker, switch and reload, rows.
- [x] 3.2 Run `check-steering` (normal, `--many`), `check:track-card`, `check-track-card.cjs`, `check-arrangement-levels --minutes 1`, `check-add-lag --quick`, `test-hardware-theme`, `check-light-theme`, `check:guide`, `npm run build`.
- [x] 3.3 Pictures (Strip with 0, 1, 2 cards; Rows; hw, neon, light; 1300 and 390 px) in `notes/mixer-views/foto/`.
- [x] 3.4 `docs/DESIGN-SYSTEM.md`, DEVLOG, CHANGELOG.
