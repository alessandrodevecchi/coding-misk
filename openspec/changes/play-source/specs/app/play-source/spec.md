# Spec Delta

## Purpose

The player bar controls what is sounding and says where it comes from; a tab with an object of its own offers one way to put it in the bar.

## ADDED Requirements

### Requirement: The bar controls what sounds
The player bar SHALL control its source (the last thing started) whatever tab is open. Opening another tab SHALL NOT change what Play, Pause, Stop, Previous, Next and the timeline act on.

#### Scenario: Decode with the Compose song in the bar
- **WHEN** the song in Compose was played and stopped, and the user opens a file in Decode
- **THEN** the bar still shows the Compose song and its Play plays that song, not the file

### Requirement: Source link
The bar SHALL show the source's title and the tab it comes from, as a link («da Radio» / "from Radio"). A click on it SHALL open that tab.

#### Scenario: Back to the radio
- **WHEN** the radio plays and the user is in the Guide
- **THEN** the bar shows the song on air with «da Radio», and a click on it opens the Radio tab

### Requirement: Suona questo
Compose, Decode, Playlists, Radio and Patterns SHALL show one «Suona questo» / "Play this" button for their object while it does not sound from the bar. It SHALL put the object in the bar and start it, replacing what was playing. While the object sounds from the bar (playing or paused) the tab SHALL show its name and state in the bar instead, with no Play, Pause or Stop of its own.

#### Scenario: Decode file
- **WHEN** a file is open in Decode and the Compose song plays
- **THEN** the tab shows «Suona questo» with the hint that it takes the place of the Compose song; a click plays the file, and the bar shows the file with «da Decodifica»

### Requirement: Quick button
The bar SHALL show «Suona da qui» / "Play from this tab" only when the visible tab has an object of its own that is not the bar's source. It SHALL do what that tab's «Suona questo» does.

#### Scenario: Long Compose tab
- **WHEN** the radio plays and the user opens Compose
- **THEN** the bar shows «Suona da qui»; a click starts the Compose song in the bar

### Requirement: Space bar
With nothing playing or paused, in a tab whose object is not the bar's source, Space SHALL do «Suona questo». Otherwise Space SHALL play or pause the bar's source. Space SHALL NOT act while typing or on a focused button.

#### Scenario: Space in Decode
- **WHEN** the Compose song is stopped in the bar and a file is open in Decode
- **THEN** Space plays the file; a second Space pauses it; a third plays it again
