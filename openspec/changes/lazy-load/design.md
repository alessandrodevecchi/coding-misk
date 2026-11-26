## Context

Measured on the production build (`npm run build`, `npx vite preview`), fresh browser, 1440 × 900, 8 s after load (`notes/ui-analisi-2026-11-26/tools/weight.cjs`):

- 5.35 MB of JavaScript: `main` 4.05 MB, the growth worker 0.71 MB, `timeline` (the i18n strings) 0.31 MB, small chunks.
- Inside `main`: `@strudel/repl` 2.2 MB, `src/main.js` 0.40 MB, `src/guide.js` 0.21 MB, `src/radio/` 0.25 MB, `src/decode/` 0.25 MB, `src/endless/` 0.34 MB, `src/settings/` 0.07 MB, `src/voices/voices-tab.js` 0.04 MB.
- 9 380 elements; the Guide alone builds every card at startup.
- First Play: about 140 ms from the click to the first sample at the master.

## Decisions

### D1. Four tabs load their code on first open
Guide, Decode, Settings and Voci are made with `import()` the first time they are shown. A loader per tab keeps one promise, so a second open, or a caller during the load, waits for the same module. While it loads the tab's root has `aria-busy="true"`; locally the chunk arrives in a few milliseconds, so no skeleton is drawn. After the load the tab is created and rendered only if it is still the tab shown; its object stays.

These four were picked because only their own tab uses their code: their modules leave `main`. The radio, Compose, Songs, Playlists, Artists, Styles and Patterns share their code with the player, the radio and each other, so splitting them moves little and risks the links between tabs.

### D2. HTML tabs built on first open
Lessons, References and the Guide's cards are built when the tab is first shown, then kept. `renderAll()` (startup, language change) rebuilds only the ones already built. The Sounds tab already works this way (`light-start` D1).

### D3. The "?" button from a build-time map
`ensureHelp(tab)` needs the card id of each tab. A Vite virtual module, `virtual:guide-help`, imports `src/guide.js` in Node (it has no imports) and exports `{ tab: id }` for the first card of each tab, the same as `GUIDE.find(c => c.tab === tab)`. In the dev server it is rebuilt when `src/guide.js` changes. The button's markup is unchanged.

### D4. Callers wait for the tab
- The backup (Settings) reads and writes Decode records through the Decode tab's store: it now loads the Decode module first (`recent`, `each`, `import`, mixtapes).
- `openGuide(id)` and "Show me" load the Guide before flashing a card.
- `openVoices(section)` waits for the Voci tab before `show(section)`.
- Everything else already checks the object (`if (decodeTab)`, `if (settingsPage)`, `if (voicesTab)`): before the first open there is nothing to update, and the open renders the current state.
- The checks' globals (`codingMiskDecode`, `codingMiskPhrases.tab`) are getters, so they see the tab once made.

### D5. Workers stay where they start today
- The Compose growth (growth-in-background D1) and the song cards' lengths use the growth worker at startup. Starting it at the first Play would make the first Play wait for the growth of the song in Compose, which can take seconds on a Live coder song; the review's "worker at first Play" conflicts with that rule, so it is not done.
- The radio's lanes start with a session (`warmLanes`), the Decode worker with the first file, Essentia and Beat This! on use. Unchanged.

## Risks

- A browser check that reads a lazy tab's DOM right after the page loads, without opening the tab, finds nothing. The checks that touch these tabs open them first; the ones run for this change say which.
- A language change while a lazy tab is loading: the tab renders with the language current at the end of the load.
- The first open of a lazy tab costs one chunk request; over a slow network it would show the empty tab for that time.
