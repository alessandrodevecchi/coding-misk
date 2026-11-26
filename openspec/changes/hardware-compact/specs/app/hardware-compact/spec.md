# Spec Delta

## Purpose

The hardware theme keeps its look (knobs, faders, amber displays, LEDs, panels) and costs about as much height as neon.

## ADDED Requirements

### Requirement: Knob beside its label
In the hardware theme a lone knob (the Radio's controls, a knob among setting menus) SHALL show the knob on the left and its label and value display on the right, on one line when they fit. A knob in a track panel's cluster SHALL show its label above and its display under it (design D8).

#### Scenario: Radio controls
- **WHEN** the Radio tab is open in the hardware theme
- **THEN** Chaos, Energy and Complexity each show the knob beside the label and the value, not under them

### Requirement: Knobs stay usable
A knob and a fader SHALL keep changing the same value as before by drag, wheel (knob) and keyboard, and the display SHALL show the new value at once.

#### Scenario: Keyboard
- **WHEN** the user focuses a knob control and presses the right arrow
- **THEN** the value moves one step and the knob and the display follow

### Requirement: One control form per section
In the hardware theme each section SHALL use the form its content calls for (design D8): controls grouped by meaning, with a menu next to the value it modifies; knob clusters for a few values of different kinds; vertical faders for several levels of the same kind side by side; a horizontal fader with an amber display for a single value in a row or a list of rows. The track panel's Volume SHALL be a knob like its neighbours on desktop.

#### Scenario: Filter and its movement together
- **WHEN** the user opens a pad's track panel in the hardware theme at 1300 px
- **THEN** Filter movement sits next to the Filter knob, in the same group, and Volume is a knob

#### Scenario: Track panel on a phone
- **WHEN** the same panel is shown at 390 px
- **THEN** each value is a horizontal fader with its label and display on one line, and dragging it changes the value

#### Scenario: Rack
- **WHEN** a device is in the rack
- **THEN** its main value in the row and its values in the Details are horizontal faders with the amber display

#### Scenario: Mixer
- **WHEN** the radio console shows the mixer at 1300 px in the hardware theme
- **THEN** each track's level is a vertical fader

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
