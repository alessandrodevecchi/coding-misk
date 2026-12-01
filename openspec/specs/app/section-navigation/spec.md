# app/section-navigation Specification

## Purpose

How each section switches between its views: the tab row or the index, the switch and help keys, the sticky strip and the keyboard.

## Requirements

### Requirement: One navigation component

Every section with sub-views (Radio, Compose, Settings, the Groove Lab) SHALL use the same navigation component, in one of two forms: a side index or a row of tabs. Tabs that do not fit one row SHALL scroll sideways in place. Texts SHALL be in English and Italian.

#### Scenario: Two sections, one component

- **WHEN** the person opens Radio and then Compose with the same form
- **THEN** both navigations look and behave the same, with their own views

### Requirement: Marks on each view

Both forms SHALL show, for each view, a drawn icon, its name, a grey counter of how many things it holds, an accent counter of things changed or waiting, a dot for a live state, and a status line (under the name in the index, in the tooltip on a tab). The chosen view SHALL be marked by the accent colour and a line (under the tab, on the left of the index entry).

#### Scenario: Same marks in both forms

- **WHEN** three commands are waiting in the radio and the navigation switches from tabs to index
- **THEN** the Console entry shows the accent counter 3 in both forms

### Requirement: Remembered view

Each section SHALL remember its last view, also after a reload. The remembered view SHALL NOT be part of the backup.

#### Scenario: Back to the same view

- **WHEN** the person opens Compose's Voices view, goes to Radio, then back to Compose
- **THEN** Compose shows the Voices view

### Requirement: Keyboard

The arrow keys SHALL move between views in both forms (Left and Right on tabs, Up and Down on the index), with Home and End for the first and the last view. The views SHALL be exposed as tabs and tab panels to assistive technology.

#### Scenario: Arrows on the index

- **WHEN** the index has focus on Program and the person presses Down
- **THEN** History opens and has focus

### Requirement: Automatic form

In the Automatic setting the component SHALL show the side index when the section has six views or more and the tab is at least 760 px wide, or when the tab is at least 1200 px wide whatever the number of views; otherwise it SHALL show tabs. At phone width it SHALL always show tabs, in one row that scrolls and stays on top, with a first "All" key that opens the whole list when there are six views or more.

#### Scenario: Radio in L1 and L3

- **WHEN** the radio is open in L1 at 1440 px and then in L3 at 1440 px
- **THEN** it shows tabs in L1 and the side index in L3

#### Scenario: Phone

- **WHEN** the Groove Lab is open at 390 px
- **THEN** its views show as a scrolling row of tabs with "All" first

### Requirement: Navigation setting and quick switch

Settings, Appearance section, SHALL have "Section navigation" with Automatic (default), Always index and Always tabs, remembered and included in the backup. It SHALL apply to Radio, Compose, Decode and the Groove Lab. Settings SHALL always use the index, and a phone SHALL always use tabs, whatever the setting. An icon at the end of the navigation SHALL cycle the three values at once and write the same setting; its tooltip SHALL name the current form and, for Automatic, the reason.

#### Scenario: Forcing the index

- **WHEN** the person presses the navigation icon in Radio in L1 until it says Always index
- **THEN** Radio and Compose show the side index, and Settings shows the same value

#### Scenario: Settings unaffected

- **WHEN** the setting is Always tabs
- **THEN** Settings still shows the index on a desktop, and the Groove Lab shows tabs

#### Scenario: Groove Lab with Automatic

- **WHEN** the setting is Automatic and the Groove Lab is open with its tab 800 px wide, then 700 px wide
- **THEN** it shows the side index at 800 px and a row of tabs at 700 px, the tabs that do not fit scrolling sideways

### Requirement: Sticky strip and navigation

The section strip and the navigation SHALL stay on top while the tab scrolls, under the header and under a pinned stage.

#### Scenario: Scrolling a long view

- **WHEN** the person scrolls Compose's Arrangement view down to the track's rack
- **THEN** the song strip and the view tabs stay visible

### Requirement: Section strip

Radio, Compose, Decode and Settings SHALL each have one strip on top with the object being worked on and its main actions: Radio the ON AIR strip; Compose the song picker, the title, the changed marks, Save and "Play this"; Decode the file, the tempo, "Play this" and "Open in Compose"; Settings the search and "Only changed". Songs and Playlists SHALL stay as they are.

#### Scenario: Decode strip

- **WHEN** a file is open in Decode
- **THEN** the strip shows its name, its tempo, "Play this" and "Open in Compose"

### Requirement: Settings and the Groove Lab on the component

The Settings index SHALL use the shared component in its index form and the Groove Lab's views SHALL use it in the form the navigation setting gives, keeping every Settings behaviour (sections, counters, search, "Only changed", reset of a section, remembered section, deep links) and every Groove Lab tab.

#### Scenario: Deep link still works

- **WHEN** the person follows the radio console's link to the AI settings
- **THEN** Settings opens on the section that holds them, marked in the index

### Requirement: Decode without views

Decode SHALL have no views. When its tab is wide, its cards SHALL go into two or three columns so that an open file fits one screen at 1440 × 900 in L3.

#### Scenario: Decode in L3

- **WHEN** a file is open in Decode in L3 at 1440 × 900
- **THEN** its tracks, its options and its export show without scrolling the page
