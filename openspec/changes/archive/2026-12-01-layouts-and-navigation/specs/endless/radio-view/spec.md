## MODIFIED Requirements

### Requirement: Radio tab

The app SHALL have a Radio tab next to Compose and Songs, in Italian and English. The stage SHALL stay in its place in the layout in use, as in the other tabs, and every existing visual SHALL be usable. The tab SHALL show the ON AIR strip on top and three views: Console (the curve of the song on air and the console), Program (the song on air in detail and the choices for the next songs) and History. The code of the song on air SHALL show in the code panel of the layout.

#### Scenario: Open the radio

- **WHEN** the user opens the Radio tab
- **THEN** the ON AIR strip and the Console view show, and nothing plays until the user presses start

#### Scenario: Visuals

- **WHEN** the radio plays and the user picks another visual
- **THEN** the stage shows that visual and its instruments react to the radio

### Requirement: Now playing card

The radio SHALL show, for the song on air: title, styles per part, key, tempo, energy shape with the current position in the song, the section playing, and the next changes coming (the next build steps with their bar and comment). The title and the bar SHALL show in the ON AIR strip, the energy shape with the position in the Console view, and the other details and the next changes in the Program view. A new song SHALL be announced in the strip when its first bar plays.

#### Scenario: Card follows the song

- **WHEN** the radio moves from one song to the next
- **THEN** on the first bar of the new song the strip shows its title, the Program view its styles, key and tempo, the Console view its shape, and the position starts again from the beginning

#### Scenario: Next changes

- **WHEN** a build step is coming in the song on air
- **THEN** the Program view lists it with its bar before it happens
