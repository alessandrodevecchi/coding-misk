import { t, tx } from './i18n.js';
// the idea writer (idea-model): it reads the tables below only when it writes code, so the two modules can import each other
import { writeIdea, expandIdea, ideaRows, seqForm, beatForm, slotTokens, altForm, stepItem, noteHead, arpForm, drumRow, topTokens as ideaTokens, STEP_FUNCTIONS } from './song/ideas.js';
import { LINE, LABEL_SPACE } from './song/line-names.js';
import { toneOfRow } from './material/tone.js';
import { varyFor, varyArg } from './material/variation.js';

export const f = n => String(Math.round(n * 100) / 100).replace(/^0\./, '.');
const num = n => String(Math.round(n * 100) / 100);
// three decimals, without the leading zero (drum tones: .944)
const f3 = n => String(Math.round(n * 1000) / 1000).replace(/^0\./, '.').replace(/^-0\./, '-.');

// ---------- dati musicali ----------
export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
// [radice, semitoni da La, nome]: tutto è scritto in La e trasposto
export const KEYS = [
  ['E', -5, { it: 'Mi', en: 'E' }], ['F', -4, { it: 'Fa', en: 'F' }], ['F#', -3, { it: 'Fa#', en: 'F#' }], ['G', -2, { it: 'Sol', en: 'G' }],
  ['A', 0, { it: 'La', en: 'A' }], ['B', 2, { it: 'Si', en: 'B' }], ['C', 3, { it: 'Do', en: 'C' }], ['D', 5, { it: 'Re', en: 'D' }],
];
export const CHORDS = {
  Am: { bass: 'a1', pad: 'a2,c3,e3', arp: ['a3', 'c4', 'e4', 'a4'] },
  F:  { bass: 'f1', pad: 'f2,a2,c3', arp: ['f3', 'a3', 'c4', 'f4'] },
  C:  { bass: 'c2', pad: 'g2,c3,e3', arp: ['g3', 'c4', 'e4', 'g4'] },
  G:  { bass: 'g1', pad: 'g2,b2,d3', arp: ['g3', 'b3', 'd4', 'g4'] },
  Dm: { bass: 'd2', pad: 'a2,d3,f3', arp: ['a3', 'd4', 'f4', 'a4'] },
  E:  { bass: 'e1', pad: 'g#2,b2,e3', arp: ['g#3', 'b3', 'e4', 'g#4'] },
  Em: { bass: 'e1', pad: 'g2,b2,e3', arp: ['g3', 'b3', 'e4', 'g4'] },
  D:  { bass: 'd2', pad: 'a2,d3,f#3', arp: ['a3', 'd4', 'f#4', 'a4'] },
  'A#': { bass: 'a#1', pad: 'a#2,d3,f3', arp: ['a#3', 'd4', 'f4', 'a#4'] },
  // settime per lo-fi e jazz
  Am7:   { bass: 'a1', pad: 'g2,c3,e3,a3', arp: ['a3', 'c4', 'e4', 'g4'] },
  Dm7:   { bass: 'd2', pad: 'c3,d3,f3,a3', arp: ['d4', 'f4', 'a4', 'c5'] },
  Em7:   { bass: 'e1', pad: 'd3,e3,g3,b3', arp: ['e4', 'g4', 'b4', 'd5'] },
  Fmaj7: { bass: 'f1', pad: 'a2,c3,e3,f3', arp: ['f3', 'a3', 'c4', 'e4'] },
  Cmaj7: { bass: 'c2', pad: 'g2,b2,c3,e3', arp: ['c4', 'e4', 'g4', 'b4'] },
  G7:    { bass: 'g1', pad: 'f2,g2,b2,d3', arp: ['g3', 'b3', 'd4', 'f4'] },
};
// bicordi di potenza (fondamentale, quinta, ottava) per le chitarre distorte
const POWER = { A: 'a2,e3,a3', 'A#': 'a#2,f3,a#3', F: 'f2,c3,f3', C: 'c3,g3,c4', G: 'g2,d3,g3', D: 'd3,a3,d4', E: 'e2,b2,e3' };
const powerOf = c => POWER[c.match(/^[A-G]#?/)[0]] || CHORDS[c].pad;
// progressioni scritte in La minore (gradi i, VI, III, VII, …)
export const PROGS = {
  epica: [{ it: 'Epica', en: 'Epic' }, ['Am', 'F', 'C', 'G']],
  notturna: [{ it: 'Notturna', en: 'Nocturne' }, ['Am', 'Dm', 'F', 'E']],
  euforica: [{ it: 'Euforica', en: 'Euphoric' }, ['F', 'G', 'Am', 'Am']],
  ipnotica: [{ it: 'Ipnotica', en: 'Hypnotic' }, ['Am', 'G', 'F', 'G']],
  malinconica: [{ it: 'Malinconica', en: 'Melancholic' }, ['Am', 'Em', 'F', 'G']],
  cyber: ['Cyber', ['Am', 'F', 'G', 'E']],
  // un accordo ogni due battute
  pendolo: [{ it: 'Pendolo (2 battute)', en: 'Pendulum (2 bars)' }, ['Am', 'Am', 'G', 'G']],
  anthem: [{ it: 'Anthem (2 battute)', en: 'Anthem (2 bars)' }, ['Am', 'Am', 'G', 'G', 'F', 'F', 'G', 'G']],
  ascesa: [{ it: 'Ascesa (2 battute)', en: 'Ascent (2 bars)' }, ['F', 'F', 'G', 'G', 'Am', 'Am', 'Em', 'Em']],
  andalusa: [{ it: 'Andalusa', en: 'Andalusian' }, ['Am', 'G', 'F', 'E']],
  prog: ['Prog', ['Am', 'C', 'D', 'F']],
  lofi: ['Lo-fi', ['Fmaj7', 'Em7', 'Dm7', 'Cmaj7']],
  jazz: ['ii-V-I', ['Dm7', 'G7', 'Cmaj7', 'Am7']],
  frigio: [{ it: 'Frigio (metal)', en: 'Phrygian (metal)' }, ['Am', 'A#', 'Am', 'G']],
  // armonia ferma: un accordo solo, o con lo scarto di mezzo tono
  drone: [{ it: 'Un accordo (drone)', en: 'One chord (drone)' }, ['Am']],
  tensione: [{ it: 'Tensione (b2)', en: 'Tension (b2)' }, ['Am', 'Am', 'Am', 'A#']],
  arcade: ['Arcade', ['Am', 'F', 'G', 'Am']],
  dorico: [{ it: 'Dorico (i–IV)', en: 'Dorian (i–IV)' }, ['Am', 'Am', 'D', 'D']],
  // gradi maggiori (I, V, vi, IV della relativa maggiore): rock classico, country, jazz
  rock: [{ it: 'Rock (I–V–vi–IV)', en: 'Rock (I–V–vi–IV)' }, ['C', 'G', 'Am', 'F']],
  country: [{ it: 'Country (I–IV–V)', en: 'Country (I–IV–V)' }, ['C', 'F', 'G', 'C']],
  turnaround: [{ it: 'Turnaround jazz (I–vi–ii–V)', en: 'Jazz turnaround (I–vi–ii–V)' }, ['Cmaj7', 'Am7', 'Dm7', 'G7']],
};
export const chordName = (c, tr) => {
  const m = c.match(/^([A-G]#?)(.*)$/);
  return NOTE_NAMES[(NOTE_NAMES.indexOf(m[1]) + tr + 12) % 12] + m[2];
};
export const WAVES = [['sawtooth', 'Sawtooth'], ['supersaw', 'Supersaw'], ['square', 'Square'], ['triangle', 'Triangle'], ['sine', 'Sine'],
  // strumenti General MIDI (soundfont inclusi in Strudel)
  ['gm_epiano1', { it: 'Piano elettrico', en: 'Electric piano' }], ['gm_piano', 'Piano'], ['gm_vibraphone', { it: 'Vibrafono', en: 'Vibraphone' }],
  ['gm_rock_organ', { it: 'Organo rock', en: 'Rock organ' }], ['gm_drawbar_organ', { it: 'Organo drawbar', en: 'Drawbar organ' }],
  ['gm_distortion_guitar', { it: 'Chitarra distorta', en: 'Distortion guitar' }], ['gm_overdriven_guitar', { it: 'Chitarra overdrive', en: 'Overdriven guitar' }],
  ['gm_electric_guitar_clean', { it: 'Chitarra pulita', en: 'Clean guitar' }], ['gm_electric_guitar_muted', { it: 'Chitarra stoppata', en: 'Muted guitar' }],
  ['gm_electric_bass_finger', { it: 'Basso elettrico', en: 'Electric bass' }], ['gm_electric_bass_pick', { it: 'Basso a plettro', en: 'Picked bass' }],
  ['gm_acoustic_bass', { it: 'Contrabbasso', en: 'Upright bass' }], ['gm_string_ensemble_1', { it: 'Archi', en: 'Strings' }],
  ['gm_synth_strings_1', { it: 'Archi synth', en: 'Synth strings' }], ['gm_choir_aahs', { it: 'Coro', en: 'Choir' }], ['gm_flute', { it: 'Flauto', en: 'Flute' }],
  ['cowbell', 'Cowbell 808'], ['gm_celesta', 'Celesta'], ['gm_tubular_bells', { it: 'Campane tubolari', en: 'Tubular bells' }], ['gm_marimba', 'Marimba'], ['gm_lead_2_sawtooth', 'Lead saw'], ['gm_synth_brass_1', { it: 'Ottoni synth', en: 'Synth brass' }], ['gm_pad_warm', { it: 'Pad caldo', en: 'Warm pad' }]];
// metro → sedicesimi per battuta
export const METERS = [['4/4', 16], ['3/4', 12], ['5/4', 20], ['7/8', 14]];
export const meterSteps = m => (METERS.find(x => x[0] === m) || METERS[0])[1];
export const MOVES = [['fisso', { it: 'Fisso', en: 'Fixed' }], ['lento', { it: 'Respiro lento', en: 'Slow sweep' }], ['veloce', { it: 'Respiro veloce', en: 'Fast sweep' }]];
// Ritmi come modelli per beat [beat intero, mezzo beat]: si ripetono per i beat della battuta,
// così funzionano anche in 3/4, 5/4 e 7/8. 'x' da solo = una nota per battuta.
// [nome, ritmo, decay, sustain, forma del volume facoltativa (postgain)]
export const BASS = {
  rolling: ['Rolling', ['[~ x x x]', '[~ x]'], .12, 0], offbeat: ['Offbeat', ['[~ x]', '~'], .18, 0],
  rumble: ['Rumble', ['[~ x x]', '[~ x]'], .1, 0], galoppo: [{ it: 'Galoppo', en: 'Gallop' }, ['[x ~ x x]', '[x ~]'], .1, 0],
  ottavi: [{ it: 'Ottavi (rock)', en: '8th notes (rock)' }, ['[x x]', 'x'], .25, .5],
  walking: [{ it: 'Walking (un beat)', en: 'Walking (quarters)' }, ['x', 'x'], .4, .3],
  sub: [{ it: 'Sub lungo', en: 'Long sub' }, 'x', .6, .8],
  // sedicesimi che riprendono volume dopo ogni cassa: il sidechain del future pop
  pumping: [{ it: 'Pompato (sidechain)', en: 'Pumping (sidechain)' }, ['[x x x x]', '[x x]'], .2, .6, ['[.1 .4 .75 1]', '[.1 .4]']],
  // riff: sedicesimi con lo spostamento in semitoni dalla fondamentale (12 = ottava sopra, 6 = tritono, ~ = pausa)
  spirale: [{ it: 'Riff spirale (ottave)', en: 'Spiral riff (octaves)' }, null, .12, .3, null, '0 ~ 12 0 ~ 0 12 ~ 0 ~ 12 0 ~ 1 0 -2'],
  mirino: [{ it: 'Riff mirino', en: 'Crosshair riff' }, null, .1, .25, null, '0 0 ~ 0 ~ 0 ~ 3 ~ 0 0 ~ 1 ~ ~ ~'],
  tritono: [{ it: 'Riff tritono', en: 'Tritone riff' }, null, .12, .3, null, '0 ~ ~ 0 ~ ~ 0 ~ 7 ~ 6 ~ 0 ~ ~ ~'],
  ottaveArcade: [{ it: 'Ottave arcade', en: 'Arcade octaves' }, null, .1, .3, null, '0 12 0 12 0 12 0 12 0 12 0 12 -2 10 -2 10'],
  // country: fondamentale e quinta alternate sui quarti
  boomchick: [{ it: 'Boom-chick (country)', en: 'Boom-chick (country)' }, null, .3, .2, null, '0 ~ ~ ~ 7 ~ ~ ~ 0 ~ ~ ~ -5 ~ ~ ~'],
  // jazz in due (kick-variety 8.4): fondamentale sull'1, quinta sul 3, a minime
  twoFeel: [{ it: 'In due (jazz)', en: 'Two-feel (jazz)' }, null, .9, .6, null, '0 ~ ~ ~ ~ ~ ~ ~ 7 ~ ~ ~ ~ ~ ~ ~'],
};
// figure come modelli: 0-3 sono le note dell'accordo dal basso verso l'alto
export const ARPS = {
  su: [{ it: 'Su', en: 'Up' }, '0 1 2 3 0 1 2 3'], sugiu: [{ it: 'Su e giù', en: 'Up and down' }, '0 1 2 3 2 1 0 1'],
  pulsar: ['Pulsar', '0 3 1 3 2 3 1 3'], pedale: [{ it: 'Pedale', en: 'Pedal' }, '0 3 0 2 0 1 0 2'],
  spezzato: [{ it: 'Spezzato', en: 'Broken' }, '0 2 1 3 2 0 3 1'], acid: ['Acid', '0 0 [3 0] 1 0 2 [0 3] 1'],
};
export const HOOKS = {
  richiamo: [{ it: 'Richiamo', en: 'Call' }, '0 ~ 0 2 ~ 4 ~ 2'], discesa: [{ it: 'Discesa', en: 'Descent' }, '7 ~ 4 ~ 5 4 2 ~'],
  eco: [{ it: 'Eco', en: 'Echo' }, '0 ~ ~ 4 ~ ~ 7 ~'], ostinato: ['Ostinato', '0 4 7 4 0 4 7 9'],
  domanda: [{ it: 'Domanda e risposta', en: 'Call and response' }, '<[0 2 4 ~ 4 ~ 2 ~] [4 5 7 ~ 9 ~ 7 ~]>'],
  neon: ['Neon', '<[0 ~ 0 2 ~ 4 ~ 7] [5 ~ 4 ~ 2 ~ 0 ~] [4 ~ 4 5 ~ 7 ~ 9] [7 ~ 5 ~ 4 2 ~ ~]>'],
  cyber: ['Cyber', '<[0 ~ 3 ~ 7 ~ 3 1] [0 ~ 3 ~ 8 7 ~ ~]>'],
  decade: [{ it: 'Decennale', en: 'Decade' }, '<[0 0 0 1 2 0 2 0] [0 0 4 1 0 0 2 0] [2 -1 -1 ~ -1 1 2 1] [-1 ~ -1 ~ -1 -1 2 2] [4 ~ 4 3 2 ~ 1 0] [2 ~ 2 1 0 ~ -1 0] [1 1 1 ~ 1 2 1 -1] [-1 ~ ~ ~ 1 ~ 2 ~]>'],
  scintilla: [{ it: 'Scintilla', en: 'Spark' }, '<[0 ~ 0 1 ~ 0 ~ 4] [~ 3 ~ 1 0 ~ -1 ~] [0 ~ 0 1 ~ 4 ~ 5] [4 ~ 3 ~ 1 ~ 0 ~]>'],
  // 7 ottavi per frase: in 7/8 riempie la battuta, in 4/4 riprende la prima nota
  prog: ['Prog', '<[0 2 4 ~ 4 5 4] [3 2 0 ~ -1 0 2] [4 5 7 ~ 7 9 7] [5 4 2 ~ 0 -1 0]>'],
  assolo: [{ it: 'Assolo', en: 'Solo' }, '<[0 2 3 4 7 4 3 2] [0 2 3 4 7 9 7 4] [9 7 4 3 4 2 0 -1] [0 ~ 7 ~ 4 ~ 0 ~]>'],
  eroico: [{ it: 'Eroico', en: 'Heroic' }, '<[0 ~ 2 4 7 ~ 4 2] [3 ~ 2 0 -1 ~ 0 2] [4 ~ 5 7 9 ~ 7 5] [4 2 0 2 4 ~ ~ ~]>'],
  phonk: ['Phonk', '<[0 ~ 0 ~ 3 ~ 2 ~] [0 ~ 0 ~ 5 ~ 4 3] [0 ~ 0 ~ 3 ~ 2 ~] [7 ~ 5 ~ 4 ~ 3 ~]>'],
  // melodie per il modo cromatico: i numeri sono semitoni (12 = ottava, 6 = tritono, 1 = seconda bemolle)
  allarme: [{ it: 'Allarme (tritono)', en: 'Alarm (tritone)' }, '<[12 ~ ~ ~ 18 ~ ~ ~] [12 ~ ~ 13 ~ ~ 12 ~]>'],
  colpi: [{ it: 'Colpi', en: 'Hits' }, '<[0 ~ ~ 0 ~ ~ 12 ~] [~ ~ 0 ~ 1 ~ ~ ~]>'],
  boss: ['Boss', '<[0 1 0 1 0 ~ 6 ~] [0 1 0 1 3 ~ 1 ~]>'],
  // Segnale nel rumore: poche note che emergono, una frase che respira
  segnale: [{ it: 'Segnale', en: 'Signal' }, '<[~ ~ ~ 12 ~ ~ ~ ~] [~ ~ ~ ~ ~ 19 ~ ~] [~ 12 ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ 15 ~ ~ ~]>'],
  anima: [{ it: 'Anima', en: 'Soul' }, '<[0 ~ 4 ~ 3 ~ ~ 2] [~ 4 ~ 7 ~ 5 4 ~] [0 ~ 4 ~ 3 ~ 2 0] [-3 ~ ~ ~ ~ ~ ~ ~]>'],
  arcade: ['Arcade', '<[0 0 12 0 ~ 0 10 12] [0 0 12 0 ~ 15 12 10] [8 8 15 8 ~ 8 13 15] [10 ~ 12 ~ 15 ~ 17 ~]>'],
  arcadeB: ['Arcade B', '<[12 ~ 10 12 ~ 15 ~ 12] [10 ~ 8 7 ~ 5 ~ 3] [5 ~ 7 8 ~ 10 ~ 12] [15 12 10 7 ~ 12 ~ ~]>'],
  pioggia: [{ it: 'Pioggia', en: 'Rain' }, '<[4 ~ 2 ~ 0 ~ ~ ~] [~ 1 2 ~ 4 ~ 2 ~] [5 ~ 4 ~ 2 ~ 0 ~] [1 ~ ~ ~ ~ ~ ~ ~]>'],
  orizzonte: [{ it: 'Orizzonte', en: 'Horizon' }, '<[4 ~ 4 5 4 ~ 2 ~] [0 ~ 2 ~ 4 ~ 7 ~] [5 ~ 5 4 2 ~ 0 ~] [1 ~ 2 ~ 4 ~ ~ ~]>'],
};
export const MODES = [['minor', { it: 'Minore', en: 'Minor' }], ['phrygian', { it: 'Frigio', en: 'Phrygian' }], ['dorian', { it: 'Dorico', en: 'Dorian' }], ['mixolydian', { it: 'Misolidio', en: 'Mixolydian' }],
  ['locrian', { it: 'Locrio (tritono)', en: 'Locrian (tritone)' }], ['chromatic', { it: 'Cromatico (semitoni)', en: 'Chromatic (semitones)' }]];
export const HARMONIES = [['', { it: 'Nessuna', en: 'None' }], ['2', { it: 'Terze (chitarre gemelle)', en: 'Thirds (twin guitars)' }], ['4', { it: 'Quinte', en: 'Fifths' }]];
// Chitarra: campione di chitarra + dente di sega, saturati insieme, come un amplificatore simulato.
// [nome, suoni sovrapposti, saturazione di base, passa-alto]
export const GUITAR_TYPES = {
  clean: [{ it: 'Pulita', en: 'Clean' }, 'gm_electric_guitar_clean', 0, 60],
  crunch: ['Crunch', 'gm_overdriven_guitar,sawtooth', 1.5, 70],
  distorted: [{ it: 'Distorta', en: 'Distorted' }, 'gm_distortion_guitar,sawtooth', 3, 80],
  metal: ['Metal hi-gain', 'gm_distortion_guitar,sawtooth', 6, 110],
  muted: [{ it: 'Palm mute', en: 'Palm muted' }, 'gm_electric_guitar_muted,sawtooth', 4, 90],
};
// [nome, ritmo per beat o sedicesimi, note corte, riff]
// riff: sedicesimi con lo spostamento in semitoni del power chord (0 = accordo, 1 = seconda bemolle, ~ = pausa)
export const GUITAR_PATTERNS = {
  thrash: [{ it: 'Riff thrash', en: 'Thrash riff' }, null, true, '0 0 0 0 0 0 1 0 0 0 0 0 3 0 1 0'],
  gallopRiff: [{ it: 'Riff in galoppo', en: 'Gallop riff' }, null, true, '0 ~ 0 0 0 ~ 0 0 1 ~ 1 1 0 ~ -2 -2'],
  groove: [{ it: 'Riff groove', en: 'Groove riff' }, null, true, '0 ~ ~ 0 0 ~ 3 ~ 0 ~ ~ 0 5 ~ 3 ~'],
  djentRiff: [{ it: 'Riff djent', en: 'Djent riff' }, null, true, '0 ~ ~ 0 ~ ~ 0 ~ ~ 0 ~ 1 ~ ~ 0 ~'],
  heroic: [{ it: 'Aperture eroiche', en: 'Heroic chords' }, null, false, '0 ~ 0 ~ 0 ~ 0 ~ 5 ~ 5 ~ 3 ~ 2 ~'],
  // industrial: colpi secchi sui tempi forti (stomp) e sedicesimi stoppati che seguono la cassa
  stomp: ['Stomp (industrial)', null, true, '0 ~ ~ ~ 0 ~ ~ ~ 0 ~ 0 ~ 1 ~ ~ ~'],
  industrial: ['Industrial', null, true, '0 ~ 0 0 ~ 0 0 ~ 1 ~ 0 0 ~ 3 1 ~'],
  power8: [{ it: 'Power chord a ottavi', en: 'Power chords, 8ths' }, ['[x x]', 'x']],
  chug: [{ it: 'Chug a sedicesimi', en: '16th chugs' }, ['[x x x x]', '[x x]'], true],
  gallop: [{ it: 'Galoppo', en: 'Gallop' }, ['[x ~ x x]', '[x ~]'], true],
  riff: ['Riff', 'x ~ x x ~ x ~ x x ~ x ~ x x ~ ~', true],
  djent: ['Djent', 'x ~ ~ x ~ ~ x ~ x ~ ~ x ~ ~ x ~', true],
  quarter: [{ it: 'Quarti', en: 'Quarters' }, ['x', 'x']],
  held: [{ it: 'Tenuto', en: 'Held' }, ''],
  // pennata country (kick-variety 8.1): accordi a ottavi con le pause del boom-chick
  strum: [{ it: 'Pennata (country)', en: 'Strum (country)' }, 'x ~ x x ~ x x ~'],
};
export const VOWELS = [['', { it: 'Nessuna', en: 'None' }], ['<a e i o>', 'a e i o'], ['a', 'a'], ['o', 'o']];
// [nome, ritmo, attack, decay, sustain, release, forma del volume (postgain), voicing]
// ritmo: '' = accordo tenuto; [beat, mezzo beat] = modello per beat; stringa = sedicesimi che si ripetono
export const PADS = {
  pad: [{ it: 'Tappeto', en: 'Sustained' }, '', .4, 0, 1, 1.2],
  stab: ['Stab', 'x ~ ~ x ~ ~ x ~ ~ ~ x ~ x ~ ~ ~', .01, .15, 0, .1],
  pump: [{ it: 'In levare', en: 'Offbeat pump' }, ['[~ x]', '~'], .02, .25, .2, .3],
  sidechain: ['Sidechain', ['[x x x x]', '[x x]'], .01, .2, .7, .05, ['[.1 .4 .75 1]', '[.1 .4]']],
  staccato: [{ it: 'Staccato a ottavi', en: 'Staccato 8ths' }, ['[x x]', 'x'], .005, .08, 0, .05],
  synco: [{ it: 'Sincopato', en: 'Syncopated' }, ['[~ ~ x x]', '[~ ~]'], .005, .1, 0, .05],
  comp: [{ it: 'Accompagnamento (lo-fi)', en: 'Comping (lo-fi)' }, 'x ~ ~ ~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~', .01, .9, .35, .8],
  power: [{ it: 'Power chord a ottavi', en: 'Power chords, 8ths' }, ['[x x]', 'x'], .005, .25, .6, .1, null, 'power'],
  riff: [{ it: 'Riff power chord', en: 'Power chord riff' }, ['[x ~ x x]', '[x ~]'], .005, .2, .5, .1, null, 'power'],
  ring: [{ it: 'Power chord tenuto', en: 'Held power chord' }, '', .01, 0, 1, .6, null, 'power'],
  // ambient (kick-variety 8.3): un accordo tenuto che entra in circa 2 secondi e si spegne lento
  swell: [{ it: 'Onda lenta', en: 'Swell' }, '', 2, 0, 1, 3],
};
// 'vinyl' non è un campione: è fruscio sintetico
export const TEXTURES = ['vinyl', 'numbers', 'industrial', 'metal', 'glitch', 'space', 'wind', 'crow'];
// [nome, mini-notation con X al posto del campione, varianti n]
export const TEX_RHYTHMS = {
  bar: [{ it: 'Uno per battuta', en: 'One per bar' }, 'X', '<0 3 7 1>'],
  euclid: [{ it: 'Euclideo 3/8', en: 'Euclidean 3/8' }, 'X(3,8,2)', '<0 2 4 6>'],
  eighth: [{ it: 'Ottavi', en: '8th notes' }, 'X*8', 'irand(16)'],
  sixteenth: [{ it: 'Sedicesimi', en: '16th notes' }, 'X*16', 'irand(16)'],
};
// drum machine senza piatto crash: il crash viene preso dalla 909
export const NO_CRASH = ['YamahaRX5', 'AlesisHR16', 'KorgMinipops', 'RolandMC303', 'MPC1000', 'RolandCompurhythm78'];
// sounds a drum machine of Strudel's tidal-drum-machines bank does not have (checked against the bank's index):
// the row plays the nearest sound the kit has instead of nothing
export const KIT_MISSING = { RolandTR808: ['rd'], RolandTR707: ['rd'], RolandTR606: ['cp', 'rd', 'rim', 'mt'], AkaiLinn: ['rim'], LinnLM1: ['rd', 'cr', 'mt'], AlesisHR16: ['rd', 'cr', 'mt'], YamahaRX5: ['cp', 'rd', 'cr', 'mt', 'ht'], RolandCompurhythm78: ['cp', 'rd', 'cr', 'rim', 'mt', 'ht'], MPC1000: ['rd', 'cr', 'rim', 'mt', 'ht'] };
const NEAREST = { rd: ['cr', 'oh', 'hh'], cr: ['oh', 'hh'], cp: ['sd'], rim: ['sd'], mt: ['lt', 'ht'], ht: ['mt', 'lt'] };
export function kitRow(kit, row) {
  const miss = KIT_MISSING[kit] || [];
  if (!miss.includes(row)) return row;
  return (NEAREST[row] || []).find(r => !miss.includes(r)) || row;
}
// (varied-openings D10: the kits the style recipes list are appended at the end, so the indexes before stay)
export const KITS = ['RolandTR909', 'RolandTR808', 'RolandTR707', 'RolandTR606', 'LinnDrum', 'AkaiLinn', 'LinnLM1', 'OberheimDMX', 'EmuSP12', 'AkaiMPC60', 'AkaiXR10', 'AlesisHR16', 'YamahaRX5',
  'RolandR8', 'KorgM1', 'RolandMC303', 'RolandTR505', 'RolandTR626', 'BossDR110', 'AlesisSR16', 'YamahaRY30', 'RolandCompurhythm78', 'MPC1000'];
// [id campione, etichetta, moltiplicatore volume, strumento nel visual Palco]
export const ROWS = [['bd', 'Kick', 1, 'kick'], ['cp', 'Clap', .8, 'snare'], ['sd', 'Snare', .75, 'snare'], ['hh', 'Hat', .5, 'hats'], ['oh', 'Open', .45, 'hats'], ['rd', 'Ride', .35, 'hats']];
const E16 = '................';
export const GROOVES = {
  trance:   ['Trance', { bd: 'x...x...x...x...', cp: '....x.......x...', sd: E16, hh: '..x...x...x...x.', oh: E16, rd: E16 }],
  rolling:  ['Rolling hat', { bd: 'x...x...x...x...', cp: '....x.......x...', sd: E16, hh: 'xxxxxxxxxxxxxxxx', oh: '..x...x...x...x.', rd: E16 }],
  breakbeat:['Breakbeat', { bd: 'x.....x...x.....', cp: E16, sd: '....x.......x..x', hh: 'x.x.x.x.x.x.x.x.', oh: '..............x.', rd: E16 }],
  halftime: ['Half-time', { bd: 'x.........x.....', cp: '........x.......', sd: E16, hh: 'x.x.x.x.x.x.x.x.', oh: E16, rd: E16 }],
  techno:   ['Techno', { bd: 'x...x...x...x...', cp: '....x.......x...', sd: '...........x....', hh: '..x...x...x...x.', oh: '..x.......x.....', rd: E16 }],
  hard:     ['Hard techno', { bd: 'x...x...x...x...', cp: '....x.......x..x', sd: E16, hh: 'x.xx.x.xx.xx.x.x', oh: '..x...x...x...x.', rd: '..x...x...x...x.' }],
  rock:     ['Rock', { bd: 'x.......x.x.....', cp: E16, sd: '....x.......x...', hh: 'x.x.x.x.x.x.x.x.', oh: E16, rd: E16 }],
  boombap:  ['Boom bap (lo-fi)', { bd: 'x......x.x......', cp: E16, sd: '....x.......x...', hh: 'x.x.x.x.x.x.x.x.', oh: '..............x.', rd: E16 }],
  // metri dispari: 7/8 = 2+2+3 ottavi, 5/4 = 3+2 beat
  prog78:   ['Prog 7/8', { bd: 'x.......x.....', cp: '..............', sd: '....x.......x.', hh: 'x.x.x.x.x.x.x.', oh: '..............', rd: '..............' }],
  prog54:   ['Prog 5/4', { bd: 'x.........x.........', cp: '....................', sd: '....x.......x...x...', hh: 'x.x.x.x.x.x.x.x.x.x.', oh: '....................', rd: '....................' }],
};
// adatta una riga del sequencer alla lunghezza della battuta
export const fitSteps = (steps, n) => steps.length >= n ? steps.slice(0, n) : steps + '.'.repeat(n - steps.length);
GROOVES.metal = ['Metal (doppia cassa)', { bd: 'xxxxxxxxxxxxxxxx', cp: E16, sd: '....x.......x...', hh: 'x.x.x.x.x.x.x.x.', oh: E16, rd: E16 }];
GROOVES.gallopDrums = [{ it: 'Galoppo (metal)', en: 'Gallop (metal)' }, { bd: 'x.xxx.xxx.xxx.xx', cp: E16, sd: '....x.......x...', hh: 'x.x.x.x.x.x.x.x.', oh: E16, rd: E16 }];
GROOVES.blast = ['Blast beat', { bd: 'x.x.x.x.x.x.x.x.', cp: E16, sd: '.x.x.x.x.x.x.x.x', hh: 'x.x.x.x.x.x.x.x.', oh: E16, rd: E16 }];
GROOVES.phonk = ['Phonk', { bd: 'x......x..x.....', cp: '....x.......x...', sd: E16, hh: 'xxxxxxxxxxxxxxxx', oh: '......x.......x.', rd: E16 }];
// stili dell'endless: synthwave, drum and bass, ambient, jazz, country, rock
GROOVES.synthwave = ['Synthwave', { bd: 'x...x...x...x...', cp: E16, sd: '....x.......x...', hh: 'x.x.x.x.x.x.x.x.', oh: '..............x.', rd: E16 }];
GROOVES.dnb = ['Drum and bass', { bd: 'x.........x.....', cp: E16, sd: '....x.......x...', hh: 'x.x.x.x.x.x.x.x.', oh: '......x.........', rd: E16 }];
GROOVES.pulse = [{ it: 'Battito (ambient)', en: 'Pulse (ambient)' }, { bd: 'x...............', cp: E16, sd: E16, hh: '........x.......', oh: E16, rd: E16 }];
// ride swing: 1, 2 e-di-2, 3, 4 e-di-4 (lo swing della sezione sposta gli ottavi), charleston col piede su 2 e 4
GROOVES.swing = ['Jazz swing', { bd: E16, cp: E16, sd: '..........x.....', hh: '....x.......x...', oh: E16, rd: 'x...x.x.x...x.x.' }];
// treno country: cassa su 1 e 3, rullante a ottavi, accento su 2 e 4
GROOVES.train = [{ it: 'Treno (country)', en: 'Train beat (country)' }, { bd: 'x.......x.......', cp: '....x.......x...', sd: 'x.x.x.x.x.x.x.x.', hh: E16, oh: E16, rd: E16 }];
GROOVES.rockChorus = [{ it: 'Rock ritornello', en: 'Rock chorus' }, { bd: 'x.x.....x.x.....', cp: E16, sd: '....x.......x...', hh: E16, oh: 'x.x.x.x.x.x.x.x.', rd: E16 }];
// kick-variety D3: more kick rows for the styles whose grooves shared one (pickup, rolling, broken, push and sparse kicks);
// each plays only rows its styles' grooves already play
GROOVES.technoPickup = [{ it: 'Techno pickup', en: 'Techno pickup' }, { bd: 'x...x...x...x..x', cp: '............x...', sd: E16, hh: '..x...x...x...x.', oh: E16, rd: 'x.x.x.x.x.x.x.x.' }];
GROOVES.technoRolling = [{ it: 'Cassa rotolante (techno)', en: 'Rolling kick (techno)' }, { bd: 'x..xx...x..xx...', cp: '....x.......x...', sd: E16, hh: '.xx..xx..xx..xx.', oh: E16, rd: E16 }];
GROOVES.technoBroken = [{ it: 'Techno spezzata', en: 'Broken techno' }, { bd: 'x...x...x.....x.', cp: '....x.......x...', sd: '..........x..x..', hh: '..x...x...x.....', oh: '..............x.', rd: E16 }];
GROOVES.trancePush = [{ it: 'Trance in spinta', en: 'Trance push' }, { bd: 'x...x...x...x.x.', cp: '....x.......x...', sd: E16, hh: '..xx..xx..xx..xx', oh: E16, rd: E16 }];
GROOVES.trancePickup = [{ it: 'Trance pickup', en: 'Trance pickup' }, { bd: 'x...x...x...x..x', cp: '....x.......x...', sd: E16, hh: 'x.x.x.x.x.x.x.x.', oh: E16, rd: E16 }];
GROOVES.housePickup = [{ it: 'House pickup', en: 'House pickup' }, { bd: 'x...x...x...x..x', cp: '....x.......x...', sd: E16, hh: '.x.x.x.x.x.x.x.x', oh: '..x...x...x...x.', rd: E16 }];
GROOVES.houseRolling = [{ it: 'Cassa rotolante (house)', en: 'Rolling kick (house)' }, { bd: 'x..xx...x..xx...', cp: '....x.......x...', sd: '...........x....', hh: '..x...x...x...x.', oh: E16, rd: E16 }];
GROOVES.drift = [{ it: 'Deriva (ambient)', en: 'Drift (ambient)' }, { bd: 'x.........x.....', cp: E16, sd: E16, hh: '....x.......x...', oh: E16, rd: E16 }];
GROOVES.heartbeat = [{ it: 'Battito cardiaco (ambient)', en: 'Heartbeat (ambient)' }, { bd: 'x..x............', cp: E16, sd: E16, hh: '........x.......', oh: E16, rd: E16 }];
GROOVES.phonkRoll = [{ it: 'Phonk rullato', en: 'Phonk roll' }, { bd: 'x......x..x...x.', cp: '....x.......x...', sd: E16, hh: 'x.xxx.xxx.xxx.xx', oh: '......x.......x.', rd: E16 }];
GROOVES.phonkHalf = [{ it: 'Phonk half-time', en: 'Phonk half-time' }, { bd: 'x.........x..x..', cp: '........x.......', sd: E16, hh: 'x.x.x.x.xxxxx.x.', oh: E16, rd: E16 }];
// kick-variety 8.5: a rock beat with a pushed kick for the styles without a drum generator (classic-rock, country)
GROOVES.rockPush = [{ it: 'Rock in spinta', en: 'Rock push' }, { bd: 'x.......x.x...x.', cp: E16, sd: '....x.......x...', hh: 'x.x.x.x.x.x.x.x.', oh: E16, rd: E16 }];
// Presets as ideas (idea-model, #70): the material of each preset, read by the idea writer (src/song/ideas.js) and grown
// by the Live coder profile. per "beat": a cell per beat (the half cell fills a half beat in 7/8); per "slot": tokens that
// fill the note slots of each bar in turn; hold: the chord held for the bar; add per slot: a riff's semitones
const beatIdea = ([rhythm, half]) => ({ rhythm, per: 'beat', half });
const riffIdea = riff => ({ rhythm: riff.split(' ').map(x => (x === '~' ? '~' : 'x')).join(' '), add: riff.split(' ').map(x => (x === '~' ? '0' : x)).join(' '), per: 'slot' });
const rhythmIdea = spec => (!spec ? { hold: true } : Array.isArray(spec) ? beatIdea(spec) : spec === 'x' ? { rhythm: 'x' } : { rhythm: spec, per: 'slot' });
for (const v of Object.values(BASS)) v.idea = v[5] ? riffIdea(v[5]) : rhythmIdea(v[1]);
for (const v of Object.values(ARPS)) v.idea = { index: v[1], per: 'slot' };
for (const v of Object.values(HOOKS)) v.idea = { degrees: v[1], per: 'slot' };
for (const v of Object.values(PADS)) v.idea = rhythmIdea(v[1]);
for (const v of Object.values(GUITAR_PATTERNS)) v.idea = v[3] ? riffIdea(v[3]) : rhythmIdea(v[1]);
for (const v of Object.values(GROOVES)) {
  const grid = Object.values(v[1])[0].length, beat = { grid };
  for (const [row, steps] of Object.entries(v[1])) { const ks = [...steps].map((c, i) => (c === 'x' ? i : -1)).filter(i => i >= 0); if (ks.length) beat[row] = ks.join(','); }
  v.idea = { beat };
}
for (const v of Object.values(TEX_RHYTHMS)) v.idea = { rhythm: v[1], n: v[2] };
// the idea a preset of a channel plays: { bass, guitar, arp, hook, pad, texture } → idea
export function presetIdea(type, ch) {
  const table = { bass: BASS, arp: ARPS, hook: HOOKS, pad: PADS, guitar: GUITAR_PATTERNS, texture: TEX_RHYTHMS }[type];
  const key = type === 'guitar' ? ch.pattern : type === 'texture' ? ch.rhythm : ch.preset;
  const fallback = { bass: 'rolling', arp: 'su', hook: 'richiamo', pad: 'pad', guitar: 'power8', texture: 'bar' }[type];
  return (table[key] || table[fallback]).idea;
}
export const LOOKS = [
  ['palco', { it: 'Palco', en: 'Stage' }], ['pixel', 'Pixel'], ['tramonto', { it: 'Tramonto', en: 'Sunset' }],
  ['montagne', { it: 'Montagne', en: 'Mountains' }], ['spazio', { it: 'Spazio', en: 'Space' }], ['sonar', 'Sonar'], ['edgerunners', 'Edgerunners'], ['studio', 'Studio'],
  // the widget looks (widgets-on-stage): the code widgets' pictures of each instrument, drawn by the app on the stage
  ['monitor', 'Monitor'], ['rullo', { it: 'Rullo', en: 'Roll' }],
  // a text interface in the layout of an agent command line tool (widget-render-styles D10): the same name in every
  // language, the owner's explicit exception to the rule on brand names
  ['claude', 'Claude'],
  // a real video as the stage's picture (stage-video D1): the file Decode plays, or the user's stage video folders
  ['video', 'Video'],
  // the sound as a beam on a phosphor screen (oscilloscope-visual D1), drawn by a module loaded when picked
  ['oscilloscope', { it: 'Oscilloscopio', en: 'Oscilloscope' }],
];
// render styles (widget-render-styles D1): how the stage is drawn, chosen next to the look. ASCII and Terminal are drawn
// by the widget painters on the widget looks (native), and as a pass over the frame on the other looks
export const RENDERS = [
  ['normal', { it: 'Normale', en: 'Normal' }], ['bit', '1-bit'], ['crt', 'CRT'], ['led', 'LED'], ['ascii', 'ASCII'], ['terminal', { it: 'Terminale', en: 'Terminal' }],
  // thin lines on a black screen with dot-matrix digits (render-lines, #95)
  ['lines', { it: 'Linee', en: 'Lines' }],
];
export const NATIVE_RENDERS = ['ascii', 'terminal'];
// the light gain of 1-bit and ASCII per look (D3): the dark looks need more to keep their shapes
export const RENDER_GAIN = { default: 1.5, spazio: 2.4, sonar: 2.6, montagne: 1.8, edgerunners: 1.3, monitor: 2, rullo: 2, claude: 1.8, soul: 1.6, video: 1.2, oscilloscope: 2.4 };
// looks set aside for now: not in the menus, a song or setting that names one falls back to the stage
export const HIDDEN_LOOKS = ['studio'];
export const PICK_LOOKS = LOOKS.filter(([k]) => !HIDDEN_LOOKS.includes(k));
// the soul (#46) is not a look you pick: the stage shows it only while the Soul display overrides it
// strumenti del visual Palco, nell'ordine in cui compaiono sul palco
export const INSTRUMENTS = ['kick', 'snare', 'hats', 'fx', 'bass', 'guitar', 'arp', 'pad', 'hook', 'riser'];

// Stato di una scena. "…End" a null significa nessuna automazione: il valore resta fisso.
// cutoff 20000 = filtro aperto. grit 0 = niente bitcrusher. drive 0 = niente saturazione.
export const DEFAULT = {
  bpm: 138, bpmEnd: null, key: 'A', prog: 'epica', meter: '4/4', swing: 0,
  drums: { on: true, kit: 'RolandTR909', gain: .9, gainEnd: null, cutoff: 20000, cutoffEnd: null, drive: 0, grit: 0, tone: null, vary: null,
    rows: Object.fromEntries(ROWS.map(([id]) => [id, { steps: GROOVES.trance[1][id], mute: false }])) },
  bass: { on: true, preset: 'rolling', wave: 'sawtooth', gain: .8, gainEnd: null, cutoff: 700, cutoffEnd: null, move: 'lento', reso: 8, drive: 0, vary: null, steps: '', notes: '' },
  arp: { on: true, preset: 'su', wave: 'supersaw', gain: .4, gainEnd: null, cutoff: 2400, cutoffEnd: null, move: 'lento', reso: 4, delay: .35, speed: '16', drive: 0, vary: null, steps: '', notes: '' },
  hook: { on: true, preset: 'richiamo', wave: 'square', gain: .3, gainEnd: null, cutoff: 3000, cutoffEnd: null, move: 'fisso', delay: .4, mode: 'minor', fm: 0, vowel: '', grit: 0, drive: 0, vary: null, harmony: '', octave: '4', steps: '', notes: '' },
  guitar: { on: false, type: 'distorted', pattern: 'power8', gain: .5, gainEnd: null, cutoff: 4200, cutoffEnd: null, drive: 0, octave: '0', width: 'double', room: .2, vary: null, steps: '' },
  pad: { on: true, preset: 'pad', wave: 'supersaw', gain: .28, gainEnd: null, cutoff: 1400, cutoffEnd: null, move: 'lento', room: .85, drive: 0, vary: null, steps: '' },
  texture: { on: false, sample: 'numbers', rhythm: 'bar', gain: .4, gainEnd: null, grit: .7, room: .6 },
  riser: { on: false, gain: .25, bars: '8', dir: 'up' },
};
export const cloneState = s => JSON.parse(JSON.stringify(s));
// completa uno stato salvato con una versione precedente del modello
export function normalizeState(s) {
  const out = cloneState(DEFAULT);
  for (const [k, v] of Object.entries(s || {})) {
    if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object') {
      Object.assign(out[k], v);
      if (k === 'drums') out.drums.rows = { ...cloneState(DEFAULT.drums.rows), ...(v.rows || {}) };
    } else out[k] = v;
  }
  return out;
}

// ---------- generatore di codice ----------
export const lab = on => on ? '$' : '_$';
export const drumPattern = (id, steps) => {
  const q = steps.split('').map(c => c === 'x' ? id : '~');
  if (q.length % 4) return q.join(' ');
  const groups = [];
  for (let i = 0; i < q.length; i += 4) { const b = q.slice(i, i + 4); groups.push(b.every(x => x === '~') ? '~' : `[${b.join(' ')}]`); }
  return groups.join(' ');
};
// modello per beat → battuta di n sedicesimi; l'eventuale mezzo beat finale pesa 2 (@2)
const beatGrid = ([beat, half], n) => {
  const full = Math.floor(n / 4), rest = n % 4, toks = Array(full).fill(beat);
  if (!rest) return toks.join(' ');
  return [...toks.map(x => `${x}@4`), `${half}@${rest}`].join(' ');
};
// sedicesimi scritti per il 4/4 → n sedicesimi, ripetendo da capo
const stepGrid = (str, n) => { const t = str.split(' '); return Array.from({ length: n }, (_, i) => t[i % t.length]).join(' '); };
const rhythm = (spec, n) => !spec ? '' : Array.isArray(spec) ? beatGrid(spec, n) : spec === 'x' ? 'x' : stepGrid(spec, n);
// the same rhythm in its shortest exact form (idea-model): "[~ x x x]*4" instead of the cell written four times
const rhythmShort = (spec, n) => !spec ? '' : Array.isArray(spec) ? beatForm(spec[0], spec[1], n) : spec === 'x' ? 'x' : seqForm(slotTokens(spec, n));
// steps 'x'/'.' as a struct or a mask in their shortest exact form ("x" or "1" plays)
const stepsShort = (steps, on = 'x') => seqForm([...steps].map(c => (c === 'x' ? on : '~')));
// "a [b c] d" → ["a", "[b c]", "d"]
const topTokens = s => {
  const out = []; let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '[' || ch === '<') depth++;
    if (ch === ']' || ch === '>') depth--;
    if (ch === ' ' && depth === 0) { if (cur) out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
};
// riempie la battuta con "count" elementi presi in ciclo dal modello
const fitTokens = (str, count) => { const t = topTokens(str.replace(/^\[(.*)\]$/, '$1')); return Array.from({ length: count }, (_, i) => t[i % t.length]).join(' '); };
// struttura in mini-notation ("[x x] x@2", "0 ~ 2 ~") → n passi 'x'/'.' (onset di ogni nota che non sia "~")
const structToSteps = (str, n) => {
  const out = Array(n).fill('.');
  const walk = (toks, start, len) => {
    const parts = toks.map(tk => { const m = tk.match(/^(.*)@([\d.]+)$/); return m ? [m[1], +m[2]] : [tk, 1]; });
    const total = parts.reduce((a, [, w]) => a + w, 0);
    let pos = start;
    for (const [tk, w] of parts) {
      const span = len * w / total;
      if (tk.startsWith('[') && tk.endsWith(']')) walk(topTokens(tk.slice(1, -1)), pos, span);
      else if (tk !== '~' && tk !== '') { const i = Math.round(pos + 1e-6); if (i < n) out[i] = 'x'; }
      pos += span;
    }
  };
  if (str) walk(topTokens(str), 0, n);
  return out.join('');
};
// passi 'x'/'.' → struct; legato: ogni nota dura fino alla successiva (per pad e accordi tenuti)
const stepsStruct = (steps, legato) => {
  if (!legato) return drumPattern('x', steps);
  const out = [], lead = steps.indexOf('x');
  if (lead < 0) return '~';
  if (lead > 0) out.push(`~@${lead}`);
  for (let i = lead; i < steps.length;) { let j = i + 1; while (j < steps.length && steps[j] !== 'x') j++; out.push(j - i > 1 ? `x@${j - i}` : 'x'); i = j; }
  return out.join(' ');
};
const stepsMask = steps => stepsShort(steps, '1');
// canali melodici con una riga di passi propria; steps vuoto = ritmo del preset
export const RHYTHM_CHANNELS = ['bass', 'guitar', 'arp', 'hook', 'pad'];
// passi che suonano davvero per un canale: quelli disegnati o quelli del preset
export function channelSteps(s, ch) {
  const N = meterSteps(s.meter), c = s[ch];
  if (c && c.steps) return fitSteps(c.steps, N);
  // (a drum idea has rows, not steps: a panel still drawn for another track falls back to the preset's steps)
  if (c && c.idea) return expandIdea(c.idea, { type: ch, N, ch: c }).steps || presetSteps(s, ch, N);
  return presetSteps(s, ch, N);
}
function presetSteps(s, ch, N) {
  const hit0 = 'x' + '.'.repeat(N - 1);
  if (ch === 'bass' && s.bass.notes) return structToSteps(fitTokens(s.bass.notes, N), N);
  if (ch === 'bass') { const bp = BASS[s.bass.preset] || BASS.rolling; return bp[5] ? stepGrid(bp[5], N).split(' ').map(x => x === '~' ? '.' : 'x').join('') : structToSteps(rhythm(bp[1], N), N); }
  if (ch === 'guitar') { const gp = GUITAR_PATTERNS[s.guitar.pattern] || GUITAR_PATTERNS.power8; if (gp[3]) return stepGrid(gp[3], N).split(' ').map(x => x === '~' ? '.' : 'x').join(''); const r = rhythm(gp[1], N); return r ? structToSteps(r, N) : hit0; }
  if (ch === 'pad') { const pp = PADS[s.pad.preset] || PADS.pad; const r = rhythm(pp[1], N); return r ? structToSteps(r, N) : hit0; }
  if (ch === 'arp') { const ap = ARPS[s.arp.preset] || ARPS.su; return structToSteps(fitTokens(s.arp.notes || ap[1], s.arp.speed === '16' ? N : N / 2), N); }
  if (ch === 'hook') { const hp = HOOKS[s.hook.preset] || HOOKS.richiamo; const it = (altItems(s.hook.notes || hp[1]) || [s.hook.notes || hp[1]])[0]; return structToSteps(fitTokens(it, Math.max(1, Math.round(N / 2))), N); }
  return hit0;
}
// un bus (orbit) per strumento: delay e riverbero indipendenti
const ORBITS = { drums: 1, bass: 2, arp: 3, hook: 4, guitar: 5, pad: 6, texture: 7, riser: 8 };
export const ORBIT_OF = ORBITS;
// "<0 0 0 1 1>" → "<0!3 1!2>"
export const rle = vals => {
  const out = [];
  for (let i = 0; i < vals.length;) {
    let j = i; while (j < vals.length && vals[j] === vals[i]) j++;
    out.push(j - i > 1 ? `${vals[i]}!${j - i}` : `${vals[i]}`); i = j;
  }
  return `<${out.join(' ')}>`;
};
// elenco di valori per battuta, ruotato perché il primo cada sulla battuta "start"
const rotate = (arr, start) => arr.map((_, j) => arr[((j - start) % arr.length + arr.length) % arr.length]);
// "<a [b c] d>" → ["a", "[b c]", "d"]
const altItems = s => {
  const m = s.match(/^<(.*)>$/); if (!m) return null;
  const out = []; let depth = 0, cur = '';
  for (const ch of m[1]) {
    if (ch === '[' || ch === '<') depth++;
    if (ch === ']' || ch === '>') depth--;
    if (ch === ' ' && depth === 0) { if (cur) out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
};

// righe di codice per i layer di una scena.
// start/bars: dove inizia e quanto dura la scena (accordi, melodie e automazioni partono da lì)
// gate: nome della lane che accende e sfuma la scena (null nel codice di una scena sola)
// labels: true scrive anche i layer spenti come "_$:" (anteprima di una scena)
// crash, breath: crash sul primo colpo, mezza battuta di silenzio alla fine
// only: genera un solo strumento (compilatore v2, un clip alla volta); orbit: bus del clip
// shared: the song's shared progressions ({ name: text }); variant: the prepared variant switched on (index or null)
export function sceneLayers(s, { start = 0, bars = 1, gate = null, labels = false, crash = false, breath = false, fill = false, only = null, orbit = null, rack = '', shared = {}, variant = null, duck = '' } = {}) {
  s = normalizeState(s);
  const want = ch => !only || only === ch;
  const orb = ch => `.orbit(${orbit ?? ORBITS[ch]})`;
  const N = meterSteps(s.meter);
  const sw = s.swing > 0 && N % 2 === 0 ? `.swingBy(${num(s.swing / 6)}, ${N / 2})` : '';
  const [, tr] = KEYS.find(k => k[0] === s.key) || KEYS[4];
  const trs = tr ? `.transpose(${tr})` : '';
  const chords = rotate(PROGS[s.prog][1], start);
  const g = gate ? `.mask(${gate}).velocity(${gate})` : '';
  const late = start ? `.late(${start})` : '';
  const show = on => labels || on;
  // valore fisso o rampa da inizio a fine scena, una battuta alla volta
  const auto = (a, b) => {
    if (b === null || b === undefined || b === a || bars < 2) return num(a);
    return `"${rle(rotate(Array.from({ length: bars }, (_, i) => num(a + (b - a) * i / (bars - 1))), start))}"`;
  };
  const filter = (c, cEnd, move) => {
    if (cEnd !== null && cEnd !== undefined && cEnd !== c) return `.lpf(${auto(c, cEnd)})`;
    if (c >= 18000) return '';
    c = Math.round(c);
    if (!move || move === 'fisso') return `.lpf(${c})`;
    return `.lpf(sine.range(${Math.round(c * .4)}, ${Math.round(c * 1.6)}).slow(${move === 'lento' ? 8 : 2}))`;
  };
  const drive = d => d > 0 ? `.distort(${num(d)}).distortvol(.5)` : '';
  const grit = v => v > 0 ? `.crush(${Math.round(16 - v * 13)})` : '';
  // variation (random-sound-params D4): the entries of a line ({ target: entry }) without the targets the rack or the
  // idea's own random values write later on the line; vArg: the varied argument around the track's value v
  const vOn = (vary, row, after = '') => { const V = varyFor(vary, row); if (!V) return null; for (const k of Object.keys(V)) if (after.includes(`.${k}(`)) delete V[k]; return Object.keys(V).length ? V : null; };
  const vArg = (V, k, v) => (V && V[k] ? varyArg(V[k], v) : '');
  // the targets a line does not write yet: appended, each around the track's value (vals) or the target's own base
  const vf = (V, c, cEnd, move) => (V && V.lpf && (cEnd === null || cEnd === undefined || cEnd === c) && (!move || move === 'fisso') ? `.lpf(${vArg(V, 'lpf', c)})` : filter(c, cEnd, move));
  // (a clean line, drive 0, never varies its distortion: distortvol would halve its level)
  const vd = (V, x, vol = '.5') => (V && V.distort && x > 0 ? `.distort(${vArg(V, 'distort', x)}).distortvol(${vol})` : '');
  const vg = (V, a, aEnd) => (V && V.gain && (aEnd === null || aEnd === undefined || aEnd === a) ? vArg(V, 'gain', a) : auto(a, aEnd));
  const vn = (V, k, x, fmt = f) => (V && V[k] ? vArg(V, k, x) : fmt(x));
  const vExtra = (V, keys, vals) => (V ? keys.filter(k => V[k]).map(k => (k === 'distort' ? `.distort(${vArg(V, k, vals[k])}).distortvol(.5)` : `.${k}(${vArg(V, k, vals[k])})`)).join('') : '');
  const scaleGain = (a, b, k) => auto(a * k, b === null || b === undefined ? null : b * k);
  const breathMask = breath && bars > 0 ? `.mask("${rle(rotate([...Array(bars - 1).fill('1'), '[1 0]'], start))}")` : '';
  const L = [];
  // an idea pattern (idea-model): its lines come from the idea writer; tail: random values, before the rack
  const ideaCtx = (type, c, extra = {}) => ({ type, N, chords, tr, key: s.key, start, sw, ch: c, shared, variant, steps: c.steps ? fitSteps(c.steps, N) : null, ...extra });
  const ideaLines = (on, w) => [`${lab(on)}: ${w.lines[0]}`, ...w.lines.slice(1)];
  const named = (c, label) => (c.idea && !c.preset && !c.pattern ? t('cIdea') : label);

  const d = s.drums;
  if (want('drums') && show(d.on)) L.push(`// ${t('cDrums')} · ${d.kit}`);
  // a drum idea: its rows on the bar's grid; a row keeps its step length under functions that move or cut steps
  const irows = d.idea ? ideaRows(d.idea, N) : null, coarse = !STEP_FUNCTIONS.test(rack);
  if (want('drums')) for (const [id, , mult, inst] of ROWS) {
    const row = d.rows[id], on = d.on && (irows ? !!irows[id] : !row.mute), steps = irows ? irows[id] || '' : fitSteps(row.steps, N);
    if (!steps.includes('x') || !show(on)) continue;
    // composed tones and variation (random-sound-params D2, D4): none without the settings, so the line stays as it was
    if (!d.tone && !d.vary) { L.push(`${lab(on)}: ${drumRow(kitRow(d.kit, id), steps, { coarse })}.bank("${d.kit}").gain(${scaleGain(d.gain, d.gainEnd, mult)})${filter(d.cutoff, d.cutoffEnd)}${drive(d.drive)}${grit(d.grit)}${sw}${rack}${id === 'bd' ? duck : ''}${breathMask}${g}${orb('drums')}.analyze("${inst}")`); continue; }
    const tn = toneOfRow(d.tone, id), V = vOn(d.vary, id, rack);
    const fixedCut = d.cutoffEnd === null || d.cutoffEnd === undefined || d.cutoffEnd === d.cutoff;
    const cut = fixedCut && tn && tn.cutoff !== null && tn.cutoff < Math.min(d.cutoff, 18000) ? tn.cutoff : d.cutoff;
    const dec = tn && tn.decay !== null ? tn.decay : null, drv = tn && tn.drive !== null ? tn.drive : d.drive;
    const head = `${dec !== null ? `.decay(${vArg(V, 'decay', dec) || f3(dec)}).sustain(0)` : ''}${tn && tn.speed !== null ? `.speed(${f3(tn.speed)})` : ''}`;
    const gainCode = V && V.gain && (d.gainEnd === null || d.gainEnd === undefined || d.gainEnd === d.gain) ? vArg(V, 'gain', d.gain * mult) : scaleGain(d.gain, d.gainEnd, mult);
    const lpfCode = V && V.lpf && fixedCut ? `.lpf(${vArg(V, 'lpf', cut)})` : filter(cut, fixedCut ? null : d.cutoffEnd);
    const drvCode = V && V.distort && drv > 0 ? `.distort(${vArg(V, 'distort', drv)}).distortvol(.5)` : drive(drv);
    const gritCode = V && V.crush ? `.crush(${vArg(V, 'crush', d.grit > 0 ? Math.round(16 - d.grit * 13) : 16)})` : grit(d.grit);
    L.push(`${lab(on)}: ${drumRow(kitRow(d.kit, id), steps, { coarse })}.bank("${d.kit}")${head}.gain(${gainCode})${lpfCode}${drvCode}${gritCode}${vExtra(V, ['hpf', 'pan', 'delay', 'room', 'vowel'], {})}${sw}${rack}${id === 'bd' ? duck : ''}${breathMask}${g}${orb('drums')}.analyze("${inst}")`);
  }
  if (want('drums') && fill && d.on) L.push(`$: s("sd*${N}").bank("${d.kit}").gain(saw.range(.15, .75)).mask("${rle(rotate([...Array(Math.max(0, bars - 1)).fill('0'), '1'], start))}")${g}${orb('drums')}.analyze("snare")`);
  if (want('drums') && crash && d.on) L.push(`$: s("cr").bank("${NO_CRASH.includes(d.kit) ? 'RolandTR909' : d.kit}").gain(.55).room(.4).mask("${rle(rotate(['1', ...Array(Math.max(0, bars - 1)).fill('0')], start))}")${g}${orb('drums')}.analyze("fx")`);

  const b = s.bass, bp = BASS[b.preset] || BASS.rolling;
  let bTail = '', aTail = '', hTail = '', gTail = '', pTail = '', xTail = '';
  if (want('bass') && show(b.on)) {
    L.push('', `// ${t('cBass')} · ${named(b, b.notes ? t('cNotes') : tx(bp[0]))}`);
    // an idea; notes as chord tones (0-3 like the arpeggio), two octaves down; the preset's idea, with the steps drawn
    if (b.idea) bTail = (w => (L.push(...ideaLines(b.on, w)), w.tail))(writeIdea(b.idea, ideaCtx('bass', b)));
    else if (b.notes) L.push(`${lab(b.on)}: ${noteHead('note', chords.map(c => ideaTokens(fitTokens(b.notes, N).replace(/\d/g, i => CHORDS[c].arp[i]))))}.transpose(${tr - 24})${b.steps ? `.mask("${stepsMask(fitSteps(b.steps, N))}")` : ''}${sw}`);
    else {
      const idea = b.steps ? { ...bp.idea, rhythm: [...fitSteps(b.steps, N)].map(c => (c === 'x' ? 'x' : '~')).join(' '), per: 'slot' } : bp.idea;
      L.push(...ideaLines(b.on, writeIdea(idea, ideaCtx('bass', b, { steps: null }))));
    }
    // (a bass never varies its distortion, random-sound-params D8)
    const V = vOn(b.vary, null, `${bTail}${rack}`);
    if (V) delete V.distort;
    L.push(`  .s("${b.wave}")${vf(V, b.cutoff, b.cutoffEnd, b.move)}.lpq(${num(b.reso)})${drive(b.drive)}`);
    L.push(`  .decay(${vn(V, 'decay', bp[2])}).sustain(${f(bp[3])})${bp[4] ? `.postgain("${rhythmShort(bp[4], N)}")` : ''}.gain(${vg(V, b.gain, b.gainEnd)})${vExtra(V, ['hpf', 'pan', 'delay', 'room', 'crush', 'vowel'], {})}${bTail}${rack}${breathMask}${g}${orb('bass')}.analyze("bass")`);
  }
  const a = s.arp, ap = ARPS[a.preset] || ARPS.su;
  if (want('arp') && show(a.on)) {
    const count = a.speed === '16' ? N : N / 2;
    L.push('', `// ${t('cArp')} · ${named(a, a.notes ? t('cNotes') : tx(ap[0]))}, ${a.speed === '16' ? t('c16') : t('c8')}`);
    if (a.idea) aTail = (w => (L.push(...ideaLines(a.on, w)), w.tail))(writeIdea(a.idea, ideaCtx('arp', a)));
    else {
      // the notes of each chord written out, or the chords once and the order with .arp() (arp-patterns), the shorter
      const groups = chords.map(c => ideaTokens(fitTokens(a.notes || ap[1], count).replace(/\d/g, i => CHORDS[c].arp[i])));
      const own = noteHead('note', groups), ar = groups.every(g => !g.some(x => /[<>]/.test(x))) ? arpForm(`<${groups.map(g => `[${g.join(' ')}]`).join(' ')}>`) : null;
      const viaArp = ar ? `note("${ar.chords}").arp("${ar.order}")` : null;
      L.push(`${lab(a.on)}: ${viaArp && viaArp.length < own.length ? viaArp : own}${trs}${a.steps ? `.mask("${stepsMask(fitSteps(a.steps, N))}")` : ''}${sw}`);
    }
    const V = vOn(a.vary, null, `${aTail}${rack}`);
    L.push(`  .s("${a.wave}")${vf(V, a.cutoff, a.cutoffEnd, a.move)}.lpq(${num(a.reso)})${vd(V, a.drive) || drive(a.drive)}`);
    L.push(`  .decay(${vn(V, 'decay', .15)}).sustain(.15)${V && V.delay ? `.delay(${vArg(V, 'delay', a.delay)})` : a.delay > 0 ? `.delay(${f(a.delay)})` : ''}.gain(${vg(V, a.gain, a.gainEnd)})${vExtra(V, ['hpf', 'pan', 'room', 'crush', 'vowel'], {})}${aTail}${rack}${breathMask}${g}${orb('arp')}.analyze("arp")`);
  }
  const h = s.hook, hp = HOOKS[h.preset] || HOOKS.richiamo;
  if (want('hook') && show(h.on)) {
    const items = (altItems(h.notes || hp[1]) || [h.notes || hp[1]]).map(it => stepItem(ideaTokens(fitTokens(it, Math.max(1, Math.round(N / 2))))));
    const mel = altForm(rotate(items, start));
    L.push('', `// Hook · ${named(h, h.notes ? t('cNotes') : tx(hp[0]))}`);
    if (h.idea) hTail = (w => (L.push(...ideaLines(h.on, w)), w.tail))(writeIdea(h.idea, ideaCtx('hook', h)));
    else L.push(`${lab(h.on)}: n("${mel}")${h.harmony ? `.superimpose(x => x.add(${h.harmony}))` : ''}.scale("${s.key}${h.octave || 4}:${h.mode}")${h.steps ? `.mask("${stepsMask(fitSteps(h.steps, N))}")` : ''}${sw}`);
    const V = vOn(h.vary, null, `${hTail}${rack}`);
    L.push(`  ${h.wave === 'cowbell' ? '.s("cb").bank("RolandTR808")' : `.s("${h.wave}")`}${vd(V, h.drive) || drive(h.drive)}${h.fm > 0 ? `.fm(${num(h.fm)})` : ''}${V && V.vowel ? `.vowel(${vArg(V, 'vowel')})` : h.vowel ? `.vowel("${h.vowel}")` : ''}${vf(V, h.cutoff, h.cutoffEnd, h.move)}${V && V.crush ? `.crush(${vArg(V, 'crush', h.grit > 0 ? Math.round(16 - h.grit * 13) : 16)})` : grit(h.grit)}`);
    L.push(`  .decay(${vn(V, 'decay', .2)}).sustain(.3).delay(${vn(V, 'delay', h.delay)}).room(${vn(V, 'room', .3)}).gain(${vg(V, h.gain, h.gainEnd)})${vExtra(V, ['hpf', 'pan'], {})}${hTail}${rack}${breathMask}${g}${orb('hook')}.analyze("hook")`);
  }
  const gt = s.guitar, gty = GUITAR_TYPES[gt.type] || GUITAR_TYPES.distorted, gpt = GUITAR_PATTERNS[gt.pattern] || GUITAR_PATTERNS.power8;
  if (want('guitar') && show(gt.on)) {
    // riff: struttura dalle note, spostamento del power chord battuta per battuta
    const riff = gpt[3] ? stepGrid(gpt[3], N).split(' ') : null;
    const pre = riff ? seqForm(riff.map(x => x === '~' ? '~' : 'x')) : rhythmShort(gpt[1], N), short = gt.type === 'muted' || gpt[2], held = !pre;
    const gr = gt.steps ? (held ? stepsStruct(fitSteps(gt.steps, N), held) : stepsShort(fitSteps(gt.steps, N))) : pre;
    const shift = riff ? `.transpose("${seqForm(riff.map(x => x === '~' ? '0' : x))}")` : '';
    const gtr = tr + (Number(gt.octave) || 0), dist = gty[2] + gt.drive;
    const voicing = c => gt.type === 'clean' ? CHORDS[c].pad : powerOf(c);
    L.push('', `// ${t('cGuitar')} · ${tx(gty[0])}, ${named(gt, tx(gpt[0]))}${gt.octave && gt.octave !== '0' ? ` · ${t('tuning').toLowerCase()} ${gt.octave}` : ''}`);
    if (gt.idea) gTail = (w => (L.push(...ideaLines(gt.on, w)), w.tail))(writeIdea(gt.idea, ideaCtx('guitar', gt, { tr: gtr, voice: voicing, sw: gt.idea.hold ? '' : sw })));
    else L.push(`${lab(gt.on)}: note("${altForm(chords.map(c => `[${voicing(c)}]`), { unwrap: false })}")${gtr ? `.transpose(${gtr})` : ''}${gr ? `.struct("${gr}")` : ''}${shift}${gr ? sw : ''}`);
    const V = vOn(gt.vary, null, `${gTail}${rack}`);
    L.push(`  .s("${gty[1]}").attack(.003).decay(${vn(V, 'decay', held ? 1.5 : short ? .09 : .3, String)}).sustain(${held ? .8 : short ? 0 : .55}).release(.08)`);
    L.push(`  ${vd(V, dist, '.2') || (dist > 0 ? `.distort(${num(dist)}).distortvol(.2)` : '')}.hpf(${vn(V, 'hpf', gty[3], String)})${vf(V, gt.cutoff, gt.cutoffEnd)}${gt.width === 'double' ? '.jux(x => x.late(.012))' : ''}`);
    // il volume va dopo l'amplificatore (postgain): prima della distorsione cambierebbe solo la saturazione
    const lvl = vg(V, gt.gain, gt.gainEnd);
    L.push(`  .room(${vn(V, 'room', gt.room)}).gain(.8)${vExtra(V, ['pan', 'delay', 'crush', 'vowel'], {})}${gTail}${rack}${breathMask}${gate ? `.mask(${gate}).postgain(${gate}.mul(${lvl}))` : `.postgain(${lvl})`}${orb('guitar')}.analyze("guitar")`);
  }
  const p = s.pad, pp = PADS[p.preset] || PADS.pad;
  if (want('pad') && show(p.on)) {
    L.push('', `// ${t('cPad')} · ${named(p, tx(pp[0]))}`);
    const voice = c => pp[7] === 'power' ? powerOf(c) : CHORDS[c].pad;
    const legato = !rhythm(pp[1], N), pr = p.steps ? (legato ? stepsStruct(fitSteps(p.steps, N), true) : stepsShort(fitSteps(p.steps, N))) : rhythmShort(pp[1], N);
    if (p.idea) pTail = (w => (L.push(...ideaLines(p.on, w)), w.tail))(writeIdea(p.idea, ideaCtx('pad', p, { voice, sw: p.idea.hold ? '' : sw })));
    else L.push(`${lab(p.on)}: note("${altForm(chords.map(c => `[${voice(c)}]`), { unwrap: false })}")${trs}${pr ? `.struct("${pr}")` : ''}${pr ? sw : ''}`);
    const V = vOn(p.vary, null, `${pTail}${rack}`);
    L.push(`  .s("${p.wave}").attack(${f(pp[2])})${pp[3] ? `.decay(${vn(V, 'decay', pp[3])}).sustain(${f(pp[4])})` : ''}.release(${f(pp[5])})${vf(V, p.cutoff, p.cutoffEnd, p.move)}${vd(V, p.drive) || drive(p.drive)}`);
    L.push(`  .room(${vn(V, 'room', p.room)})${pp[6] ? `.postgain("${rhythmShort(pp[6], N)}")` : ''}.gain(${vg(V, p.gain, p.gainEnd)})${vExtra(V, ['hpf', 'pan', 'delay', 'crush', 'vowel'], {})}${pTail}${rack}${g}${orb('pad')}.analyze("pad")`);
  }
  const x = s.texture, xr = TEX_RHYTHMS[x.rhythm] || TEX_RHYTHMS.bar;
  if (want('texture') && show(x.on)) {
    L.push('', `// Texture · ${x.sample}`);
    if (x.sample === 'vinyl') {
      // fruscio del vinile: impulsi di rumore brevissimi e radi
      L.push(`${lab(x.on)}: s("white*${N * 2}").degradeBy(.9).decay(.006).sustain(0).hpf(1800).pan(rand)`);
      L.push(`  .gain(${auto(x.gain * .5, x.gainEnd === null || x.gainEnd === undefined ? null : x.gainEnd * .5)})${rack}${g}${orb('texture')}.analyze("fx")`);
    } else if (x.idea) {
      const w = writeIdea(x.idea, ideaCtx('texture', x));
      L.push(`${lab(x.on)}: ${w.lines[0]}${grit(x.grit)}.hpf(400).room(${f(x.room)})${/\*/.test(x.idea.rhythm || '') ? '.pan(rand)' : ''}`, ...w.lines.slice(1));
      xTail = w.tail;
      L.push(`  .gain(${auto(x.gain, x.gainEnd)})${xTail}${rack}${g}${orb('texture')}.analyze("fx")`);
    } else {
      const nArg = xr[2].startsWith('irand') ? xr[2] : `"${xr[2]}"`;
      const pat = xr[1].replace('*16', `*${N}`).replace('*8', `*${N / 2}`).replace('X', x.sample);
      L.push(`${lab(x.on)}: s("${pat}").n(${nArg})${grit(x.grit)}.hpf(400).room(${f(x.room)})${xr[1].includes('*') ? '.pan(rand)' : ''}`);
      L.push(`  .gain(${auto(x.gain, x.gainEnd)})${rack}${g}${orb('texture')}.analyze("fx")`);
    }
  }
  const r = s.riser;
  if (want('riser') && show(r.on)) {
    const up = r.dir !== 'down';
    L.push('', `// ${t(up ? 'cRiser' : 'cDown', { n: r.bars })}`);
    L.push(`${lab(r.on)}: s("white*${N}").decay(.06).sustain(0)`);
    L.push(`  .hpf(saw.slow(${r.bars}).range(${up ? '300, 8000' : '8000, 300'})${late})`);
    L.push(`  .gain(saw.slow(${r.bars}).range(${up ? `0, ${f(r.gain)}` : `${f(r.gain)}, 0`})${late})${rack}${g}${orb('riser')}.analyze("riser")`);
  }
  return L;
}

// the code of an idea, read only (Compose, idea-model): the first line of each layer of one instrument, without its
// label and the functions after the material
export function ideaCode(state, type, shared = {}) {
  const out = [];
  let open = false;
  for (const l of sceneLayers(state, { only: type, shared })) {
    if (LINE.test(l)) { out.push(l.replace(LABEL_SPACE, '').replace(/\.bank\(.*$/, '')); open = true; }
    else if (open && /^\s+\./.test(l) && !/^\s+\.s\(/.test(l)) out[out.length - 1] += `\n${l}`;
    else open = false;
  }
  return out.join('\n');
}

// codice di una scena sola, con i layer spenti scritti come "_$:"
export function gen(s) {
  const [, tr, keyName] = KEYS.find(k => k[0] === s.key) || KEYS[4];
  const names = PROGS[s.prog][1].map(c => chordName(c, tr)).join(' ');
  return [`// coding-misk · ${tx(PROGS[s.prog][0])}: ${names} · ${tx(keyName)}`, `// ${t('cTag')}`, `setcpm(${s.bpm}/4)`, '',
    ...sceneLayers(s, { labels: true })].join('\n');
}

export const safeName = (n, i) => (String(n || '').replace(/['"`\\\n\r]/g, ' ').replace(/\s+/g, ' ').trim() || `${t('scene')} ${i + 1}`).slice(0, 40);

// Brano composto con l'arrangiatore → codice Strudel.
// Ogni scena è un blocco di layer acceso dalla sua lane (un valore per battuta):
// 1 suona, 0 tace, i valori intermedi sono la dissolvenza tra una scena e la successiva.
// secs: [{ bars, fade, bpm, bpmEnd, meter }]. Fade-in bars of section i (the first section has none)
const fadeIn = (secs, i) => i > 0 ? Math.min(secs[i].fade || 0, secs[i].bars) : 0;
// tempo per battuta: rampa d'entrata dalla sezione precedente, poi eventuale rampa fino a bpmEnd.
// TEMPO è in "BPM da 4/4": in 7/8 una battuta dura 14 sedicesimi invece di 16
export function sectionTempo(secs) {
  return secs.map((st, i) => {
    const prevEnd = i > 0 ? (secs[i - 1].bpmEnd ?? secs[i - 1].bpm) : st.bpm, fin = fadeIn(secs, i);
    const end = st.bpmEnd ?? st.bpm;
    const per = Array.from({ length: st.bars }, (_, b) => {
      if (b < fin) return prevEnd + (st.bpm - prevEnd) * (b + 1) / fin;
      const rest = st.bars - fin;
      return rest > 1 ? st.bpm + (end - st.bpm) * (b - fin) / (rest - 1) : end;
    }).map(v => Math.round(v * 16 / meterSteps(st.meter) * 100) / 100);
    return per.every(v => v === per[0]) ? per[0] : per.map(v => [1, v]);
  });
}
// lane di una sezione: 1 dentro, dissolvenza d'entrata sulle sue prime battute,
// coda d'uscita sulle battute di dissolvenza della sezione successiva
export function sectionLane(secs, i) {
  const starts = []; let total = 0;
  for (const s of secs) { starts.push(total); total += s.bars; }
  const v = Array(total).fill(0), st = starts[i], end = st + secs[i].bars, fin = fadeIn(secs, i);
  for (let b = st; b < end; b++) v[b] = 1;
  for (let k = 0; k < fin; k++) v[st + k] = +((k + 1) / (fin + 1)).toFixed(2);
  const fo = i < secs.length - 1 ? fadeIn(secs, i + 1) : 0;
  for (let k = 0; k < fo; k++) v[end + k] = +(1 - (k + 1) / (fo + 1)).toFixed(2);
  return v;
}
export const uniqueNames = list => {
  const names = [];
  list.forEach((s, i) => { let n = safeName(s, i), k = 2; while (names.includes(n)) n = `${safeName(s, i)} ${k++}`; names.push(n); });
  return names;
};
export const sectionInfo = (s, fin) => {
  const [, tr, keyName] = KEYS.find(k => k[0] === s.key) || KEYS[4];
  return t('cSceneInfo', { bars: `${s.bars}${s.meter !== '4/4' ? ` (${s.meter})` : ''}`, bpm: s.bpmEnd ? `${s.bpm}→${s.bpmEnd}` : s.bpm, key: tx(keyName), chords: PROGS[s.prog][1].map(c => chordName(c, tr)).join(' ') }) + (fin ? ' · ' + t('cFadeIn', { n: fin }) : '');
};
export const songHeader = (title, first, names, secs) => {
  const tempo = sectionTempo(secs);
  return [
    `// coding-misk · ${safeName(title, 0)}`,
    `// ${t('cTrack')}`,
    `// ${t('cTag')}`,
    `setcpm(${Math.round(first.bpm * 16 / meterSteps(first.meter) * 100) / 100}/4)`, '',
    `const SECTIONS = [${names.map((n, i) => `['${n}', ${secs[i].bars}]`).join(', ')}]`,
    `const TEMPO = {${names.map((n, i) => `'${n}': ${JSON.stringify(tempo[i]).replace(/"/g, "'")}`).join(', ')}}`,
  ];
};

// Codice libero (guida, suoni): se non ha già i suoi .analyze, ne aggiungiamo uno generico.
export const withVisuals = code => code.includes('.analyze(') ? code : `${code}\n\n// ${t('cVis')}\nall(x => x.analyze(1))`;
