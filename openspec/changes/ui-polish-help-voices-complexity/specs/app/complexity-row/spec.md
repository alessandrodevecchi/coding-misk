## ADDED Requirements

### Requirement: Complexity buttons on their own row

The Arrangement group of the Radio console SHALL show «− Simpler» then «+ More complex» together on a row of their own under the instrument rows and before the Riser row, at every width. Each button SHALL show its key (− and +) and declare it to assistive technology; the keys SHALL stay the same.

#### Scenario: L1 at 1440

- **WHEN** a radio song is on air in L1 at 1440 × 900
- **THEN** «− Simpler» and «+ More complex» sit side by side on one row under the instruments, in that order, and no instrument row holds them

#### Scenario: Key

- **WHEN** the person presses + with the focus outside a field
- **THEN** «More complex» is queued as before

### Requirement: Track count beside them

The line «N tracks play · usually up to U · at most 12» SHALL sit on the same row, after the two buttons, and not at the bottom of the group. On a phone it SHALL go under the buttons.

#### Scenario: Phone

- **WHEN** the window is 390 px wide
- **THEN** the two buttons share one line and the count line is under them
