# Design

## Context

`real-voices` (#63) set the speakers to `albert`, `fred`, `junior` and `kathy` (English) and `siri-it-voice` added `siri4` (Italian). `voice-style-combos` added `src/voices/combos.json`, shipped with every style allowed. The owner then listened to every speaker with every voice style, rendered by the fast export's own page (`notes/valutazione-voci/`, local), and wrote down which voices and pairs to keep. While listening the owner heard that "deep" sounds higher than "clear". The measure confirmed it for every style that moves the pitch: deep measured about 242 Hz on Samantha against 182 Hz for clear, where about 100 Hz was meant.

## Goals / Non-Goals

Goals: the owner's speaker list and allowed pairs; saved data that names a removed speaker keeps working; every voice style at the pitch and speed its name means, in every place a voice plays; a Voices group that folds.

Non-goals: new voice styles or new controls; deleting the banks of the removed speakers (the owner decides, `--prune --yes`); changing what a saved session promises beyond the existing "may sound different" note.

## Decisions

### D1. The speaker list

`SPEAKER_LANGS` (`src/song/build.js`, copied in `tools/voice-sample.mjs`) becomes `{ fred: ['en'], rocko: ['en', 'it'], siri4: ['it'] }`. The default voices stay Samantha (English) and Alice (Italian). `rocko` speaks with the macOS voices "Rocko (English (US))" and "Rocko (Italian (Italy))" (their names in the system language, for example "Rocko (Inglese (USA))"). `systemVoice` already finds them: for each locale of the language (`en_US`, `en_GB`; `it_IT`) it takes the listed voice whose name is the id or starts with the id and " (". The banks are `say_en_rocko` and `say_it_rocko`, made by `npm run voices` like the others; the "not installed" guard of real-voices D5 applies.

`albert`, `junior` and `kathy` join `REMOVED_SPEAKERS`. `rocko` leaves it: it was removed by real-voices because it was never installed then.

### D2. Saved data with a removed speaker

Everything that reads a speaker from data goes through `speakerId` (real-voices D3), so a removed speaker reads as the default voice, without an error:

- saved songs, trashed songs, songs in playlists and frozen radio sessions: the narrator and the voice track play from `say_<lang>` with their own sound settings; the validator warns "removed speaker";
- radio options (`cleanSound` drops an unknown speaker), typed lines and phrases with a speaker;
- the user's allowed-style overrides and a backup that list `albert`, `junior` or `kathy`: `normalizeOverrides` keeps only the speakers that speak the language, so those entries are dropped;
- Replay of an old session: the session is drawn again from its seed with the new director; `DIRECTOR_VERSION` goes up (D9), so a session saved in a playlist shows the existing "may sound different" note, and its drawn speakers can differ. Nothing fails.

A song saved before #63 that named `rocko` spoke with the default voice (Rocko was not installed); it now speaks with Rocko. Accepted: such songs are rare and the speaker is the one their author picked.

### D3. Built-in data

The owner reviews these by ear in the test round.

- Styles, `voice.speakers` (the narrator): `albert` and `junior` become `rocko`, `kathy` becomes `""` (the default voice: Kathy and Samantha are both female voices). Duplicates are dropped, so lists like `["kathy", ""]` become `[""]`.
- Styles, `spoken.speakers` (the voice track, where `""` is not allowed): `albert` and `junior` become `rocko`, `kathy` becomes `fred`.
- Built-in songs: `albert` becomes `rocko`, `kathy` becomes `""`, except `switch-tappe`, whose narrator becomes `rocko` (`check-voice-coldstart.cjs --repeat` needs a speaker narrator on it). `songs/examples/06-voices.json` keeps two different speakers: `junior` becomes `rocko`, `kathy` becomes `fred`.

### D4. Allowed styles (the owner's note)

The owner wrote: "voci di default tutti attivi... disattivare cathedral per tutti (tranne rocko). bright disattivato per fred". Read as: every voice keeps all ten styles, except `cathedral`, off for every voice but Rocko, and `bright`, also off for Fred. In `combos.json`: `en.default`, `it.default` and `it.siri4` list nine styles (no cathedral); `en.fred` lists eight (no cathedral, no bright); `en.rocko` and `it.rocko` list all ten. Fred is also bound by `it.default` in a draw (an English-only speaker is heard as Alice in Italian), which takes nothing more away. Hand-picked styles stay free and only get the "not allowed" mark (voice-style-combos D6).

### D5. One voice chain, with the pitch the style means

A voice's settings become effects in this order: `speed(tempo)`, then the phase vocoder `stretch` to move the pitch alone to `pitch / tempo`, then `lpf`, `hpf`, `distort`, `delay` (`delaysync` 3/16, `delayfeedback` 0.4) and `room`.

The installed superdough (1.3.0) does not read `stretch` as a factor. Its `PhaseVocoderProcessor` (`node_modules/superdough/worklets.mjs`) takes the value as an offset: it shifts the pitch by `stretch + 1` for a value of 0 and above, and by `1 + stretch / 4` below 0. The app wrote the factor itself, so `.stretch(0.733)` (deep: speed 0.75, then 0.733 to reach 0.55) shifted by 1.733: about 0.75 × 1.73 = 1.3 times the voice instead of 0.55 times. Measured before the fix: `.speed(0.75)` alone 182 to 136 Hz, `.stretch(0.55)` alone 281 Hz, `.stretch(1.35)` 432 Hz.

The fix writes the offset: a shift `f` becomes `f - 1` when `f >= 1` and `4 (f - 1)` when `f < 1` (`stretchOf` in `src/song/format.js`). One function, `voiceFxPairs(settings)`, gives the chain as `[control, value]` pairs; `voiceFxCode` writes it as code for the narrator (`voiceCode`, `src/song/build.js`) and the voice track (`spokenFx`, `src/song/spoken.js`), and `voiceFxValue` gives it as a superdough value for the Voci tab's test bench. The bench used its own chain (no `stretch`, a fixed 0.25 s delay, `gain` instead of `postgain`): it now plays the same chain, at the default tempo's cycle for the delay. `speed` is kept: it sets the length, as each style means (slow is slower, deep and cathedral a little slower).

Measured after the fix, through the fast export's render page (median pitch, Samantha; clear 182 Hz): deep 103 Hz (meant about 100), bright 254 Hz (about 246), slow 157 Hz (about 155), robot 137 Hz (about 127), dirty 158 Hz (about 146), cathedral 198 Hz (182; reverb and delay push the measure up), distant 184 Hz (173). Lengths do not move. The whole table, per voice, is in the local listening notes.

Rejected: dropping `stretch` and using `speed` alone. It ties pitch to length, so "slow" would sound low and "bright" short, and the styles would lose half of what they are.

Open item: the phase vocoder smears a voice shifted far down (deep on Rocko measures about 55 Hz). If the owner hears artefacts, a later change can soften deep for low voices; not part of this change.

### D6. The Voices fold

The whole Voices group (the narrator's block, the voice track's block and the hint) sits in a `<details class="voices-fold">` with the native marker, as the voices' Sound parts. Its summary shows the label "Voices" and, while closed, "Narrator on · Track off" (in Compose "No voice track" when the song has none). It is open by default, so nothing moves for a user until they close it; the closed state is kept per view (`compose-voices`, `radio-voices`) under `coding-misk-voices-folded`, read on every render, so the radio's re-renders keep it. The New song panel already folds its Voices section with its own summary, so its group gets no second fold (`voicesGroup(…, { foldGroup: false })`). Settings has no Voices group.

### D7. Sample banks

`npm run voices -- --root <main checkout>/public/samples` makes `say_en_rocko` and `say_it_rocko` (git-ignored, shared by the worktrees). The banks of `albert`, `junior` and `kathy` stay on disk; `node tools/voice.mjs --prune` lists them with their size, and the owner deletes them with `--prune --yes`.

### D8. Checks

`check:voice-combos` gains the shipped file's rule (cathedral only for Rocko, bright off for Fred, every other style on; no draw breaks it). The checks that named the removed speakers use the kept ones; `check:spoken` asserts the new table, that `albert`, `junior` and `kathy` read as the default voice and that `rocko` is a speaker again. `check:phrases` accepts the Italian banks of the speakers that speak Italian.

### D9. Versions and fixtures

`DIRECTOR_VERSION` 20 to 21. Each moved fixture was compared with `develop` and differs only in speaker fields and narrator characters (the narrator's style values where cathedral was drawn before):

- `tests/snapshots/endless.json` (with `--force-music`: the music hash keeps the session entries' `voice.speaker`, so a speaker change reads as a music change; the songs without voice tracks are equal) and `endless-v14.json`;
- `PLAIN_V2`, `PLAIN_STEER` and the arrangement hash in `tools/check-endless.mjs`;
- the radio fixtures `tests/snapshots/radio-growth.json` (`check:radio-profiles -- --write-fixtures`);
- code snapshots `example-voices`, `prova-voce-notte` and `prova-voce-taglio` (the stretch values and the bank names);
- the song cards' lengths `src/library/song-durations.json` (`npm run durations`: new keys, the same lengths).

`SHAPES_VERSION` and `CRESCENDO_VERSION` do not move.

## Risks / Trade-offs

- Every stretched style sounds different from before, also in saved songs and sessions: they now sound as their style always meant. The owner asked for it.
- Removed speakers in saved songs now speak with Samantha or Alice: the voice changes, the song plays.
