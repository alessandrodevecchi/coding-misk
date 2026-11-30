// Small drawn icons (no emoji): they take the text colour.
import { ICONS as SPEAKER_PATHS } from './captions/captions.js';
const svg = (vb, body, cls) => `<svg class="ico ${cls}" viewBox="${vb}" aria-hidden="true">${body}</svg>`;
// a die showing five
export const DICE = svg('0 0 16 16', '<rect x="1.5" y="1.5" width="13" height="13" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="5.2" cy="5.2" r="1.2" fill="currentColor"/><circle cx="10.8" cy="5.2" r="1.2" fill="currentColor"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/><circle cx="5.2" cy="10.8" r="1.2" fill="currentColor"/><circle cx="10.8" cy="10.8" r="1.2" fill="currentColor"/>', 'ico-dice');
// a die with a spark at its corner (invented-styles: invent a style)
export const INVENT = svg('0 0 16 16', '<rect x="1.5" y="4" width="10.5" height="10.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="4.6" cy="7.1" r="1.05" fill="currentColor"/><circle cx="8.9" cy="11.4" r="1.05" fill="currentColor"/><circle cx="6.75" cy="9.25" r="1.05" fill="currentColor"/><path d="M13 0.6 L13.75 2.25 L15.4 3 L13.75 3.75 L13 5.4 L12.25 3.75 L10.6 3 L12.25 2.25 Z" fill="currentColor"/>', 'ico-invent');
export const LOCK = svg('0 0 12 14', '<path d="M3.2 6V4.2a2.8 2.8 0 0 1 5.6 0V6" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="1.5" y="6" width="9" height="7" rx="1.4" fill="currentColor"/>', 'lock-ico');
// an open lock: the shackle lifted (radio-arrangement D12: the director may change the instrument)
export const LOCK_OPEN = svg('0 0 12 14', '<path d="M3.2 6V4.2a2.8 2.8 0 0 1 5.5-.7" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><rect x="1.5" y="6" width="9" height="7" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.3"/>', 'lock-ico lock-open');
// a closed lock drawn in outline: some tracks of an instrument locked, not all (D12 half state)
export const LOCK_HALF = svg('0 0 12 14', '<path d="M3.2 6V4.2a2.8 2.8 0 0 1 5.6 0V6" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="1.5" y="6" width="9" height="7" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="1.5" y="9.5" width="9" height="3.5" rx="1.2" fill="currentColor"/>', 'lock-ico lock-half');
// a gear (settings of a feature)
export const GEAR = svg('0 0 16 16', '<path d="M8 1.6l1.1 1.6 1.9-.4.5 1.9 1.8.8-.6 1.8 1.2 1.5-1.4 1.3.3 1.9-1.9.4-.8 1.8-1.8-.7L8 14.4l-1.3-1.4-1.8.7-.8-1.8-1.9-.4.3-1.9L1.1 8.3l1.2-1.5-.6-1.8 1.8-.8.5-1.9 1.9.4z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/>', 'ico-gear');
// a circular arrow back with a filled head (fix-30b: one ↺ for every revert, the head centred on the end of the arc)
export const REVERT = svg('0 0 16 16', '<path d="M3.97 11.1A5 5 0 1 0 5.8 4.27" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M2.96 5.35L5.09 2.42L6.51 6.12Z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>', 'ico-revert');
// the same ↺ (back to the song's own configuration, song-own-settings)
export const RESET_CONFIG = svg('0 0 16 16', '<path d="M3.97 11.1A5 5 0 1 0 5.8 4.27" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M2.96 5.35L5.09 2.42L6.51 6.12Z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>', 'ico-reset');
// the Arrangement's view key (fix-30, A1): staggered lines for the free timeline, three columns for the sections
export const VIEW_FREE = svg('0 0 16 16', '<path d="M1.5 4.5h7M5 8h9.5M2.5 11.5h6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>', 'ico-view-free');
export const VIEW_SECTIONS = svg('0 0 16 16', '<rect x="1.5" y="3.5" width="4" height="9" rx=".5" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="6" y="3.5" width="4" height="9" rx=".5" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="10.5" y="3.5" width="4" height="9" rx=".5" fill="none" stroke="currentColor" stroke-width="1.3"/>', 'ico-view-sections');
// a trash can (delete a song, the trash, #68)
export const BIN = svg('0 0 16 16', '<path d="M2.5 4h11M6 4V2.5h4V4M4 4l.8 9.5h6.4L12 4M6.8 6.5v4.5M9.2 6.5v4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>', 'ico-bin');
// a note with a spark (compose a part, material-generator)
export const COMPOSE = svg('0 0 16 16', '<ellipse cx="5" cy="12.2" rx="2.4" ry="1.8" fill="currentColor"/><path d="M7.3 12V3.2l4.2 1.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.5 8.6v3.4M10.8 10.3h3.4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>', 'ico-compose');
// steps in a row, some lit (keep the rhythm)
export const RHYTHM = svg('0 0 16 16', '<rect x="1" y="6" width="2.6" height="4" rx=".6" fill="currentColor"/><rect x="4.8" y="6" width="2.6" height="4" rx=".6" fill="none" stroke="currentColor" stroke-width="1"/><rect x="8.6" y="6" width="2.6" height="4" rx=".6" fill="currentColor"/><rect x="12.4" y="6" width="2.6" height="4" rx=".6" fill="currentColor"/>', 'ico-rhythm');
// two notes on a beam (keep the notes)
export const NOTES = svg('0 0 16 16', '<ellipse cx="4" cy="12" rx="2.2" ry="1.6" fill="currentColor"/><ellipse cx="11.4" cy="10.4" rx="2.2" ry="1.6" fill="currentColor"/><path d="M6 11.8V3.6l7.4-1.6v8.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>', 'ico-notes');
// a triangle: this becomes what the main player plays (play a pattern in a loop, pattern-library; pattern-preview D10)
export const PLAY = svg('0 0 16 16', '<path d="M4.5 2.8v10.4L13 8z" fill="currentColor"/>', 'ico-play');
// a square (stop)
export const STOP = svg('0 0 16 16', '<rect x="3.5" y="3.5" width="9" height="9" rx="1.2" fill="currentColor"/>', 'ico-stop');
// headphones: a preview, a second player that leaves the main one alone (pattern-preview D10)
export const LISTEN = svg('0 0 16 16', '<path d="M2.5 10V8a5.5 5.5 0 0 1 11 0v2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><rect x="1.8" y="9" width="3.4" height="5" rx="1.2" fill="currentColor"/><rect x="10.8" y="9" width="3.4" height="5" rx="1.2" fill="currentColor"/>', 'ico-listen');
// a step grid with a plus (save a pattern)
// the button that opens a pattern in the Patterns tab, in the Groove Lab (pattern-preview D10: the headphones mean a
// preview, a second player that leaves the main one alone)
export const FLASK = svg('0 0 16 16', '<path d="M6 1.8h4M6.6 1.8v4.4L2.6 12.6a1.1 1.1 0 0 0 .9 1.6h9a1.1 1.1 0 0 0 .9-1.6L9.4 6.2V1.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.4 10h7.2l1.4 2.6a.6.6 0 0 1-.5.9H3.5a.6.6 0 0 1-.5-.9z" fill="currentColor"/>', 'ico-flask');

