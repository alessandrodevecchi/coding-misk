# Spec Delta

## Purpose

How level B of the Decode tab writes a held chord: still, with a measured movement device, or with a measured volume Path.

## ADDED Requirements

### Requirement: The movement of held chords is measured

Level B SHALL record, for each bar with a chord, the chord tones' amplitude over the bar's top and the upper partials' level over the lower ones in dB at 32 points of the bar (`chordEnv`, `chordBright`), and the bar's mean level of those tones in dB (`chordLv`), on the grid the song is written on.

#### Scenario: A grid moved by a 16th

- **WHEN** level B moves the grid by a 16th onto the kick
- **THEN** the 32 points of each bar move by two with it

### Requirement: A held section moves only when the measure says so

For each section of held chords (no rhythm written), the writer SHALL fit the devices of `HELD_MOVE.devices` (by default a Pump, the kickless dip at a beat or an eighth, and a filter LFO at 1/4, 1/2 or 1 bar; a tremolo at 2, 4 or 8 waves a bar when listed) with their phase and depth, and write the best one on the section's chords only when its fit explains at least `HELD_MOVE.explain` of the movement, the odd and even bars agree by `HELD_MOVE.agree`, and it swings at least `HELD_MOVE.swing` dB (`brightSwing` for the filter). Over a kick on every beat, a beat-rate Pump whose dip starts within `HELD_MOVE.kick.phase` of the kick is written with the weaker fit `HELD_MOVE.kick`. Otherwise the chords stay still. The section's gain SHALL be raised by the mean power the device takes away.

#### Scenario: A pad pumped by an eighth-note dip, no drums

- **WHEN** a held pad dips on every eighth with no drums
- **THEN** its chords are written with a Pump at 1/8 bar whose phase is the measured one

#### Scenario: A still pad

- **WHEN** a held pad does not move inside the bar (the test songs' still takes)
- **THEN** its chords are written still, as before

#### Scenario: A song without drums keeps no drums

- **WHEN** a pumped pad with no drums is decoded
- **THEN** the pump is a device on the chords and no drums track is written

### Requirement: The analysis and the listening files use the app's grid

The Decode bench SHALL be able to analyse with Beat This! as the app's Full does when it is on, and the held-notes verdict and listening files SHALL use that grid.

#### Scenario: The owner's Full and the bench agree

- **WHEN** a real track is analysed by the bench with Beat This! and by the app's Full with Beat This! on
- **THEN** both give the same tempo and downbeat

### Requirement: More shapes of held movement

Besides the Pump and the filter LFO, the writer SHALL fit and write, under the same thresholds: the Pump's rise share (a dip that climbs back faster and falls again), a Gate of 2, 4, 8 or 16 steps, a slow volume swell beside a filter LFO, a gate over two bars from the bars' absolute levels, and a vibrato from the measured pitch deviation (`chordPitch`). Each is written only where its fit passes; a device whose averages worsen on the real tracks stays measured but off.

#### Scenario: A pad that pulses on a step pattern

- **WHEN** a held pad opens and closes on a repeating step pattern
- **THEN** its chords are written with the Gate's code with the measured steps and depth

#### Scenario: A sound relaunched every two bars

- **WHEN** a held sound is struck again every two bars and dies away between
- **THEN** its chords are written with a gate over two bars, or stay still when the fit fails

#### Scenario: No two-bar gate from drums or a lead

- **WHEN** a held section plays over a kick on every beat, or its chord tones are held less than 0.12 of the bar on average
- **THEN** no gate over two bars is written for it

### Requirement: A fading held section gets a volume Path

When the level of a section's held chords moves at least `HELD_MOVE.fade.span` dB, steadily (its correlation with the bar index at least `HELD_MOVE.fade.trend`), the writer SHALL add a volume Path to the chords track over those bars, each bar's value its level over the section's loudest bar, and raise the section's gain by the path's mean loss.

#### Scenario: A quiet intro that fades in

- **WHEN** a pad rises steadily over the first section's bars
- **THEN** the chords track holds a volume Path that rises over those bars and stays at 1 elsewhere

#### Scenario: A section that fades only at its end

- **WHEN** the last bars of a held section fall steadily by `fade.span` dB or more while the bars before stay level
- **THEN** the Path covers those last bars
