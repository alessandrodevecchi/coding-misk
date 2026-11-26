# Spec Delta

## Purpose

In the hardware theme a check box reads as "on or off", a radio button as "one of these", and what is on is amber.

## ADDED Requirements

### Requirement: Check box as a key
In the hardware theme a check box SHALL look like a raised square key when off and like the same key pressed and filled with amber, with a dark tick, when on.

#### Scenario: A setting turned on
- **WHEN** the user ticks a check box in Settings in the hardware theme
- **THEN** the box is filled with amber and shows a dark tick, whatever the visual's accent

### Requirement: Levers as an option
Settings → Appearance SHALL offer, in the hardware theme only, a choice between keys (default) and levers for check boxes; levers SHALL be slide switches whose knob moves right over an amber window when on.

#### Scenario: Levers chosen
- **WHEN** the user picks Levers and reloads the page
- **THEN** every check box is a slide switch and the choice is kept

### Requirement: Radio group strip
In the hardware theme a radio button SHALL be a round dot, amber when chosen, and the dots of one group SHALL sit in one strip that starts at the first dot and ends at the last, centred on them, at desktop and phone width.

#### Scenario: Radio export on a phone
- **WHEN** the radio export panel is open at 390 px
- **THEN** each dot is centred in the strip and on its row's first line, and the strip ends at the last dot

### Requirement: All amber
Settings → Appearance SHALL offer «Tutto ambra» in the hardware theme only; when on, every accent of the page SHALL be amber, while the stage's drawings, the stage widgets and videos SHALL keep the visual's colours.

#### Scenario: Pink visual with All amber
- **WHEN** the visual is Palco and «Tutto ambra» is on
- **THEN** the selected tab, pressed chips and keys are amber, and a video made now uses Palco's colours

### Requirement: Exceptions kept
The Decode list's selection boxes, `.vswitch` and chips with `role="radio"` SHALL keep their look.

#### Scenario: Decode list
- **WHEN** the Decode library list is open in the hardware theme
- **THEN** its selection boxes are LCD boxes as before
