# Spec Delta

## ADDED Requirements

### Requirement: One voice effect chain with the meant pitch
The narrator, the voice track and the Voci tab's test bench SHALL play a voice's settings through the same chain: `speed` for the tempo, then the phase vocoder for the pitch, then filters, drive, delay and reverb. The phase vocoder value SHALL be written so the heard pitch is the setting's `pitch` times the voice's own pitch.

#### Scenario: Deep
- **WHEN** a line plays with the style `deep` (pitch 0.55)
- **THEN** its measured pitch is lower than the same line with the style `clear`

#### Scenario: Test bench
- **WHEN** a line plays on the Voci tab's test bench with a style
- **THEN** it uses the same effects and values as the radio's code for that style

### Requirement: The Voices group folds
The Voices group of Compose and of the radio SHALL fold as a whole. Closed, its head SHALL say whether the narrator and the voice track are on. It SHALL be open by default and SHALL keep its closed state per view in this browser.

#### Scenario: Closed after a reload
- **WHEN** the user closes the radio's Voices group and reloads the page
- **THEN** the group is closed and its head reads, for example, "Narrator on · Track off"
