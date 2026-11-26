# Spec Delta

## Purpose

A rack that stays short: one row per device with its small graph and main control, details on demand.

## ADDED Requirements

### Requirement: One row per device
Every rack device in Compose SHALL show one row with its on/off switch, name, a small graph of its current values, its main control with the value, and icons to move it up or down, open its details and remove it. On a 1300 px wide screen a closed device SHALL be at most 56 px tall.

#### Scenario: Four devices closed
- **WHEN** a track has Pump, LFO, Envelope and Low-pass, all closed
- **THEN** the rack is at most about 260 px tall on desktop

#### Scenario: Main control
- **WHEN** the user turns the main control of a Low-pass in its row
- **THEN** the cutoff changes in the song and the small graph redraws at once

### Requirement: Details remembered
The details icon SHALL open and close the device's large graph, other values and code. Each device SHALL remember whether it is open for its song and track across reloads. A device just added SHALL open and the others SHALL close. The rack's header SHALL offer one command that opens all devices, or closes all when all are open.

#### Scenario: Reload
- **WHEN** the user opens a Gate's details and reloads the page
- **THEN** the Gate is still open and its graph's steps can be clicked

### Requirement: Main control for every device
Every device with values SHALL have one main value shown in its row; a device without values SHALL say so in the row.

#### Scenario: Envelope
- **WHEN** a pad has an Envelope
- **THEN** its row shows the Sustain control

### Requirement: Empty rack on one line
A track without devices SHALL show the rack title, the map button, a "no devices" note and the add menu on one line on desktop.

#### Scenario: Empty
- **WHEN** a track has no devices
- **THEN** the rack is at most 60 px tall at 1300 px

### Requirement: Phone and hardware
At 390 px the rack SHALL not scroll sideways and every row control SHALL be at least 44 px tall; the order arrows SHALL be in the details. In the hardware theme the main control SHALL be a knob in the row.

#### Scenario: Phone
- **WHEN** Compose is 390 px wide with four devices closed
- **THEN** each row shows name, graph and main control with no sideways scroll
