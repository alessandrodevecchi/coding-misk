# Spec Delta

## Purpose

The hardware theme keeps its look (knobs, faders, amber displays, LEDs, panels) and costs about as much height as neon.

## ADDED Requirements

### Requirement: Knob beside its label
In the hardware theme a control drawn as a knob SHALL show the knob on the left and its label and value display on the right, on one line when they fit. On a 390 px wide phone the track panel and the rack details SHALL show two knob controls per row.

#### Scenario: Track panel on a phone
- **WHEN** the user opens a bass track's panel in the hardware theme on a 390 px phone
- **THEN** Filter and Reso sit side by side and each control is less than 70 px tall

#### Scenario: Radio controls
- **WHEN** the Radio tab is open in the hardware theme
- **THEN** Chaos, Energy and Complexity each show the knob beside the label and the value, not under them

### Requirement: Knobs stay usable
A knob and a fader SHALL keep changing the same value as before by drag, wheel (knob) and keyboard, and the display SHALL show the new value at once.

#### Scenario: Keyboard
- **WHEN** the user focuses a knob control and presses the right arrow
- **THEN** the value moves one step and the knob and the display follow

### Requirement: Faders for levels and long ranges
In the hardware theme the track panel's Volume and its end value, and the Patterns tab's Tempo, SHALL be faders. Every other range control that is a knob today SHALL stay a knob.

#### Scenario: Volume fader
- **WHEN** the user drags the Volume fader of a track to the left
- **THEN** the track's volume goes down in the song and the display shows the new value

### Requirement: Menus on one line
An amber menu in the hardware theme SHALL stay on one line; a choice that does not fit SHALL end with an ellipsis.

#### Scenario: Long choice
- **WHEN** a track panel menu shows a long choice in a narrow column
- **THEN** the menu is one line tall

### Requirement: Player bar height
The player bar SHALL be 52 px tall in the hardware theme, as in neon, with the display inside the bar.

#### Scenario: Phone
- **WHEN** the page is 390 × 844 in the hardware theme
- **THEN** the fixed header and the player bar cover the same share of the screen as in neon
