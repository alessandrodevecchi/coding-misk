# app/view-panels Specification

## Purpose

The named panels that make up each view of Radio, Compose and Decode: their ids, section, default view and order, and where a moved panel is stored.

## Requirements

### Requirement: Views made of named panels

Every view of Radio, Compose and Decode SHALL be made of named panels, each with a stable id, its section, its default view and its default order. A panel SHALL never show outside its section.

#### Scenario: Default placement

- **WHEN** the app starts with nothing stored
- **THEN** the Radio Console view shows the curve then the console, Program shows the song on air then the choices for the next songs, History shows the history

### Requirement: Stored placement

The placement of the panels SHALL be a stored value, included in the backup. At start the app SHALL read it, drop unknown panel ids, put missing panels back in their default place, and refuse a placement that moves a panel to another section. Without a stored value the default placement SHALL apply. This change SHALL NOT offer a way to change the placement.

#### Scenario: Unknown and missing panels

- **WHEN** the stored placement names a panel that no longer exists and leaves out one that does
- **THEN** the unknown one is ignored, the missing one shows in its default place, and nothing else moves

#### Scenario: A panel in another section

- **WHEN** the stored placement puts the Radio curve in a Compose view
- **THEN** the curve shows in its default Radio view
