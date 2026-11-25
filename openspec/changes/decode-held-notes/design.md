# Design

## Context

Base: `develop` at `839ff6c` (round 15, the movement devices with phase, the Gate and the Path). Before: develop's writer on round 15's analyses (`decode-bench.cjs --src <develop checkout> --models r15a`, the same decoder as develop). After: this branch's level B analysed again (tag `held`) and its writer. Variants of the writer on the same models with `--rules '{"HELD_MOVE":{…}}'`. Sets: the 26 real tracks (`DECODE_OWNER_DIR`, printed by id only), tuning 14, validation 24 (the ten modulated songs among them), fresh 9, hit songs 6.

## D1. The measure

`chordHits` already reads the chord's own tones (peaks of its pitch classes over their neighbours, the bass's harmonics left out) at four frames a 16th. It now also keeps their energy per 32nd of the bar (amplitude over the bar's top, `env`), the same tones from 2.5 to 6 kHz against 300-2500 Hz in dB (`bright`), and the bar's mean in dB (`lv`). No extra spectrum: the upper band is read on the same frames. `rotateGrid` moves the 32 points by two per 16th. A 30-second file analyses in 3.5 s as before.

## D2. The decision per held section

Per section of held chords (no `.struct`): each bar's envelope in dB over its own mean, averaged over the bars (the profile), and the same on the odd and the even bars (`agree`, their correlation). Templates fitted by a grid of phases (half a point) and depths (0.05 steps): the Pump (`pumpDipCode`'s ramp, 8 or 4 points), the tremolo (a sine, 16, 8 or 4 points), and on the brightness profile the filter LFO (a sine by the DFT, 8, 16 or 32 points). Written when `explain` ≥ 0.4, `agree` ≥ 0.4 and the fitted swing ≥ 3 dB (filter: 1.5 dB of brightness). Depth scales: Pump 1, filter LFO swing / 12 × 0.42 (mod-lfo-bare: 14.3 dB for a true depth of 0.5).

