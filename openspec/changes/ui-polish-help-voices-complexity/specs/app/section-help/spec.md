## ADDED Requirements

### Requirement: One help icon per section

Radio, Compose, the Groove Lab and Settings SHALL show one drawn help icon at the end of their section navigation row, after the quick-switch icon when there is one, in both navigation forms and on a phone. No other "?" button SHALL remain in these sections. The Guide view SHALL have none.

#### Scenario: The same place in Radio and Compose

- **WHEN** the person opens Radio and then Compose at 1440 × 900 in L1
- **THEN** each shows the help icon as the last item of its navigation row, and neither the ON AIR strip nor Compose's strip has a "?"

#### Scenario: The Groove Lab follows its view

- **WHEN** the person opens the Groove Lab on Styles and then on the Guide
- **THEN** the icon opens the Styles card's help, and on the Guide view there is no icon

### Requirement: Help icon where there is no navigation row

Songs, Playlists and Decode have no navigation row: they SHALL show the same icon, with the same look, as the last item at the top right of the section's head row (Decode: its strip with a file, the intro's head row without one), never inside the intro text.

#### Scenario: Songs, Playlists and Decode like the others

- **WHEN** the person opens Songs, Playlists and Decode at 1440 × 900 in L1
- **THEN** each shows the same drawn help icon as Radio and Compose at the top right of its head row, and no "?" inside the intro text

### Requirement: Help popover

A click on the help icon SHALL open a popover beside it with the section's Guide card title, "What it does" and "How to use it" (short texts from the card, in the page's language) and a link "Open in the Guide" that opens the Guide on that card. The person SHALL stay in the section.

#### Scenario: To the Guide

- **WHEN** the person presses "Open in the Guide" in the popover of Compose
- **THEN** the popover closes and the Guide opens on the Compose card

#### Scenario: Italian

- **WHEN** the page is in Italian and the person opens the popover of Settings
- **THEN** it reads "Cosa fa", "Come si usa" and "Apri nella Guida" with Italian texts

### Requirement: Closing the popover

Escape, a click outside, the icon again and a section change SHALL close the popover; Escape SHALL give the focus back to the icon.

#### Scenario: Open and close

- **WHEN** the person presses the help icon in Radio, reads, and presses Escape
- **THEN** the popover shows "What it does" and "How to use it" for the Radio, the Radio stays open, and after Escape the popover is closed and the icon has the focus

### Requirement: Popover size and loading

The popover SHALL fit inside the window at every width. The Guide's texts SHALL load on the first click, not at startup.

#### Scenario: Phone

- **WHEN** the window is 390 px wide and the person opens the popover of the Groove Lab
- **THEN** the popover lies inside the window with no sideways scroll

### Requirement: Lessons intro in one piece

The Lessons intro SHALL be one paragraph with its drawn keys inline at every width.

#### Scenario: Phone

- **WHEN** the window is 390 px wide and the person opens Lessons
- **THEN** the intro is at most about 100 px tall and its text runs across the width

