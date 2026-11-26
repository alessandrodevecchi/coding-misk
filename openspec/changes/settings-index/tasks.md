## 1. Sections and options (about 1.5 h)

- [x] 1.1 `src/settings/sections.js`: the nine sections (id, icon, order), the card → section map, the option list (section, control selector, changed test, reset) with the defaults from each module's normaliser (D1, D2, D4); verify the count per section matches the design.
- [x] 1.2 Split the Appearance and Audio cards into Appearance, Code panel, Stage render, Listening, Radio and Audio export; give every card an id; keep every row, its control and its help text (D2).

## 2. Page (about 2 h)

- [x] 2.1 The shell in `src/settings/settings.js`: index with icons and counters, the section header (name, counts, Reset this section), one section shown, the section remembered (`coding-misk-settings-sec`, left out of the backup) (D3).
- [x] 2.2 Changed marks on rows and groups (D4); "Only changed" and search across sections, folded parts opened without changing what is remembered, empty result, Escape (D5).
- [x] 2.3 Reset this section with a second press, through the app's setters; language and data untouched (D6).
- [x] 2.4 Phone layout with a container query, "‹ Sections", 44 px entries (D7); keyboard on the index, focus to the heading, `aria-live` result count (D8).
- [x] 2.5 `settingsPage.reveal()` and the deep links in `src/main.js` (AI, video, texts on stage, Guide "Show me") (D9).
- [x] 2.6 Styles for neon, hardware and light; texts in English and Italian (`src/i18n.js`); drawn icons in `src/icons.js`.
- [x] 2.7 A language change while Settings show (top bar, the page's own keys, or any other place that calls `setLang`) redraws the index, sections, counters and hints in place, keeping the section, the search and the scroll (`coding-misk-lang` event from `src/i18n.js`, owner's bug of 2026-11-26); a check in `check-settings.cjs`.

## 3. Docs and checks (about 1.5 h)

- [x] 3.1 The Guide card of Settings (`src/guide.js`, en and it), `npm run check:guide`; `npm run knowledge`, the Settings note by hand, `npm run check:knowledge`.
- [x] 3.2 `tools/check-settings.cjs`: the index, sections, counters, search, Only changed, reset, remembered section, phone list, keyboard, deep link, every option's control found in its section, every control row marked by an option or listed as an action; the existing checks kept.
- [x] 3.3 Every browser check that opens Settings opens the card's section first; run check-settings, check-beat-tracker, check-code-themes, check-oscilloscope, check-voices-tab, check-ai, check-stage-video `--only folders` and the short ones; `npm run build`.
- [x] 3.4 Screenshots before and after in neon, hardware and light at 1300 and 390 px (`notes/settings-index/foto/`); DEVLOG entry in Italian.
