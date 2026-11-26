# Spec Delta

## Purpose

The radio console's Mixer shows its tracks as a strip of vertical faders or as rows, with any number of track cards open.

## ADDED Requirements

### Requirement: Two views with a switch
The Mixer SHALL offer two views, Strip and Rows, chosen with a small icon button beside its title. The choice SHALL be remembered in this browser, and Strip SHALL be the default at every width and in every theme.

#### Scenario: Switch to rows and back after a reload
- **WHEN** the user presses the Mixer's view button in Strip and reloads the page
- **THEN** the Mixer shows one row per track, and the button offers the strip

### Requirement: Strip keeps every channel together
In Strip the channels SHALL stay side by side with their faders, values, M and lock, and every open card SHALL go below the whole strip, in strip order, with a header «CH n · name» and a close button. An open channel SHALL be lit and marked under its fader; a click on the marker SHALL bring its card into view.

#### Scenario: Two cards open
- **WHEN** the user opens the cards of the second and the first channel
- **THEN** both channels are lit and marked, no channel sits below a card, and the cards follow in channel order, «CH 1» first

#### Scenario: Close from the header
- **WHEN** the user presses ✕ on a card's header
- **THEN** that card closes, the others stay, and the focus is on that track's name

### Requirement: Rows keep the card under its track
In Rows each track SHALL be one row with name, fader, value, M and lock, and its card SHALL open under its row.

#### Scenario: Card in rows
- **WHEN** the user opens a track's card in Rows
- **THEN** the card is right after that track's row

### Requirement: Hardware colours
In the hardware theme the card and the open channel SHALL use the visual's accent, and the Mixer's values and the Movement knob's value SHALL be amber LCD text.

#### Scenario: Card in the hardware theme
- **WHEN** a card is open in the hardware theme
- **THEN** its border, header and the lit channel have the accent colour of its buttons, and «820 Hz» is amber

### Requirement: No console rebuild on open and close
Opening or closing a card and switching the view SHALL redraw only the Mixer.

#### Scenario: Open while a "+" waits
- **WHEN** a "+" waits in a batch and the user opens and closes a card
- **THEN** the console's groups and queue keep their nodes and the badge keeps counting
