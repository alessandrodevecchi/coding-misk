## Why

Settings is one long page: 18 cards, about 360 controls, nearly 12 screens on a desktop and 21 on a phone (interface review of 12 November, `#44`, problem 2). To change one option a person scrolls and reads everything. Since that review the page grew: the learned beat tracker, the AI assistant, code themes, the oscilloscope, stage videos, voices and my phrases, growth shapes, Opus export, the backup of Decode analyses. Cards were added where there was room, so related options sit apart: the code theme is in Appearance while the code widgets are eight cards below, the stage render is in Appearance while the stage widgets are further down, the typing speed of the code is in Audio.

The owner approved proposal P5 ("Settings with an index") on 2026-11-26 and asked for a grouping with a clear criterion that brings related options together and puts the rarely used ones under Advanced.

## What Changes

- **An index of sections** on the left of the Settings page: nine sections grouped by what the person is doing (D1), each with a drawn icon and a counter of its changed options. One section shows at a time. The last section opened is remembered.
- **Search** across every section: it shows the matching options wherever they are, under the name of their section.
- **"Only changed"** filter: the options that differ from their default, across every section, each marked "changed".
- **"Reset this section"**: puts the options of the open section back to their defaults, after a second press. Language and stored data (songs, folders, presets, downloaded files) are never touched.
- **Cards regrouped** (D2): the Appearance and Audio cards are split by subject; every other card moves whole. Every option keeps its behaviour, its storage key and its help text (`settings-polish`).
- **Phone width**: the index becomes a list; a section opens in its place with a "Sections" key to go back.
- Links that open Settings at a card (the AI row of the radio console, the radio's video gear, "Texts on stage" from the export menus, the Guide's "Show me") open that card's section.
- Texts in English and Italian, the Guide card, the knowledge note, the browser checks that open Settings.

Not in scope: the top bar (theme and language stay there; the header menu is `#95`), Settings as a full-screen page (it stays beside the code, as decided), new options, the content of any card.

## Capabilities

### New Capabilities

- `app/settings-index`: how the Settings page is organised and navigated: sections, index, counters, search, the changed-only filter, the section reset, phone layout, deep links.

### Modified Capabilities

None. Every option's behaviour and storage stay as their own capabilities describe them.

## Impact

- `src/settings/settings.js` (layout, sections, search, filter, reset), a new `src/settings/sections.js` (the sections, the card map and the option list with defaults), `src/style.css` (and `src/theme-light.css` if a colour needs it), `src/i18n.js`, `src/icons.js` (section icons), `src/main.js` (deep links), `src/settings/backup.js` (the remembered section is working state, not backed up), `src/guide.js`, `docs/knowledge/`.
- Browser checks that open Settings gain a step that opens the card's section: `check-settings.cjs` (adapted and extended), `check-ai`, `check-beat-tracker`, `check-code-over`, `check-code-themes`, `check-code-widgets`, `check-decode-library`, `check-live`, `check-oscilloscope`, `check-render-styles`, `check-songs-tab`, `check-stage-video`, `check-stage-widgets`, `check-video`, `check-voices-tab`, `check-widget-placement`.
- No change to songs, fixtures, levels, exports or the backup format.
