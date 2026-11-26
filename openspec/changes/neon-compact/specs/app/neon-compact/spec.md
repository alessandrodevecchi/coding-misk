# Spec Delta

## Purpose

Neon and light keep their look and lay out each section's controls by meaning, with one line per value where values come as a list.

## ADDED Requirements

### Requirement: Track panel by meaning
In neon and light the track panel SHALL place its controls in the groups' order (Sound, Voice, Filter, Colour, Space), so a menu sits next to the value it modifies. Under 560 px each group SHALL be a block, each value one row with its label, slider and value, and two menus that follow each other SHALL share a row.

#### Scenario: Filter and its movement together on desktop
- **WHEN** the user opens a hook's track panel in neon at 1300 px
- **THEN** Filter movement follows Filter in the grid

#### Scenario: Hook panel on a phone
- **WHEN** the same panel is shown at 390 px
- **THEN** each value is one row with its label, slider and value, Mode and Sound share a row, and dragging a slider changes the value and its output

### Requirement: One line per value in lists
In neon and light the section view's cards, the rack's Details, the voices' Sound parts, the Make rows' Energy and the pattern's Tempo SHALL show the label, the slider and the value on one line.

#### Scenario: Section view on a phone
- **WHEN** the section view is open at 390 px
- **THEN** each card's Volume, Filter and Drive are one row each

### Requirement: The hardware theme unchanged
Rules of this change SHALL NOT apply in the hardware theme.

#### Scenario: Hardware pictures
- **WHEN** the hardware theme's sections are photographed at 1300 and 390 px before and after the change
- **THEN** their heights are the same