export const KEEP = svg('0 0 16 16', '<rect x="1.5" y="2" width="3" height="3" rx=".6" fill="currentColor"/><rect x="6" y="2" width="3" height="3" rx=".6" fill="none" stroke="currentColor" stroke-width="1"/><rect x="1.5" y="6.5" width="3" height="3" rx=".6" fill="none" stroke="currentColor" stroke-width="1"/><rect x="6" y="6.5" width="3" height="3" rx=".6" fill="currentColor"/><path d="M12 8.5v6M9 11.5h6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>', 'ico-keep');
// a pencil (rename)
export const PENCIL = svg('0 0 16 16', '<path d="M3 13l.6-3 7.2-7.2 2.4 2.4L6 12.4z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9.6 4l2.4 2.4" fill="none" stroke="currentColor" stroke-width="1.4"/>', 'ico-pencil');
// an arrow into a box (add to the song open in Compose)
export const ADD_TO = svg('0 0 16 16', '<path d="M2.5 9.5v4h11v-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 2v8M5 7l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>', 'ico-add');
// a wavy line with a spark (vary a part: new notes, radio-variation)
export const VARY = svg('0 0 16 16', '<path d="M1.5 10.5c1.6-3.2 3.2-3.2 4.6 0s3 3.2 4.6 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M12.8 1.8v4.4M10.6 4h4.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>', 'ico-vary');
// two arrows that trade places (swap a part for another ready one, radio-variation)
export const SWAP = svg('0 0 16 16', '<path d="M2.5 5.5h10M10 3l2.5 2.5L10 8M13.5 10.5h-10M6 8l-2.5 2.5L6 13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>', 'ico-swap');
// a chevron pointing right (a section that folds: turned down when open)
// three lines with dots (saved patterns as rows) and four squares (as cards): the view button shows the one it switches to
export const ROWS = svg('0 0 16 16', '<path d="M5.5 4h8M5.5 8h8M5.5 12h8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="2.6" cy="4" r="1" fill="currentColor"/><circle cx="2.6" cy="8" r="1" fill="currentColor"/><circle cx="2.6" cy="12" r="1" fill="currentColor"/>', 'ico-rows');
export const CARDS = svg('0 0 16 16', '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></g>', 'ico-cards');
export const CHEVRON = svg('0 0 16 16', '<path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>', 'ico-chevron');
// three sliders (a set of controls of one's own: the radio's Custom profile)
export const SLIDERS = svg('0 0 16 16', '<path d="M2.5 4h11M2.5 8h11M2.5 12h11" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><circle cx="5.5" cy="4" r="1.7" fill="var(--panel, #160f26)" stroke="currentColor" stroke-width="1.3"/><circle cx="10.5" cy="8" r="1.7" fill="var(--panel, #160f26)" stroke="currentColor" stroke-width="1.3"/><circle cx="7" cy="12" r="1.7" fill="var(--panel, #160f26)" stroke="currentColor" stroke-width="1.3"/>', 'ico-sliders');
// a sprout in a turning ring (a song growing away from the page, growth-in-background): the ring turns with CSS
export const GROWING = svg('0 0 16 16', '<path class="grow-ring" d="M8 1.4a6.6 6.6 0 1 1-6.2 4.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M8 11.8V7.6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M8 8.4c0-1.7 1.2-2.7 2.9-2.7 0 1.7-1.2 2.7-2.9 2.7z" fill="currentColor"/><path d="M8 9.7c0-1.3-.9-2.1-2.3-2.1 0 1.3.9 2.1 2.3 2.1z" fill="currentColor"/>', 'ico-growing');
// a small cross (remove a style from a pattern, pattern-followups)
export const CROSS = svg('0 0 16 16', '<path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>', 'ico-cross');
// a power symbol (the on/off switch of a voice, voice-full-controls D15)
export const POWER = svg('0 0 16 16', '<path d="M8 2v5.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M4.6 4.2a5 5 0 1 0 6.8 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>', 'ico-power');
// a plus (make something new: the New song button, new-song-panel D11)
export const PLUS = svg('0 0 16 16', '<path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>', 'ico-plus');
// a floppy disk outline (save the values as a preset, new-song-panel D11)
export const SAVE = svg('0 0 16 16', '<path d="M2.5 2.5h8.6l2.4 2.4v8.6h-11z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M5 2.5v3.5h5V2.5M5 13.5V9.5h6v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>', 'ico-save');
// eyes for the growth column of Compose (timeline-growth D3): closed (hidden), half-open (compact), open (open)
export const EYE_CLOSED = svg('0 0 16 16', '<path d="M1.8 7.2c1.6 2.2 3.7 3.3 6.2 3.3s4.6-1.1 6.2-3.3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M4 9.6l-1.2 1.6M8 10.5v2M12 9.6l1.2 1.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>', 'ico-eye');
export const EYE_HALF = svg('0 0 16 16', '<path d="M1.6 8.6C3.2 6.6 5.4 5.6 8 5.6s4.8 1 6.4 3c-1.6 2-3.8 3-6.4 3s-4.8-1-6.4-3z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M5.6 7.2a2.6 2.6 0 0 0 4.8 0" fill="currentColor"/><path d="M1.6 8.6h12.8" fill="none" stroke="currentColor" stroke-width="1.2"/>', 'ico-eye');
export const EYE_OPEN = svg('0 0 16 16', '<path d="M1.4 8C3 5.3 5.3 4 8 4s5 1.3 6.6 4C13 10.7 10.7 12 8 12S3 10.7 1.4 8z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><circle cx="8" cy="8" r="2.3" fill="currentColor"/>', 'ico-eye');
// my-phrases (D10): the speakers' icons come from the speaker registry's caption icons (spoken-text-on-stage D11)
const line24 = (d, cls) => svg('0 0 24 24', `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`, cls);
export const WAVE = line24(SPEAKER_PATHS.wave, 'ico-wave');
export const MIC = line24(SPEAKER_PATHS.mic, 'ico-mic');
// a quill: the poetic narrator
export const QUILL = line24('M20 4c-6 1-10.5 5-12.5 11.5L6 20M8.6 13.6c3 .2 6-1.2 8-4M11 10.5c2 .1 4-.6 5.6-2', 'ico-quill');
export const COPY = svg('0 0 16 16', '<rect x="5" y="5" width="8.5" height="8.5" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3 10.5V3.8A1.3 1.3 0 0 1 4.3 2.5H10" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>', 'ico-copy');
export const DISK = svg('0 0 16 16', '<ellipse cx="8" cy="4" rx="5.5" ry="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M2.5 4v8c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2V4M2.5 8c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2" fill="none" stroke="currentColor" stroke-width="1.4"/>', 'ico-disk');
export const BROOM = svg('0 0 16 16', '<path d="M13.5 2.5L8.6 7.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M8.6 7.4l-2-1.3-3.8 3.8c-.6.6-.7 2.5-.3 3.6 1.1.4 3 .3 3.6-.3l3.8-3.8z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M4.4 11.6l2-2" stroke="currentColor" stroke-width="1.2"/>', 'ico-broom');
export const SPARK = svg('0 0 16 16', '<path d="M8 1.5l1.5 4.5 4.5 1.5-4.5 1.5L8 13.5 6.5 9 2 7.5 6.5 6z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>', 'ico-spark');
export const CLOCK = svg('0 0 16 16', '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 4.5V8l2.4 1.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>', 'ico-clock');
// text lines with a marker on the middle one, a pause mark at the corner that shows only while following waits (code-follow)
export const FOLLOW = svg('0 0 16 16', '<path d="M5 3.5h8M5 12.5h8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity=".55"/><rect x="5" y="6.6" width="8" height="2.8" rx=".8" fill="currentColor"/><path d="M1.2 5.8L3.8 8 1.2 10.2z" fill="currentColor"/><g class="follow-pause"><rect x="10.2" y="10.6" width="1.7" height="4.6" rx=".5" fill="currentColor"/><rect x="13" y="10.6" width="1.7" height="4.6" rx=".5" fill="currentColor"/></g>', 'ico-follow');
// a file of the Decode library (decode-library): a music note for an audio file, a film frame for a video file, and a
// speaker crossed out for a video without sound; they take the text colour
export const AUDIO_FILE = svg('0 0 16 16', '<ellipse cx="5" cy="12" rx="2.3" ry="1.7" fill="currentColor"/><path d="M7.2 11.8V2.8l5.3 1.6v2.2l-5.3-1.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>', 'ico-audio-file');
export const VIDEO_FILE = svg('0 0 16 16', '<rect x="1.8" y="4" width="8.6" height="8" rx="1.3" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10.4 7l3.8-2.2v6.4L10.4 9z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>', 'ico-video-file');
export const NO_SOUND = svg('0 0 16 16', '<path d="M2 6h2.6L8 3v10L4.6 10H2z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M10.5 6l4 4M14.5 6l-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>', 'ico-no-sound');
// an arc with a lightning tip: a knob that acts while the song plays (sound-modulation D8, D16; no "Live" text)
export const KNOB_LIVE = svg('0 0 16 16', '<path d="M3.2 12.2A6 6 0 1 1 12.8 12.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M8.9 4.2L6.3 8.6h2.4L7.1 12.4l3.1-5H7.8z" fill="currentColor"/>', 'ico-knob-live');

