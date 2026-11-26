# Spec Delta

## Purpose

Lets a person find, review and reset any option of the Settings page in one or two steps, by grouping the options into sections by what the person is doing and showing one section at a time.

## ADDED Requirements

### Requirement: Sections and index

The Settings page SHALL group its options into nine sections, in this order: Appearance, Code, Stage, Listening and radio, Voices, Video and export, Decode, Data and backup, Advanced (Italian: Aspetto, Codice, Palco, Ascolto e radio, Voci, Video ed export, Decodifica, Dati e backup, Avanzate), as listed in the design's mapping. An index SHALL list the sections, each with a drawn icon, its name and the number of its options that differ from their default (shown only when above zero). The page SHALL show one section at a time, with its name, its number of options and of changed options. The section last opened SHALL be shown the next time Settings opens, also after a reload. Every option SHALL keep its behaviour, its storage key and its help text.

#### Scenario: Opening a section

- **WHEN** the person presses "Code" in the index
- **THEN** the code panel's options and the code widgets show, the other sections are hidden, and "Code" is marked as the current entry

#### Scenario: Remembered

- **WHEN** the person opens "Stage", closes Settings and reloads the page
- **THEN** opening Settings shows the Stage section

#### Scenario: Counter

- **WHEN** the person sets the code font to VT323
- **THEN** the Code entry of the index shows 1, and the Code font row is marked "changed"

### Requirement: Search

The index SHALL have a search field. While it holds text, the page SHALL show the options of every section whose label or help text contains every word typed, ignoring case and accents, grouped under their section's name; a card whose title matches SHALL show whole. When nothing matches the page SHALL say so. Escape in the field SHALL clear it and show the open section again.

#### Scenario: Finding an option in another section

- **WHEN** the Appearance section is open and the person types "opus"
- **THEN** the Export format row of Video and export shows, under "Video and export"

### Requirement: Only changed

The index SHALL have an "Only changed" chip. While it is on, the page SHALL show, from every section, only the options that differ from their default, each marked "changed". With text in the search field too, only the changed options that match SHALL show.

#### Scenario: Reviewing changes

- **WHEN** the person has changed the theme and the oscilloscope's screen and turns "Only changed" on
- **THEN** the Theme row and the Screen row show, under Appearance and Stage, and nothing else

### Requirement: Reset this section

Each section with options SHALL have a "Reset this section" key, disabled when no option of the section is changed. It SHALL ask for a second press, then put every option of the section back to its default and say how many were reset. It SHALL NOT change the language, and SHALL NOT delete songs, stage video folders, direction presets, the fragment counter, downloaded model files or any other stored data.

#### Scenario: Resetting Stage

- **WHEN** the person has changed the render and the stage widgets' colours and presses "Reset this section" twice in the Stage section
- **THEN** the render is Normal, the colours are back to their default, the Stage counter shows nothing, and the stage video folders are still listed

### Requirement: Phone width

When the Settings page is narrower than 640 px, it SHALL show either the index as a list of sections or one section with a key that goes back to the list. Index entries SHALL be at least 44 px tall.

#### Scenario: Phone

- **WHEN** the page is 390 px wide and the person presses "Voices" in the list
- **THEN** the list hides, the Voices section shows with a "Sections" key above its name, and that key brings the list back

### Requirement: Keyboard and links

The index entries SHALL be buttons that arrow keys, Home and End move between; opening one SHALL move the focus to the section's heading. Every key SHALL show the app's focus ring. A link that opens Settings at a card (the console's AI settings, the radio's video settings, "Texts on stage", the Guide's "Show me") SHALL open the section that holds the card and bring the card into view.

#### Scenario: AI settings from the console

- **WHEN** the person opens the AI settings from the radio console
- **THEN** Settings opens on Listening and radio with the AI assistant card in view

### Requirement: Language change while open

When the language changes while Settings show, from any place in the app, the page SHALL show every text in the new language at once, without closing and reopening, and SHALL keep the open section, the search text and its results, and the scroll position.

#### Scenario: Switching to Italian

- **WHEN** Settings show the Stage section and the person switches the app to Italian
- **THEN** the index, the heading, the counts, the hint and the cards are in Italian, Stage is still open and the page has not scrolled
