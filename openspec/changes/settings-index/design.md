## Context

- The Settings page (`src/settings/settings.js`, `#31`) renders 18 cards into `#tab-impostazioni` in one `.set-grid`: Appearance, Texts on stage, Voices and phrases, Audio, Video, Vertical fragments, Live output, Radio, AI assistant, Library, Code widgets, Code over, Stage widgets, Stage videos, Deep beat analysis, Oscilloscope, Advanced, Data. Cards were appended as features arrived, so the order follows history, not use.
- Every control already has a help text under it and as the tooltip of its label (`settings-polish`, `row(label, control, hint)`).
- `render()` rebuilds the whole page on most changes; the previews (video, Code over, fragments, app widgets) skip their frame when their canvas is hidden (`offsetParent` null).
- Many settings are stored whole with their defaults filled in (code widgets, stage widgets, Code over, app widgets, oscilloscope, captions, video, fragments): a stored object does not say whether the person changed it, only whether a field differs from its default.
- Other places open Settings at a card by id: `openSettings` (AI, `#set-ai`), `openVideoSettings` (`#set-video`), the "Texts on stage" links (`#set-captions`), and the Guide's "Show me" (`#set-code-theme`, `#set-widgets`, `#set-stage-widgets`, `#set-code-over`, `#set-live`).
- Parallel work: `feat/95-header-menu` moves theme and language from the top bar into a menu; this change does not touch the top bar.

## Goals / Non-Goals

**Goals:** find any option in one or two steps; see what was changed; put a section back to its defaults; keep every option's behaviour, storage key and help text; work at 390 px and with the keyboard.

**Non-Goals:** new options or new defaults; a full-screen Settings page; moving theme and language out of the top bar; changing the backup format.

## Decisions

### D1. The grouping criterion: what the person is doing

A section answers "what am I doing when I want to change this?". Options that act on the same thing the person is looking at sit together, whatever card they came from. Options that change how the engine decides, kept for experiments and comparisons, go under Advanced. Sections are ordered from the most to the least used.

| #   | Section (it / en)                     | The person is…                                      | Options |
| --- | ------------------------------------- | --------------------------------------------------- | ------- |
| 1   | Aspetto / Appearance                  | choosing how the app looks and speaks               | 3       |
| 2   | Codice / Code                         | reading the code panel: its colours, font, widgets  | 49      |
| 3   | Palco / Stage                         | watching the stage: render, texts, widgets, looks   | 53      |
| 4   | Ascolto e radio / Listening and radio | listening, steering the radio                       | 9       |
| 5   | Voci / Voices                         | writing and hearing spoken lines                    | 3       |
| 6   | Video ed export / Video and export    | saving audio, videos, fragments, going live         | 30      |
| 7   | Decodifica / Decode                   | turning a track into code                           | 1       |
| 8   | Dati e backup / Data and backup       | keeping, moving or clearing what is in this browser | 0       |
| 9   | Avanzate / Advanced                   | experimenting with how songs grow and are steered   | 6       |

An option is one stored value set by one control (a group of checkboxes that is stored as one list counts once; each instrument of the widget cards counts once). 154 options in all. Data and backup holds actions only (export, import, reset, show hidden songs).

| Option                                     | Notes                                                                                                                                                     |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A (chosen)** by what the person is doing | The code theme sits with the code widgets, the render with the stage widgets; rare engine options apart. Matches how the owner tests (one area at a time) |
| B by feature, one section per card         | 18 sections, the same scattering as today; the index would only be a table of contents                                                                    |
| C by kind of control (look, sound, files)  | "Sound" would mix the volume, the export format and the voice samples; the code theme and the code widgets would still sit apart                          |

No "Composition" section: Compose's own choices live in the New song panel and the song's configuration; the only Compose-wide settings are the growth search options, which are experiments (Advanced). The AI assistant sits with the radio because its only area today is the radio console; when Compose gets an area (ai-assistant D11) the card can move or show in both.

### D2. The mapping: old place → new section

Cards move whole, with their id, except Appearance and Audio, which are split by subject into new cards. Row order inside a card does not change.

