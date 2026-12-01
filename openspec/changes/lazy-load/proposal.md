## Why

The owner's rule is that the browser loads only what is needed. The UI reviews (2026-11-12 and 2026-11-26, proposal P2) measured the production build: 5.35 MB of JavaScript at startup (1.65 MB compressed), of which `main` is 4.05 MB, and about 9 400 elements in the page. The quick part of P2 (no Sounds photos at startup, CLS 0.45 to 0.02) is done (`light-start`). This change does the rest that can be done without changing what the app does or how it looks.

## What Changes

- Tabs whose code nothing else needs load their code on first open with `import()`: Guide, Decode, Settings and Voci. A tab already opened stays built.
- Tabs that are plain HTML lists (Guide, Lessons, References) are built on first open instead of at startup; a language change rebuilds only the tabs already built.
- The "?" button of each tab, which opens its Guide card, reads a small map built from `src/guide.js` at build time, so the Guide's texts are not needed at startup.
- Callers that need a lazy tab before it is open wait for it: the backup's Decode records, "Show me" and "?" links, the Voci links from Settings and Compose.
- Workers: the growth worker for the song restored in Compose still starts at startup (growth-in-background D1: moving it to the first Play would add the growth to the first Play). The radio's workers already start with a session and the Decode worker with the first file; they are left as they are.

Not in scope: the Strudel REPL bundle (2.2 MB, needed by the editor at startup), the radio, Compose, Songs and the stage, whose code the rest of the app shares.

## Capabilities

### New Capabilities

- `app/lazy-load`: which tabs load their code or build their contents on first open, and how callers wait for them.

### Modified Capabilities

None.

## Impact

- `src/main.js` (boot and import wiring only), `vite.config.js` (the Guide's tab map as a virtual module).
- No change to songs, sound, fixtures, videos or exports. Browser checks that read a lazy tab's DOM open the tab first.
