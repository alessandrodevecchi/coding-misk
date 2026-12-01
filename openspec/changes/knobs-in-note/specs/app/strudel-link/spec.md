# Spec Delta

## Purpose

What «Apri su strudel.cc» and «Copia codice» carry.

## ADDED Requirements

### Requirement: The strudel.cc link plays in strudel.cc
The code of «Apri su strudel.cc» SHALL contain only functions of the pinned strudel.cc build: `knob(n)`, live `bmod` calls, app helpers, app widgets and the `vox(…)`/`melody(…)` placeholder lines SHALL be replaced by their set values or left out, and the first line SHALL say in one comment what was removed.

#### Scenario: Song with a knob
- **WHEN** a song with an LFO and a code widget is opened on strudel.cc
- **THEN** the code evaluates there without an unknown function and plays the set values

### Requirement: Copied code unchanged
«Copia codice» SHALL keep the code as today: the app's calls commented out, nothing else removed.

#### Scenario: Copy and paste back
- **WHEN** the user copies the code and pastes it into a code track of the app
- **THEN** the commented calls are still there to uncomment