| Old card           | Option (English label)                                                                                                                                                                                                                             | New section         | New card                                 |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ---------------------------------------- |
| Appearance         | Theme, Follow the system, Language                                                                                                                                                                                                                 | Appearance          | Appearance (`#set-look`)                 |
| Appearance         | Code theme, Code font, Code size, Dim muted lines, Lit notes                                                                                                                                                                                       | Code                | Code panel (`#set-code`)                 |
| Audio              | Code typing                                                                                                                                                                                                                                        | Code                | Code panel                               |
| Code widgets       | Write widgets; General (At most at once, Notes as, Slot order, Secondary widgets, Widget notes, One-row pianoroll ×2); Muted lines (window, Dim); Widgets; Instruments (8); Parameters; App widgets (hit grid 10, tone cloud 12); Sizes            | Code                | Code widgets (`#set-widgets`)            |
| Appearance         | Render, Render on slow devices, Render density                                                                                                                                                                                                     | Stage               | Stage render (`#set-stage-render`)       |
| Texts on stage     | Texts on stage, What to show (5), Step line, How each voice is marked, Where, In videos too                                                                                                                                                        | Stage               | Texts on stage (`#set-captions`)         |
| Stage widgets      | Widgets over the visual; General (Panels in Monitor, Side panels at most, Instruments and widgets, Colours, Silent instruments); Widgets; Instruments (8); Fast video (note)                                                                       | Stage               | Stage widgets (`#set-stage-widgets`)     |
| Code over          | On the page's stage, Code side, Code width, Band opacity, Line being edited, Lit tokens, Long lines                                                                                                                                                | Stage               | Code over (`#set-code-over`)             |
| Oscilloscope       | Screen, Mode, Oversample audio, 14 parameters with their links                                                                                                                                                                                     | Stage               | Oscilloscope (`#set-oscilloscope`)       |
| Stage videos       | folders (data, not an option), Size                                                                                                                                                                                                                | Stage               | Stage videos (`#set-stage-videos`)       |
| Audio              | Volume                                                                                                                                                                                                                                             | Listening and radio | Listening (`#set-listen`)                |
| Appearance         | Radio visual                                                                                                                                                                                                                                       | Listening and radio | Radio (`#set-radio`)                     |
| Radio              | Transitions, Harmony, Profile, Console commands apply to, Default material                                                                                                                                                                         | Listening and radio | Radio                                    |
| AI assistant       | Engine, Model (shown), Status (shown), Mode; Compose (soon)                                                                                                                                                                                        | Listening and radio | AI assistant (`#set-ai`)                 |
| Voices and phrases | The lines you write, Samples of unsaved lines, How often, Space of the samples (shown), Reset                                                                                                                                                      | Voices              | Voices and phrases (`#set-phrases`)      |
| Audio              | Export format, MP3 quality, Export speed                                                                                                                                                                                                           | Video and export    | Audio export (`#set-audio`)              |
| Video              | Layout, Quality, Song card, Code colours, Real scope, Visual, Render, Soul, Soul panel, Texts (link), Direction presets                                                                                                                            | Video and export    | Video (`#set-video`)                     |
| Vertical fragments | Format, What to show, Visual proportions, Visual, Render, Soul view, Files, Top band, Bottom band, Blurred surround, Turned by 90°, Code, Tagline, Full video line, Song title, FRAGMENT label, Next number, Glitch, Default length; From a recipe | Video and export    | Vertical fragments (`#set-fragments`)    |
| Live output        | Open the broadcast window, Control room                                                                                                                                                                                                            | Video and export    | Live output (`#set-live`)                |
| Deep beat analysis | Use it in Full; download, Remove                                                                                                                                                                                                                   | Decode              | Deep beat analysis (`#set-beat-tracker`) |
| Data               | Export everything, Import, Reset everything, Include all Decode analyses                                                                                                                                                                           | Data and backup     | Data (`#set-data`)                       |
| Library            | Show hidden built-in songs                                                                                                                                                                                                                         | Data and backup     | Library (`#set-library`)                 |
| Advanced           | shapes line (shown), Growth shapes tried, Try all, Keep, Random order, Long song from, Chooser on air                                                                                                                                              | Advanced            | Advanced (`#set-advanced`)               |

