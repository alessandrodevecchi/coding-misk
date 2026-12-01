## ADDED Requirements

### Requirement: ALU theme
The app SHALL offer a fourth theme, ALU, beside NEON, HW and LIGHT (CHIARO), in the ☰ "Theme and language" panel and in Settings → Appearance. Picking it SHALL apply it at once, store it, and a reload SHALL show it without a flash of another theme. The layout SHALL be the same as in the other themes.

#### Scenario: Picking ALU
- **WHEN** the listener opens the ☰ panel and presses ALU
- **THEN** the page turns matte light grey with dark text, thin borders, square keys and no glow, ALU is shown pressed, and after a reload the page starts in ALU

### Requirement: GRAFITE, the dark ALU
The picker SHALL offer GRAFITE (en GRAPHITE) as its own theme: the dark set of ALU with the same keys, screens and accent. There SHALL be no variant row and no «Follow the system» option. A stored System variant or «Follow the system» SHALL become, once at start, the theme the system showed at that moment.

#### Scenario: Picking GRAFITE
- **WHEN** the listener presses GRAFITE in the ☰ panel
- **THEN** the page turns dark grey with light text and the same keys, screens and accent, and a reload keeps it

#### Scenario: Old follow setting
- **WHEN** the app starts with «Follow the system» stored and the system in dark mode
- **THEN** the theme is NEON, stored as such, and the follow setting is gone

### Requirement: Screens and numbers in ALU
In ALU and GRAFITE the stage bar, the hidden stage strip, the radio's on-air strip and the player's title line SHALL be black screens; only the player's bar counter SHALL use dot-matrix digits. Section views and panels SHALL show a written number by position; no key SHALL switch views by number.

#### Scenario: Panel hidden
- **WHEN** a view has three panels and the second is hidden
- **THEN** the shown panels read 01 and 02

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

### Requirement: Coloured knobs in ALU
In ALU and GRAFITE, above phone width, the main control of each compact rack row and the radio's Chaos, Energy, Complexity and Narrator SHALL be knobs; the rack's first four knobs and the radio's four SHALL take the four colours (blue, green, white, orange) with their number in the same colour. On a phone they SHALL stay sliders with a cap in the knob's colour. The hardware theme's knobs and faders SHALL not change.

#### Scenario: Turning a rack knob
- **WHEN** the listener drags the blue knob of the first device up in ALU
- **THEN** its value rises, the number beside it in blue follows, and the song gets the new value as with the slider

### Requirement: Shortcut keys on the console
In every theme the radio console's commands that have a keyboard shortcut SHALL show the key inside the button, hidden on phones and touch screens; in ALU and GRAFITE the buttons SHALL be square keys. The commands and shortcuts SHALL not change.

#### Scenario: Neon console
- **WHEN** the radio plays in NEON at 1440 px and the console is open
- **THEN** «Più scuro» shows a small «[» and the console's groups keep their rows

### Requirement: Code numbers in the knobs' colours
In ALU and GRAFITE with the Alu code theme, the code panel SHALL show each number written by a coloured knob of the open track, and the `.knob(n)` slider of such a knob, in the knob's colour; other numbers and sliders SHALL keep the theme's colours, and the code text SHALL not change.

#### Scenario: Low-pass first
- **WHEN** the open track's first device is a Low-pass at 1200 Hz
- **THEN** `1200` in its `.lpf(1200)` is blue with a line under it, and turning the knob changes the blue number

### Requirement: Theme picker with preview tiles
The theme choice in the ☰ "Theme and language" panel and in Settings → Appearance SHALL be one grid of tiles, three per row, adding rows as themes are added, with no tile cut and no sideways scroll at 390 px. Each tile SHALL show a small swatch in the colours of the theme it stands for, not of the active theme, and the theme's name.

#### Scenario: Five tiles in the panel
- **WHEN** the listener opens the ☰ panel at 390 px or at 1440 px
- **THEN** five tiles show in two rows inside the panel, GRAFITE whole, each with its own colours, and the active theme's tile has a thick border and a check mark

#### Scenario: Same picker in Settings
- **WHEN** the listener opens Settings → Appearance
- **THEN** the Theme row shows the same tiles, and pressing one applies that theme at once and marks it in the ☰ panel too

### Requirement: Pressed theme tile
The pressed theme tile SHALL be marked by more than colour, with a thicker border and a check mark, in every theme. Keyboard focus SHALL be visible, and each tile SHALL be a button with `aria-pressed` in a labelled group.

#### Scenario: Keyboard
- **WHEN** the listener tabs to the GRAFITE tile in ALU and presses Enter
- **THEN** the focus ring shows around the tile, GRAFITE applies, and its tile alone has the thick border and the check mark


### Requirement: Square corners everywhere in ALU
In ALU and GRAFITE, chips, keys, key groups and containers outside the stage SHALL take the theme's corners (chips and small keys 4 px, keys 6 px, fields 5 px, cards and strips 8 px): no visible element SHALL be rounder than the theme allows for its size (4 px up to 32 px tall, 6 px up to 48 px, 8 px above). Knobs, LEDs, dots and what is round by nature SHALL stay round. The other themes SHALL NOT change.

#### Scenario: Compilation and export groups
- **WHEN** the listener opens the Radio's Program view in ALU
- **THEN** the compilation key with its lamps, the export and record group and the instrument boxes of the Arrangement have corners no rounder than the chips beside them

### Requirement: Free clips in the clips' colour
In ALU and GRAFITE a clip of the free timeline SHALL have the same full colour as a clip that fills its section (the dark key: black in ALU, warm white in GRAFITE, with its ink). The selected track's clips SHALL stay orange, and the growth's stripes SHALL stay visible over the clips in both variants. «Play from this section» SHALL have the same colour as the clips.

#### Scenario: A song made of free clips
- **WHEN** the listener opens a song made of free clips in Compose in ALU
- **THEN** its clips are black like Luci Rosse's, and «Play from this section» is the same black

### Requirement: No neon leftovers in ALU's small parts
In ALU and GRAFITE the rack's module switch on a phone SHALL show only ALU's slot, without neon's round frame behind it, and the pattern legend's «in the song» mark SHALL be lowercase like the theme's other labels.

#### Scenario: Rack on a phone
- **WHEN** the listener opens a track's rack at 390 px in ALU
- **THEN** each module's switch is the dark slot with its square slider and no orange ring under it
