# Spec Delta

## Purpose

Lets a person reach the export settings from any export row, and find the Playlists tab's file actions in one place.

## ADDED Requirements

### Requirement: Export gear on every export row

Every export row that shows the audio/video display (Compose, each Songs card, Decode, Radio) SHALL show a gear after the display, with the same drawn icon. Pressing it SHALL open Settings at the "Video and export" section and show the Audio card when the display says AUDIO, the Video card when it says VIDEO.

#### Scenario: Compose

- **WHEN** the display beside Compose's Export says AUDIO · WAV and the person presses the gear
- **THEN** Settings opens at "Video and export" with the Audio card in view

#### Scenario: Radio unchanged

- **WHEN** the display says VIDEO · 1080p30 and the person presses the Radio's gear
- **THEN** Settings opens at "Video and export" with the Video card in view, as before

### Requirement: Playlist file buttons together

The Playlists tab SHALL show New, Import and Export in one group, labelled «Nuova», «Importa», «Esporta» (English «New», «Import», «Export»), each with a tooltip that says what it does. Export SHALL export the open playlist as a JSON file, as before.

#### Scenario: Export from the group

- **WHEN** the person opens "Dark synth" and presses Export in the group
- **THEN** a JSON file of "Dark synth" downloads, the same file as before the change
