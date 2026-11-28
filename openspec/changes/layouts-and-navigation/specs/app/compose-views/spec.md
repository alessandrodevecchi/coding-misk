## ADDED Requirements

### Requirement: Four views

Compose SHALL have four views: Arrangement, Growth, Voices and Song, in this order, Arrangement first. Every control SHALL keep its behaviour, whatever view holds it.

#### Scenario: First visit

- **WHEN** the person opens Compose for the first time
- **THEN** the Arrangement view shows the timeline and one track below it in the first screen at 1440 × 900 in L1

### Requirement: Arrangement and Growth views

Arrangement SHALL show the timeline, the chosen section's settings and tools, Play from section, Loop and Follow, the number of tracks playing in the chosen section, and one open track with its pattern row and rack. Growth SHALL show the growth options: profile, style, growth, duration, shape, code view, generation, comments, names, functions and options.

#### Scenario: Growth options apart

- **WHEN** the person opens the Growth view
- **THEN** the growth options show and the timeline does not

### Requirement: Voices and Song views

Voices SHALL show the voices block: voice parts, the voice track's phrases and the narrator. Song SHALL show Save as, the New song panel, Export, Fragments, Continue in radio, Delete and Restore original.

#### Scenario: Closing the voices

- **WHEN** the person works in Arrangement
- **THEN** no voice control shows, and the Voices view holds all of them

### Requirement: Compose strip

Compose SHALL show a strip above its navigation with the song picker, the title, the changed marks, Save and "Play this", in every view.

#### Scenario: Saving from the Growth view

- **WHEN** the person changes the growth shape in the Growth view and presses Save in the strip
- **THEN** the song is saved with the new shape

### Requirement: One open track

The Arrangement view SHALL open with one track open at a time, the one selected in the timeline. Selecting another track SHALL open it in place of the first. The track panel's other two views (every track of the section, the section summary) SHALL stay reachable from its switch.

#### Scenario: Selecting a track

- **WHEN** the person clicks the bass row of the timeline
- **THEN** the bass's panel replaces the open track's panel

#### Scenario: Every track of the section

- **WHEN** the person picks "Every track" in the track panel's switch
- **THEN** every track of the section shows, as today, and the choice is remembered

### Requirement: Links into a view

Every place that opens a Compose part (the Guide's "Show me", the voice track's "Open the track", the New song button, a song opened from Songs or Radio) SHALL open the view that holds it first.

#### Scenario: Guide link to the growth shapes

- **WHEN** the person presses "Show me" on the growth shapes card
- **THEN** Compose opens on the Growth view with the shape controls in sight
