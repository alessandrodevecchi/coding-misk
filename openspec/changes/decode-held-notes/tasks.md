# Tasks

Estimate: about 6-8 agent hours (measure 1, decision and writer 2, bench and ablations 2-3, listening files and close 1-2).

## 1. Measure

- [x] 1.1 `chordHits` returns the chord tones' envelope and brightness at 32 points a bar and the bar's level (`env`, `bright`, `lv`); level B stores them as `chordEnv`, `chordBright`, `chordLv`; `rotateGrid` moves them.
- [x] 1.2 `ANALYSIS_VERSION` 25.

## 2. Decision and writer

- [x] 2.1 `src/decode/held-move.js`: `heldMove` (Pump, tremolo, filter LFO fitted per held section, with the kick rule), `fadeOf` and `fadePath` (volume Path), `moveLoss`, `heldMoveCode`.
- [x] 2.2 `writeFull`: a marker per moved section, resolved after the level balance (gain raised by the device's and the fade's loss, the device's code on the final gain); the fades as one volume Path on the chords track; `HELD_MOVE.on` switches it off.
- [x] 2.3 Thresholds and depth scales on the modulated test songs and their still takes (no still take may move).

## 3. Verdict

- [x] 3.1 Bench before (develop) and after on the 26 real tracks, the tuning, validation and fresh sets and the hit songs.
- [x] 3.2 Ablations by device on the same models; keep what does not worsen the averages; per-track regressions listed.
- [x] 3.3 `decode-similarity` check against its snapshots (not rewritten).

## 4. Close

- [x] 4.1 `check:decode` cases; knowledge, decisions, CHANGELOG, DEVLOG.
- [x] 4.2 Listening files and the owner's checklist items (notes/, not committed).
