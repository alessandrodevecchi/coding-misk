# Proposal

**Status (25 November 2026): specified and measured in one pass (#95 step 4, approved by the owner). Round 2 after the owner's listening notes (d16) approved the same day. Verdicts in design.md.**

## Why

Level B writes every held chord as a still note. The sound-modulation bench (#95) showed that a held pad with the right device in phase beats the still note where the original moves (gate, tremolo, filter LFO, sweep), that a device out of phase hurts the envelope, and that a fixed Pump moved the real tracks little. In the owner's listening the Pump version of three real tracks (real-14, real-17, real-18) sounded closest to the original. Round 15's Pump and Sweep rules were dropped because they read the movement too coarsely.

## What Changes

- **Measure.** Level B records, per bar with a chord, how its tones move inside the bar: their amplitude and their brightness (upper partials over lower ones) at 32 points (`chordEnv`, `chordBright`), and the bar's level (`chordLv`). `ANALYSIS_VERSION` 24 to 25.
- **Decide per held section.** A section of held chords (no rhythm written) stays flat, or gets one movement device whose type, rate, phase and depth are fitted to the measure: a Pump (the kickless dip, a beat or an eighth) or a filter LFO; a tremolo (volume LFO) is fitted too and kept off by default after the bench. A device is written only when it repeats across the bars and explains enough of the movement; over a kick on every beat, a Pump whose dip starts on the kick needs a weaker fit. The section's gain is raised by what the device takes away.
- **Fades.** Held chords whose level rises or falls steadily over a section (a quiet intro, an ending) get a volume Path on the chords track, the section's gain raised by the path's mean loss.
- **Verdict on the bench.** The 26 real tracks and the bench sets before and after; kept only where the averages do not worsen.

## Round 2 (25 November 2026, after the owner's listening notes d16)

- **The app's grid on the bench.** The owner's Full runs with Beat This! on; the bench measured without it, and on real-14 the two grids sit half a bar apart. The bench and the listening files use the app's grid (`decode-bench.cjs --beat-this`), and the half-bar question is measured on every real track.
- **Pump recovery.** The Pump's dip may climb back faster than a straight ramp and fall again before the next dip (d16e: the original sustains more after each dip). Its rise share is measured and written (`sh: 'tri'` with a skew).
- **Gate.** A section whose held tones open and close on a step pattern (d16c: a "pulsing" pad) gets the Gate's code with the measured steps, depth and smoothing.
- **Breathing.** A filter LFO may come with a volume swell at the same slow rate (half a bar or a bar): written together when both fit.
- **Movement over two bars.** A held sound relaunched every two bars and dying in between (d16b, real-17) is measured on two-bar profiles of the absolute level and written as a gate over two bars.
- **Pitch.** The chord tones' pitch deviation in cents is measured (`chordPitch`, `ANALYSIS_VERSION` 26); a measured siren becomes an Oscillation on pitch (vibrato).
- **Fade at a section's end.** The last bars of a section that fall steadily get the volume Path even when the whole section does not.

## Capabilities

### New Capabilities

- `decode/held-notes`: held chords written still, with a measured movement device or with a measured volume Path.

## Impact

`src/decode/hit-measure.js`, `src/decode/full.js`, `src/decode/held-move.js` (new), `src/decode/writer.js`, `src/decode/model.js`, `tools/check-decode.mjs`, the knowledge notes, CHANGELOG, DEVLOG.
