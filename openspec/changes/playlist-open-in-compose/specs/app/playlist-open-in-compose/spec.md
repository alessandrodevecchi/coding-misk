# Spec Delta

## Purpose

Lets a person open a song saved in a playlist, or one song of a saved radio session, in Compose, to edit it or compare its Classic and Crescendo growth.

## ADDED Requirements

### Requirement: Open a saved song from a playlist

A playlist row of a saved composed song SHALL offer "Open in Compose", which opens the song in Compose ready to play, as the Songs tab does. The playlist SHALL NOT change.

#### Scenario: A song of the user's

- **WHEN** the person presses "Open in Compose" on "Tappe" in Favourites
- **THEN** Compose shows "Tappe", not playing, and Favourites still lists it

### Requirement: Open a song of a saved session

A session row SHALL offer a way to choose one of its songs and open it in Compose. The song opened SHALL be the one the playlist plays (the stored one when frozen, else rebuilt from the recipe), as the director wrote it, with the profile it played with (a Custom profile as the controls it had on air), as the Radio's "Open in Compose" does. The session SHALL NOT change.

#### Scenario: Second song of a session

- **WHEN** the person opens the menu of "Highway Segnale · 3 songs" and picks the second song
- **THEN** Compose shows that song with the profile it played with, and the session still holds 3 songs

#### Scenario: Compare Classic and Crescendo

- **WHEN** a song opened from a session grown as Crescendo shows in Compose and the person presses the Classic profile chip
- **THEN** the same song shows grown as Classic, and pressing Crescendo gives back the song as opened

#### Scenario: A one-song session

- **WHEN** the person presses "Open in Compose" on a session of one song
- **THEN** Compose shows that song at once, with no menu