// controls-polish (P1): drawn icons for the buttons that showed text symbols (▶ ❚❚ ⏮ ⏭ ⬇ ✂ ⚗ ☰ ▦ ▣ ★ ◉ ▲ ▼ ⇥ ↗ ● ↺).
// Same 16 x 16 grid, about 1.5 stroke, the text colour.
const line16 = (d, cls, w = 1.5) => svg('0 0 16 16', `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, cls);
// two bars (pause)
export const PAUSE = svg('0 0 16 16', '<rect x="3.5" y="3" width="3" height="10" rx=".9" fill="currentColor"/><rect x="9.5" y="3" width="3" height="10" rx=".9" fill="currentColor"/>', 'ico-pause');
// a bar and a triangle (previous / next song)
export const PREV = svg('0 0 16 16', '<rect x="2.8" y="3" width="2" height="10" rx=".8" fill="currentColor"/><path d="M13 3.2v9.6L5.6 8z" fill="currentColor"/>', 'ico-prev');
export const NEXT = svg('0 0 16 16', '<rect x="11.2" y="3" width="2" height="10" rx=".8" fill="currentColor"/><path d="M3 3.2v9.6L10.4 8z" fill="currentColor"/>', 'ico-next');
// an arrow down onto a line (export a file)
export const EXPORT = line16('M8 2v8.2M4.6 7l3.4 3.4L11.4 7M2.8 13.6h10.4', 'ico-export');
// scissors (vertical fragments)
export const SCISSORS = svg('0 0 16 16', '<circle cx="4.2" cy="11.6" r="2.1" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="11.8" cy="11.6" r="2.1" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5.6 10.1L12 2M10.4 10.1L4 2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>', 'ico-scissors');
// three lines (a list view)
export const LIST = line16('M3 4h10M3 8h10M3 12h10', 'ico-list', 1.6);
// a 3 x 3 grid of pads
export const PADS = svg('0 0 16 16', '<g fill="currentColor">' + [2, 6.5, 11].flatMap(y => [2, 6.5, 11].map(x => `<rect x="${x}" y="${y}" width="3.2" height="3.2" rx=".7"/>`)).join('') + '</g>', 'ico-pads');
// a star outline (favourites)
// a filled star (a favourite)
export const STAR_FULL = svg('0 0 16 16', '<path d="M8 1.8l1.9 4 4.3.5-3.2 2.9.9 4.3L8 11.3l-3.9 2.2.9-4.3-3.2-2.9 4.3-.5z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>', 'ico-star');
export const STAR = svg('0 0 16 16', '<path d="M8 1.8l1.9 4 4.3.5-3.2 2.9.9 4.3L8 11.3l-3.9 2.2.9-4.3-3.2-2.9 4.3-.5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>', 'ico-star');
// a target (Guide: show me where it is)
export const TARGET = svg('0 0 16 16', '<circle cx="8" cy="8" r="5.8" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="8" cy="8" r="2.2" fill="currentColor"/>', 'ico-target');
// chevrons (move up, down, left, right)
export const ARROW_UP = line16('M3.5 10.2L8 5.7l4.5 4.5', 'ico-up', 1.7);
export const ARROW_DOWN = line16('M3.5 5.8L8 10.3l4.5-4.5', 'ico-down', 1.7);
export const ARROW_LEFT = line16('M10.2 3.5L5.7 8l4.5 4.5', 'ico-left', 1.7);
export const ARROW_RIGHT = line16('M5.8 3.5L10.3 8l-4.5 4.5', 'ico-right', 1.7);
// an arrow into a bar on the right (fold the code column away)
export const CODE_HIDE = line16('M2.5 8h8M7.5 4.8L10.7 8l-3.2 3.2M13.5 3v10', 'ico-code-hide');
// three dots in a row (the code column's menu when the column is narrow, layouts-and-navigation 3.1)
export const MORE = svg('0 0 16 16', '<circle cx="3.2" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><circle cx="12.8" cy="8" r="1.4" fill="currentColor"/>', 'ico-more');
// a plug pulled out of its socket with a slash (the Soul display's cable not available in L2 and L3, D5)
export const CABLE_OFF = line16('M2 13.5l2.6-2.6M4 9.2l2.8 2.8 1.6-1.6-2.8-2.8zM8.6 6.2l1.6-1.6M10.4 8l1.6-1.6M9.6 3.6l2.8 2.8M2.5 2.5l11 11', 'ico-cable-off');
// a push pin (keep the stage or the band on top while the tab scrolls, layouts-and-navigation D2)
export const PIN = line16('M6 2.5h4M6.8 2.5v4.2L4.5 9.5h7L9.2 6.7V2.5M8 9.5v4', 'ico-pin');
// the stage folded up to a strip, and back (hide and show the stage, D2)
export const STAGE_HIDE = line16('M2.5 2.5h11M2.5 5.5h11v8h-11zM8 11.5V7.8M6 9.4 8 7.6l2 1.8', 'ico-stage-hide');
export const STAGE_SHOW = line16('M2.5 2.5h11M2.5 5.5h11v8h-11zM8 7.6v3.7M6 9.6 8 11.4l2-1.8', 'ico-stage-show');
// an arrow out of a box (open on another site)
export const EXTERNAL = line16('M9.5 2.5h4v4M13.5 2.5L7.5 8.5M11.5 9.5v3.2a.8.8 0 0 1-.8.8H3.3a.8.8 0 0 1-.8-.8V5.3a.8.8 0 0 1 .8-.8h3.2', 'ico-external');
// a filled dot (record)
export const RECORD = svg('0 0 16 16', '<circle cx="8" cy="8" r="4.6" fill="currentColor"/>', 'ico-record');
// a circular arrow with a triangle inside (listen again)
export const REPLAY = svg('0 0 16 16', '<path d="M3.2 9.2A4.9 4.9 0 1 0 4.5 4.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M4.3 1.6l.3 2.9-2.9.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 5.8v4.4L10.4 8z" fill="currentColor"/>', 'ico-replay');
// a mast with waves (continue in the radio, listen in the radio)
export const RADIO = svg('0 0 16 16', '<circle cx="8" cy="7" r="1.5" fill="currentColor"/><path d="M8 8.5V14M5.5 14h5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M5.2 4.4a3.8 3.8 0 0 0 0 5.2M10.8 4.4a3.8 3.8 0 0 1 0 5.2M3 2.4a6.6 6.6 0 0 0 0 9.2M13 2.4a6.6 6.6 0 0 1 0 9.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>', 'ico-radio');
// a flask (Groove Lab) is FLASK; a play triangle in a ring (the Listen mode)
export const LISTEN_MODE = svg('0 0 16 16', '<circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6.4 5.2v5.6L11 8z" fill="currentColor"/>', 'ico-listen-mode');
// four corners pulled out (full screen)
export const FULL = line16('M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10', 'ico-full');
// a sloped line (an automation to the end of the section)
export const RAMP = line16('M2.5 12.5L13.5 3.5M9.5 3.5h4v4', 'ico-ramp');
// the stage bar's icon form (layouts-and-navigation D4): a speech pane with lines (Transcript), code brackets over a
// frame (Code over)
export const TRANSCRIPT = line16('M2 2.8h12v8.4H8.4L5 13.8v-2.6H2zM4.6 5.6h6.8M4.6 8.4h4.4', 'ico-transcript');
export const CODE_OVER = line16('M1.8 2.8h12.4v10.4H1.8zM6 6.2 4 8l2 1.8M10 6.2 12 8l-2 1.8', 'ico-code-over');
// the three layouts (D1): the stage filled, the code and the tab drawn as frames
const layoutIco = (body, cls) => svg('0 0 16 16', `<rect x="1" y="1.8" width="14" height="12.4" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.3"/>${body}`, cls);
export const LAYOUT_ICONS = {
  l1: layoutIco('<rect x="2.6" y="3.4" width="10.8" height="3.6" rx=".6" fill="currentColor"/><path d="M10.4 8.4v4.4" stroke="currentColor" stroke-width="1.2"/>', 'ico-layout-l1'),
  l2: layoutIco('<rect x="9.4" y="3.4" width="4" height="3" rx=".5" fill="currentColor"/><path d="M8.2 3.2v9.6M9.4 8.2h4" stroke="currentColor" stroke-width="1.2"/>', 'ico-layout-l2'),
  l3: layoutIco('<rect x="2.6" y="3.4" width="5.6" height="3.6" rx=".6" fill="currentColor"/><path d="M9.6 3.4v3.6M2.6 8.6h10.8" stroke="currentColor" stroke-width="1.2"/>', 'ico-layout-l3'),
};
// an icon before a label: the label stays a text node of its own (short labels wrap cleanly, checks read the text)
export const iconLabel = (icon, text) => `${icon}<span class="ico-l">${String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}</span>`;
// icons by name, for static buttons in index.html: data-ico="play" (main.js renderStatic draws it before the data-i18n label)
export const ICON_BY_NAME = { play: PLAY, pause: PAUSE, stop: STOP, prev: PREV, next: NEXT, export: EXPORT, scissors: SCISSORS, radio: RADIO,
  gear: GEAR, lab: FLASK, listen: LISTEN_MODE, left: ARROW_LEFT, right: ARROW_RIGHT, up: ARROW_UP, down: ARROW_DOWN, 'code-hide': CODE_HIDE, pin: PIN, 'stage-hide': STAGE_HIDE, 'stage-show': STAGE_SHOW, more: MORE, 'cable-off': CABLE_OFF,
  external: EXTERNAL, record: RECORD, replay: REPLAY, list: LIST, pads: PADS, cards: CARDS, star: STAR, target: TARGET, ramp: RAMP, cross: CROSS, full: FULL,
  transcript: TRANSCRIPT, 'code-over': CODE_OVER, 'layout-l1': LAYOUT_ICONS.l1, 'layout-l2': LAYOUT_ICONS.l2, 'layout-l3': LAYOUT_ICONS.l3 };

// the Settings index (settings-index D3, D8): one drawn icon per section, the search glass and the changed-only filter
export const SET_ICONS = {
  look: line16('M8 1.8a6.2 6.2 0 1 0 0 12.4c.9 0 1.4-.6 1.4-1.3 0-.9-.8-1.2-.8-2s.6-1.3 1.5-1.3h1.6A2.6 2.6 0 0 0 14.2 7 6.2 6.2 0 0 0 8 1.8zM4.6 7.4h.1M6.6 4.6h.1M9.8 4.6h.1', 'ico-set-look'),
  code: line16('M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5M9 3l-2 10', 'ico-set-code'),
  stage: line16('M1.8 3h12.4v8H1.8zM5.5 14h5M8 11v3M4 9l2.4-3 2 2 1.6-1.6L12 9', 'ico-set-stage'),
  listen: line16('M2.5 10V8a5.5 5.5 0 0 1 11 0v2M2.5 10h2v4h-2zM11.5 10h2v4h-2z', 'ico-set-listen'),
  voices: line16('M8 1.8a2 2 0 0 0-2 2V8a2 2 0 0 0 4 0V3.8a2 2 0 0 0-2-2zM3.8 7.4a4.2 4.2 0 0 0 8.4 0M8 11.6v2.6M5.6 14.2h4.8', 'ico-set-voices'),
  video: line16('M1.8 4h8.6v8H1.8zM10.4 7l3.8-2.2v6.4L10.4 9', 'ico-set-video'),
  decode: line16('M1.5 8h1.6M4.6 5v6M7.4 3v10M10.2 6v4M13 7.2v1.6', 'ico-set-decode'),
  data: line16('M2.5 4c0-1.1 2.5-2 5.5-2s5.5.9 5.5 2-2.5 2-5.5 2-5.5-.9-5.5-2zM2.5 4v8c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2V4M2.5 8c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2', 'ico-set-data'),
  advanced: line16('M2.5 4h6M11.5 4h2M2.5 8h2M7.5 8h6M2.5 12h7M12.5 12h1M10 2.5v3M6 6.5v3M11 10.5v3', 'ico-set-advanced'),
};
export const SEARCH = line16('M7 2.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM10.3 10.3L13.5 13.5', 'ico-search');
export const CHANGED = line16('M2.5 3.5h11L9.4 8.6v4.4l-2.8-1.4v-3z', 'ico-changed');
export const BACK = line16('M10 3.5L5.5 8l4.5 4.5', 'ico-back');
// the section navigation (layouts-and-navigation D6): drawn on a 20 × 20 grid with a 1.6 stroke
const line20 = (d, cls) => svg('0 0 20 20', `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`, cls);
// the Groove Lab's nine views
export const LAB_ICONS = {
  artisti: line20('M10 3a3.2 3.2 0 1 1 0 6.4A3.2 3.2 0 0 1 10 3zM3.8 17c.6-3.4 3.1-5.4 6.2-5.4s5.6 2 6.2 5.4', 'ico-lab-artisti'),
  stili: line20('M3 5.5h8M14 5.5h3M3 10h3M9 10h8M3 14.5h10M16 14.5h1M12.5 3.8v3.4M7.5 8.3v3.4M14.5 12.8v3.4', 'ico-lab-stili'),
  generi: line20('M3.5 3.5h5v5h-5zM11.5 3.5h5v5h-5zM3.5 11.5h5v5h-5zM14 11.3a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.4z', 'ico-lab-generi'),
  suoni: line20('M2.5 10h1.8M6 6.5v7M9 3.5v13M12 7v6M15 5v10M17.5 9v2', 'ico-lab-suoni'),
  voci: line20('M10 2.8a2.4 2.4 0 0 0-2.4 2.4v4.6a2.4 2.4 0 0 0 4.8 0V5.2A2.4 2.4 0 0 0 10 2.8zM5 9.4a5 5 0 0 0 10 0M10 14.4v3M7.2 17.4h5.6', 'ico-lab-voci'),
  pattern: line20('M3 4h3v3H3zM8.5 4h3v3h-3zM14 4h3v3h-3zM3 9h3v3H3zM14 9h3v3h-3zM8.5 14h3v3h-3zM3 14h3v3H3z', 'ico-lab-pattern'),
  guida: line20('M10 2.8a7.2 7.2 0 1 1 0 14.4 7.2 7.2 0 0 1 0-14.4zM7.9 7.8a2.2 2.2 0 1 1 3 2c-.6.3-.9.8-.9 1.4v.6M10 14.4h.01', 'ico-lab-guida'),
  lezioni: line20('M2.5 5.2c2.6-1.2 5.1-1.2 7.5.4 2.4-1.6 4.9-1.6 7.5-.4v10.4c-2.6-1.2-5.1-1.2-7.5.4-2.4-1.6-4.9-1.6-7.5-.4zM10 5.6V16', 'ico-lab-lezioni'),
  riferimenti: line20('M8.4 11.6a3.4 3.4 0 0 0 4.8 0l2.6-2.6a3.4 3.4 0 0 0-4.8-4.8L9.6 5.6M11.6 8.4a3.4 3.4 0 0 0-4.8 0L4.2 11a3.4 3.4 0 0 0 4.8 4.8l1.4-1.4', 'ico-lab-riferimenti'),
};
// the quick switch (D7): an index beside a row of tabs, with the arrows of a cycle
export const NAV_SWITCH = line20('M3 4h5v12H3zM11 4h6M11 7.5h6M11.5 12.5l2.5 2.5 2.5-2.5M14 15V10', 'ico-nav-switch');
// the Radio's three views (layouts-and-navigation D10): the console's faders, the program's list with what comes next,
// the history's clock turning back
export const RADIO_ICONS = {
  console: line20('M5 3v14M10 3v14M15 3v14M3 12h4M8 6.5h4M13 10h4', 'ico-radio-console'),
  program: line20('M3 4.5h10M3 9h10M3 13.5h5M11.5 11.5l5 2.8-5 2.8z', 'ico-radio-program'),
  history: line20('M3.6 10a6.4 6.4 0 1 0 1.9-4.6M3.3 3.4v3.2h3.2M10 6.6V10l2.6 1.8', 'ico-radio-history'),
};
// Compose's four views (layouts-and-navigation D13): the timeline's lanes, a growing curve, a voice, the song's page
export const COMPOSE_ICONS = {
  arrangement: line20('M3 5h7M12 5h5M3 10h3M8 10h9M3 15h10M15 15h2', 'ico-cp-arrangement'),
  growth: line20('M3 16.5h14M4 15c3 0 4-3 6-6s4-5 6-5M13 4h3v3', 'ico-cp-growth'),
  voices: line20('M8 3.5a2 2 0 0 1 4 0v6a2 2 0 0 1-4 0zM5 9a5 5 0 0 0 10 0M10 14v3M7 17h6', 'ico-cp-voices'),
  song: line20('M5 2.5h7l3 3v12H5zM12 2.5v3h3M8 9.5h4M8 12.5h4M8 15h2.5', 'ico-cp-song'),
};
// the section's help (ui-polish-help-voices-complexity D1): a question mark in a circle, at the end of the navigation
export const HELP_Q = line20('M10 2.8a7.2 7.2 0 1 1 0 14.4 7.2 7.2 0 0 1 0-14.4zM7.9 7.8a2.2 2.2 0 1 1 3 2c-.6.3-.9.8-.9 1.4v.6M10 14.2v.3', 'ico-help');
// the phone row's "All" key: the whole list
export const NAV_ALL = line20('M4 5h12M4 10h12M4 15h12', 'ico-nav-all');
