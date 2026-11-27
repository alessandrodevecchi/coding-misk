## ADDED Requirements

### Requirement: ON AIR strip

The Radio SHALL show an ON AIR strip above its navigation in every view: the ON AIR lamp, the song's title with its number and current bar, the number of pending commands, "Play this", Save, Open in Compose, + Playlist, Record, Export and the volume. When the strip is too narrow, the less used actions SHALL go into a "More" menu.

#### Scenario: Strip in the History view

- **WHEN** a song is on air and the person opens History
- **THEN** the strip still shows the song's title, its bar moving, and Save

### Requirement: Three views

The Radio SHALL have three views: Console, Program and History, in this order, Console first. Console SHALL show the curve of the song on air on top, then the console. History SHALL show the songs heard with Replay and Record from the start.

#### Scenario: First visit

- **WHEN** the person opens Radio for the first time
- **THEN** the Console view shows, with the curve on top

### Requirement: Program view

Program SHALL show the song on air in detail (artist, styles per part, key, tempo, meter, profile, tags, the next changes with their bars, the song after) and the choices for the next songs (compilation, artist, styles and dice, knobs, material, transition, harmony, profile, incoming changes, length, voices, Custom profile, seed).

#### Scenario: Choice for the next song

- **WHEN** the person raises energy in Program while a song is on air
- **THEN** the song on air keeps its steps and the next song is made with the new energy

### Requirement: One curve

The curve of the song on air (the energy curve, its lanes and the drag that changes them) SHALL exist once, in the Console view. Dragging it SHALL send the same command as before. No other view SHALL draw a copy of it.

#### Scenario: Drag in the Console view

- **WHEN** the person drags a future point of the energy curve
- **THEN** the command is queued as before and the curve shows the new value

### Requirement: Hidden views are not drawn

A part in a view that is not shown SHALL NOT be rebuilt while it is hidden, and SHALL show its current state as soon as its view is opened. The ON AIR strip SHALL always follow the song.

#### Scenario: Back to the Console

- **WHEN** the person stays in History through a song change and then opens Console
- **THEN** the curve and the console show the new song

### Requirement: Redraw rate and console timing do not get worse

After the move, with the same scenario and the CPU slowed 4 times, the number of rebuilds of the on-air parts and the time spent in them SHALL NOT exceed a baseline measured before the change, and the longest main-thread task and the number of tasks over 100 ms SHALL NOT exceed the baseline's. Between rebuilds only the position marks SHALL move.

#### Scenario: Fifteen seconds on air

- **WHEN** a radio song plays for 15 seconds in each layout with the Console view open
- **THEN** the on-air parts are rebuilt no more often than the baseline, and no task is longer than the baseline's longest

### Requirement: Console timing after the move

The console's timing checks SHALL keep passing in every layout: the ready badge within 100 ms of a press, no main-thread task over 100 ms and no "too late" message from a press until two bars after its entry.

#### Scenario: A press after the move

- **WHEN** the person presses "+" late in a Classic, a Crescendo and a Live coder song in L2
- **THEN** the badge shows within 100 ms and no task goes over 100 ms until two bars after the entry

### Requirement: Console shortcuts in every Radio view

The console's keyboard shortcuts SHALL work in every Radio view, and a command sent from Program or History SHALL show in the strip's counter.

#### Scenario: Shortcut from Program

- **WHEN** the Program view is open and the person presses the Up arrow shortcut
- **THEN** the energy command is queued and the strip's counter goes up by one
