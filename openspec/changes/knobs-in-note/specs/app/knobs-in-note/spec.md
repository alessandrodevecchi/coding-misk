# Spec Delta

## Purpose

Knobs of movement devices that move notes already sounding, and a hand's gesture kept as a Path.

## ADDED Requirements

### Requirement: A knob moves a held note
While the song plays, turning the main knob of a Sweep or an LFO SHALL change the sound of notes already sounding within 50 ms, in Compose and in the radio's Movement row. An untouched knob SHALL leave the sound exactly as set, and a song without Sweep or LFO devices SHALL compile to the same code as before.

#### Scenario: Held pad
- **WHEN** a pad holds one chord for four bars with an LFO on the filter and the user turns its depth knob in the second bar
- **THEN** the filter's sway changes during that chord, not at the next one

#### Scenario: Release
- **WHEN** the user lets the knob go
- **THEN** the value is written into the song and the sound does not jump

### Requirement: Gesture recorded as a Path
With the device's record dot on and the song playing in Compose, knob moves SHALL be saved on release as the device's Path of offsets (at most 256 points), played the same in the page, in both exports and in copied code.

#### Scenario: Replay
- **WHEN** the user records a filter opening over 8 bars and plays the song again
- **THEN** the filter opens the same way without touching the knob, and the fast export sounds the same as the page

#### Scenario: Hand over a recording
- **WHEN** the user turns a knob whose device has a recorded Path
- **THEN** the hand's offset adds to the recorded one until the knob is released

### Requirement: knob(n) in the code
Where a device has a live bus the page's code SHALL show `knob(n)` drawn as a slider widget; a `knob(…)` typed by hand in a code track SHALL act the same.

#### Scenario: Code track
- **WHEN** the user types `knob(1)` on a line of a code track
- **THEN** a slider appears in the editor and moves the sounding notes

### Requirement: Never in exports or on the radio song
Exports SHALL never drive a live bus, and the radio SHALL never write a gesture into the song while it plays.

#### Scenario: Export after turning
- **WHEN** the user turns a knob and then exports
- **THEN** the export plays the value written on release, without the hand's live offset
