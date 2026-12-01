# Spec Delta

## MODIFIED Requirements

### Requirement: Speaker list per language
The app SHALL offer the speakers `fred` (English), `rocko` (English and Italian) and `siri4` (Italian), and the default voice of each language (Samantha in English, Alice in Italian). A speaker that does not speak a language SHALL be heard as the default voice of that language.

#### Scenario: Rocko in Italian
- **WHEN** a narrator with speaker `rocko` speaks an Italian line
- **THEN** the line plays from `say_it_rocko`

#### Scenario: Fred in Italian
- **WHEN** a narrator with speaker `fred` speaks an Italian line
- **THEN** the line plays from `say_it`, Alice's bank

### Requirement: Removed speakers read as the default voice
A speaker in `REMOVED_SPEAKERS` (`albert`, `junior` and `kathy`, and the speakers removed by `real-voices` except `rocko`) found in a saved song, a session, a style, a phrase, the radio options or the allowed-style overrides SHALL read as the default voice, without an error. Validation SHALL warn about it.

#### Scenario: An old saved song
- **WHEN** a saved song has a narrator with speaker `kathy`
- **THEN** it plays, its lines come from `say_<lang>` with the track's sound settings, and validation warns "removed speaker"

#### Scenario: Replay of an old session
- **WHEN** a radio session saved before this change is replayed
- **THEN** it plays, with the note that it may sound different