On the modulated songs (truth: every device at phase 0 of the true bar; the drumless takes' grids sit half a beat off):

| Song | Truth | Written |
| --- | --- | --- |
| mod-pump-bare | Pump 1/4, 0.6 | Pump 1/4, 0.55, phase 0.5 (explain 0.42, agree 0.45) |
| mod-gate-bare | Pump 1/8, 0.6 | Pump 1/8, 0.75, phase 0 |
| mod-lfo-bare | filter LFO 1/2 bar, 0.5 | filter LFO 1/2 bar, 0.5, phase 0.77 (on its decoded grid 0.74 expected) |
| mod-trem-bare | tremolo 1/8 bar, 0.6 | Pump 1/8, 0.65 (the Pump's ramp fits the tremolo's curved wave better than a sine) |
| mod-pump (with a kick) | Pump (duck) 0.6 | Pump 1/4, 0.35, phase 0.06 (kick rule) |
| mod-lfo, mod-trem, mod-gate (with drums), both sweeps | | still |
| every still take (10) | none | still |

Under drums the mix's own shape inside the beat (kick, offbeat bass) reads 1.5-2 dB on the still takes, and the general fit explains under 0.1 of a real pump there. Hence the kick rule: over a kick on every beat (75 % of the bars), a beat-rate Pump whose dip starts within 0.15 of a beat of the kick, `agree` ≥ 0.5, swing ≥ 3 dB, `explain` ≥ 0.05. The still takes with drums swing 1.7-2.2 dB: none is written.

The thresholds were chosen on the modulated songs, which are in VALIDATION: they are the only songs whose movement is known. The verdict below therefore rests on the real tracks and the other sets.

## D3. Gains and code

The section's chords line gets a marker; once the level balance and the Lead cut have set the gains, the marker becomes the device's code at the end of the line (`pumpDipCode` with the final gain; `lfoCode` with the line's `.lpf` as cutoff), and the gain is raised by `1 / sqrt(mean power left)` of the device and the fade (at most 2×, never over `SOUND_RULE.maxGain`). Flat sections write exactly what develop writes (hit songs and 37 of 47 bench songs: same song hash).

## D4. The fade

Per held section, `chordLv` smoothed over three bars: a span of 6 dB or more and a correlation of 0.7 or more with the bar index write each bar's level over the loudest as a volume Path point (bar middles, edges a 16th inside), one Path for the chords track, value 1 elsewhere. Gain raised by the path's mean loss.

## D5. Verdict

Real tracks (26), before → after, means:

| Variant | Band dB | Envelope mean dB | Envelope mid dB | Held | Changed |
| --- | --- | --- | --- | --- | --- |
| All devices (Pump, tremolo, filter LFO) and fades | 2.817 → 2.820 | 4.729 → 4.718 | 1.911 → 1.880 | 13.916 → 13.828 | 23 |
| No tremolo (shipped) | 2.817 → 2.819 | 4.729 → 4.711 | 1.911 → 1.876 | 13.916 → 13.809 | 23 |
| Pump only, fades | 2.817 → 2.817 | 4.729 → 4.717 | 1.911 → 1.869 | 13.916 → 13.825 | 22 |
| All devices, no fades | 2.817 → 2.817 | 4.729 → 4.716 | 1.911 → 1.876 | 13.916 → 13.857 | 20 |

The tremolo fired on most real tracks' held sections (2-4 waves a bar, swings of 5-12 dB: arpeggios and chops in the chord band) and every average was better without it; it stays measured but off (`HELD_MOVE.devices`). The fades bring a third of the held-note gain at no band cost. Per real track (shipped variant), only real-13 worsens its band error by more than 0.05 dB (+0.063, filter LFO and a fade); no track's envelope worsens by more than 0.02 dB; held-note error improves on 15 tracks, by up to 0.42 (real-21), and worsens on 8 by at most 0.05 (real-03). real-14: Pump (two sections) and filter LFO, held 14.81 → 14.53; real-17: filter LFO and fades, 11.71 → 11.55; real-18: a light Pump, filter LFO and the ending's fade, 15.65 → 15.68 (band and envelope unchanged).

Bench sets, shipped variant: tuning band 2.172 → 2.163, envelope 4.876 → 4.833, held 9.438 → 9.347; validation 3.670 → 3.648, 3.861 → 3.847, 11.054 → 10.814; fresh and hit songs unchanged. Songs worse by more than a small tolerance: mod-trem-bare band +0.39 dB (its tremolo written as a 1/8 Pump), mod-pump-bare held +0.68 (as in round 15: a Pump on the decoded pad, which is darker than the original's, moves the held-note error the wrong way although its envelope gets closer, mid 0.99 → 0.71 dB), genre-boombap-90 held +0.39 and envelope +0.08 (a filter LFO at 1/4 bar), mod-gate-bare envelope +0.10 (held −1.65). luci-rosse gets a Pump and a fade (band +0.007).

No song without drums gets drums (DRUMLESS): the pumped pad is a device on the chords.

## Not done

- **Sweeps and filter Paths over bars**: the in-bar measure does not see a filter that opens over 8 bars, and round 15 showed the per-bar brightness cannot tell a sweep from a brighter second half of a phrase. Not tried again.
- **Gate patterns** other than the Pump's dip: no test song plays one; the 1/8 Pump covers the gate song.
- **Pump as a duck on the decoded kick**: the kickless dip at the measured phase is written instead, so a section's choice stays per section (a rack device is per track).

## Round 2 (owner's notes d16)

Same method: thresholds on the modulated songs (the only known movement), verdict on the 26 real tracks, now analysed with Beat This! as the owner's Full is (tag `heldbt`; before: develop's writer on the same models). Results below once measured.

- **D6. Grid.** On real-14 the app's Full (Beat This!) puts the downbeat half a bar before the bench's. Both grids are measured against the track's own chord and loudness changes by beat of the bar.
- **D7. Pump recovery.** The Pump's template gains a rise share r: the dip climbs back over r of the period and falls again over the rest (superdough's `tri` with `skew` r; r = 1 is the ramp of before).
- **D8. Gate.** On the 16-step profile (two points a step), per period of 2, 4, 8 or 16 steps: the steps below the midpoint of the period's lowest and highest closed, depth and smoothing (0 or 1 step) fitted in dB; written with `gateCode` when it beats the other candidates by the same thresholds.
- **D9. Breathing and two bars.** A slow tremolo (16 or 32 points) is kept beside a written filter LFO when it fits too. Two-bar profiles of the absolute level (each bar's envelope placed at its `chordLv`) are fitted with a gate over two bars (eighth-bar steps).
- **D10. Pitch.** `chordPitch`: per 32nd, the strongest chord-tone peak's deviation from the nearest semitone in cents (parabolic peak), relative to the bar's median; a sine fitted like the filter LFO's; written as `.vib().vibmod()` when it swings enough.
- **D11. Fade at the end.** The last three or more bars of a section falling `fade.span` dB below the section's median, steadily, get the Path.
