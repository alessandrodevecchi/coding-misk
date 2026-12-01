# Spec Delta

## Purpose

Controls that look and behave the same everywhere: drawn icons, three heights, four radii, six text sizes, clear states, and a page a keyboard can move through.

## ADDED Requirements

### Requirement: Drawn icons on buttons
Buttons SHALL show drawn SVG icons that take the text colour, not text symbols that the system draws (▶ ■ ❚❚ ⏮ ⏭ ⬇ ✂ ⚙ ⚗ ☰ ▦ ▣ ★ ◉ ▲ ▼ ⇥). Accessible names and tooltips SHALL NOT start with a symbol.

#### Scenario: Player bar
- **WHEN** the page opens
- **THEN** Previous, Play, Stop and Next in the player bar each show a drawn icon and their names read "Previous song", "Play", "Stop", "Next song" without symbols

### Requirement: Control heights and radii
Buttons SHALL use one of three heights: 28 px (dense rows, chips), 36 px (actions and fields) or 44 px (Play, and player buttons on a phone). Controls SHALL use one of four radii: 4 px, 8 px, 14 px or full.

#### Scenario: Export button
- **WHEN** the user looks at Export in Compose on desktop
- **THEN** it is 36 px tall with a 4 px radius and a 16 px icon

### Requirement: Text sizes
Interface text SHALL use the sizes 30, 17, 14, 13, 12 and 11 px; no interface text SHALL be smaller than 11 px, except inside device imitations and graphs.

#### Scenario: Radio curve labels
- **WHEN** the Radio shows its energy curve
- **THEN** its labels are at least 11 px

### Requirement: Uniform states
Buttons, chips and player buttons SHALL show hover with the accent border, keyboard focus with the app's ring, on with the accent border and a light accent fill, and disabled with no fill and muted text at full opacity, with a contrast of at least 4.5:1 in the neon, light and hardware themes.

#### Scenario: Disabled Previous
- **WHEN** no song list is open and Previous is disabled
- **THEN** its icon reads at least 4.5:1 against the bar

### Requirement: One word per thing
The Italian interface SHALL say "battuta" for a bar in the player bar, as the stage does.

#### Scenario: Player bar in Italian
- **WHEN** a song plays with the interface in Italian
- **THEN** the player bar reads "battuta 1 / 222"

### Requirement: Keyboard and landmarks
The first Tab stop SHALL be a "Skip to content" link that moves focus to the tab content. The tab content SHALL be the page's `main`, and the page SHALL have one `h1` naming the open tab. On every row of tabs and on the two mode buttons, Left and Right SHALL move to and open the previous and next tab, Home and End the first and last.

#### Scenario: Skip link
- **WHEN** the user presses Tab once after the page loads and then Enter
- **THEN** focus moves to the open tab's content, past the header and the stage

#### Scenario: Arrows on the tabs
- **WHEN** focus is on the Compose tab and the user presses Right
- **THEN** the Songs tab opens and has the focus
