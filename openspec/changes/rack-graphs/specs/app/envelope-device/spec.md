# Spec Delta

## Purpose

An Envelope (ADSR) device that shapes every note of a melodic track.

## ADDED Requirements

### Requirement: Envelope device
The rack SHALL offer an `adsr` device with `attack` (0-2 s, default 0.01), `decay` (0.01-2 s, 0.2), `sustain` (0-1, 0.6) and `release` (0.01-4 s, 0.3), on bass, guitar, arp, hook, pad and code tracks only, writing `.attack(a).decay(d).sustain(s).release(r)`. Its card SHALL show an ADSR graph that follows the four sliders.

#### Scenario: Slow pad
- **WHEN** the user adds Inviluppo to a pad and sets attack to 1.5
- **THEN** the pad's line holds `.attack(1.5)` once, the graph's first slope is long, and the pad fades in on every chord

#### Scenario: Not on drums
- **WHEN** a song file puts `{ "device": "adsr" }` on a drums track
- **THEN** the validator reports an error at that device's path and the add menu of a drums track does not list it

### Requirement: The device wins over the instrument's envelope
On a line that carries the Envelope, the compiler SHALL take out the instrument's own `attack`, `decay`, `sustain` and `release` calls written before it; a code track SHALL keep its own text. A growth that hides or comments the envelope functions SHALL keep the device's calls. Songs without the device SHALL compile as before.

#### Scenario: Bass preset with a decay
- **WHEN** a bass whose preset writes `.decay(.2).sustain(0)` gets an Envelope with decay 0.5 and sustain 0.8
- **THEN** its line holds `.decay(0.5)` and `.sustain(0.8)` once each, after the instrument's other calls
