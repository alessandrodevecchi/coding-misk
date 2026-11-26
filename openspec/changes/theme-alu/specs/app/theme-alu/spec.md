## ADDED Requirements

### Requirement: ALU theme
The app SHALL offer a fourth theme, ALU, beside NEON, HW and LIGHT (CHIARO), in the ☰ "Theme and language" panel and in Settings → Appearance. Picking it SHALL apply it at once, store it, and a reload SHALL show it without a flash of another theme. The layout SHALL be the same as in the other themes.

#### Scenario: Picking ALU
- **WHEN** the listener opens the ☰ panel and presses ALU
- **THEN** the page turns matte light grey with dark text, thin borders, square keys and no glow, ALU is shown pressed, and after a reload the page starts in ALU

### Requirement: ALU variant
While ALU is on, a Variant row SHALL offer Light, Dark and System. Dark SHALL switch the body to the dark set of the same theme; System SHALL follow the system preference live. The variant SHALL be stored apart from the theme.

#### Scenario: Dark variant
- **WHEN** ALU is on and the listener presses Dark
- **THEN** the page turns dark grey with light text and the same keys, screens and accent, and a reload keeps it

### Requirement: One accent, red for on air
In ALU the accent SHALL be one orange, for what plays and for the main action; red SHALL be used only for on air and record; there SHALL be no glow outside the stage.

#### Scenario: Playing
- **WHEN** a song plays in ALU
- **THEN** the play key is orange with dark ink and the ON AIR mark is red

### Requirement: Screens and code
Readouts that imitate a display and the code SHALL sit on black screens. With the code theme on Automatic, ALU SHALL give the Alu code theme (black ground, the four role colours).

#### Scenario: Code panel
- **WHEN** ALU is on and the code theme is Automatic
- **THEN** the code panel is black with light text, blue labels, green strings and orange numbers

### Requirement: Stage and exports unchanged
In ALU the stage, its looks, the videos, the fragments and the live output SHALL draw as in NEON.

#### Scenario: Video
- **WHEN** a video is exported in ALU
- **THEN** its colours are the same as in NEON

### Requirement: Contrast
Every text in ALU SHALL reach 4.5:1 against its ground (7:1 for body text on the main grounds), and control borders 3:1, in both variants, checked on the tokens and in the browser.

#### Scenario: Token check
- **WHEN** `npm run check:alu-theme` runs
- **THEN** every pair passes in the light and the dark variant
