# Spec Delta

## MODIFIED Requirements

### Requirement: A committed list of allowed voice styles per speaker
The shipped `src/voices/combos.json` SHALL allow every voice style for every voice, except `cathedral`, allowed only for `rocko`, and `bright`, not allowed for `fred`.

#### Scenario: Cathedral
- **WHEN** the radio draws voices for 300 seeds with the shipped file
- **THEN** only a `rocko` voice gets the cathedral character

#### Scenario: Bright
- **WHEN** the radio draws voices for 300 seeds with the shipped file
- **THEN** no `fred` voice gets the bright character
