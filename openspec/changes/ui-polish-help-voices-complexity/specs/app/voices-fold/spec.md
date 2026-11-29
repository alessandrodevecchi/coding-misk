## ADDED Requirements

### Requirement: One collapsible head for the Voices groups

The Voice group of the Radio console and the Voices group of the Radio's Program view SHALL have the same collapsible head, and the Voices section of Compose's New song panel SHALL keep its own head of the same form with no second head inside: a chevron on the left, the group's name, and when closed a one-line summary of the voices. A click, Enter or Space on the head SHALL open and close it. The head SHALL expose its expanded state to assistive technology. Texts SHALL be in English and Italian.

#### Scenario: Close the console's Voice group

- **WHEN** a radio song is on air and the person presses the Voice head in the Console view
- **THEN** the group shows only its head with a line like «Narratore acceso · Traccia: come ora», and Song, the queue and the Mixer move up

#### Scenario: New song panel

- **WHEN** the person opens the New song panel's Voices section
- **THEN** the narrator and voice track blocks show under the section's head, with no second «Voices» head inside

#### Scenario: Program summary

- **WHEN** the voice track is off for the next songs and the person closes the Voices group in Program
- **THEN** the head reads a line like «Narratore acceso · Traccia spenta»

### Requirement: Queued voice command shown when closed

A closed console Voice group SHALL show an accent dot on its head while a voice command waits on the song on air (narrator more or less, a voice track change, a typed line), with a tooltip that says so.

#### Scenario: Dot

- **WHEN** the Voice group is closed and the person presses V (narrator talks more)
- **THEN** the head shows the dot until the command has been heard

### Requirement: Remembered per place

Each head SHALL be open the first time and then remember its state per place, also after a reload, in the store that remembers the voices' folded parts. The state SHALL NOT be part of the backup.

#### Scenario: Two places apart

- **WHEN** the person closes the console's Voice group, reloads, and opens Program
- **THEN** the console's group is still closed and Program's Voices group is open

### Requirement: No console rebuild

Opening or closing the console's Voice group SHALL NOT rebuild the console, and the console's on-air redraws and long tasks SHALL NOT get worse.

#### Scenario: Same nodes

- **WHEN** the person closes and opens the Voice group while a song is on air
- **THEN** the console's buttons are the same elements before and after
