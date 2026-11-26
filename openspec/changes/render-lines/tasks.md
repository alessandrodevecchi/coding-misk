## 1. Spec

- [x] 1.1 Proposal, design, spec and tasks (`render-lines`)

## 2. Render

- [x] 2.1 `lines` in `RENDERS` (Lines, Linee), work size in `density.js` (D3)
- [x] 2.2 `linesPixels` and `LINE_COLOURS` in `render-styles.js` (D2, D4), the pass in `createRenderer().apply`
- [x] 2.3 Dot-matrix readout (D5)

## 3. App texts

- [x] 3.1 Guide card in English and Italian, i18n where needed
- [x] 3.2 `docs/DESIGN-SYSTEM.md`, knowledge, DEVLOG

## 4. Checks

- [x] 4.1 `tools/check-render-styles.mjs`: list, pixel rules (alone and in a sequence, colours), work sizes, light form
- [x] 4.2 `tools/check-render-styles.cjs`: Lines on Monitor, Rullo, Tramonto, Palco, Claude; budget at 1080p; phone light form; menu
- [x] 4.3 Pictures 16:9 and 9:16 in neon, hardware and light to `notes/render-lines/foto/`
- [ ] 4.4 `check:render-styles`, browser check `--no-video`, `check:guide`, `npm run build`
