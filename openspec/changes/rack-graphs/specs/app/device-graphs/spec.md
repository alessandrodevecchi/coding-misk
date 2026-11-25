# Spec Delta

## Purpose

A small drawn graph on every rack device that shows what it does to the sound, following its values and the song.

## ADDED Requirements

### Requirement: Every device has a graph
Every rack device card in Compose SHALL show a graph drawn from the device's current values. Changing any value SHALL redraw the graph at once, before the song is compiled again. The graph SHALL use the theme's colours in neon, light and hardware and fit a 400 px wide screen.

#### Scenario: Low-pass resonance
- **WHEN** the user raises a Low-pass device's resonance from 0 to 12
- **THEN** the graph's curve shows a peak at the cutoff while the slider moves

#### Scenario: Note device
- **WHEN** a hook has Repeat notes with times 3
- **THEN** the card shows a 16-step row before and after, each note played three times

### Requirement: Movement graphs follow the song
The graph of a movement device SHALL show the value over its time scale (Sweep: its bars and as many after; LFO: its waves; Pump and Gate: one bar; Path: the whole song) and, while the song plays, a playhead at the bar playing; when stopped the playhead SHALL be hidden. With reduced motion the playhead SHALL move once a beat.

#### Scenario: Pump while playing
- **WHEN** a pad with a Pump plays
- **THEN** its graph shows four beat marks and a playhead that crosses the bar once per bar

### Requirement: Gate steps on the graph
A click on a step of the Gate's graph SHALL open or close that step and change the device's pattern, as the step row does, keeping one open and one closed step.

#### Scenario: Closing a step
- **WHEN** the user clicks the first step of an "Eighths" gate's graph
- **THEN** the pattern becomes `..x.x.x.x.x.x.x.` and the step row and the graph show it closed

### Requirement: Radio mini graphs
Each knob of the radio track card's Movement row SHALL have a mini graph of its device with the playhead, redrawn while the knob turns.

#### Scenario: Turning the Pump knob
- **WHEN** the user turns the Pump knob on the radio card from 0.6 to 1
- **THEN** the mini graph's dips get deeper before the change reaches the song

### Requirement: Module map
The rack SHALL offer a short explainer of the movement devices with the rules "If it repeats every bar it is a Gate; if it happens once in the song it is a Path" and "Pump follows the kick, Gate follows a pattern you draw; a track uses one of them", in English and Italian, also as a Guide card.

#### Scenario: Opening the map
- **WHEN** the user presses the info button on the rack
- **THEN** a panel with the two rules opens and Escape closes it