The "Next number" of fragments is a counter, not a preference: it is shown, never counted as changed and never reset. "Direction presets" are saved data, not an option.

### D3. One page, one section shown

The page keeps every card in the DOM and hides the sections not open (`hidden`). The search and the filter need every row; the checks keep finding controls by id; the previews already skip hidden canvases. A section opens from its index entry; the open section is remembered in `coding-misk-settings-sec` (working state: left out of the backup, cleared by Reset everything).

| Option                                                    | Notes                                                                                     |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| **A (chosen)** every card rendered, other sections hidden | Search across sections without a second renderer; the page costs what it costs today      |
| B only the open section rendered                          | Lighter page, but search needs every row's text and the deep links would render on demand |

Layout: on a wide tab a 220 px index on the left, sticky, and the section on the right with its name, "N options · M changed" and "Reset this section". The index holds the search field, the "Only changed" chip and one entry per section: icon, name, and a badge with the number of changed options (none when zero).

### D4. Changed options

`src/settings/sections.js` lists every option with its section, the selector of its control and a test that compares the stored value (normalised with the module's own function: `widgetSettings`, `stageSettings`, `codeOverSettings`, `oscSettings`, `captionSettings`, `fragmentOpts`, …) with the default. A changed option marks its row: the label gets a "changed" tag drawn by CSS (so the label's text and tooltip stay as they are), and grouped controls without a row (widget checkboxes, instruments) get an accent edge. Language is an option that is never "changed": it is a choice, not a departure from a default.

### D5. Search and "Only changed"

Typing in the search field (or turning on "Only changed") shows results from every section, each section with its name as a heading; the index entry of the open section loses its highlight. A row matches when its label or help text contains every word typed (case and accents ignored); a card whose title matches shows whole. Folded parts (`details`) that hold a match open while the results show and do not change what is remembered as open. Cards with no match hide; previews hide while results show. An empty result says so. Escape in the field clears it. Both together: the changed options that match.

### D6. Reset this section

The key asks for a second press (`confirmTwice`), then puts every option of the section back to its default through the same path the controls use (the app's setters for theme, volume, code theme, radio, phrases, captions; the stored keys removed otherwise; the app told as the cards' own Defaults keys do). A toast says how many options were reset. It never changes the language, and never touches data: songs, stage video folders, direction presets, the fragment counter, the beat tracker's files, the AI model. Disabled when nothing in the section is changed; hidden in Data and backup.

### D7. Phone width

Under 640 px of tab width (container query), the page shows either the index (search, chip, the list of sections as full-width rows of at least 44 px) or one section with a "‹ Sections" key above its name. Results of a search show under the search field. Opening Settings shows the section last open, with the key to the list.

### D8. Keyboard and accessibility

The index is a `nav` with a list of buttons; the open one has `aria-current="true"`. Arrow up and down, Home and End move between entries; Enter or Space opens one and moves the focus to the section's heading. The search field has a label; the result count is in an `aria-live` region. Every key uses the app's focus ring. Icons are drawn SVG (`src/icons.js`), never emoji.

### D9. Deep links

`settingsPage.reveal(selector)` opens the section that holds the element, clears the search and the filter, shows the section on a phone, scrolls to the element and flashes it. `openSettings` (AI), `openVideoSettings`, the "Texts on stage" links and the Guide's "Show me" for elements inside Settings use it.

## Risks / Trade-offs

- [Checks that click controls after opening Settings] → each opens the card's section first (`[data-set-nav=…]`); the changes stay in this branch's own commits so they merge cleanly with `fix/95-stale-checks`.
- [A new option added later without an entry in `sections.js`] → `check-settings.cjs` lists every row with a control that no option marks, against a short list of rows that are actions or information.
- [Stage and Code are long sections] → their cards keep their own folded parts; search reaches any row.
