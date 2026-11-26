# Tasks

Branch `feat/95-p1-controls` from `feat/95-rack-compact`.

## 1. Tokens, sizes, states

- [x] 1.1 Tokens on `:root`; radii and text sizes mapped to them; nothing under 11 px outside device imitations.
- [x] 1.2 Control heights for `.btn`, `.btn.small`, `.chip`, `.pb-btn`, `.play`, `.mini`; icon sizes.
- [x] 1.3 Uniform hover, on and disabled states; light and hardware themes checked.

## 2. Icons and texts

- [x] 2.1 New drawn icons and `iconLabel` in `src/icons.js`.
- [x] 2.2 Symbols out of the i18n labels; icons in `index.html` and in the modules that render those buttons.
- [x] 2.3 Italian player bar says "battuta"; Guide cards name icons, not symbols.

## 3. Keyboard

- [x] 3.1 Skip link, `main`, hidden `h1` updated on tab change.
- [x] 3.2 Arrow keys on every tab row and on the mode buttons.

## 4. Checks and docs

- [x] 4.1 Update browser checks that find buttons by symbol; run `check:guide`, `check-light-theme`, `check-device-graphs`, `check-live-knobs`, `check-settings`, `check-player`, `npm run build`.
- [x] 4.2 Before and after pictures in `notes/ui-analisi-2026-11-26/foto/p1-impl/`; DEVLOG, CHANGELOG, design system doc.
