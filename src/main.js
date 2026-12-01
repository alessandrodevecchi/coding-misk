import '@strudel/repl';
import { DENSITY_KEY, densityOf } from './visuals/density.js';
import './style.css';
import './theme-light.css';
import './theme-alu.css';
import { ideaCode } from './music.js';
import { ideaRows } from './song/ideas.js';
import { METERS, meterSteps, fitSteps, channelSteps, GUITAR_TYPES, GUITAR_PATTERNS, HARMONIES, KEYS, PROGS, WAVES, MOVES, BASS, ARPS, HOOKS, MODES, VOWELS, PADS, TEXTURES, TEX_RHYTHMS, KITS, ROWS, GROOVES, LOOKS, PICK_LOOKS, HIDDEN_LOOKS, RENDERS, DEFAULT, withVisuals, chordName } from './music.js';
import { compileSong } from './song/compile.js';
import { SPEAKERS, speakerIn, speakerId, hasBuild, buildSteps, stateAt, sayAt, deriveBuild, buildMap, sayText, voiceSamples, voiceOf, stepKeys, saySlug, sayBank, narratorMarks, captionSchedule, spokenNeeds, missingNeeds, slugAt, captionHold, lateLines, voicesAt } from './song/build.js';
import { CAPTIONS_KEY, captionSettings, captionFrame, captionHtml, fitCaption } from './captions/captions.js';
import { typingFrames, settleOthers, typingPlan, TYPING_SPEEDS } from './song/typing.js';
import { crescendoSong, waypointSong, CRESCENDO_VERSION, shapeCapOf, shapeKeepOf, longSongOf } from './song/crescendo.js';
import { setSpokenContext, spokenContext, placeSpoken, WAYS, speakerOf, MAX_WORDS, narratorStyle } from './song/spoken.js';
import { airCode } from './live/air-code.js';
import { growOnAir, airControls, composeGrowth } from './endless/growth.js';
import { controlsProfile, customControls } from './endless/profile.js';
import { steerOnAir, steerView, AIR_CHOOSERS } from './endless/waypoints.js';
import { steerSong } from './endless/steering.js';
import { VOCAB_GROUPS } from './song/vocabulary.js';
import { PROFILES, PROFILE_IDS, resolveProfile, songProfile, cleanOverrides, growthRules, writtenOptions } from './live/profiles.js';
import { TRIALS_KEY, configOf, controlsOf, cleanTrials, setTrial, withConfig, compactConfig, plannedOf, normalConfig, setDuration } from './live/song-config.js';
import { OPENINGS, LEAD_OPENINGS, PACES, DEVELOPMENTS, resolveShape, resolveLead, shapeFacts, canPlay, SHAPES_VERSION } from './song/shapes.js';
import { liveCode } from './live/live-code.js';
import { UIS, UI_KEY, OLD_KEYS, pickUi, uiAttrs } from './theme-pick.js';
import { themeTiles } from './theme-tiles.js';
import { installHelpers, useFns, FUNCTION_PRESETS, FUNCTION_OPTIONS, functionOptions, writeCode, levelsOf, busesOf, functionContext, tail, preludeText } from './song/writer.js';
import { upgradeLibrary } from './library/code-upgrade.js';
import { COMMENT_PRESETS } from './song/comments.js';
import pkg from '../package.json';
// the app's version, written in the songs it makes (#67)
const APP_VERSION = pkg.version;
const today = () => new Date().toISOString().slice(0, 10);
// a song's birth: its creation date and the app version that made it, kept once set
const stamp = (o, fresh = false) => { if (fresh || !o.created) o.created = today(); if (fresh || !o.appVersion) o.appVersion = APP_VERSION; return o; };
import { validateSong } from './song/validate.js';
import { cropCode } from './song/crop.js';
import { voicesFoldSummary } from './radio/song-controls.js';
import { FORMAT, VERSION, SETTING_FIELDS, SOUND_FIELDS, SECTION_DEFAULTS, VISUALS, VOICE_DEFAULT, VOICE_STYLES, voiceFxValue, styleOf, fromScenes, clipState } from './song/format.js';
import { DEVICES, deviceArgs, newDevice, choiceLabel, deviceFits, mainArg, knobColours, knobNumber } from './song/rack.js';
import { renderDeviceGraph, tickGraphs, gateStepAt, gateToggled, rackMapHtml, INFO_ICON } from './widgets/device-graphs.js';
import { MOVE_TYPES, MOVE_MAX, SWEEP_DEFAULTS, PATH_PRESETS, pathPreset, pathPoints, pathAt, setLiveKnobs, liveKnobs, liveMap, hasLive, hasGesture, knobOf, moveKey, sweepOffsetAt, gesturePoints, recordedPath, pathBuses, PATH_MAX_SONG, MOVE_DEVICES, setKnob } from './song/movement.js';
import { createLiveBus, installKnob, showKnob } from './sounds/live-bus.js';
import { copiedCode, strudelCcCode } from './song/strudel-link.js';
// the page's code carries the live knobs (knobs-in-note K1, K4); Node, the checks and the exports never do
setLiveKnobs(true);
import { guardDuck } from './sounds/duck-guard.js';
import { createRadio, usableRecipes } from './radio/radio.js';
import { inventStyle } from './endless/style-maker.js';
import { createSongOptions, RADIO_KEY, NEW_SONG_KEY } from './endless/song-options.js';
import { createNewSongPanel } from './live/new-song-panel.js';
import { generateSong, surpriseValues } from './endless/new-song.js';
import { createStylesTab } from './library/styles-tab.js';
import { createArtistsTab } from './library/artists-tab.js';
import { createSongsView, confirmInline } from './library/songs-view.js';
import { trashSong, restoreSong, deleteForGood, emptyTrash, purgeTrash, trashList, daysLeft, hideSong, showHidden, hiddenIds, entryTitle } from './library/trash.js';
import { kindOf, parseFree } from './library/song-filter.js';
import { createPlaylistStore, createQueue, REPEATS, isSession, sessionOutdated } from './library/playlists.js';
import { DIRECTOR_VERSION, SOUND_VERSION } from './endless/director.js';
// the versions a saved radio session is compared with (#38, radio-profiles D11)
const APP_VERSIONS = { director: DIRECTOR_VERSION, shapes: SHAPES_VERSION, growth: CRESCENDO_VERSION, choosers: Object.keys(AIR_CHOOSERS), sound: SOUND_VERSION };
import { createPlaylistsTab } from './library/playlists-tab.js';
import { BEAT_THIS_LOCAL, seedBeatThisLocal } from './decode/beat-this-store.js';
import { pickJsonFiles } from './library/library.js';
import { createGenresTab } from './library/genres-tab.js';
import { genresOf } from './library/song-filter.js';
import { windowSong } from './endless/join.js';
import { absoluteClips, playlistTransition, overlapOf, layout } from './endless/transitions.js';
import { joinSession } from './endless/join.js';
import { createSession, stylesNear } from './endless/director.js';
import { freshSeed } from './endless/random.js';
import { cleanVoice, voiceOption, presetOf as voicePresetOf } from './endless/voice-options.js';
import { voicePanel, voiceEvent } from './endless/voice-panel.js';
import { voiceSoundHtml, syncVoiceSound, soundEvent, speakerLabel, styleOptionHtml, markStyleOptions } from './endless/voice-sound.js';
import { phraseRows, listVocab, editText, editBars, editWay, removeRow, addRow, fillRows, fillMine, freeParts, FILL_GROUPS } from './endless/phrase-list.js';
import { rewriteSpoken, trackVoice } from './endless/voice-track.js';
import { styleId, stylePush } from './endless/recipe.js';
import { loadLimiter, setMasterLevel } from './sounds/limiter.js';
import { createSoundBrowser } from './sounds/browser.js';
import { cardCode, cardDevice, LAB_ORBIT, LAB_ANALYZER } from './sounds/fm-lab.js';
import { MACHINES } from './sounds/machines.js';
import { machineLabel, prettyName } from './sounds/catalog.js';
import SONG_ORDER from '../songs/index.json';
import { LESSONS, REFS, SONGS } from './content.js';
// the Guide's texts load with its tab (lazy-load D1); its "?" buttons read the tab map built from it (D3)
import GUIDE_HELP from 'virtual:guide-help';
import { startVisuals } from './visuals.js';
import { createStageVideo } from './visuals/stage-video.js';
import { createStageFolders } from './visuals/stage-video-folders.js';
import { OSC_KEY, oscSettings } from './visuals/oscilloscope-rules.js';
import { oscRows, oscHandle, oscSync, OSC_EVENT } from './visuals/osc-controls.js';
import { SV_KEY, sizeOf as svSizeOf, fallbackLookOf, folderSignature, seededPick, trackTime, loopTime, decodeSize } from './visuals/stage-video-rules.js';
import { createVideoFrames } from './video/stage-video-frames.js';
import { MUTED_LINE, lineNamesOf, writeLineNames, nameHints } from './song/line-names.js';
import { passSizes } from './visuals/render-styles.js';
import { createVideo } from './video/video.js';
import { fileName, OUT_KEY, outKindOf, outText, VIDEO_DEFAULTS, QUALITIES, layoutAreas, codeColsOf, TIMELINE_LAYOUTS, lookFor, F_FORMATS, F_SHOWS, F_ASPECTS, F_CODE, F_FILES, fragmentOpts, fragmentSize, fragmentAreas, V_DEFAULTS } from './video/layout.js';
import { liveAreas } from './live/presets.js';
import { pickFragments, fragmentBetween, fragmentCode, fragmentLabel, glitchMessages, shapeOf, clockOf, parseTime, taglineFor, nextTagline } from './video/fragments.js';
import { textsFor, textFile } from './video/texts.js';
import { VIEWS as SOUL_VIEWS, VIEW_NAMES as SOUL_VIEW_NAMES } from './soul/data.js';
import { hashString } from './endless/random.js';
import { encode, createEncoder, canEncode, formatOf, EXT } from './export/encode.js';
import { segmentsOf, timelineOf, renderInBlocks } from './export/fast.js';
import { renderVideo } from './export/fast-video.js';
import { askDiskFile, LONG_SECONDS } from './export/disk.js';
import { SOUNDFONT_FIX } from './sounds/soundfont-fix.js';
import { guardDecode, guardSounds, createRegister, HEALTH_KEY, soundfontsIn, samplesIn, preloadFonts } from './sounds/sound-guard.js';
import { installReverbCache } from './sounds/reverb-cache.js';
import reverbGen from 'superdough/reverbGen.mjs';
import soundfonts from '@strudel/soundfonts/package.json';
import { createLiveLink } from './live/link.js';
import { tempoClock } from './render/tempo.js';
import { createSoulScene } from './soul/scene.js';
import { createSoulDisplay } from './soul/display.js';
import { FOLLOW, LOCK, DICE, REVERT, BIN, COMPOSE, RHYTHM, NOTES, LISTEN, KEEP, RESET_CONFIG, VIEW_FREE, VIEW_SECTIONS, GROWING, FLASK, STOP, POWER, PLUS, CHEVRON, EYE_CLOSED, EYE_HALF, EYE_OPEN, KNOB_LIVE } from './icons.js';
import { playHere } from './player/play-here.js';
import { ICON_BY_NAME, iconLabel, PLAY, PAUSE, NEXT, PREV, ARROW_LEFT, ARROW_RIGHT, EXPORT, SCISSORS, RADIO, ARROW_UP, ARROW_DOWN, TARGET, RAMP, GEAR, CABLE_OFF } from './icons.js'; // controls-polish (P1)
import { createPreview, previewOrbit } from './player/preview.js';
import { createPatternsTab } from './library/patterns-tab.js';
import { patternStore, savedFromTrack, fallbackStyles, addToSong as addPatternToSong, kindOfPreset, forRadio, soundKey, PATTERN_TYPES, KIND_DEFAULTS, KIND_TYPE, loopSong } from './library/patterns.js';
import { compose, KIND_OF_TYPE, presetOf } from './material/index.js';
import { rollSound, DICE_GROUPS, DICE_KEYS, soundSnapshot, applySnapshot, keepCurrent, addRoll, nextRollNumber, rollEntry, rollNumbers } from './material/dice.js';
import { t, tx, getLang, setLang } from './i18n.js';
import { createPhrases } from './voices/service.js';
import { textIn } from './voices/phrases.js';
import { createCombosStore } from './voices/combos-store.js';
import { narratorPick } from './voices/mine.js';
import { setNarratorMine } from './song/build.js';
import { PHRASES_MOMENT } from './voices/moments.js';
import { builtinKeys, mineKeys, songKeys, sizeText } from './voices/samples.js';
import { parseSong, clock } from './songs.js';
import { durationKey, growingProfile, hashText } from './live/card-duration.js';
import { createGrowthStore } from './live/growth-store.js';
import GROWTH_HASH from 'virtual:growth-hash';
import SONG_DURATIONS from './library/song-durations.json';
import { startHardware } from './hardware.js';
import { popPanel } from './pop-panel.js';
import { CW_KEY, CW_VERSION, APP_KINDS_VERSION, widgetSettings, widgetMemory, widgetOptions, linkAnalysers, installWidgetDom, guardEditorRanges, recoverEditor, rollKeys, rollCodeStart, rollSpan, rollLook } from './live/widgets.js';
import { SW_KEY, SW_VERSION, stageSettings, stageMapping, stageScopeInstruments, layerOn, toggleLayer, FULL_LOOKS } from './visuals/stage-settings.js';
// the full-screen widget looks (widgets-on-stage D3)
const WIDGET_LOOKS = ['monitor', 'rullo', 'claude'];
import { createCodeThemes } from './code-themes/install.js';
import { widgetPlan, linesByKey, fastWidgets } from './video/widget-frames.js';
import { noteStore } from './visuals/stage-feed.js';
import { withWidgets } from './video/layout.js';
import { CO_KEY, codeOverSettings } from './video/code-over.js';
import { AW_KEY, appWidgetSettings, noteOfHap, notesOfStore, commentAppWidgets, drawAppWidgets, widgetPalette } from './widgets/app-widgets.js';
import { songNotesOfSegments } from './widgets/song-rows.js';
import { createLayout } from './layout/layout.js';
import { createNav, VIEWS_KEY, normalizeViews, viewToOpen } from './layout/nav.js';
import { loadPlacement } from './layout/panels.js';
import { LAB_ICONS, NAV_SWITCH, NAV_ALL, COMPOSE_ICONS, HELP_Q, CROSS } from './icons.js';
import { createHelpPop } from './layout/help-pop.js';
import { createComposeViews } from './layout/compose-views.js';
import { STORE_KEY as PATTERNS_KEY, listPatterns as savedPatterns } from './library/patterns.js';
import { createStageBar } from './layout/stage-bar.js';
import { createCodeMenu } from './layout/code-menu.js';

const $ = (s, r = document) => r.querySelector(s);
// tabs that load their code on first open (lazy-load D1): one promise per module, kept; a failed load is tried again
// on the next open. The tab's root is busy while it loads
const lazyMods = {};
function lazyMod(key, load, root = null) {
  if (!lazyMods[key]) {
    if (root) root.setAttribute('aria-busy', 'true');
    lazyMods[key] = load().then(m => { if (root) root.removeAttribute('aria-busy'); return m; }, e => { delete lazyMods[key]; if (root) root.removeAttribute('aria-busy'); console.error(`[tabs] ${key} failed to load`, e); throw e; });
  }
  return lazyMods[key];
}
// a deep link into Settings: once its page is made and rendered, in the next frame (lazy-load D4)
function afterSettings(fn) { loadSettings().then(() => requestAnimationFrame(fn), () => {}); }
// tabs whose contents are built on first open and kept (lazy-load D2): a language change rebuilds only these
const builtTabs = new Set();
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const clone = o => JSON.parse(JSON.stringify(o));
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  remove(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
setLang(getLang());
// the allowed voice styles (voice-combos-ui): the user's overrides over src/voices/combos.json, read before any draw
const combosStore = createCombosStore(store);
// my phrases (my-phrases D4): the narrator of the song in Compose may say phrases of the collection in place of lines
// from the built-in pools, never the song's own written lines; a radio song draws from the snapshot it carries
let phr = null;
const ownMemo = new WeakMap();
const ownTexts = sg => { const b = sg && Array.isArray(sg.build) ? sg.build : null; if (!b) return new Set(); if (!ownMemo.has(b)) ownMemo.set(b, new Set(b.map(x => x && x.say ? sayText(x.say, 'en') : '').filter(Boolean))); return ownMemo.get(b); };
setNarratorMine(narratorPick(sg => { try { return phr && sg && T && sg.id === T.id ? phr.composeSource(ownTexts(T)) : null; } catch (e) { return null; } }));
// code widgets (code-widgets): the settings of the Settings card, read each time a code is shown
const cwSettings = () => widgetSettings(store.get(CW_KEY, null));
// #79: settings saved before the app widgets (hit grid, tone cloud) existed get their defaults once, then are saved
// with the mark, so a later choice of the user stays
{
  const cw = store.get(CW_KEY, null), sw = store.get(SW_KEY, null);
  if (cw && typeof cw === 'object' && (cw.appKinds !== APP_KINDS_VERSION || cw.v !== CW_VERSION)) store.set(CW_KEY, widgetSettings(cw));
  // (stage-app-widgets D4: and before the version, the app widgets on the stage were forced off, so they come on once)
  if (sw && typeof sw === 'object' && (sw.appKinds !== APP_KINDS_VERSION || sw.v !== SW_VERSION)) store.set(SW_KEY, stageSettings(sw));
}
// the stage widgets (widgets-on-stage D9): their settings and the panels' mapping, read again only when one of the two
// stored values changes (the stage asks every frame)
const stageWidgets = (() => {
  let raw = null, cur = null;
  return () => {
    let a = null, b = null;
    try { a = localStorage.getItem(SW_KEY); b = localStorage.getItem(CW_KEY); } catch (e) {}
    if (!cur || raw !== `${a}\u0000${b}`) { raw = `${a}\u0000${b}`; const sw = stageSettings(store.get(SW_KEY, null)); cur = { sw, S: stageMapping(sw, cwSettings()) }; }
    return cur;
  };
})();

// ---------- libreria dei brani ----------
// "composed": brani v2 (sezioni e tracce, file JSON in songs/), si aprono nell'arrangiatore.
// "coded": le versioni originali scritte a mano, si modificano nell'editor.
// Le modifiche dell'utente vivono in localStorage e hanno la precedenza sugli originali.
const user = store.get('coding-misk-library', { tracks: [], code: {} });
const saveLibrary = () => store.set('coding-misk-library', user);
// hand-coded code saved before song-functions: the new helper names, once (src/library/code-upgrade.js)
{ const up = upgradeLibrary(user); if (up !== user) { Object.assign(user, up); saveLibrary(); } }
const validSongs = Object.entries(import.meta.glob(['../songs/**/*.json', '!../songs/index.json', '!../songs/**/session.json'], { eager: true, import: 'default' })).flatMap(([file, sg]) => {
  const { errors } = validateSong(sg);
  if (errors.length) { console.warn(`${file}: ${errors.map(e => `${e.path} ${e.msg}`).join('; ')}`); return []; }
  return [sg];
});
// ordine della libreria: songs/index.json, poi gli altri (esempi) in ordine alfabetico
const BUILTIN = [...validSongs].sort((a, b) => {
  const ia = SONG_ORDER.indexOf(a.id), ib = SONG_ORDER.indexOf(b.id);
  return (ia < 0 ? 1e3 : ia) - (ib < 0 ? 1e3 : ib) || a.id.localeCompare(b.id);
});
const CODED = SONGS.map(sg => ({ ...sg, kind: 'coded' }));
const builtinOf = id => BUILTIN.find(b => b.id === id);
const isBuiltin = id => !!builtinOf(id) || CODED.some(c => c.id === id);
// brano pronto per l'arrangiatore: formato v2, nomi di sezione unici, clip riferiti per nome
function prepare(src) {
  const sg = clone(src.scenes ? fromScenes(src) : src);
  sg.format = FORMAT; sg.version = VERSION;
  sg.sections = sg.sections && sg.sections.length ? sg.sections : [{ name: t('newScene', { n: 1 }), bars: 8, bpm: 128, key: 'A', chords: 'epica', meter: '4/4' }];
  const old = sg.sections.map(s => s.name), names = [];
  sg.sections.forEach((s, i) => { let n = String(s.name || t('newScene', { n: i + 1 })).trim(), k = 2; const base = n; while (names.includes(n)) n = `${base} ${k++}`; names.push(n); s.name = n; });
  sg.tracks = (sg.tracks || []).map(tr => ({ settings: {}, patterns: {}, clips: [], ...tr }));
  for (const tr of sg.tracks) for (const c of tr.clips) {
    if (typeof c.section === 'number') c.section = names[c.section];
    else if (c.section !== undefined && !names.includes(c.section)) c.section = names[old.indexOf(c.section)];
  }
  return sg;
}
// built-in songs hidden in this browser (#68, D3b) are left out of the list and of every song menu
function composedTracks() {
  const hid = hiddenIds(user);
  const builtins = BUILTIN.filter(b => !hid.has(b.id)).map(b => { const o = user.tracks.find(u => u.id === b.id); return o ? prepare(o) : b; });
  return [...builtins, ...user.tracks.filter(u => !builtinOf(u.id)).map(prepare)].map(tr => ({ ...tr, kind: 'composed' }));
}
// code songs: the hand-written originals, then the versions saved from live coding by hand (#33)
if (!Array.isArray(user.codeSongs)) user.codeSongs = [];
const codedTracks = () => [...CODED.filter(c => !hiddenIds(user).has(c.id)), ...user.codeSongs.map(v => ({ ...v, kind: 'coded' }))].map(c => ({ ...c, code: user.code[c.id] || c.code }));
// the trash (#68, src/library/trash.js): deleted songs wait 30 days; the purge runs at start and when the Trash view opens
function purgeOld() {
  const n = trashList(user).length;
  Object.assign(user, purgeTrash(user, new Date()));
  if (trashList(user).length !== n) saveLibrary();
}
purgeOld();
// performance profiles (performance-profiles): Classic, Crescendo, Live coder (id switch), each a set of controls (build style,
// growth rules, typing, code view, generator, comments, highlights). Since song-own-settings the configuration is part of
// the song (`config`: profile, Live build switch, options; src/live/song-config.js): a song without one plays as its
// declared profile says, else as Classic with the Live build off. A change in Compose is a trial for the open song only,
// kept per song in this browser (coding-misk-song-trials, in the backup) until Save or ↺. The global choice used before
// (coding-misk-profile, coding-misk-profile-overrides, coding-misk-live) no longer applies to any song: it is left
// unread, so no song changes how it plays, and the per-song switches of that time lived only in the page's memory.
let trials = cleanTrials(store.get(TRIALS_KEY, {}));
const saveTrials = () => { if (Object.keys(trials).length) store.set(TRIALS_KEY, trials); else store.remove(TRIALS_KEY); };
const trialOf = tr => (tr && trials[tr.id]) || null;
const cfgOf = tr => configOf(tr, trialOf(tr));
const profileFor = tr => cfgOf(tr).profile;
const ctlOf = tr => controlsOf(cfgOf(tr));
const liveOf = tr => { const c = cfgOf(tr), C = controlsOf(c); return { on: c.live, style: C.build, ctl: C }; };
// a trial for the song in Compose: kept only while it differs from the song's own configuration
const tryConfig = cfg => { trials = setTrial(trials, T, cfg); saveTrials(); };
// the song as it plays with its trial (its config replaced), for the card lengths
const asTried = tr => (trialOf(tr) ? withConfig(tr, trialOf(tr)) : tr);
// the radio's window and its exports (radio-profiles 1.1, owner decision 4): explicit Classic controls with the profile's
// own display values, so neither the Compose profile, its overrides nor the Live build switch reach the radio (the
// window song names no profile: before, a Crescendo pick with the switch on grew the window). Off: a window without
// steps plays as written, as the radio did with the switch off
const RADIO_LIVE = () => { const C = resolveProfile('classic'); return { on: false, style: C.build, ctl: C }; };
// the radio's window song by song (radio-profiles D7, D8, src/live/air-code.js): the song on air with its own
// controls, the next one shown or hidden. A window of Classic songs, all shown, plays as before (one Classic code)
// songs: [{ n, prefix, start, song, title, profile, custom, ctl, show }] from the radio
function radioPlayable(W, songs = null) {
  if (!songs || songs.every(x => x.profile === 'classic' && !x.custom && x.show !== 'hidden')) return playable({ ...W, kind: 'composed' }, RADIO_LIVE());
  const L = airCode(W, songs, { lang: getLang, files: () => customFiles, cols: codeCols, widgets: cwSettings });
  const meta = parseSong(compileSong(stateAt(W, 0).song)), v = W.sections.flatMap(x => [x.bpm ?? 138, x.bpmEnd ?? x.bpm ?? 138]), lo = Math.min(...v), hi = Math.max(...v);
  meta.bpmLabel = lo === hi ? `${lo}` : `${lo}→${hi}`;
  // (soundCode: every sound of the window in one code, for the soundfonts loaded ahead; hidden: the songs not shown)
  return { id: W.id, title: W.title, kind: 'composed', look: W.look, code: L.codeAt(0), meta, codeAt: L.codeAt, codeKeep: null, run: L.run, standalone: L.standalone, paste: L.paste, earlier: L.earlier, buses: L.buses, fns: L.fns, build: L.build, ctl: L.ctl, doc: L.build, air: true, hidden: L.hidden(), prepare: (slice, alive) => planAway(L, alive).then(ok => (ok ? undefined : L.prepare(slice, alive))), soundCode: () => compileSong({ ...W, build: undefined }) };
}
// a radio session's songs joined into one playable song, as its exports play it (radio-profiles D12). A session of
// Classic songs is the joined song with Classic controls, as before. With a grown song (or the Custom profile) the file
// plays what the radio plays: window by window (the song on air and the next one, radioPlayable), each song on air in
// its own view, the next one shown or hidden as the radio shows it. A window is on air from the end of the song before
// (its transition included) to the end of its own song, as the radio moves it; its code appears whole when its song goes
// on air. The code shown at each bar is the song on air's (timeline, video); the code evaluated adds the hidden tail.
// items: rebuilt songs [{ song, transition }]; air: per song { profile, custom, ctl, show } (radio.airSongs)
function sessionPlayable(items, seed, options, id, air = null) {
  const songs = items.map(x => absoluteClips(clone(x.song)));
  const joined = joinSession({ songs: items.map(x => ({ transition: x.transition })), seed, options: options || {} }, songs);
  const base = playable({ ...joined, kind: 'composed', id }, RADIO_LIVE());
  if (!air || air.every(a => a.profile === 'classic' && !a.custom)) return base;
  const N = songs.length, bars = songs.map(barsOfSong), trans = items.map(x => x.transition || null);
  const starts = layout(songs.map((s, i) => ({ bars: bars[i], transition: trans[i] })), 0);
  const ends = starts.map((s, k) => (k + 1 < N ? starts[k + 1] + overlapOf(trans[k]) : s + bars[k])), los = ends.map((e, k) => (k ? ends[k - 1] : 0));
  const wins = songs.map((_, k) => {
    const ks = k + 1 < N ? [k, k + 1] : [k];
    const W = windowSong(ks.map(i => ({ song: songs[i], n: i + 1, start: starts[i], transition: trans[i] })));
    return radioPlayable({ ...W, id }, ks.map((i, j) => ({ n: i + 1, prefix: `s${i + 1}-`, start: starts[i], song: songs[i], title: songs[i].title, profile: air[i].profile, custom: air[i].custom, ctl: air[i].ctl, show: j ? air[i].show : 'air' })));
  });
  const at = bar => { let k = 0; while (k + 1 < N && ends[k] <= bar) k++; return k; };
  // the steps of each window while it is on air, and its first bar when its code appears whole (a window of Classic
  // songs after another goes on with the code it had, as in the radio)
  const steps = [], whole = new Set();
  wins.forEach((P, k) => {
    if (k && (P.air || wins[k - 1].air)) { steps.push({ at: los[k] }); whole.add(los[k]); }
    // (a song with the narrator off, profile-options: its phrases are not shown over the stage either)
    for (const { i, ...s } of buildSteps(P.build)) if (s.at >= los[k] && s.at < ends[k]) steps.push(P.ctl && P.ctl.narrator === false ? unsaid(s) : s);
  });
  steps.sort((a, b) => a.at - b.at);
  // the code shown at a bar: as codeFor writes it for the window on air (with the visuals of a window without a tail)
  const codeAt = (bar, keep = null) => { const P = wins[at(bar)], c = P.codeAt ? P.codeAt(bar, keep) : keep && P.codeKeep ? P.codeKeep(keep) : P.code; return P.run ? c : withVisuals(c); };
  const run = (code, bar) => { const P = wins[at(bar)]; return P.run ? P.run(code, bar) : code; };
  // per segment: the buses and functions of the song on air, its typing, and whether its code appears whole
  const segmentAt = from => {
    const k = at(from), P = wins[k], C = P.ctl;
    return { buses: P.buses || {}, fns: P.fns || {}, seed: songs[k].id || '', ...(C ? { typist: C.typist === 'human' ? 'human' : 'exact', mistakes: C.mistakes !== 'off' } : {}), ...(P.paste && from > 0 ? { paste: P.paste(from) } : {}), ...(P.earlier && from > 0 ? { earlier: P.earlier(from) } : {}), ...(whole.has(from) ? { whole: true } : {}) };
  };
  const firstGrown = air.findIndex(a => a.profile !== 'classic' || a.custom), grown = songs.map((s, k) => (air[k].profile !== 'classic' ? starts[k] : -1)).filter(b => b >= 0);
  return { ...base, code: codeAt(0), codeAt, codeKeep: null, run, standalone: null, paste: null, buses: {}, fns: {}, build: { ...(base.doc || joined), build: steps }, ctl: wins[firstGrown] ? air[firstGrown].ctl : base.ctl, segmentAt, session: { grown }, soundCode: () => compileSong({ ...joined, build: undefined }) };
}
// radio songs grow away from the page (radio-profiles stage 4, src/endless/grow-worker.js): the music stays on time;
// the worker gets the voice instrument's context and the language of the page, so a song grows there as it would here
// (a console change of the radio, console-add-ahead D4, goes to a worker of its own: in the growth worker it waited
// behind the next song's growth, up to 20 s)
// (the console lane holds its jobs in the page, #82: a worker runs its messages one after another and cannot drop one
// it was sent, so a console change pressed again while its steering ran queued a steering per press, each run to the
// end although cancelled, and the last one answered seconds late. One job at a time is sent; a cancelled job still
// waiting here is never sent)
const lanes = { grow: { worker: null, waits: new Map() }, console: { worker: null, waits: new Map(), serial: true, queue: [], busy: null }, plan: { worker: null, waits: new Map() } };
// the next job of a serial lane sent to its worker, when none runs there
function lanePump(L) {
  if (!L.serial || L.busy !== null || !L.worker) return;
  const job = L.queue.shift();
  if (!job) return;
  L.busy = job.id;
  L.worker.postMessage(job.msg);
}
let growN = 0;
// (steering a grown song, radio-profiles stage 5: the commands as waypoints are worked out there too)
// (and a Classic song's steering, console-add-ahead D4: classic holds steerSong's arguments; a steer with view also gives
// the director's view of the grown song back. Without the worker both run in the page, in a task of their own)
function laneWorker(L) {
  if (L.worker || L.worker === false) return;
  L.worker = new Worker(new URL('./endless/grow-worker.js', import.meta.url), { type: 'module' });
  L.worker.onmessage = e => {
    const id = e.data && e.data.id;
    // (the job that ran: the next one goes, also after a cancelled one)
    if (L.serial && id === L.busy) { L.busy = null; lanePump(L); }
    const w = L.waits.get(id); if (!w) return; L.waits.delete(id); if (e.data.error) w.reject(new Error(e.data.error)); else w.resolve(e.data.steered || e.data.plan || e.data.song);
  };
  L.worker.onerror = e => { console.warn('[radio] growth worker failed, growing in the page', e.message || e); for (const w of L.waits.values()) w.reject(new Error('worker')); L.waits.clear(); if (L.serial) { L.queue = []; L.busy = null; } L.worker = false; };
}
// the radio's workers started with a session (#82): a worker loads its modules on its first job, which then waited
// for that (a Classic session's first command, its first window plan)
function warmLanes() {
  for (const k of ['grow', 'plan']) { const L = lanes[k]; if (L.worker) continue; try { laneWorker(L); if (L.worker) L.worker.postMessage({ warm: true }); } catch (e) { L.worker = false; } }
}
// the written plan of a radio window's song on air made in a worker of its own (#82): made in the page, in slices, it
// took most of the time after a console command on a slow computer. Resolves true once the plan is in the window (or
// it needs none), false when it could not be made there (the page makes it, as before)
function planAway(L, alive) {
  const job = L.planWork ? L.planWork() : null;
  if (!job) return Promise.resolve(true);
  const lang = getLang();
  return growAway(null, null, null, null, 'plan', { plan: { build: job.build, ctl: job.ctl, lang, limits: globalThis.codingMiskAhead || null } })
    .then(r => { if (!r || !Array.isArray(r.edits)) return false; if (alive() && getLang() === lang) L.setPlan({ edits: new Map(r.edits), ahead: r.ahead }, lang); return true; }, () => false);
}
// (keep: a job cancelAhead leaves alone, the steering of the song on air in the console worker)
function growAway(song, ctx, steer = null, classic = null, lane = 'grow', extra = null, keep = false) {
  const here = () => (classic || (steer && steer.view) ? new Promise(r => setTimeout(r, 0)) : Promise.resolve()).then(() => (classic ? (({ song: s, plan, opts }) => ({ song: s, plan, opts }))(steerSong(classic)) : steer ? (r => ({ song: r.song, grown: r.grown, commands: r.commands, ...(steer.view ? { view: steerView(steer, r) } : {}) }))(steerOnAir(steer)) : growOnAir(song, ctx)));
  const L = lanes[lane];
  try {
    laneWorker(L);
    if (L.worker === false) return extra ? Promise.reject(new Error('worker')) : here();
    const id = ++growN, spoken = { files: spokenContext.files, lengths: spokenContext.lengths, lang: spokenContext.lang || getLang(), styles: spokenContext.styles };
    const msg = { id, song, ctx, spoken, steer, classic, ...(extra || {}) };
    return new Promise((resolve, reject) => { L.waits.set(id, { resolve, reject, keep }); if (L.serial) { L.queue.push({ id, msg }); lanePump(L); } else L.worker.postMessage(msg); });
  } catch (e) { return extra ? Promise.reject(e) : here(); }
}
// the page's own growths away from the page (grow-worker.js, a second worker so the radio never waits for them): the
// song restored in Compose at start and the grown lengths of the song cards on screen. No worker: the promise fails and
// the caller keeps what it has (a song grows in the page only when it is played or edited)
let pageWorker = null, pageN = 0;
const pageWaits = new Map();
function pageAway(msg) {
  try {
    if (!pageWorker) {
      pageWorker = new Worker(new URL('./endless/grow-worker.js', import.meta.url), { type: 'module' });
      pageWorker.onmessage = e => { const w = pageWaits.get(e.data && e.data.id); if (!w) return; pageWaits.delete(e.data.id); if (e.data.error) w.reject(new Error(e.data.error)); else w.resolve(e.data.crescendo !== undefined ? e.data.crescendo : e.data.duration); };
      pageWorker.onerror = e => { console.warn('[songs] page worker failed', e.message || e); for (const w of pageWaits.values()) w.reject(new Error('worker')); pageWaits.clear(); pageWorker = false; };
    }
    if (pageWorker === false) return Promise.reject(new Error('worker'));
    const id = ++pageN, spoken = { files: spokenContext.files, lengths: spokenContext.lengths, lang: spokenContext.lang || getLang(), styles: spokenContext.styles };
    return new Promise((resolve, reject) => { pageWaits.set(id, { resolve, reject }); pageWorker.postMessage({ id, spoken, ...msg }); });
  } catch (e) { return Promise.reject(e); }
}
// Compose growths away from the page (growth-in-background D1): a third worker of the same code, so a growth in Compose
// never waits behind the song cards. A newer request ends the worker and starts another (a growth cannot be stopped
// from inside, and a stale one would hold the newer for seconds); the answer counts only for the request still
// running. No worker: the promise fails with 'worker' and Compose grows in the page, as before.
let composeWorker = null, composeJob = null, composeN = 0;
const composeAwayOK = () => composeWorker !== false && typeof Worker !== 'undefined';
function stopComposeGrowth() {
  const j = composeJob;
  if (!j) return;
  composeJob = null;
  if (composeWorker) { composeWorker.terminate(); composeWorker = null; }
  j.reject(new Error('replaced'));
}
function composeAway(key, msg) {
  if (composeJob && composeJob.key === key) return composeJob.promise;
  stopComposeGrowth();
  const job = { key, id: ++composeN };
  job.promise = new Promise((resolve, reject) => { job.resolve = resolve; job.reject = reject; });
  composeJob = job;
  try {
    if (!composeWorker) {
      composeWorker = new Worker(new URL('./endless/grow-worker.js', import.meta.url), { type: 'module' });
      composeWorker.onmessage = e => { const j = composeJob; if (!j || !e.data || e.data.id !== j.id) return; composeJob = null; if (e.data.error) j.reject(new Error(e.data.error)); else j.resolve(e.data.crescendo); };
      composeWorker.onerror = e => { console.warn('[compose] growth worker failed, growing in the page', e.message || e); const j = composeJob; composeJob = null; try { composeWorker.terminate(); } catch (x) {} composeWorker = false; if (j) j.reject(new Error('worker')); };
    }
    const spoken = { files: spokenContext.files, lengths: spokenContext.lengths, lang: spokenContext.lang || getLang(), styles: spokenContext.styles };
    composeWorker.postMessage({ id: job.id, spoken, ...msg });
  } catch (e) { composeJob = null; composeWorker = false; job.reject(new Error('worker')); }
  return job.promise;
}
// the length target of a generated song (new-song-panel D12) stays with every profile picked in Compose; the song whose
// target Libera removed in this page (its muted line)
const keepTarget = c => (c && c.durationTarget ? { durationTarget: c.durationTarget } : {});
let targetFreed = null;
// one control changed by hand: a trial on the song in Compose, kept until a profile is picked again
function setControl(k, v) { const c = cfgOf(T); tryConfig({ ...c, options: cleanOverrides({ ...c.options, [k]: v }, PROFILES[c.profile], { live: !!c.live }) }); }
// Crescendo builds are computed once per song version and option, kept for the songs used last (LRU)
const crescendoCache = new Map(), CRESCENDO_CACHE = 48;
// the built-in style recipes, for the weights of the growth shapes and the metamorphosis (growth-shapes)
const SHAPE_STYLES = Object.fromEntries(Object.values(import.meta.glob('../styles/*.json', { eager: true, import: 'default' })).map(r => [r.id, r]));
// the voice instrument (voice-instrument) reads the style's lines and speakers; its samples come with the manifest below
setSpokenContext({ files: {}, styles: SHAPE_STYLES });
// the shapes a Compose growth tries (shape-search D3, Settings, advanced); the radio records it with a new session
// (reused-lines D5, shapeSearchSetting in src/endless/growth.js)
const shapeCap = () => shapeCapOf(store.get('coding-misk-shape-cap', null));
// shape-search D6, D7 (Settings, advanced): Try all and what it keeps, the order, the long-song threshold; the radio
// follows all but the long-song threshold (reused-lines D5), the checks keep the defaults
const shapeSearch = () => ({ shapeCap: shapeCap(), shapeAll: store.get('coding-misk-shape-all', null) === true, shapeKeep: shapeKeepOf(store.get('coding-misk-shape-keep', null)), shapeRandom: store.get('coding-misk-shape-random', null) !== false, longSong: longSongOf(store.get('coding-misk-long-song', null)) });
const crescendoKey = tr => { const C = ctlOf(tr); return JSON.stringify([C.narrated, C.growth, C.duration, C.opening, C.pace, C.development, tr.sections, tr.tracks, tr.id, tr.tags, tr.growthShape, ...(C.growth === 'natural' ? Object.values(shapeSearch()) : [])]); };
function crescendoPut(key, c) {
  crescendoCache.delete(key); crescendoCache.set(key, c);
  while (crescendoCache.size > CRESCENDO_CACHE) crescendoCache.delete(crescendoCache.keys().next().value);
}
// the rules of a Compose growth (the Live coder profile, id switch, grows with the natural rules, natural-growth, and a
// growth shape, growth-shapes)
// (a song with a length target grows inside it, new-song-panel D12: composeGrowth tries the planned growth first)
const crescendoOpts = tr => { const C = ctlOf(tr), planned = plannedOf(cfgOf(tr), C, SHAPE_STYLES); return { narrated: C.narrated, rules: growthRules(C, { styles: SHAPE_STYLES }), ...shapeSearch(), ...(planned ? { planned } : {}) }; };
function crescendoOf(tr) {
  const key = crescendoKey(tr), c = crescendoCache.get(key) || composeGrowth(tr, crescendoOpts(tr));
  crescendoPut(key, c);
  return c.build.length ? c : null;
}
// ---------- grown lengths of the song cards (src/live/card-duration.js) ----------
// Song lists never grow songs in the page: a growth takes up to a few seconds per song. A card shows the song as its
// own profile plays it (Classic: as written); a song that declares Crescendo or Live coder shows its grown length, the
// built-in ones from src/library/song-durations.json (tools/song-durations.mjs), the user's grown in the page worker for
// the cards on screen and kept in this browser by key. Until then, and before the voice context is known (samples
// manifest), a card shows the written length.
const DUR_STORE = 'coding-misk-card-durations', DUR_MAX = 300;
let cardDurs = store.get(DUR_STORE, {}) || {}, durReady = false, durBusy = false;
const durWait = new Map();
const durCtx = () => ({ files: spokenContext.files, lengths: spokenContext.lengths || {}, lang: spokenContext.lang || getLang() });
// (a song with a trial configuration: its length with the trial, song-own-settings)
function durOf(tr) {
  tr = asTried(tr);
  const key = durReady && tr.kind === 'composed' && growingProfile(tr) ? durationKey(tr, durCtx()) : null;
  return { key, dur: key ? SONG_DURATIONS.entries[key] || cardDurs[key] || null : null };
}
// a card: the song, its written playable (no growth) and its grown length when known
const cardOf = tr => ({ tr, p: playable(tr, RADIO_LIVE()), ...durOf(tr) });
// the length a card shows: { seconds, bars }
const cardLen = c => (c.dur && c.dur.bars ? c.dur : c.p.meta);
// the voice context is known: the cards look their grown lengths up, the ones on screen grow away
function cardsReady() {
  if (durReady) return;
  durReady = true;
  for (const c of cards) Object.assign(c, durOf(c.tr));
  if (cards.length) { showCardLengths(); queueCardLengths(); }
}
function showCardLengths() {
  cards.forEach((c, i) => { const el = c.dur && document.querySelector(`#songs [data-song-card="${i}"] .song-len`); if (el) el.textContent = songLenText(c); });
  songsView.setSongs(cards.map(songOf));
}
// the cards on screen whose grown length is not known yet, grown one at a time in the page worker
function queueCardLengths() {
  if (!durReady || !cards.length) return;
  // only the cards on screen now wait (a search or a filter drops the others; the length being grown finishes)
  durWait.clear();
  for (const el of document.querySelectorAll('#songs [data-song-card]:not([hidden])')) { const c = cards[+el.dataset.songCard]; if (c && c.key && !c.dur && !durWait.has(c.key)) durWait.set(c.key, asTried(c.tr)); }
  nextCardLength();
}
function nextCardLength() {
  if (durBusy || !durWait.size) return;
  const [key, tr] = durWait.entries().next().value;
  durBusy = true;
  pageAway({ duration: tr }).then(d => {
    // (a song that does not grow after all keeps its written length: bars 0)
    delete cardDurs[key]; cardDurs[key] = d ? { seconds: d.seconds, bars: d.bars } : { seconds: 0, bars: 0 };
    const ks = Object.keys(cardDurs); for (const k of ks.slice(0, Math.max(0, ks.length - DUR_MAX))) delete cardDurs[k];
    store.set(DUR_STORE, cardDurs);
    for (const c of cards) if (c.key === key) c.dur = cardDurs[key];
    showCardLengths();
  }, () => durWait.clear()).finally(() => { durWait.delete(key); durBusy = false; nextCardLength(); });
}
// the radio tab (created further down, once the player exists)
let radio = null, radioOptions = null, newSongOptions = null, newSong = null, stylesTab = null, artistsTab = null, playlistsTab = null, settingsPage = null, genresTab = null, patternsTab = null, voicesTab = null, prevTab = 'componi', curTab = null;
// the user's saved patterns (pattern-library): the Patterns tab, Save as pattern in Compose and the radio read them
const patternsStore = patternStore(store);
// custom samples manifest (bank → files), for spoken comments
let customFiles = {};
// the width of the code panel in characters, for the line breaks of a live build (typing-lines); 80 before the editor exists
let exportCols = null;
function codeCols() {
  // a video being exported: the width of its code panel
  if (exportCols) return exportCols;
  // the visible width (the content grows with long lines): the scroller minus the line numbers
  try { const v = ed && ed.editor, g = v && v.dom.querySelector('.cm-gutters'); if (v && v.defaultCharacterWidth > 0 && v.scrollDOM.clientWidth > 0) return Math.max(40, Math.min(110, Math.floor((v.scrollDOM.clientWidth - (g ? g.offsetWidth : 0) - 16) / v.defaultCharacterWidth))); } catch (e) {}
  return 80;
}
// the narrator off (profile-options): no step phrase over the stage, in the studio scene or in a video. A song of
// several (radio window, mix) leaves out the phrases of each song with the narrator off when it joins their steps
const unsaid = ({ say, ...s }) => s;
const quietSong = sg => !!(sg && !sg.segmentAt && sg.ctl && sg.ctl.narrator === false);
const saidSteps = sg => (sg && sg.build && !quietSong(sg) ? buildSteps(sg.build).filter(x => x.say) : []);
// ---------- stage captions (spoken-text-on-stage) ----------
// the "Testi sul palco" settings (D7), read once and again on each change
let capS = captionSettings(store.get(CAPTIONS_KEY, null));
const setCaptions = f => { const S = captionSettings(store.get(CAPTIONS_KEY, null)); f(S); capS = captionSettings(S); store.set(CAPTIONS_KEY, capS); };
// the captions of a playable song (D1): its caption schedule, kept per build, language, samples manifest and lengths.
// A song of several (a mix, a radio range) is captioned as joined, with the narrator of each song as its steps say
const capMemo = new WeakMap();
function capsOf(sg) {
  const b = sg && sg.build; if (!b) return [];
  const lang = getLang(), files = customFiles, lengths = spokenContext.lengths, m = capMemo.get(b);
  if (m && m.lang === lang && m.files === files && m.lengths === lengths) return m.list;
  let list = [];
  try { list = captionSchedule(b, sg.segmentAt ? { narrator: true } : sg.ctl || {}, lang, files, lengths); } catch (e) { list = []; }
  capMemo.set(b, { lang, files, lengths, list });
  return list;
}
const NO_CAPTIONS = Object.freeze({ rows: [], tag: '', history: [] });
let lastCapHtml = '', lastCapFit = '';
// the stage's size for the captions' fit key, kept by a ResizeObserver (#82: read every frame, it forced a layout right
// after a live build step changed the editor)
let capStage = null;
{
  const wrap = document.getElementById('say') && document.getElementById('say').parentElement;
  if (wrap && typeof ResizeObserver === 'function') new ResizeObserver(() => { capStage = `${wrap.clientWidth}x${wrap.clientHeight}`; }).observe(wrap);
}
// the caption lane's lines fitted in the room it has (the free side of Code over, the stage, a phone): shrunk, then on
// two or three lines, cut with … only at the smallest size (fitCaption, the same rule as the videos). The room mirrors
// the CSS: .say's max-width and padding, the lane at the bottom 3% under a whole-width code
let coLane = { on: false, side: 'left', width: 62 };
const fitMeasure = document.createElement('canvas').getContext('2d');
function fitLane(say) {
  // (the lane sits in the stage's inner box since the layouts, #96: its size from that box, Code over from the stage)
  const wrap = say.parentElement, W = wrap.clientWidth, H = wrap.clientHeight, phone = matchMedia('(max-width: 480px)').matches;
  const co = coLane.on && !!say.closest('.co-on');
  const room = (co && coLane.side !== 'whole' ? W * (100 - coLane.width - 3) / 100 : W - (phone ? 24 : 32)) - 30;
  const rows = [...say.querySelectorAll('.cap-row')], tag = say.querySelector('.cap-tag');
  const tall = co && coLane.side === 'whole' ? H * 0.13 : H * 0.45;
  // (each row may take the height the other rows leave on one line each)
  const one = rows.map(r => parseFloat(getComputedStyle(r).fontSize) * 1.35), room0 = tall - 12 - (tag ? tag.offsetHeight : 0);
  rows.forEach((row, i) => {
    const txt = row.querySelector('.cap-txt'); if (!txt) return;
    const maxH = Math.max(one[i], room0 - one.reduce((a, h, j) => a + (j === i ? 0 : h), 0));
    const cs = getComputedStyle(txt), rs = getComputedStyle(row), fs = parseFloat(cs.fontSize), gap = parseFloat(rs.columnGap) || 0;
    // the speaker beside the text (above it on a phone): icon, label, the hardware light, the step's "> "
    const above = rs.flexWrap === 'wrap', dot = getComputedStyle(row, '::before').content !== 'none';
    const head = above ? 0 : [...row.children].filter(c => c !== txt).reduce((a, c) => a + c.getBoundingClientRect().width + gap, 0) + (dot ? fs * 0.3 + gap : 0);
    const pre = row.dataset.kind === 'step' ? '> ' : '', ls = parseFloat(cs.letterSpacing) / fs || 0;
    const width = (x, f) => { fitMeasure.font = `${cs.fontStyle} ${cs.fontWeight} ${f}px ${cs.fontFamily}`; return fitMeasure.measureText(pre + x).width + (pre + x).length * ls * f; };
    const text = txt.textContent, r = fitCaption(width, text, room - head, fs, { maxH, lh: 1.35 });
    if (r.fs !== fs) txt.style.fontSize = `${r.fs}px`;
    if (r.lines.length > 1 || r.cut) txt.innerHTML = r.lines.map(esc).join(' <br>');
    txt.dataset.fit = `${r.fs} ${r.lines.length}${r.cut ? ' cut' : ''}`;
  });
}
// texts off for the next fast video only (Settings → Video, D7); the fragments menu has its own box
let capsSkipNext = false;
// a link to the "Testi sul palco" card from an export panel
document.addEventListener('click', e => { const a = e.target.closest('[data-fm-caps], [data-cap-link]'); if (!a) return; e.preventDefault(); showTab('impostazioni'); afterSettings(() => setTimeout(() => { const c = settingsCard('#set-captions'); if (c) c.scrollIntoView({ block: 'start' }); }, 80)); });
// a card of Settings by selector: its section opens first (settings-index D9)
function settingsCard(sel) { return settingsPage && settingsPage.reveal ? settingsPage.reveal(sel) : $(sel); }
// a bar of a song in seconds (the fade of a caption, D5)
const barSecOf = (meta, cyc) => { const b = meta && meta.bpm ? +meta.bpm[Math.max(0, Math.min(meta.bpm.length - 1, Math.floor(cyc)))] : 0; return b > 0 ? 240 / b : 2; };
// the voice's name for a caption's tooltip (D12): the speaker, else the system's default voice
const capName = r => (r.kind === 'step' ? '' : r.speaker ? r.speaker[0].toUpperCase() + r.speaker.slice(1) : getLang() === 'it' ? 'Alice' : 'Samantha');
const capLabel = k => t(`capKind:${k}`);
// the "Claude" look's transcript pane (D4, C2): an option of the look, off by default, kept in this browser (and the backup)
const TRANSCRIPT_KEY = 'coding-misk-claude-transcript';
const claudeTranscript = () => !!store.get(TRANSCRIPT_KEY, false);
// oggetto riproducibile: codice + mappa di sezioni e tempo
// fixed: controls that do not come from Compose (RADIO_LIVE for the radio's window and its exports)
function playable(tr, fixed = null) {
  // live build: the code depends on the bar (steps applied up to there), with the latest comment written in
  // a song without steps can build itself too ("Live build" switch): steps derived from its clips
  // Crescendo ignores the song's own steps
  const lv = fixed || liveOf(tr);
  // (the Live build off with code options away from Classic's, profile-options: the song as written, every track from
  // the start, with its comments and technical functions; with Sections, code-lanes, its code of the moment edited in
  // place at each section and clip change)
  let build = tr.kind !== 'composed' ? null : lv.on && lv.style === 'crescendo' && crescendoOf(tr) ? crescendoOf(tr) : hasBuild(tr) ? tr : lv.on ? { ...tr, build: deriveBuild(tr) } : writtenOptions(lv.ctl) ? { ...tr, build: [] } : null;
  const C = lv.ctl, live = build ? liveCode(build, C, { lang: getLang, files: () => customFiles, cols: codeCols, widgets: cwSettings }) : null, now = !!(live && live.now);
  if (live) build = live.build;
  const codeAt = live ? live.codeAt : null, run = live ? live.run : null, standalone = live ? live.standalone : null;
  // a song grown like a live coder can start with its waypoints when it plays without a live build (live-coder-growth)
  const plain = tr.kind === 'composed' && !codeAt && tr.normal === 'waypoints' ? waypointSong(tr) : tr;
  // line names (line-names): the song as written takes the form of its setting too (the live code names its own lines)
  const named = c => (tr.kind === 'composed' ? writeLineNames(c, lineNamesOf(C && C.names, tr), { hints: nameHints(tr), style: C && C.nameStyle === 'track' ? 'track' : 'instrument' }) : c);
  const code = codeAt ? codeAt(0) : tr.kind === 'composed' ? named(compileSong(plain)) : tr.code;
  // the code of the moment has no sections table: the map comes from the code per section
  const meta = parseSong(now ? compileSong(stateAt(build, 0).song) : code);
  if (tr.kind === 'composed') {
    // la mappa del tempo è in "BPM da 4/4": per l'etichetta usiamo i BPM veri delle sezioni
    const v = tr.sections.flatMap(s => [s.bpm ?? 138, s.bpmEnd ?? s.bpm ?? 138]), lo = Math.min(...v), hi = Math.max(...v);
    meta.bpmLabel = lo === hi ? `${lo}` : `${lo}→${hi}`;
  }
  // doc: the song itself (sections and tracks), for its soul (#46)
  // (whole: the song with every track, so the voice instrument's quiet sections stay the same)
  const only = (song, keep) => (keep ? { ...song, tracks: song.tracks.filter(keep), whole: song } : song);
  const codeKeep = tr.kind === 'composed' && !codeAt ? keep => named(compileSong(only(plain, keep))) : null;
  return { id: tr.id, title: tr.title, kind: tr.kind, look: tr.look, code, meta, codeAt, codeKeep, run, standalone, paste: live ? live.paste : null, earlier: live ? live.earlier : null, buses: live && live.buses, fns: live && live.fns, build, ctl: build ? C : null, doc: tr.kind === 'composed' ? build || plain : null };
}

// ---------- brano in modifica ----------
const draft = store.get('coding-misk-draft', null);
let T = prepare(draft && draft.T && (draft.T.sections || draft.T.scenes) ? draft.T : composedTracks()[0] || BUILTIN[0]);
let sel = Math.min(draft ? draft.sel || 0 : 0, T.sections.length - 1);
let tk = Math.min(draft ? draft.tk || 0 : 0, Math.max(0, T.tracks.length - 1));
let dirty = !!(draft && draft.dirty);
let scope = 'track', editPat = null, panelView = store.get('coding-misk-panel', 'one');
// Compose's views (layouts-and-navigation D13): Arrangement opens on the selected track (owner decision 3); every track
// of the section and the section summary stay in the track panel's switch, remembered as before. The first start with
// the views (no Compose entry in coding-misk-section-views yet) opens on the selected track once.
if (!normalizeViews(store.get(VIEWS_KEY, null)).compose) { panelView = 'one'; store.set('coding-misk-panel', panelView); }
let composeViews = null;
// vista dell'arrangiatore: 'sections' (celle per sezione) o 'timeline' (clip liberi); selClip = indice del clip scelto nella timeline
let arrMode = store.get('coding-misk-arr-mode', 'timeline'), selClip = null;
// the growth column of a grown song (timeline-growth D3): hidden (a narrow tab), compact (default) or open
const GROW_VIEWS = ['hidden', 'compact', 'open'];
const GROW_EYES = { hidden: EYE_CLOSED, compact: EYE_HALF, open: EYE_OPEN };
let growView = GROW_VIEWS.includes(store.get('coding-misk-growth-view', 'compact')) ? store.get('coding-misk-growth-view', 'compact') : 'compact';
let look = store.get('coding-misk-look', T.look || 'palco');
if (!PICK_LOOKS.some(([k]) => k === look)) look = 'palco';
// the Video look's live layer and its folders (stage-video), made with the stage; the look drawn while the first picture
// loads
let stageVideo = null, svFolders = null, lookBeforeVideo = null;
// the render style of the stage (widget-render-styles D1, D8): next to the look, the user's own (a song carries none)
const renderOf = v => (RENDERS.some(([k]) => k === v) ? v : 'normal');
let render = renderOf(store.get('coding-misk-render', 'normal'));
// the render of a video or a fragment: 'stage' (the stage's, by default) or a render of its own
const outRender = v => (v && v !== 'stage' ? renderOf(v) : render);
const renderLight = () => (['on', 'off'].includes(store.get('coding-misk-render-light', 'auto')) ? store.get('coding-misk-render-light', 'auto') : 'auto');
// the Density of the renders (denser-renders D8): one value for the stage, the videos, the fragments and the live output
const renderDensity = () => densityOf(store.get(DENSITY_KEY, 'normal'));
// the soul scene (#46) keeps the colours of the last other visual: the app's accents and the colour views' hue
// the fast video's frame being drawn (#53): { info, code, say, soulSrc }, read instead of the live player
let fv = null, exportCtl = null;
let soulOverride = false; // the Soul display's override (#46): the stage shows the soul
let soulBase = look;
// at start the song restored in Compose grows away from the page (pageAway), so the page answers at once: until then
// Compose holds it as written (`pending`); played or exported first, it grows in the page, as playing always did
const growsInCompose = () => { const lv = liveOf(T); return lv.on && lv.style === 'crescendo' && !crescendoCache.has(crescendoKey({ ...T, kind: 'composed' })); };
const heldCompiled = () => ({ ...playable({ ...T, kind: 'composed' }, { ...liveOf(T), on: false }), pending: true });
// growth-in-background (D2): every change in Compose that needs a growth goes the same way as the start. The growth
// known (this page's cache): the song grown at once. Else the song held as written while it grows away (a stored growth
// of this browser first, D6, then the Compose worker), with the growing mark. No worker: grown in the page, as before.
function composeCompiled() {
  if (growsInCompose() && composeAwayOK()) { compiled = heldCompiled(); growComposeAway(); }
  else { stopComposeGrowth(); compiled = playable({ ...T, kind: 'composed' }); }
  renderGrowing();
  return compiled;
}
// Play and export wait for the growth (D2), with the mark on Play: → the grown song, the song as written when the growth
// failed, or null when another song was opened meanwhile. No worker: grown in the page, as before.
let growWait = null, growWaitId = null;
const growWaiters = [];
function grownNow(sg) {
  if (!sg || sg !== compiled || !compiled.pending) return Promise.resolve(sg);
  if (!composeAwayOK()) return Promise.resolve(compiled = playable({ ...T, kind: 'composed' }));
  if (!growWait) {
    growWaitId = compiled.id;
    growWait = new Promise(res => growWaiters.push(() => res(compiled.id === growWaitId && !compiled.pending ? compiled : null)));
    // (a growth not asked yet, the voice context known: asked now)
    if (composeReady && !composeJob) growComposeAway();
  }
  renderGrowing();
  return growWait;
}
// the song in Compose is grown (or failed, or another song is open): Play and export go on
function wakeGrowWait() {
  if (!growWait || (compiled.pending && compiled.id === growWaitId)) return;
  growWait = null;
  for (const f of growWaiters.splice(0)) f();
  renderGrowing();
}
// the growing mark (D3): next to the profiles while the song in Compose grows away, on Play while Play waits for it
function renderGrowing() {
  const lm = document.getElementById('live-growing'), pm = document.getElementById('play-growing');
  if (lm) lm.hidden = !(compiled && compiled.pending && composeJob);
  if (pm) pm.hidden = !growWait;
}
let compiled = growsInCompose() ? heldCompiled() : playable({ ...T, kind: 'composed' });
// the voice instrument's context is known (samples manifest): growths away from the page can start
let composeReady = false;
// stored growths (D6): by the Compose growth key, the voice instrument's context and the growth hash of the code
const growthStore = createGrowthStore({ hash: GROWTH_HASH });
const storedKey = key => `${hashText(key)}${hashText(JSON.stringify(durCtx()))}${GROWTH_HASH}`;
function growComposeAway() {
  if (!compiled.pending) return;
  const tr = { ...T, kind: 'composed' }, key = crescendoKey(tr);
  const current = () => compiled.pending && crescendoKey({ ...T, kind: 'composed' }) === key;
  const done = () => {
    if (!current()) return;
    compiled = playable({ ...T, kind: 'composed' });
    afterGrowth();
  };
  if (crescendoCache.has(key)) return done();
  const skey = storedKey(key);
  growthStore.get(skey).then(c => {
    if (c) return c;
    // (a newer change asks for its own growth)
    if (!current()) return null;
    if (!composeAwayOK()) throw new Error('worker');
    const p = composeAway(skey, { crescendo: { song: tr, opts: crescendoOpts(tr) } }).then(g => { growthStore.put(skey, g); return g; });
    renderGrowing();
    return p;
  }).then(c => { if (!c) return; if (!crescendoCache.has(key)) crescendoPut(key, c); done(); }, e => {
    if (e.message === 'replaced' || !current()) return;
    // no worker: the song grows in the page, as before
    if (e.message === 'worker') { compiled = playable({ ...T, kind: 'composed' }); afterGrowth(); return; }
    // a growth that fails leaves the song as written, and says so
    console.warn('[compose] growth away failed', e.message);
    compiled = { ...compiled, pending: false };
    afterGrowth();
    toast(t('growFailed'));
  }).finally(renderGrowing);
}
// the grown song takes the place of the held one: shown in the editor, or played from the same bar when a change made
// while it played was waiting for it; Play and export waiting go on
function afterGrowth() {
  if (mode === 'track' && ed) {
    if (isPlaying() && !hand && song && song.id === compiled.id && !growWait) playSong(compiled, Math.min(sched().now(), compiled.meta.bars - 1), 'track');
    else if (!isPlaying()) ed.setCode(compiled.codeAt ? codeFor(compiled, 0) : compiled.code);
  }
  renderArranger();
  wakeGrowWait();
  renderGrowing();
}
const saveDraft = () => store.set('coding-misk-draft', { T, sel, tk, dirty });
// a Crescendo build plays a growth span before the written sections (#64)
const growth = () => (compiled && compiled.build && compiled.build.crescendo) || null;
// the song cards draw the library song: their offset stays the Crescendo growth (timeline-growth D1)
const cardGrowBars = () => (growth() ? growth().growth : 0);
// the played song in the arranger's columns (timeline-growth D1): the sections played before the written ones (a
// growth, or the waypoints a song starts with in Classic with the live build off), the written sections, an added
// ending. Every mapping between bars of the played song and the arranger reads it.
const pmaps = new WeakMap();
function playMap(c = compiled) {
  const n = T.sections.length;
  const hit = c && pmaps.get(c); if (hit && hit.n === n) return hit;
  const M = c && c.meta;
  if (!M || !M.sections.length) return { n, pre: 0, G: 0, W: 0, end: 0, bars: 0, ending: null, steps: [], arrSec: i => i, start: k => T.sections.slice(0, k).reduce((a, s) => a + s.bars, 0) };
  const g = c.build && c.build.crescendo;
  let pre = g ? g.sections : Math.max(0, M.sections.length - n);
  if (pre + n > M.sections.length) pre = 0;
  const G = pre ? M.sections[pre].start : 0, last = M.sections[Math.min(M.sections.length, pre + n) - 1], end = last.start + last.len;
  const tail = M.sections.slice(pre + n), ending = tail.length && M.bars > end ? { start: end, bars: M.bars - end, label: tail.map(s => s.label).join(' · ') } : null;
  // the bars where the growth changes (its steps; the waypoint sections of a song without a build)
  let steps = [];
  if (G) steps = c.build && Array.isArray(c.build.build) ? [...new Set(buildSteps(c.build).map(x => x.at).filter(a => a > 0 && a < G))].sort((a, b) => a - b) : M.sections.slice(1, pre).map(s => s.start);
  const m = { n, pre, G, W: end - G, end, bars: M.bars, ending, steps,
    // section of the played song → section of the arranger (-1: in the growth or the added ending)
    arrSec: i => (i < 0 ? i : i >= pre && i < pre + n ? i - pre : -1),
    // the played bar where a written section starts
    start: k => G + T.sections.slice(0, k).reduce((a, s) => a + s.bars, 0) };
  pmaps.set(c, m);
  return m;
}
const growBars = () => playMap().G;
const arrSec = i => playMap().arrSec(i);
const secStart = k => playMap().start(k);
// (the first section starts the song from the top, growth included: Play, Play from this section)
const sceneStart = i => (i > 0 ? secStart(i) : 0);
const SEC = () => T.sections[sel];

// ---------- editor Strudel e trasporto ----------
let ed = null, mode = 'track', evalTimer = 0, song = null, loopIdx = -1, follow = true, seeking = false;
let paused = null; // { id, cyc } quando la musica è in pausa
let ended = null; // id del brano arrivato alla fine da solo
let source = { kind: 'track' };
// code themes (code-themes): the panel's ground and font at once, the theme on the editor as soon as it is there (the
// panel stays hidden until then); they follow the app theme, the look and the full view
const codeThemes = createCodeThemes({ store, full: () => $('#codecol').classList.contains('full') });
globalThis.codingMiskCodeThemes = codeThemes;
const el = document.createElement('strudel-editor');
el.innerHTML = `<!--\n${compiled.code}\n-->`;
// the growing marks (growth-in-background D3): drawn once, shown by renderGrowing
for (const id of ['live-growing', 'play-growing']) { const m = document.getElementById(id); if (m) m.innerHTML = GROWING; }
$('#edhost').appendChild(el);
// a song loaded or "back to this code" is written by the app too: out of the undo history (takeover-pending-edit tk2).
// Set as soon as the editor exists, so the element's own first code is not recorded either (only its "// LOADING"
// placeholder, cleared while it connects, stays in the history)
if (el.editor) el.editor.setCode = code => { const v = el.editor.editor; safeDispatch(v, () => ({ changes: { from: 0, to: v.state.doc.length, insert: code || '' }, annotations: noHistory(v) })); };
const ready = new Promise(res => { const iv = setInterval(() => { if (el.editor) { clearInterval(iv); ed = el.editor; res(ed); } }, 100); });
// code-writing: the code evaluated is the code shown and the hidden tail of the song on air (mixer, hidden voice), by
// hand too (Ctrl+Enter); our helpers (.chan, .crunch), the library and the song's functions are registered once Strudel
// is there (song-functions)
ready.then(() => {
  codeThemes.attach(ed);
  codeThemes.setKnobMarks(knobMarks);
  const plain = ed.evaluate.bind(ed);
  ed.evaluate = async (autostart = true) => {
    // the code shown when evaluated: what a takeover restores when it cannot complete an edit (takeover-pending-edit tk1)
    playedCode = ed.code || ''; framed = false;
    // (knobs-in-note K1: a released knob's new notes read a fresh bus; the notes sounding keep the hand's offset)
    try { liveBus.flushPending(sched() ? sched().now() : Infinity); } catch (e) {}
    globalThis.miskBuses = (song && song.buses) || {}; useFns((song && song.fns) || {});
    globalThis.miskWidgets = widgetGroups();
    renderPrelude();
    try { return await evalInner(autostart); } finally { markMuted(); requestAnimationFrame(markMuted); }
  };
  const evalInner = async autostart => {
    if (!(song && song.run)) {
      evaluatedCode = ed.code || '';
      { const s = sched(); globalThis.miskWidgets.roll = rollContext(song, codeFresh ? codeBar : Math.floor(s ? s.now() : 0), evaluatedCode); }
      return plain(autostart);
    }
    ed.flash();
    // the bar the code is for (the radio's hidden songs change with their own steps): the bar just shown by the
    // player, else the bar playing (code evaluated by hand)
    const s = sched(), bar = codeFresh ? codeBar : Math.floor(s ? s.now() : 0);
    codeFresh = false;
    evaluatedCode = song.run(ed.code || '', bar);
    // pianoroll-one-row D2: the section, the seed and the code start of each line, for the one-row pianorolls
    globalThis.miskWidgets.roll = rollContext(song, bar, evaluatedCode);
    await ed.repl.evaluate(evaluatedCode, autostart);
    if (cwLinks) cwLinks.refresh();
  };
  const iv = setInterval(() => { if (typeof globalThis.register === 'function') { clearInterval(iv); installHelpers({ register: globalThis.register }); installKnob(globalThis.Pattern, { live: liveBus, onSlide: editorKnob, sliderOf: editorKnobInfo }); } }, 100);
  // #79: a widget whose id changes on a line redraws there at once (Strudel's editor kept the old canvas until a pause)
  const iw = setInterval(() => { if (installWidgetDom(globalThis.BlockWidget)) clearInterval(iw); }, 100);
  // #82: no widget of an evaluation placed past the end of the code shown
  const ig = setInterval(() => { if (guardEditorRanges(ed.editor, globalThis)) clearInterval(ig); }, 100);
  // code widgets D4: a scope or spectrum widget reads its line's instrument
  cwLinks = linkAnalysers({ pattern: () => sched() && sched().pattern, now: () => (sched() ? sched().now() : 0), active: () => isPlaying() && /\._(?:scope|spectrum)\(/.test(ed.code || '') });
});
// il REPL carica solo una parte di dirt-samples: carichiamo l'archivio completo (arpy, industrial, glitch, …)
// samples() can appear a little after the editor: wait for it, otherwise the call was skipped and only part of the archive loaded
const whenSamples = () => new Promise(res => { const iv = setInterval(() => { if (typeof globalThis.samples === 'function') { clearInterval(iv); res(globalThis.samples); } }, 100); });
ready.then(whenSamples).then(load => load('github:tidalcycles/dirt-samples')).catch(e => console.error(e));
// the sound guard (#54): a decode that fails ends in an error, not a silent wait; broken sounds play from a stand-in,
// remembered in the browser (the render page of the fast export reads the same register)
guardDecode();
// reverb impulse responses kept per audio context and reused (#82, src/sounds/reverb-cache.js)
if (typeof BaseAudioContext !== 'undefined') installReverbCache({ proto: BaseAudioContext.prototype, generate: reverbGen.generateReverb });
const soundRegister = createRegister({ version: soundfonts.version, store: localStorage });
{ const seen = new Set(), iv = setInterval(() => {
  if (!globalThis.soundMap || !globalThis.soundMap.listen || !globalThis.registerSound) return;
  clearInterval(iv);
  // a sample map's `_base` key (the base path of its files) is not a sound, but Strudel's samples() registers it as one
  // (a sample at "<base><base>" that never decodes): taken out of the sound map whenever a map is loaded
  const dropBase = m => { if (m && '_base' in m) globalThis.soundMap.setKey('_base', undefined); };
  dropBase(globalThis.soundMap.get()); globalThis.soundMap.listen(dropBase);
  guardSounds({ soundMap: globalThis.soundMap, registerSound: globalThis.registerSound, register: soundRegister, now: () => globalThis.getAudioContext().currentTime,
    onReplace: (name, from, to, midi) => { const k = `${name}:${from}→${to}`; if (seen.has(k)) return; seen.add(k);
      if (midi != null) { console.info(`[sounds] ${name} ${from} has no zone for MIDI ${midi}, playing ${to}`); return; }
      // (#82: a part the library is known to break, SOUNDFONT_FIX, such as the vibraphone's top zone, an empty MP3 from C6
      // up: said as such, with its notes; the preload of every zone plays it too)
      const fix = SOUNDFONT_FIX.find(f => f.name === name && f.font === from);
      console.info(fix ? `[sounds] ${name} ${from}${fix.low !== undefined ? ` (MIDI ${fix.low}-${fix.high})` : ''} is a known broken part, playing ${to}` : `[sounds] ${name} ${from} is broken, playing ${to}`); } });
}, 300); }
// what the render page learns (a preload, an export) reaches this page through localStorage
addEventListener('storage', e => { if (e.key === HEALTH_KEY) soundRegister.reload(); });
// campioni personalizzati da public/samples/ (elenco generato dal plugin in vite.config.js)
let custom = [];
ready.then(async () => {
  try {
    const list = await (await fetch('/samples/strudel.json')).json();
    custom = Object.keys(list).filter(k => k !== '_base');
    customFiles = list;
    // the voice instrument's lines play once their samples are known, placed by the measured lengths (npm run voices)
    let lengths = {};
    try { const r = await fetch('/samples/say_lengths.json'); if (r.ok) lengths = await r.json(); } catch (e) {}
    setSpokenContext({ files: list, lengths });
    crescendoCache.clear();
    // (the song of Compose grows again with the new context: away from the page unless it is playing)
    composeReady = true;
    if (compiled.pending || (growsInCompose() && !(mode === 'track' && isPlaying()))) { compiled = heldCompiled(); growComposeAway(); }
    else compiled = playable({ ...T, kind: 'composed' });
    if (mode === 'track' && ed && !isPlaying()) ed.setCode(compiled.codeAt ? codeFor(compiled, 0) : compiled.code);
    cardsReady();
    if (!custom.length) return;
    // (the editor exists before Strudel's prebake defines samples(): wait for it, as the dirt-samples load above does)
    const load = await whenSamples();
    await load('/samples/strudel.json');
    renderTrackPanel(); renderSounds(); syncAll();
  } catch (e) { console.warn('campioni personalizzati non disponibili', e); composeReady = true; growComposeAway(); cardsReady(); }
});
const sched = () => ed && ed.repl && ed.repl.scheduler;
// the links of the scope and spectrum widgets to their lines' instruments (code-widgets D4), made with the editor
let cwLinks = null;
const isPlaying = () => !!(sched() && sched().started);
// the pattern preview of Compose (pattern-preview), made with the track panel below
let preview = null;
// the radio console's preview of a saved pattern (radio-arrangement D9): the same player, riding the radio with the radio
// 12 dB lower; { item, ctx } of the pattern asked, made in createRadio's player below
let radioPreview = null, radioPv = null;
// the FM lab's preview (fm-groove-lab D3): the FM cards of the Sounds tab, made with the sound browser below
let labPreview = null;
// code of a song at a bar, with the tempo of that bar (a live build changes code over time)
// the code the player shows at a bar to evaluate it: the evaluation knows the bar (codeBar, used once)
let codeBar = 0, codeFresh = false;
const codeNow = (sg, bar) => { codeBar = bar; codeFresh = true; return codeFor(sg, bar); };
// (a song without a code of the moment, played as written, gets its code widgets here, at the bar's section: code-widgets D10)
// (#79: the holders of each section remembered, so a widget stays on its line within a section, whatever bar is asked)
const plainMemory = widgetMemory();
const plainWidgets = (sg, bar, c) => {
  const S = cwSettings();
  if (!(S.on && !sg.loop && sg.meta)) return c;
  const at = b => Math.max(0, sg.meta.sectionAt(b)), opts = b => ({ S, bar: b, section: at(b), sections: sg.meta.sections.length, seed: sg.id || '' }), sec = sg.meta.sections[sg.meta.sectionAt(bar)];
  return plainMemory.place(c, opts(bar), { key: `${sg.id || ''}\u0000${JSON.stringify(S)}\u0000${c}`, start: sec ? sec.start : Math.ceil(bar), prep: b => ({ code: c, opts: opts(b) }) });
};
// pianoroll-one-row D2: the bars where a song's code changes (its live build's steps, the fast video's segments) and the
// line keys of the code from each, kept per song
const rollStepMemo = new WeakMap();
function rollStepsOf(sg) {
  let r = rollStepMemo.get(sg);
  if (!r) {
    const bars = sg.meta ? sg.meta.bars : 0, keys = new Map();
    const steps = sg.build ? [...new Set([0, ...buildSteps(sg.build).map(x => x.at).filter(a => a > 0 && a < bars)])].sort((a, b) => a - b) : [0];
    r = { steps, keysAt: at => { if (!keys.has(at)) { let k; try { k = rollKeys(codeFor(sg, at)); } catch (e) { k = new Set(); } keys.set(at, k); } return keys.get(at); } };
    rollStepMemo.set(sg, r);
  }
  return r;
}
// a line typed by hand (not in the code of its step): its code starts at the bar it was first evaluated at in the section
const rollHand = new Map();
// the context of the one-row pianorolls of an evaluation (installWidgets reads globalThis.miskWidgets.roll): the
// section at the bar the code is for, as the stage counts it (index and bounds), the song's seed, the code start of a line
function rollContext(sg, bar, code) {
  const cyc = bar + 1e-6, f = Math.floor(Math.max(0, bar) / 8) * 8, sec = stageSection(cyc) || { start: f, end: f + 8 }, info = stageSectionInfo(cyc);
  const seed = (song && song.id) || '', R = sg && sg.meta && !sg.loop ? rollStepsOf(sg) : null;
  return {
    code, bar, section: info ? info.i : Math.floor(sec.start / 8), start: sec.start, end: sec.end, seed,
    codeStart: key => {
      const at = R ? rollCodeStart(R.steps, bar, key, sec.start, R.keysAt) : null;
      if (at !== null) return at;
      const k = `${seed}\u0000${sec.start}\u0000${key}`;
      if (!rollHand.has(k)) { if (rollHand.size > 500) rollHand.clear(); rollHand.set(k, bar); }
      return Math.max(sec.start, rollHand.get(k));
    },
  };
}
const codeFor = (sg, bar, keep = null) => (sg.run ? c => c : withVisuals)(sg.codeAt ? sg.codeAt(bar, keep) : keep && sg.codeKeep ? sg.codeKeep(keep) : plainWidgets(sg, bar, sg.code)).replace(/setcpm\([^)]*\)/, `setcpm(${+sg.meta.bpm[Math.max(0, Math.min(sg.meta.bars - 1, Math.floor(bar)))].toFixed(2)}/4)`);
// code-widgets D6: the code of a playing song changed only between its equal start and end, in one transaction, so the
// widgets and the lit notes of the lines left as they were stay (a full replacement removes every widget until the
// next evaluation); a new song and hand code keep the full replacement (ed.setCode)
// takeover-pending-edit tk2: the code the app writes (typing frames, steps, a completion, a song loaded) stays out of
// the undo history, so Ctrl+Z by hand undoes only the user's edits and never brings back half-typed code. The
// annotation comes from the editor's own CodeMirror (the transaction's class), not from a second copy.
const noHistory = view => view.state.update({}).constructor.addToHistory.of(false);
// #82: an edit the app writes into an editor broken by widgets past its text (see guardEditorRanges) recovers the editor
// and applies, so the song goes on growing and evaluating; spec() is made again for the recovered state
function safeDispatch(view, spec) {
  try { view.dispatch(spec()); } catch (e) {
    if (!(e instanceof RangeError) || !recoverEditor(view, globalThis)) throw e;
    console.warn('[editor] recovered from', e.message);
    view.dispatch(spec());
  }
}
// cursorEnd (takeover-pending-edit D5, tk4): a cursor inside the replaced range goes to the end of the new text.
// Returns the range of the new text, or null when nothing changed
function setCodeRange(txt, cursorEnd = false) {
  const view = ed && ed.editor;
  if (!view) { if (ed) ed.setCode(txt); return null; }
  const cur = view.state.doc.toString();
  if (cur === txt) return null;
  const n = Math.min(cur.length, txt.length);
  let a = 0; while (a < n && cur.charCodeAt(a) === txt.charCodeAt(a)) a++;
  let b = 0; while (b < n - a && cur.charCodeAt(cur.length - 1 - b) === txt.charCodeAt(txt.length - 1 - b)) b++;
  const insert = txt.slice(a, txt.length - b), sel = view.state.selection.main;
  const inside = cursorEnd && sel.empty && sel.head >= a && sel.head <= cur.length - b;
  safeDispatch(view, () => ({ changes: { from: a, to: cur.length - b, insert }, annotations: noHistory(view), ...(inside ? { selection: { anchor: a + insert.length } } : {}) }));
  markMuted();
  return { from: a, to: a + insert.length };
}
// code-widgets D14: the widget of a muted line (`_$:`) dimmed by a class on its element, set after each evaluation and
// each change of the code; off with the setting
function markMuted() {
  const view = ed && ed.editor;
  if (!view) return;
  const S = cwSettings(), doc = view.state.doc;
  for (const el of view.contentDOM.querySelectorAll('[id*="_widget_"]')) {
    let muted = false;
    if (S.on && S.dim) {
      try {
        let ln = doc.lineAt(view.posAtDOM(el)).number;
        while (ln > 1 && /^\s+\./.test(doc.line(ln).text)) ln--;
        muted = MUTED_LINE.test(doc.line(ln).text);
      } catch (e) {}
    }
    el.classList.toggle('cw-muted', muted);
  }
}
// code-widgets D4, D5: the hidden parameter groups of the widgets, from the settings, the code theme's widget colours
// (code-themes D7) and the panel
// (#82: the panel's width kept by a ResizeObserver: read on each evaluation, right after a live build step changed the
// editor, it forced a layout)
let edhostW = null;
{
  const host = $('#edhost');
  if (host && typeof ResizeObserver === 'function') new ResizeObserver(() => { edhostW = host.clientWidth; }).observe(host);
}
function widgetGroups() {
  const S = cwSettings(), W = codeThemes.current.roles.widget;
  const host = $('#edhost');
  if (edhostW === null && host) edhostW = host.clientWidth;
  return widgetOptions(S, { fg: W.ink, accent: W.a1, accent2: W.a2, muted: W.muted }, host ? edhostW - 72 : 500);
}
// code-widgets D9, D10: at a section boundary without a step the widgets move (a song as written, Classic's past
// sections): the code of the boundary and one evaluation, as a step does. A typing in progress keeps its code: the
// next step brings the widgets
let cwAt = 0;
function widgetTick(sg, s) {
  if (!sg || !sg.meta || hand || resumeTo !== null || typing || typingSoon || freshSoon || sg.loop || !cwSettings().on) return;
  const ahead = s.lastEnd + .1 * s.cps, b = sg.meta.sections.map(x => x.start).filter(x => x > cwAt && x <= ahead).pop();
  if (b === undefined) return;
  cwAt = b;
  const txt = codeNow(sg, b);
  if (txt === (ed.code || '')) { codeFresh = false; return; }
  setCodeRange(txt); ed.evaluate();
}
// keeps the point being edited in view: #edhost scrolls, not CodeMirror's own scroller
// code-follow: the "Follow edits" toggle, and a pause after the person scrolls the panel by hand
const FOLLOW_PAUSE_MS = 10000;
let followOn = store.get('coding-misk-code-follow', true) !== false, followUntil = 0, followIdx = 0, followTimer = null;
const followPaused = () => followOn && Date.now() < followUntil;
function followSync() {
  const b = document.getElementById('code-follow'); if (!b) return;
  const p = followPaused();
  if (!b.firstChild) b.innerHTML = FOLLOW;
  b.setAttribute('aria-pressed', followOn); b.classList.toggle('paused', p);
  b.title = !followOn ? t('followTipOff') : p ? t('followTipPaused') : t('followTipOn');
}
function followPause() {
  if (!followOn) return;
  if (glide) { cancelAnimationFrame(glide); glide = null; } // a glide in flight must not fight the reader
  followUntil = Date.now() + FOLLOW_PAUSE_MS;
  clearTimeout(followTimer); followTimer = setTimeout(followSync, FOLLOW_PAUSE_MS + 20);
  followSync();
}
// (#82: the geometry is read in CodeMirror's own measure phase, after the layout it makes anyway, once per frame; read
// right after each typing frame's edit it forced a second layout of the editor every frame)
let followHost = null;
const followMeasure = { key: 'coding-misk-follow', i: 0, read: view => {
  const host = followHost && followHost.isConnected ? followHost : (followHost = $('#edhost'));
  if (!host) return null;
  // lineBlockAt works for lines CodeMirror has not drawn yet (below the window), coordsAtPos does not
  const blk = view.lineBlockAt(Math.min(followMeasure.i, view.state.doc.length)), box = host.getBoundingClientRect();
  return { host, top: view.documentTop + blk.top, bottom: view.documentTop + blk.bottom, box, scroll: host.scrollTop };
}, write: m => {
  if (!m) return;
  // the visible part of the panel: it can run below the window
  const top = Math.max(m.box.top, 0), bottom = Math.min(m.box.bottom, innerHeight);
  // glide there (live-typing): about 0.3 s, eased; a new target replaces the old one
  if (m.top < top + 8 || m.bottom > bottom - 8) glideTo(m.host, m.scroll + m.top - top - (bottom - top) / 3);
} };
function followScroll(i) {
  const view = ed && ed.editor;
  if (!view) return;
  followMeasure.i = i;
  try { view.requestMeasure(followMeasure); } catch (e) {}
}
function followEdit(a, b) {
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  followIdx = i;
  if (!followOn || followPaused()) return;
  followScroll(i);
}
let glide = null;
function glideTo(host, y) {
  const from = host.scrollTop, t0 = performance.now();
  if (glide) cancelAnimationFrame(glide);
  const step = now => { const k = Math.min(1, (now - t0) / 300), e = k * k * (3 - 2 * k); host.scrollTop = from + (y - from) * e; glide = k < 1 ? requestAnimationFrame(step) : null; };
  glide = requestAnimationFrame(step);
}
// live build in progress: steps already in the editor, and the edit being typed towards the next step
// typingSoon: the typing of the next step being planned in a task of its own; freshSoon: a radio window whose code goes
// into the editor in a task of its own (#82)
let built = 0, typing = null, typingSoon = null, freshSoon = null;
// hand live coding (#20): the user typed in the code during a live build. Steps, comments and the stop at the end
// wait until "resume live build"; the user's code plays meanwhile. resumeTo: the bar where the build takes over again.
let hand = false, lastHand = null, resumeTo = null, handFrom = 0;
// takeover-pending-edit: the code shown at the last evaluation (the code playing), and whether the editor shows a
// typing frame written since then
let playedCode = null, framed = false;
// code-over-visual: the code last evaluated (the lit tokens map its haps' places to the code shown), the line being typed
// by the app ({ line, col, editing } from the typing plan, D5) and the last key typed by hand
let evaluatedCode = '', typingCursor = null, handKeyAt = -1e9;
// for browser checks (voice-track-tuning): the code last evaluated, its hidden tail included (the voices' code may be hidden)
globalThis.codingMiskEvaluated = () => evaluatedCode;
// resume from the bar where the user took over (default) or from where the song has got to meanwhile
let handFromHere = store.get('coding-misk-hand-from', true) !== false;
// typing speed of the code that types itself (live-typing): slow, normal, fast
const typingSpeed = () => TYPING_SPEEDS[store.get('coding-misk-typing', null) || (song && song.ctl && song.ctl.typing) || 'normal'] || 1;
// a typing towards `to` that may start at `from0` (cycles) and must end at `end`: it starts as late as it can while
// typing at a person's speed, faster when it does not fit
// human (human-typing, a step of the live build in the Live coder profile): first a listening pause, then the typing at a
// person's pace ends at the step; when time is short the pause shrinks first
// force: how many new lines may be pasted whole when the typing does not fit (the live build's paste rule)
function makeTyping(text, to, from0, end, cps, human = false, stretch = null, force = Infinity, earlier = null) {
  const avail = Math.max(.2, (end - from0) / cps), listenMin = human ? Math.min(avail * .5, 2) : 0;
  // (voiceAside, voice-track-tuning D9: voice lines new at the step never take typing time from the other edits)
  const plan = typingPlan(text, to, { speed: typingSpeed(), max: Math.max(.2, avail - listenMin), style: human ? 'human' : 'exact', seed: (song && song.id) || '', mistakes: typingMistakes(), stretch, force, earlier, voiceAside: true });
  const listen = human ? Math.max(listenMin, Math.min(avail * .2, avail - plan.total)) : 0;
  // sg: the song the typing belongs to (a takeover completes it only on that song, takeover-pending-edit)
  return { plan, start: Math.max(from0 + listen * cps, end - plan.total * cps), cps, shown: '', sg: song };
}
// for browser checks (takeover-pending-edit): the edit being typed (the resume's first), whether its typing has shown a
// frame yet, and the text it types towards
globalThis.codingMiskEdit = () => { const T = resumeTo || typing; return T ? { started: T.shown !== '', to: T.plan.frame(Infinity) } : null; };
const typingHuman = () => !!(song && song.ctl && song.ctl.typist === 'human');
// typing mistakes on (typing-mistakes); a stretch of typing is 16 bars, so app and video draw the same mistake rate
const typingMistakes = () => !(song && song.ctl && song.ctl.mistakes === 'off');
const stretchOf = bar => Math.floor(bar / 16);
// (#82: the typing shows at most 30 frames a second: each frame edits the editor, and every edit is a layout of the
// panel; at 60 the typing took most of a slow computer's time)
const TYPE_FRAME_MS = 1000 / 30 - 2;
function typeFrame(T, cyc) {
  if (cyc < T.start) return;
  const tNow = performance.now();
  if (T.frameAt !== undefined && tNow - T.frameAt < TYPE_FRAME_MS) return;
  T.frameAt = tNow;
  const at = (cyc - T.start) / T.cps, txt = T.plan.frame(at);
  typingCursor = T.plan.cursor ? T.plan.cursor(at) : null;
  // for browser checks (typing-mistakes): whether a mistake is on screen now
  globalThis.codingMiskTyping = { mistake: !!(T.plan.stats && T.plan.stats.wrong.some(([a, b]) => at >= a && at < b)), stats: T.plan.stats ? { mode: T.plan.stats.mode, typos: T.plan.stats.typos, minds: T.plan.stats.minds, words: T.plan.stats.words } : null };
  if (txt !== T.shown) { const prev = T.shown || ed.code || ''; T.shown = txt; setCodeRange(txt); framed = true; followEdit(prev, txt); }
}
function liveBuild(sg, s, cyc) {
  const steps = buildSteps(sg.build), next = steps[built];
  if (!next) return;
  // Strudel schedules ahead from lastEnd, so the new code is evaluated when the next query is about to reach the
  // step's bar: everything from the bar on comes from the new code. The edit may be typed from half a bar after the
  // previous step; only the line of the section that plays at the step is typed, the other sections' lines change at once
  const due = s.lastEnd + .1 * s.cps >= next.at;
  // (#82: the typing of the next step is planned in a task of its own, not in the frame: after a big step, such as a
  // Classic transition bringing in the next song's code, its plan took 40 ms with the CPU slowed 4 times, on top of the
  // frame and the layout of the new code. A plan still waiting when the step is due is dropped: the step's code goes in
  // at once, as it does when there is no time to type it)
  if (!typing && !due) {
    if (typingSoon && typingSoon.sg === sg && typingSoon.at === next.at) return;
    const me = typingSoon = { sg, at: next.at };
    const plan = () => {
      if (typingSoon !== me) return;
      typingSoon = null;
      const s2 = sched();
      if (song !== sg || typing || !s2 || !isPlaying() || hand || resumeTo !== null || freshSoon) return;
      const st = buildSteps(sg.build), nx = st[built];
      if (!nx || nx.at !== me.at || s2.lastEnd + .1 * s2.cps >= nx.at) return;
      // (#82: the paste rule's decisions up to the step made a slice at a time first, each in a task of its own: a window
      // made anew late in a long song, after a pause or a console change, made them all here, 300 ms with the CPU
      // slowed 4 times, and the scheduler skipped its windows. The plan waits for them; a step due meanwhile goes in at
      // once, as when there is no time to type it)
      if (sg.paste && sg.paste.upTo && !sg.paste.upTo(nx.at, 8)) { typingSoon = me; setTimeout(plan, 0); return; }
      const prevAt = built > 0 && st[built - 1] ? st[built - 1].at : -Infinity, to = codeFor(sg, nx.at);
      typing = makeTyping(settleOthers(ed.code || '', to, nx.at), to, Math.max(s2.now(), prevAt + .5), nx.at - .2 * s2.cps, s2.cps, typingHuman(), stretchOf(nx.at), sg.paste ? sg.paste(nx.at) : Infinity, sg.earlier ? sg.earlier(nx.at) : null);
    };
    setTimeout(plan, 0);
    return;
  }
  if (!due) { typeFrame(typing, cyc); return; }
  typing = null; typingSoon = null; built = steps.filter(x => x.at <= next.at).length;
  // (#82: the step's code holds the widgets of its bar, so the section boundaries up to it are done: widgetTick in the
  // same tick must not write an earlier bar's code over the step's)
  cwAt = Math.max(cwAt, next.at);
  // (#82: the editor's change in this frame, the evaluation in a task of its own right after it: together, with the
  // frame's layout, they made one long task of 90 to 150 ms with the CPU slowed 4 times. The step is due 0.1 cycle
  // before its bar, so a task later is still in time; a song stopped or changed, or code changed, in between is not
  // evaluated here)
  const t0 = performance.now(), txt = codeNow(sg, next.at);
  setCodeRange(txt);
  const t1 = performance.now();
  setTimeout(() => {
    if (song !== sg || !isPlaying() || (ed.code || '') !== txt) return;
    codeBar = next.at; codeFresh = true;
    const t2 = performance.now();
    ed.evaluate();
    lastStepMs = t1 - t0 + performance.now() - t2;
  }, 0);
}
// (the main thread's cost of the last step, for the radio's entry of a console change, console-add-ahead D2)
let lastStepMs = 0;
// the Decode tab (track-to-code D13, level A): the next change the model shows is typed with the bar as its deadline
// and evaluated on the bar; a change that does not fit is pasted, as everywhere
let decodeTab = null, decodeNext = null, decodeSwap = null;
// the level switch while a decoded track plays (playback spec: Level switch): the other level's song takes over at a
// bar with that bar's code whole; an option or the sounds changed in level B the same way (from the next bar)
function decodeSwapTick(s) {
  if (!decodeSwap || s.lastEnd + .1 * s.cps < decodeSwap.at) return false;
  const w = decodeSwap;
  decodeSwap = null; decodeNext = null; typing = null;
  song = w.sg; built = w.sg.build ? buildSteps(w.sg.build).filter(x => x.at <= w.at).length : 0;
  source = { kind: 'decode', name: w.sg.title, level: w.level || '' }; renderSource();
  setCodeRange(codeNow(w.sg, w.at)); ed.evaluate();
  if (w.done) w.done();
  return true;
}
function decodeBuild(s, cyc) {
  if (!decodeTab || hand || resumeTo !== null) return;
  if (!decodeNext) {
    const n = decodeTab.next(cyc, playedCode !== null ? playedCode : ed.code || '');
    if (!n) return;
    decodeNext = n;
    typing = makeTyping(ed.code || "", n.code, cyc, n.at - .2 * s.cps, s.cps, typingHuman(), stretchOf(n.at), Infinity, null);
  }
  const due = s.lastEnd + .1 * s.cps >= decodeNext.at;
  if (!due) { typeFrame(typing, cyc); return; }
  const n = decodeNext;
  decodeNext = null; typing = null;
  song = n.sg; setCodeRange(n.code); ed.evaluate();
}
// starts a decoded track's code at a cycle (D12): the scheduler from that cycle, then the audio time it plays it
async function decodePlay({ cycle, sg, code, level }) {
  if (radio && radio.on) radio.stopped();
  if (preview) preview.stop();
  setHand(false); resumeTo = null; paused = null; typing = null; decodeNext = null; decodeSwap = null;
  // level B: the song grows with "Follow the song" (D13, D18): the player's live build types each change before its bar
  built = sg.build ? buildSteps(sg.build).filter(x => x.at <= Math.floor(cycle)).length : 0;
  initAudioOnce();
  await ready;
  await initAudioOnce();
  ed.stop();
  song = sg; mode = 'decode';
  source = { kind: 'decode', name: sg.title, level: level || t('dcLive') }; renderSource();
  ed.setCode(code);
  sched().lastEnd = cycle;
  await ed.evaluate();
  updateShare();
  const s = sched();
  return { time: (cycle - s.num_cycles_at_cps_change) / s.cps + s.seconds_at_cps_change + (Number.isFinite(s.latency) ? s.latency : 0.1) };
}

// ---------- hand live coding (#20) ----------
function setHand(on) {
  hand = on;
  $('#hand-tag').hidden = !on; $('#hand-resume').hidden = !on; $('#hand-save').hidden = !on; $('#hand-from-wrap').hidden = !on; $('#hand-from').setAttribute('aria-pressed', handFromHere);
  document.body.classList.toggle('by-hand', on);
}
// a character typed or deleted, a paste, a cut or a drop in the code during a live build: the user takes over
function takeOver() {
  if (hand || !song || !song.build || !(isPlaying() || (radio && radio.paused))) return;
  completeTyping();
  typing = null; resumeTo = null;
  const s = sched(); handFrom = Math.floor(s ? s.now() : 0);
  setHand(true);
}
// takeover-pending-edit D1, D2, tk1: before the user's key, paste, cut or drop applies, the edit being typed (the
// resume's first) is completed with the text it types towards; a typing that has not shown a frame leaves the code
// playing as it is; a typing frame on screen without a usable typing (another song, the editor changed under it) goes
// back to the code playing. Not evaluated (D3); the lines written flash briefly (tk3)
function completeTyping() {
  const T = resumeTo || typing, code = (ed && ed.code) || '';
  let txt = null;
  if (T && T.sg === song && T.shown && code === T.shown) txt = T.plan.frame(Infinity);
  else if (framed && playedCode !== null) txt = playedCode;
  framed = false;
  if (txt === null || txt === code) return;
  const r = setCodeRange(txt, true);
  if (r) flashLines(r.from, r.to);
}
// tk3: the lines a completion wrote, lit for about a second in the code theme's flash colour (none with reduced motion);
// a layer over the code, so the user's key and CodeMirror's redraws do not cut it short
function flashLines(from, to) {
  const view = ed && ed.editor;
  if (!view || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try {
    const sc = view.scrollDOM, a = view.lineBlockAt(from), b = view.lineBlockAt(Math.min(to, view.state.doc.length));
    const box = sc.getBoundingClientRect(), top = view.documentTop - box.top + sc.scrollTop;
    const el = document.createElement('div');
    el.className = 'takeover-flash';
    el.style.top = `${top + a.top}px`; el.style.height = `${Math.max(b.bottom - a.top, 4)}px`;
    // as wide as the code: #edhost scrolls sideways past the scroller's own box when lines are long
    el.style.width = `${Math.max(sc.clientWidth, sc.scrollWidth, view.contentDOM.getBoundingClientRect().right - box.left)}px`;
    sc.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  } catch (e) {}
}
const editKey = e => !e.ctrlKey && !e.metaKey && !e.altKey && (e.key.length === 1 || ['Backspace', 'Delete', 'Enter', 'Tab'].includes(e.key));
$('#edhost').addEventListener('keydown', e => { if (editKey(e)) { takeOver(); handKeyAt = performance.now(); } }, true);
for (const ev of ['paste', 'cut', 'drop']) $('#edhost').addEventListener(ev, takeOver, true);
// resume: keep the user's code, type back to the song's code at the next bar, then the steps go on
function resumeHand() {
  if (!hand) return;
  const s = sched();
  lastHand = ed.code || '';
  try { sessionStorage.setItem('coding-misk-hand', lastHand); } catch (e) {}
  renderHandLast();
  setHand(false);
  if (!song || !s || !isPlaying()) { resumeTo = null; return; }
  const cyc = s.now(), bar = Math.ceil(cyc + .05);
  // from where I was: the song goes back to the bar where the user took over, with the code it had there
  if (handFromHere) {
    const target = Math.min(handFrom, Math.max(0, song.meta.bars - 1));
    resumeTo = { bar, target, ...makeTyping(ed.code || '', codeFor(song, target), cyc, bar - .2 * s.cps, s.cps) };
    return;
  }
  // the radio: when the song on air ended by hand, the next song starts on the next bar
  if (mode === 'radio' && radio && radio.afterHand(bar)) return;
  // Compose past the end of the song: start again from the top
  if (bar >= song.meta.bars) { playSong(song, 0, mode); return; }
  resumeTo = { bar, ...makeTyping(ed.code || '', codeFor(song, bar), cyc, bar - .2 * s.cps, s.cps) };
}
function resumeBuild(sg, s, cyc) {
  const r = resumeTo, due = s.lastEnd + .1 * s.cps >= r.bar;
  if (!due) { typeFrame(r, cyc); return; }
  resumeTo = null; typing = null;
  if (r.target !== undefined) { playSong(sg, r.target, mode); return; }
  built = sg.build ? buildSteps(sg.build).filter(x => x.at <= r.bar).length : 0;
  setCodeRange(codeNow(sg, r.bar)); ed.evaluate();
}
// the hidden code under the panel (code-writing): the helpers and the tail that play with the code shown
function renderPrelude() {
  const sg = (isPlaying() && song) || compiled, code = (ed && ed.code) || (sg && sg.code) || '', all = sg && sg.standalone ? sg.standalone(code) : '';
  const at = all.indexOf(code), hidden = at < 0 ? '' : `${all.slice(0, at)}// … ${t('preludePanel')} …${all.slice(at + code.length)}`;
  $('#prelude').hidden = !hidden; $('#prelude-code').textContent = hidden;
}
function renderHandLast() {
  $('#hand-last').hidden = !lastHand;
  $('#hand-last-code').textContent = lastHand || '';
}
$('#hand-resume').addEventListener('click', resumeHand);
const toggleHandFrom = () => { handFromHere = !handFromHere; store.set('coding-misk-hand-from', handFromHere); $('#hand-from').setAttribute('aria-pressed', handFromHere); };
$('#hand-from').addEventListener('click', toggleHandFrom);
$('#hand-from-lbl').addEventListener('click', toggleHandFrom);
$('#hand-copy').addEventListener('click', () => { try { navigator.clipboard.writeText(copiedCode(lastHand || '')).then(() => toast(t('copied')), () => toast(t('copyNo'))); } catch (e) { toast(t('copyNo')); } });
$('#hand-back').addEventListener('click', async () => {
  if (!lastHand || !song || !isPlaying()) return;
  typing = null; resumeTo = null; handFrom = Math.floor(sched().now()); setHand(true);
  ed.setCode(lastHand); await ed.evaluate();
});
try { lastHand = sessionStorage.getItem('coding-misk-hand'); } catch (e) {}
// save the code written by hand as a new version of the song (#33): a code song of the user's, linked to the
// original, which stays as it is. In the radio the code is cropped to the song on air.
function saveVersion(code) {
  if (!code || !code.trim()) return;
  let from = null, origin = null;
  if (mode === 'radio' && radio && radio.on) {
    const st = radio.state, it = st.stream[st.onAir], sg = radio.steering.song;
    code = cropCode(code, it.start, it.start + it.bars);
    origin = { id: sg.id, title: sg.title, look: look, style: sg.style, tags: sg.tags };
  } else if (mode === 'track') origin = { id: T.id, title: T.title, look: T.look, style: T.style, tags: T.tags };
  else if (song) { const c = libraryCards().find(x => x.tr.id === song.id); origin = { id: song.id, title: song.title, look: c && c.tr.look, style: c && c.tr.style, tags: c && c.tr.tags }; }
  if (!origin) return;
  from = origin.id;
  const n = user.codeSongs.filter(v => v.from === from).length + 2;
  const v = { id: `v-${Date.now().toString(36)}`, title: `${origin.title} · v${n}`, code, look: origin.look, from, fromTitle: origin.title, version: n, created: new Date().toISOString(),
    ...(origin.style ? { style: origin.style } : {}), ...(origin.tags ? { tags: origin.tags } : {}) };
  user.codeSongs.push(v); saveLibrary(); cards = []; renderSongs();
  toast(t('handSaved', { title: v.title }));
}
$('#hand-save').addEventListener('click', () => saveVersion(ed.code || ''));
$('#hand-save-last').addEventListener('click', () => saveVersion(lastHand || ''));
renderHandLast();

// Strudel carica i worklet audio (supersaw, rumore, effetti) solo al primo mousedown.
// Li inizializziamo noi dentro il gesto dell'utente, così funziona anche da tastiera.
let audioInit = null;
function initAudioOnce() {
  // the master limiter's worklet (level-headroom) loads with the others, before the first note
  if (!audioInit && typeof globalThis.initAudio === 'function') audioInit = globalThis.initAudio().then(() => { try { guardDuck(globalThis.getSuperdoughAudioController()); } catch (e) {} return loadLimiter(globalThis.getAudioContext()); }).catch(e => { audioInit = null; console.error(e); });
  return audioInit;
}

// Riproduce un brano dalla posizione "bar" (anche frazionaria): lo scheduler di Strudel riprende
// da lastEnd, quindi basta impostarlo prima di avviare. Il tempo lo gestisce transport() battuta per battuta.
async function playSong(sg, bar = 0, as = 'free', opts = {}) {
  const { keepHand = false } = opts;
  if (seeking) return;
  // (the song in Compose still growing: Play waits for it; a bar of the song as written moves past the growth span)
  const held = !!(sg && sg === compiled && compiled.pending);
  sg = await grownNow(sg);
  if (!sg || seeking) return;
  if (held && bar > 0 && sg.build && sg.build.crescendo) bar += sg.build.crescendo.growth;
  seeking = true; followClear();
  try {
    if (as !== 'radio' && radio && radio.on) radio.stopped();
    initAudioOnce();
    await ready;
    await initAudioOnce();
    const m = sg.meta;
    bar = Math.max(0, Math.min(m.bars - .01, bar));
    paused = null; song = sg; mode = as;
    source = as === 'track' ? { kind: 'track' } : as === 'radio' ? { kind: 'radio', name: sg.title } : { kind: 'song', name: sg.title, id: sg.id };
    renderSource();
    ed.stop();
    typing = null; built = sg.build ? buildSteps(sg.build).filter(x => x.at <= bar).length : 0; cwAt = bar;
    // spoken comments load the first time they play, too late for that hit: those of the first 4 bars from the play
    // position are loaded before it starts (a radio window: at most ~100 ms; Compose, also a seek: at most COLD_WAIT,
    // narrator-caption-sync D6), the rest one at a time in bar order (#82)
    radioWin = sg;
    if (opts.voices) await voicesFirst(opts.voices, bar);
    else if (sg.build) { let list = []; try { list = voicesAt(sg.build, sg.segmentAt ? { narrator: true } : sg.ctl || {}, getLang(), customFiles); } catch (e) { list = []; } await voicesFirst(list, bar, COLD_WAIT); }
    if (hand && keepHand) { song = sg; sched().lastEnd = bar; await ed.evaluate(); return; }
    setHand(false); resumeTo = null;
    ed.setCode(codeNow(sg, bar));
    sched().lastEnd = bar;
    if (loopIdx >= 0) loopIdx = m.sectionAt(bar);
    if (as === 'track') { const k = arrSec(m.sectionAt(bar)); if (k >= 0) selectScene(k); }
    await ed.evaluate();
    updateShare();
  } finally { seeking = false; }
}
async function play() {
  initAudioOnce();
  await ready;
  await initAudioOnce();
  // a brano finito si riparte dall'inizio, altrimenti dalla sezione selezionata
  if (mode === 'track' && !isPlaying()) { const from = ended === compiled.id ? 0 : sceneStart(sel); ended = null; return playSong(compiled, from, 'track'); }
  paused = null;
  await ed.evaluate();
  updateShare();
}
function pause() {
  if (!isPlaying()) return;
  // the radio keeps its own pause (session, window and bar)
  if (mode === 'radio' && radio && radio.on) { radio.pause(); return; }
  paused = { id: song ? song.id : null, cyc: sched().now() };
  ed.stop();
}
function resume() {
  const p = paused;
  if (p && song && p.id === song.id) return playSong(song, p.cyc, mode, { keepHand: true });
  paused = null;
  return play();
}
// ---------- the bar's source (play-source) ----------
// the bar controls what it last started, whatever tab is open (D1): the Decode file is in the bar when it plays or was
// the last thing started; the stage still shows a file open in the tab while nothing plays (decodeShown)
const decodeInBar = () => !!(decodeTab && decodeTab.open && (decodeTab.playing || mode === 'decode'));
const decodeShown = () => !!(decodeTab && decodeTab.open && (decodeTab.playing || mode === 'decode' || (curTab === 'decode' && !isPlaying() && !paused && !(radio && radio.paused))));
// nothing plays and nothing is paused (the radio's and the Decode file's pause included)
const allStill = () => !isPlaying() && !paused && !(radio && radio.paused) && !(decodeTab && (decodeTab.playing || decodeTab.paused));
// with the radio stopped and still the source, Play starts a new session (D1)
const togglePlay = () => decodeInBar() ? decodeTab.toggle() : isPlaying() ? pause() : radio && radio.paused ? radio.resume() : paused ? resume() : mode === 'radio' && radio && !radio.on ? radio.begin() : play();
async function stop() { if (decodeTab && (decodeTab.playing || mode === 'decode')) decodeTab.stop(); await ready; paused = null; ed.stop(); liveBus.zeroAll(10); setHand(false); resumeTo = null; if (radio && radio.on) radio.stopped(); }
// the bar's Stop: the radio's own stop (the session ends, a recording stops), the Decode file back to its start, as the
// tabs' Stop did (D1)
function barStop() {
  if (mode === 'radio' && radio && radio.on) return radio.end();
  if (decodeInBar()) decodeTab.stopToStart();
  return stop();
}
// the tab the bar's source comes from (D1)
function sourceTab() {
  if (decodeInBar() || mode === 'decode') return 'decode';
  if (mode === 'radio') return 'radio';
  if (mode === 'track') return 'componi';
  if (mixActive() || (queue && queue.current !== null && queue.current === currentSongId())) return 'playlist';
  return { song: 'brani', pattern: 'pattern', lesson: 'lezioni', sound: 'suoni' }[source.kind] || null;
}
// a Decode file that sounds stops before another object takes the bar (D3)
const leaveDecode = () => { if (decodeTab && (decodeTab.playing || mode === 'decode')) decodeTab.stopToStart(); };
// the object of a tab (D3): its name, whether it is the bar's source, and what «Suona questo» does; null for tabs
// without one (lists with their own keys, previews, settings)
function tabObject(tab = curTab) {
  if (tab === 'componi') return { tab, id: 'sc-here-play', name: T.title, isSource: () => mode === 'track', play: () => { leaveDecode(); ended = null; return playSong(compiled, 0, 'track'); } };
  if (tab === 'decode') return decodeTab && decodeTab.open ? { tab, id: 'dc-play', name: decodeTab.title, isSource: decodeInBar, play: () => decodeTab.play() } : null;
  if (tab === 'playlist') {
    const l = playlistsTab && playlistsTab.current;
    if (!l || !l.songs.some(id => (isSession(id) ? !!playlists.session(id) : cardIndex(id) >= 0))) return null;
    return { tab, id: 'pl-play', name: l.name, isSource: () => !!(queue && queue.listId === l.id && sourceTab() === 'playlist'), play: () => { leaveDecode(); playQueue(l.id, l.songs.slice()); } };
  }
  if (tab === 'radio') return radio ? { tab, id: 'radio-start', name: t('tabRadio'), isSource: () => mode === 'radio' && !decodeInBar() && radio.on, play: () => { leaveDecode(); radio.begin(); } } : null;
  if (tab === 'pattern') {
    const it = patternsTab && patternsTab.selected;
    if (!it) return null;
    const uid = () => (song && song.loop ? (loopNext ? loopNext.p.uid : song.uid) : null);
    return { tab, attr: 'data-pn-toggle', name: it.name, isSource: () => mode === 'free' && source.kind === 'pattern' && uid() === it.uid, play: () => { leaveDecode(); patternsTab.playSelected(); } };
  }
  return null;
}
const tabName = tab => { const b = $(`.tab[data-tab="${tab}"]`); return b ? b.textContent.trim() : tab; };
// «Suona questo» (and the bar's «Suona da qui», and Space with nothing playing): the tab's object takes the bar
function playFrom(tab) {
  const o = tabObject(tab);
  if (!o || (o.isSource() && !allStill())) return;
  initAudioOnce();
  return o.play();
}
// the block in the tab (D3): the button while the object does not sound from the bar, else its name and state there
const EQ = '<span class="ph-eq" aria-hidden="true"><i></i><i></i><i></i></span>';
function playHereHtml(tab) {
  const o = tabObject(tab);
  if (!o) return '';
  if (o.isSource() && !allStill()) {
    const on = isPlaying() || !!(decodeTab && decodeTab.playing && o.tab === 'decode');
    if (PH_CTL[tab]) return phControls(tab, o, on);
    return `<div class="ph-on" role="status"><span class="lbl">${esc(t('phInBar'))}</span><b class="ph-name">${esc(o.name)}</b><span class="ph-state${on ? ' on' : ''}">${on ? EQ : ''}${esc(t(on ? 'phPlaying' : 'phPaused'))}</span></div>`;
  }
  const now = !allStill() && !o.isSource() ? pbTitle : '';
  return `<button class="btn primary ph-play" ${o.attr || `id="${o.id}"`} data-ph-play="${tab}" title="${esc(t('phPlayTip', { name: o.name }))}">${iconLabel(PLAY, t('phPlay'))}</button>${now ? `<span class="hint ph-hint">${esc(t('phReplaces', { name: now }))}</span>` : ''}`;
}
// the section's own transport (ly: section transport controls): in Compose, Radio and Decode, while what plays in the
// bar is that section's, small icon keys take the place of «Play this», with the playing mark and no label; each key
// does what the bar's key does for that source, so the two stay in step (both drawn from the same state)
const PH_CTL = { componi: ['toggle', 'stop'], radio: ['prev', 'toggle', 'stop', 'next'], decode: ['back', 'toggle', 'stop', 'fwd'] };
function radioPastFirstBar() {
  const rs = radio && radio.on ? radio.state : null, it = rs && rs.stream[rs.onAir];
  if (!it) return false;
  const cyc = isPlaying() && mode === 'radio' ? sched().now() : rs.paused !== undefined ? rs.paused : it.start;
  return cyc - it.start >= 1;
}
function phControls(tab, o, on) {
  const key = (k, icon, label, off = false) => `<button class="btn ph-key" data-ph-ctl="${k}" data-ph-tab="${tab}" aria-label="${esc(label)}" title="${esc(label)}"${off ? ' disabled' : ''}>${icon}</button>`;
  const dec = tab === 'decode' && decodeTab, grid = !!(dec && decodeTab.hasGrid);
  const keys = PH_CTL[tab].map(k => {
    if (k === 'toggle') return key(k, on ? PAUSE : PLAY, t(on ? 'phPause' : 'phResume'));
    if (k === 'stop') return key(k, STOP, t('phStop'));
    if (k === 'next') return key(k, NEXT, t('phNext'), !!(radio && radio.paused));
    // the radio has no earlier song to go back to: Previous starts the song on air again, as the bar's does, once it
    // is past its first bar (always there, disabled before, so the strip keeps its width: fix-30)
    if (k === 'prev') return key(k, PREV, t('phRestart'), !radioPastFirstBar());
    if (k === 'back') return key(k, ARROW_LEFT, t('phBarBack'), !grid);
    if (k === 'fwd') return key(k, ARROW_RIGHT, t('phBarFwd'), !grid);
    return '';
  }).join('');
  const state = `<span class="ph-state${on ? ' on' : ''}" role="img" aria-label="${esc(t(on ? 'phPlaying' : 'phPaused'))}" title="${esc(t(on ? 'phPlaying' : 'phPaused'))}">${on ? EQ : '<span class="ph-eq ph-eq-still" aria-hidden="true"><i></i><i></i><i></i></span>'}</span>`;
  return `<div class="ph-ctl" role="group" aria-label="${esc(t('phCtlGroup', { name: o.name }))}">${keys}${state}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-ph-ctl]');
  if (!b || b.disabled) return;
  const k = b.dataset.phCtl;
  if (k === 'toggle') togglePlay();
  else if (k === 'stop') barStop();
  else if (k === 'next') goNeighbour(1);
  else if (k === 'prev') goNeighbour(-1);
  else if ((k === 'back' || k === 'fwd') && decodeTab) decodeTab.stepBar(k === 'back' ? -1 : 1);
  refreshPlayHere();
});
playHere.html = playHereHtml;
// on each frame: the visible blocks whose state changed
function refreshPlayHere() {
  for (const el of document.querySelectorAll('.play-here[data-ph]')) {
    // (an empty slot has no box: skip only a slot inside a hidden tab)
    if (el.closest('[hidden]')) continue;
    const h = playHereHtml(el.dataset.ph);
    if (el.dataset.h !== h) {
      const a = document.activeElement, f = a && el.contains(a), k = f && a.dataset ? a.dataset.phCtl : null;
      el.innerHTML = h; el.dataset.h = h;
      if (f) { const b = (k && el.querySelector(`[data-ph-ctl="${k}"]:not(:disabled)`)) || el.querySelector('button:not(:disabled)'); if (b) b.focus(); }
    }
  }
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ph-play]'); if (b) playFrom(b.dataset.phPlay); });

// ogni modifica alla composizione: brano non salvato, codice ricompilato, rivalutato se sta suonando
function changed() {
  dirty = true; saveDraft();
  compiled = playable({ ...T, kind: 'composed' });
  renderArranger();
  if (!$('#tab-brani').hidden) renderSongs();
  // by hand the editor keeps the user's code; the song's changes are heard on resume
  if (hand) { if (song && song.id === compiled.id && mode === 'track') song = compiled; return; }
  if (mode !== 'track') return backToTrack();
  if (song && song.id === compiled.id) song = compiled;
  typing = null;
  const now = isPlaying() && song === compiled ? sched().now() : 0;
  if (compiled.build) built = buildSteps(compiled.build).filter(x => x.at <= now).length;
  if (ed) ed.setCode(compiled.codeAt ? codeFor(compiled, now) : compiled.code);
  updateShare();
  clearTimeout(evalTimer);
  if (isPlaying()) evalTimer = setTimeout(() => ed.evaluate(), 150);
}
// ---------- the loop of the Patterns tab (pattern-library, design D2) ----------
// a temporary song of 4 bars (src/library/patterns.js loopSong), written with the Technical functions preset of the
// configuration of the song in Compose (song-functions, song-own-settings) and played by the same player as the songs; it loops until stopped. A change while
// it plays (sound, key, tempo, another pattern) is evaluated at the next bar (songTick). The song is never saved.
let loopNext = null;
function loopPlayable(sg, uid = null) {
  const o = functionOptions(ctlOf(T)), ref = compileSong(sg);
  const base = { id: 'pattern-loop', title: sg.title, kind: 'pattern', loop: true, uid, meta: parseSong(ref) };
  if (!FUNCTION_OPTIONS.some(k => o[k])) return { ...base, code: ref };
  const buses = busesOf(ref), w = writeCode(ref, { mode: o, written: levelsOf(ref), buses, fns: functionContext(ref, { id: sg.id, title: sg.title }, o) });
  // the code as written takes its mixer entries line by line; edited by hand, by the text of its lines
  const entries = shown => (shown === w.code ? w.entries : null);
  const run = shown => shown + tail(shown, { table: w.table, entries: entries(shown) });
  const standalone = shown => { const pre = preludeText(buses, w.fns); return pre + shown + tail(shown, { table: w.table, entries: entries(shown), offset: pre.length }); };
  return { ...base, code: w.code, run, standalone, buses, fns: w.fns };
}
async function playLoop(sg, uid, title) {
  const p = loopPlayable({ ...sg, title }, uid);
  if (song && song.loop && isPlaying() && !seeking) { loopNext = { p, at: Math.floor(sched().now()) + 1 }; return; }
  loopNext = null;
  // a song or the radio stops first
  if (radio && radio.on) radio.stopped();
  setHand(false); resumeTo = null; paused = null;
  initAudioOnce();
  await ready;
  await initAudioOnce();
  ed.stop(); typing = null; built = 0;
  song = p; mode = 'free'; source = { kind: 'pattern', name: title };
  renderSource();
  ed.setCode(codeFor(p, 0));
  sched().lastEnd = 0;
  await ed.evaluate();
  updateShare();
}
const loopState = () => (song && song.loop && isPlaying() ? { uid: loopNext ? loopNext.p.uid : song.uid, cycle: loopNext ? -1 : sched().now() } : null);
async function loadFree(code, src) {
  if (radio && radio.on) radio.stopped();
  setHand(false); resumeTo = null;
  song = null; paused = null;
  initAudioOnce();
  await ready;
  await initAudioOnce();
  mode = 'free'; source = src;
  renderSource();
  ed.setCode(withVisuals(code));
  await ed.evaluate();
  updateShare();
}
function backToTrack() {
  const wasPlaying = isPlaying();
  mode = 'track'; source = { kind: 'track' }; paused = null;
  renderSource();
  if (wasPlaying) return playSong(compiled, sceneStart(sel), 'track');
  song = null;
  if (ed) ed.setCode(compiled.code);
  updateShare();
}
function renderSource() {
  const map = {
    track: () => `${t('arranger')}: ${T.title}`,
    lesson: () => t('srcGuide', { name: source.name }),
    sound: () => t('srcSound', { name: source.name }),
    pattern: () => t('srcPattern', { name: source.name }),
    song: () => t('srcSong', { name: source.name }),
    radio: () => t('srcRadio', { name: source.name }),
    decode: () => t('srcDecode', { name: source.name, level: source.level || '' }),
  };
  $('#src').textContent = map[source.kind]();
  $('#back').hidden = source.kind === 'track';
  $('#save-code').hidden = source.kind !== 'song';
}
// the code copied or opened in Strudel: with the hidden part written out when there is one (code-writing)
const currentCode = () => { const c = (ed && ed.code) || compiled.code, sg = song || compiled; return sg && sg.standalone ? sg.standalone(c) : c; };
const shareLink = code => {
  const bytes = new TextEncoder().encode(code);
  let bin = ''; bytes.forEach(b => bin += String.fromCharCode(b));
  return 'https://strudel.cc/#' + encodeURIComponent(btoa(bin));
};
// code leaving the app (copy, the strudel.cc link): the app widgets' calls stay, commented out, so it runs in another
// Strudel (code-over-visual cv7)
// knobs-in-note K2, K5: Copy keeps the app's calls commented out (the live knobs too); the strudel.cc link leaves out
// what strudel.cc cannot run, with one comment line saying so (src/song/strudel-link.js)
const leavingCode = () => copiedCode(currentCode());
function updateShare() { $('#share').href = shareLink(strudelCcCode(currentCode())); }
$('#share').addEventListener('pointerdown', updateShare);
$('#share').addEventListener('focus', updateShare);

let toastT = 0;
// action: { label, run } adds a button (Restore after a delete, #68) and keeps the toast a little longer
// (my-phrases D3: several actions, [{ label, run }], and a time of its own: the Chiedi toast waits 10 s, never blocking)
function toast(msg, action = null, { ms = 0 } = {}) {
  let box = $('.toast');
  if (!box) { box = document.createElement('div'); box.className = 'toast'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
  box.textContent = msg; box.hidden = false;
  const acts = Array.isArray(action) ? action : action ? [action] : [];
  for (const a of acts) {
    const b = document.createElement('button');
    b.className = 'btn toast-act'; b.textContent = a.label;
    b.addEventListener('click', () => { box.hidden = true; clearTimeout(toastT); a.run(); });
    box.append(' ', b);
  }
  clearTimeout(toastT); toastT = setTimeout(() => box.hidden = true, ms || (acts.length ? 5000 : 2600));
}
// conferma in due tocchi; again: what the second touch would do, also offered as a button in the toast (fix-32: the
// toast stays 8 s, and the button runs the same action without hurrying to touch it again)
const armed = {}, ARM_MS = 8000;
function confirmTwice(key, msg, again = null) {
  if (armed[key] && Date.now() - armed[key] < ARM_MS) { delete armed[key]; return true; }
  armed[key] = Date.now();
  toast(msg || t('confirmAgain'), again ? { label: t('confirmGo'), run: () => { armed[key] = Date.now(); again(); } } : null, { ms: ARM_MS });
  return false;
}

$('#copy').addEventListener('click', () => {
  try { navigator.clipboard.writeText(leavingCode()).then(() => toast(t('copied')), () => toast(t('copyNo'))); }
  catch (e) { toast(t('copyNo')); }
});
$('#back').addEventListener('click', backToTrack);
$('#save-code').addEventListener('click', () => {
  if (source.kind !== 'song') return;
  const orig = CODED.find(c => c.id === source.id); if (!orig) return;
  const first = parseSong(orig.code).bpm[0];
  user.code[source.id] = currentCode().replace(/setcpm\([^)]*\)/, `setcpm(${first}/4)`);
  saveLibrary(); renderSongs(); toast(t('codeSaved'));
});

$('#play').addEventListener('click', togglePlay);
$('#stop').addEventListener('click', barStop);
document.addEventListener('keydown', e => {
  const inEditor = e.target.closest && e.target.closest('strudel-editor');
  // barra spaziatrice: play/pausa, tranne mentre si scrive o su un pulsante
  // (play-source D5: with nothing playing or paused, in a tab whose object is not in the bar, Space is «Suona questo»)
  if (e.code === 'Space' && !e.ctrlKey && !e.metaKey && !inEditor && !e.target.closest('input, select, textarea, button, [contenteditable]')) { e.preventDefault(); const o = tabObject(curTab); if (o && allStill() && !o.isSource()) playFrom(curTab); else togglePlay(); return; }
  // Decode (decode-refine D8): T taps the tempo while the track plays, also with a button focused (a T never presses it)
  if (e.code === 'KeyT' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !inEditor && !e.target.closest('input, select, textarea, [contenteditable]') && curTab === 'decode' && decodeTab && decodeTab.playing) { e.preventDefault(); if (!e.repeat) decodeTab.tap(); return; }
  if (!(e.ctrlKey || e.metaKey)) return;
  if (e.key === 'Enter' && !inEditor) { e.preventDefault(); play(); }
  if (e.key === '.' && !inEditor) { e.preventDefault(); barStop(); }
});

// ---------- esportazione audio ----------
// Registra l'uscita master di Strudel in tempo reale mentre il brano suona dall'inizio alla fine,
// poi converte la registrazione in WAV a 16 bit e la scarica.
let rec = null;
// a live capture of the master output (#30, the radio's recording): WAV or Opus from the settings,
// pause and resume without gaps; the volume does not change it (it taps the master before the volume)
let capture = null;
function startCapture() {
  initAudioOnce();
  const ctx = globalThis.getAudioContext(), dest = ctx.createMediaStreamDestination();
  const opus = store.get('coding-misk-export-format', 'wav') === 'opus', mime = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus'].find(m => globalThis.MediaRecorder && MediaRecorder.isTypeSupported(m));
  const recorder = opus && mime ? new MediaRecorder(dest.stream, { mimeType: mime, audioBitsPerSecond: 192000 }) : new MediaRecorder(dest.stream);
  const chunks = [], c = { node: null, dest, recorder, opus: !!(opus && mime) };
  c.tap = () => { try { const node = globalThis.getSuperdoughAudioController().output.destinationGain; if (node && node !== c.node) { if (c.node) try { c.node.disconnect(dest); } catch (e) {} node.connect(dest); c.node = node; } } catch (e) {} };
  recorder.ondataavailable = e => e.data.size && chunks.push(e.data);
  c.tap(); recorder.start(1000);
  c.pause = () => { if (recorder.state === 'recording') recorder.pause(); };
  c.resume = () => { if (recorder.state === 'paused') recorder.resume(); };
  c.stop = () => new Promise(res => {
    recorder.onstop = async () => {
      try { if (c.node) c.node.disconnect(dest); } catch (e) {}
      capture = null;
      const raw = new Blob(chunks, { type: recorder.mimeType });
      if (c.opus) return res({ blob: raw, ext: /ogg/.test(recorder.mimeType) ? 'ogg' : 'webm' });
      toast(t('exportWorking'));
      try { res(await encodeRecording(raw)); }
      catch (e) { res({ blob: raw, ext: 'webm' }); }
    };
    recorder.stop();
  });
  if (preview) preview.stop();
  capture = c;
  return c;
}
function tapMaster() {
  if (!rec) return;
  try {
    const node = globalThis.getSuperdoughAudioController().output.destinationGain;
    if (node && node !== rec.node) { node.connect(rec.dest); rec.node = node; }
  } catch (e) {}
}
// asVideo (#27): a video of the song (frame and audio) instead of the audio alone
async function exportTrack(sg, as, asVideo = false) {
  // (the song in Compose still growing: the export waits for it, growth-in-background D2)
  if (!rec && !fastJob) { sg = await grownNow(sg); if (!sg) return; }
  if (rec) { rec.cancel = true; rec.recorder.stop(); stop(); return; }
  if (fastJob) { fastJob.cancel(); return; }
  // audio: rendered offline in seconds (#8), unless the settings ask for real time or the render fails
  // audio, or a video in fast mode (#53), rendered offline unless the settings ask for real time or the render fails
  if (exportSpeed() === 'fast' && (!asVideo || video.opts().layout !== 'tab')) { if (await (asVideo ? exportVideoFast(sg) : exportFast(sg))) return; toast(t('exportFastFailed')); }
  if (asVideo && (capture || video.on)) return toast(t('vidBusy'));
  // the whole tab: the browser asks which tab to share, while the click still counts
  const display = asVideo ? await video.askTab() : null;
  if (display === false) return toast(t('vidTabRefused'));
  initAudioOnce(); await ready; await initAudioOnce();
  const ctx = globalThis.getAudioContext();
  const dest = ctx.createMediaStreamDestination();
  let recorder, opus = false, ext = '';
  if (asVideo) {
    const v = video.start({ audio: dest.stream, total: sg.meta.seconds, display, onStop: () => { if (rec && !rec.ending) rec.ending = performance.now(); stop(); }, onCancel: () => { if (rec) { rec.cancel = true; rec.recorder.stop(); } stop(); } });
    if (!v) { if (display) display.getTracks().forEach(tr => tr.stop()); return toast(t('vidNotSupported')); }
    recorder = v.recorder; ext = v.ext;
  } else {
    // Opus is the recording itself; WAV, FLAC and MP3 are encoded from the decoded recording (#31, #8)
    const want = exportFormat() === 'opus', mime = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus'].find(m => globalThis.MediaRecorder && MediaRecorder.isTypeSupported(m));
    recorder = want && mime ? new MediaRecorder(dest.stream, { mimeType: mime, audioBitsPerSecond: 192000 }) : new MediaRecorder(dest.stream);
    opus = !!(want && mime);
  }
  if (preview) preview.stop();
  rec = { opus, video: asVideo, ext, recorder, dest, chunks: [], node: null, id: sg.id, title: sg.title, total: sg.meta.seconds, ending: 0, cancel: false };
  recorder.ondataavailable = e => e.data.size && rec.chunks.push(e.data);
  recorder.onstop = () => finishExport(rec);
  tapMaster();
  recorder.start(500);
  loopIdx = -1;
  await playSong(sg, 0, as);
}
async function finishExport(r) {
  rec = null;
  try { if (r.node) r.node.disconnect(r.dest); } catch (e) {}
  if (r.video) video.end();
  if (r.cancel) return toast(t(r.video ? 'vidCancelled' : 'exportCancel'));
  if (r.video) { saveBlob(fileName(r.title, r.ext), new Blob(r.chunks, { type: r.recorder.mimeType })); return toast(t('vidSaved', { name: fileName(r.title, r.ext) })); }
  toast(t('exportWorking'));
  const blob = new Blob(r.chunks, { type: r.recorder.mimeType });
  const out = r.opus ? { blob, ext: /ogg/.test(r.recorder.mimeType) ? 'ogg' : 'webm' } : await encodeRecording(blob);
  const name = fileName(r.title, out.ext);
  saveBlob(name, out.blob);
  toast(t('exportDone', { name }));
}
// a real time recording decoded and encoded in the chosen format (WAV when the format cannot be made here)
async function encodeRecording(blob) {
  const buf = await globalThis.getAudioContext().decodeAudioData(await blob.arrayBuffer());
  const channels = Array.from({ length: Math.min(2, buf.numberOfChannels) }, (_, c) => buf.getChannelData(c));
  const fmt = exportFormat() === 'opus' ? 'wav' : exportFormat();
  try { return await encode(channels, buf.sampleRate, fmt, { mp3Rate: mp3Rate() }); } catch (e) { console.warn(e); return encode(channels, buf.sampleRate, 'wav'); }
}

// ---------- the Decode tab's exports (track-to-code D16) ----------
// Export of a decoded track, as the Decode tab's button asks (src/decode/tab.js builds the source): the same audio and video
// exports as everywhere, the Full song as the player plays it, with the original's samples mixed into the render page before
// its limiter, and the mix as heard when the export starts. Fast by default; real time (the Settings choice, or when the fast
// render fails, or a video of the whole tab) plays the track from its start and records the master stage, where the original
// passes before the limiter as it does live.
let decodeRec = null;
async function exportDecode(kind) {
  if (kind === 'cancel') { if (fastJob) fastJob.cancel(); else if (decodeRec) decodeRec.finish(true); return; }
  if (!decodeTab) return;
  const d = decodeTab.exportSource();
  if (!d) return;
  if (fastJob || rec || capture || decodeRec) return toast(t('dcExportBusy'));
  const job = d.whole(), asVideo = outKind() === 'video';
  const dec = { job, seconds: d.seconds, video: d.video, timeline: { cover: { title: d.cover.title, artist: d.cover.artist, attribution: d.cover.attribution }, start: job.start }, texts: { cover: d.cover, textsTitle: d.cover.attribution ? d.title : t('dcHeading'), seconds: d.seconds } };
  if (exportSpeed() === 'fast' && (!asVideo || video.opts().layout !== 'tab')) {
    if (await (asVideo ? exportVideoFast(d.sg, d.title, { seed: d.key, dec }) : exportFast(d.sg, d.title, null, null, { seed: d.key, dec }))) return;
    toast(t('exportFastFailed'));
  }
  return exportDecodeReal(d, asVideo);
}
async function exportDecodeReal(d, asVideo) {
  decodeTab.stop();
  decodeTab.fullForExport();
  const r = { ending: false, t0: performance.now(), asVideo };
  const finish = async cancel => {
    if (decodeRec !== r) return;
    decodeRec = null;
    decodeTab.stop();
    const out = await r.cap.stop(cancel);
    if (cancel || !out) return toast(t(asVideo ? 'vidCancelled' : 'exportCancel'));
    const name = fileName(d.title, out.ext);
    saveBlob(name, out.blob);
    toast(t(asVideo ? 'vidSaved' : 'exportDone', { name }));
  };
  r.finish = finish;
  const cap = asVideo ? await startVideoCapture({ total: d.seconds, onStop: () => finish(false), onCancel: () => finish(true) }) : startCapture();
  if (!cap) return;
  r.cap = cap; decodeRec = r;
  await decodeTab.play(0);
}
const decodeExportJob = () => (fastJob ? { phase: fastJob.phase, progress: fastJob.progress } : decodeRec ? { phase: 'real', progress: 0, label: t('exporting', { t: clock(decodeTab.fileNow()), total: clock(decodeTab.duration) }) } : null);

// ---------- fast export (#8) ----------
// the export settings: format (wav, flac, mp3, opus), MP3 bitrate, speed (fast or real time)
const exportFormat = () => formatOf(store.get('coding-misk-export-format', 'wav'));
const mp3Rate = () => (store.get('coding-misk-export-mp3', 320) === 192 ? 192 : 320);
const exportSpeed = () => (store.get('coding-misk-export-speed', 'fast') === 'real' ? 'real' : 'fast');
// the fast export running: { id, progress 0..1, phase: load, schedule, render, encode; cancel() }
let fastJob = null;
// renders sg offline and saves the audio and its timeline; false when it failed (the caller records in real time)
// the code segments of one block of a fast export [from, to) seconds: only the tracks with a clip in it (and voices),
// so a long session does not compute every silent track of the songs already gone (#8)
function blockSegments(sg) {
  const doc = sg.doc && sg.doc.tracks ? absoluteClips(clone(sg.doc)) : null, T = tempoClock(sg.meta.bpm.map(Number));
  if (!doc) return null;
  return (from, to) => {
    const c0 = Math.floor(T.cycleAt(from)) - 1, c1 = Math.ceil(T.cycleAt(to)) + 1;
    const on = new Set(doc.tracks.filter(tr => tr.type === 'voice' || (tr.clips || []).some(c => c.start < c1 && c.start + (c.bars || 1) > c0)).map(tr => tr.id));
    const keep = tr => tr.type === 'voice' || on.has(tr.id);
    // (only the segments of the block are written: a long session has thousands of steps)
    return segmentsOf(sg, (s, bar) => codeFor(s, bar, keep), (a, b) => b > T.cycleAt(from) - 1 && a < T.cycleAt(to) + 1);
  };
}
// after(): called once the files are saved (the radio adds its track list and recipe)
// cut: { cut, fade } seconds, the file ends exactly at cut with a fade-out (#5)
// extra: { songs, seed } for the texts saved next to the file (#57); extra.frag: { start, end, file } a fragment's audio
// only (its file name, no timeline or texts here: the fragments save their own), returns the file name
async function exportFast(sg, title = sg.title, after = null, cut = null, extra = {}) {
  if (typeof OfflineAudioContext === 'undefined') return false;
  let fmt = exportFormat();
  // a long export goes straight to a file on disk (#61): the dialog comes first, while the click still counts
  const frag = extra.frag || null, dec = extra.dec || null;
  const long = (frag ? frag.end - frag.start : dec ? dec.seconds : (cut && cut.cut) || sg.meta.seconds) > LONG_SECONDS;
  const disk = long ? await askDiskFile(fileName(frag ? frag.file : title, EXT[fmt] || fmt), { wav: 'audio/wav', flac: 'audio/flac', mp3: 'audio/mpeg', opus: 'audio/ogg' }[fmt] || 'audio/wav', EXT[fmt] || fmt) : null;
  if (disk === false) { toast(t('exportCancel')); return true; }
  if (fmt !== 'wav' && !(await canEncode(fmt))) { toast(t('exportFormatMissing', { f: fmt.toUpperCase() })); fmt = 'wav'; }
  const segments = segmentsOf(sg, codeFor);
  const enc = await createEncoder(fmt, 48000, { mp3Rate: mp3Rate(), writable: disk ? disk.writable : null });
  const job = renderInBlocks({ segments, segmentsAt: blockSegments(sg), buses: sg.buses || {}, fns: sg.fns || {}, bpm: sg.meta.bpm.map(Number), tail: 3, sampleRate: 48000, gain: MASTER, push: songPush(sg), block: store.get('coding-misk-export-block', 0), ...(cut || {}), ...(frag ? { start: frag.start, cut: frag.end, fade: 0.5, fadeIn: 0.3 } : {}), ...(dec ? dec.job : {}), onSkipped: list => toast(t('soundsSkipped', { list: list.join(', ') })) }, enc, (p, phase) => { if (fastJob) { fastJob.progress = p; fastJob.phase = phase; } });
  if (preview) preview.stop();
  fastJob = { id: sg.id, progress: 0, phase: 'load', cancel: job.cancel };
  try {
    const r = await job.promise;
    fastJob.phase = 'encode';
    const { blob, ext } = await enc.finish();
    const name = disk ? disk.name : fileName(frag ? frag.file : title, ext);
    if (blob) saveBlob(name, blob);
    if (frag) return name;
    const tl = timelineOf(sg, segments, r.onsets, r.seconds, getLang(), dec ? dec.timeline : null);
    setTimeout(() => saveBlob(fileName(title, 'timeline.json'), new Blob([JSON.stringify(tl)], { type: 'application/json' })), 400);
    { const src = { sg, title, songs: extra.songs || null, seed: extra.seed || sg.id || title, cut, ...(dec ? dec.texts : {}) }; showTexts(saveTexts(textsInfo(src, 'audio'), title), () => textsInfo(src, 'audio')); }
    if (after) after(title);
    toast(t('exportDone', { name }));
    return true;
  } catch (e) {
    if (e && e.cancelled) { toast(t('exportCancel')); return frag ? 'cancelled' : true; }
    console.warn('[fast export]', e);
    return false;
  } finally { fastJob = null; }
}
// a fast export keeps going in a background tab, but the browser may slow it down: say so once per export
document.addEventListener('visibilitychange', () => { if (document.hidden && fastJob && !fastJob.warned) { fastJob.warned = true; toast(t('exportHidden')); } });
// the visuals the last fast video drew, for the checks (#57)
const exportLooks = new Set();
globalThis.codingMiskExport = { encode, get looks() { return [...exportLooks]; }, get job() { return fastJob ? { id: fastJob.id, progress: fastJob.progress, phase: fastJob.phase } : null; } };
// one Export and one Record for audio and video (#27): the switch is the small display next to the button
const outKind = () => outKindOf(store.get(OUT_KEY, 'audio'));
const outLabel = () => outText(outKind(), exportFormat(), (store.get('coding-misk-video', {}) || {}).quality || VIDEO_DEFAULTS.quality, mp3Rate());
const outKindButton = () => `<button class="out-kind" data-out-kind title="${esc(t('outKindTip'))}" aria-label="${esc(t('outKindTip'))}"><span class="comp-lcd" data-out-lcd>${esc(outLabel())}</span></button>`;
// the gear after the display, on every export row (export-gear-playlist D1): Settings → Video and export, at the card
// the display names
const exportGear = () => `<button class="combo-gear" data-export-gear aria-label="${esc(t('tipVideoSettings'))}" title="${esc(t('tipVideoSettings'))}">${GEAR}</button>`;
function openExportSettings() {
  const sel = outKind() === 'video' ? '#set-video' : '#set-audio';
  showTab('impostazioni'); afterSettings(() => { const c = settingsCard(sel); if (c) { c.scrollIntoView({ block: 'start', behavior: 'smooth' }); c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 1200); } });
}
const outCombo = btn => `<span class="out-combo">${btn}${outKindButton()}${exportGear()}</span>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-export-gear]'); if (!b || b.disabled) return; openExportSettings(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-out-kind]'); if (!b || b.disabled) return; store.set(OUT_KEY, outKind() === 'video' ? 'audio' : 'video'); });
function saveBlob(name, blob) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
// a live video capture (#27) for the radio and the playlist sessions: the same interface as startCapture.
// onStop / onCancel: the video bar's buttons. Null when the browser cannot record or the tab was not shared.
async function startVideoCapture({ total = 0, onStop = () => {}, onCancel = () => {} } = {}) {
  if (capture || rec || video.on) { toast(t('vidBusy')); return null; }
  const display = await video.askTab();
  if (display === false) { toast(t('vidTabRefused')); return null; }
  initAudioOnce();
  const ctx = globalThis.getAudioContext(), dest = ctx.createMediaStreamDestination();
  const v = video.start({ audio: dest.stream, total, display, onStop, onCancel });
  if (!v) { if (display) display.getTracks().forEach(tr => tr.stop()); toast(t('vidNotSupported')); return null; }
  const recorder = v.recorder, chunks = [], c = { node: null, dest, recorder, video: true };
  c.tap = () => { try { const node = globalThis.getSuperdoughAudioController().output.destinationGain; if (node && node !== c.node) { if (c.node) try { c.node.disconnect(dest); } catch (e) {} node.connect(dest); c.node = node; } } catch (e) {} };
  recorder.ondataavailable = e => e.data.size && chunks.push(e.data);
  c.tap(); recorder.start(1000);
  c.pause = () => { if (recorder.state === 'recording') { recorder.pause(); video.pause(); } };
  c.resume = () => { if (recorder.state === 'paused') { recorder.resume(); video.resume(); } };
  // cancel: nothing is kept (resolves null)
  c.stop = (cancel = false) => new Promise(res => {
    recorder.onstop = () => {
      try { if (c.node) c.node.disconnect(dest); } catch (e) {}
      capture = null; video.end();
      res(cancel ? null : { blob: new Blob(chunks, { type: recorder.mimeType }), ext: v.ext });
    };
    recorder.stop();
  });
  if (preview) preview.stop();
  capture = c;
  return c;
}
// a video of a radio session saved in a playlist (#27): the session replays and the video ends after its last song
let sessionVid = null;
// asVideo false: the audio in real time (the fallback of the fast export); a second tap on the row cancels
async function recordSession(id, asVideo = true) {
  const s = playlists.session(id); if (!s || !radio) return;
  if (sessionVid) { if (sessionVid.id === id) sessionVid.finish(true); return; }
  const finish = async cancel => {
    if (!sessionVid) return;
    const v = sessionVid; sessionVid = null;
    stop();
    const out = await v.cap.stop(cancel);
    if (!out) return toast(t(asVideo ? 'vidCancelled' : 'exportCancel'));
    const name = fileName(s.title, out.ext);
    saveBlob(name, out.blob); toast(t(asVideo ? 'vidSaved' : 'exportDone', { name }));
  };
  const cap = asVideo ? await startVideoCapture({ onStop: () => finish(false), onCancel: () => finish(true) }) : (capture || rec ? null : startCapture());
  if (!cap) { if (!asVideo) toast(t('vidBusy')); return; }
  sessionVid = { id, cap, finish };
  mixS = null; queue = null;
  // the reverb tail of the last song stays in the file
  radio.playSession(s, { onEnd: () => setTimeout(() => finish(false), 2500) });
}
// the radio's fast export (#8): the songs of a range joined like a saved session, with a track list and the recipe
async function exportRadio(range) {
  if (!range) { if (fastJob) fastJob.cancel(); return; }
  if (fastJob || rec || capture) return toast(t('vidBusy'));
  const r = radio && radio.exportItems(range);
  if (!r || !r.items.length) return;
  // (the length alone: the songs joined with Classic controls; the file: as the radio plays them, radio-profiles D12)
  const joinOf = (items, full = false) => sessionPlayable(items, r.recipe.seed, r.recipe.options, 'radio', full ? radio.airSongs(items) : null);
  let sg = joinOf(r.items);
  // a length: the real joined length decides. Exact (#5): the songs that reach the target, cut there with a fade;
  // else the last song goes when the rest still reaches 90% of the target. A clip: one song composed to the length.
  let cut = null;
  if (range.kind === 'minutes') {
    const target = range.minutes * 60;
    while (r.items.length > 1) { const less = joinOf(r.items.slice(0, -1)); if (less.meta.seconds < (range.exact ? target : target * 0.9)) break; r.items.pop(); sg = less; }
    if (range.exact) cut = { cut: target, fade: Math.min(6, target / 10) };
  }
  // the clip's song lasts a second less than the clip: its last hit rings out in that second, then the file ends
  if (range.kind === 'clip') cut = { cut: range.seconds, fade: 0.8 };
  sg = joinOf(r.items, true);
  const base = `coding-misk-radio-${String(r.recipe.seed).replace(/[^\w-]+/g, '-')}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}`;
  // the track list: the first section of each song ("3 Intro" belongs to song 3), at its time in the file
  const T = tempoClock(sg.meta.bpm), starts = {};
  for (const sec of sg.meta.sections) { const n = parseInt(sec.label, 10); if (n && starts[n] === undefined) starts[n] = T.seconds(sec.start); }
  const clock2 = x => `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
  const lines = [`coding-misk radio · seed ${r.recipe.seed} · ${new Date().toLocaleString()}`, '', ...r.items.map((x, i) => `${clock2(starts[i + 1] || 0)} ${x.song.title}${x.artist ? ` · ${x.artist}` : ''}`)];
  const after = () => {
    setTimeout(() => saveBlob(`${base}-tracklist.txt`, new Blob([lines.join('\n') + '\n'], { type: 'text/plain' })), 800);
    // the recipe carries which songs of the session the file holds and where it was cut, so fragments (#57) find the same times
    setTimeout(() => saveBlob(`${base}-recipe.json`, new Blob([JSON.stringify({ ...r.recipe, export: { from: r.from || 0, count: r.items.length, ...(cut || {}) } }, null, 2) + '\n'], { type: 'application/json' })), 1200);
  };
  const songs = r.items.map(x => ({ song: x.song, title: x.song.title, artist: x.artist || '' }));
  const ok = outKind() === 'video' ? await exportVideoFast(sg, base, { songs, after, cut, seed: String(r.recipe.seed) }) : await exportFast(sg, base, after, cut, { songs, seed: String(r.recipe.seed) });
  if (!ok) toast(t('rxFailed'));
}
// ---------- fast video (#53) ----------
// a video of sg rendered faster than real time, following the direction in Settings → Video.
// songs: the songs of a joined session or radio range [{ song, title, artist }], to name and dress each part.
// Returns false when it failed (the caller records in real time), true when done or cancelled.
// frag (#57): a vertical fragment { start, end, layout, label, code, msgs, o, file }: the file is that stretch at 1080×1920
// the code of the video breaks its lines at the width of the video's code panel while it is exported
async function exportVideoFast(...args) {
  try { return await exportVideoFastIn(...args); } finally { exportCols = null; }
}
async function exportVideoFastIn(sg, title = sg.title, { songs = null, after = null, cut = null, frag = null, seed = null, dec = null } = {}) {
  // the Video look may need stage video folders waiting for access: asked first, while the export's click still counts
  // (stage-video D12); refused, those parts use the fallback look
  { const v0 = video.opts().visual || 'stage'; if (svFolders && svFolders.waiting() && (look === 'video' || v0 === 'fixed:video' || (frag && frag.o.look === 'video'))) await svFolders.allow().catch(() => []); }
  // texts on stage off for this one export (spoken-text-on-stage D7): the fragment menu's choice, or Settings → Video
  const noCaptions = frag ? !!frag.noCaptions : capsSkipNext;
  if (!frag) capsSkipNext = false;
  // the song being rendered decides the lit notes (performance-profiles), not the one in the player
  exportCtl = sg.ctl || null;
  // a long video goes straight to a file on disk (#61): the dialog comes first, while the click still counts
  const long = !frag && (dec ? dec.seconds : (cut && cut.cut) || sg.meta.seconds) > LONG_SECONDS;
  const disk = long ? await askDiskFile(fileName(title, 'mp4'), 'video/mp4', 'mp4') : null;
  if (disk === false) { toast(t('vidCancelled')); return true; }
  const o = video.opts(), fsz = frag ? fragmentSize(frag.o) : null, q = frag ? fsz.file : QUALITIES[o.quality], layout = o.layout === 'tab' ? 'visual' : o.layout;
  const A = frag ? fragmentAreas(frag.o, fsz.comp.w, fsz.comp.h) : TIMELINE_LAYOUTS.includes(layout) ? liveAreas(layout, q.w, q.h) : layoutAreas(layout, q.w, q.h, null), stageA = A.stage || { w: 720, h: 720 };
  exportCols = codeColsOf(A.code, frag ? fsz.comp.h : q.h);
  // the code theme read once: the whole video keeps it, whatever changes meanwhile (code-themes D8)
  const ct = videoCodeTheme();
  const segments = segmentsOf(sg, codeFor), looks = PICK_LOOKS.map(l => l[0]);
  // the hit grid's rows from the whole song (code-over-visual cd1): known before the first frame
  const songNotes = songNotesOfSegments(segments);
  // the parts of the file: one per song of a session ("3 Intro" belongs to song 3), or the song itself
  const parts = [];
  sg.meta.sections.forEach((sec, i) => {
    const n = songs ? parseInt(sec.label, 10) || 1 : 1, last = parts[parts.length - 1];
    if (!last || last.n !== n) parts.push({ n, start: sec.start, end: sec.start + sec.len, first: i });
    else last.end = sec.start + sec.len;
  });
  const own = songs ? store.get('coding-misk-radio-look', 'palco') : sg.look || look;
  const sayList = saidSteps(sg).map(x => ({ bar: x.at, text: sayText(x.say, getLang()) }));
  // the captions of the file (D6): the song's caption schedule, as on the stage; none with texts off for this export
  const fvCaptions = noCaptions ? [] : capsOf(sg);
  let job = { typingSpeed: typingSpeed(), typingStyle: sg.ctl && sg.ctl.typist === 'human' ? 'human' : 'exact', typingMistakes: !(sg.ctl && sg.ctl.mistakes === 'off'), songId: sg.id, segments, segmentsAt: blockSegments(sg), buses: sg.buses || {}, fns: sg.fns || {}, bpm: sg.meta.bpm.map(Number), tail: 3, sampleRate: 48000, gain: MASTER, push: songPush(sg), block: store.get('coding-misk-export-block', 0), ...(cut || {}), onSkipped: list => toast(t('soundsSkipped', { list: list.join(', ') })),
    ...(frag ? { start: frag.start, cut: frag.end, fade: 0.5, fadeIn: 0.3 } : {}), ...(dec ? dec.job : {}) };
  // code widgets in the fast video (code-widgets D11): the notes of the lines with a note widget come back from the
  // render page; scope and spectrum read their instrument rendered alone (one render each, before the video), or the
  // whole song's wave when "Automatic" finds that it would take more than twice as long
  const cwS = cwSettings(), cwOn = cwS.on && withWidgets(frag ? frag.o.show : layout);
  let cw = null;
  if (cwOn) {
    // pianoroll-one-row D2: each pianoroll line asks the render page for its shape over the reference span of every
    // section it plays in (the code start from the segments, as the editor's from the live build's steps); a block asks
    // only for the sections around it and the spans not known yet
    const plan = widgetPlan(segments), rolls = {}, RT = tempoClock(sg.meta.bpm.map(Number)), rkeys = new Map();
    const rsteps = segments.map(x => x.from), rkeysAt = a => { if (!rkeys.has(a)) { const x = segments.find(y => y.from === a); rkeys.set(a, rollKeys(x ? x.code : '')); } return rkeys.get(a); };
    const rsecs = sg.meta.sections.map((x, i) => ({ i, start: x.start, end: x.start + x.len }));
    const spanAt = (key, bar, sec) => rollSpan(sec, rollCodeStart(rsteps, bar, key, sec.start, rkeysAt) ?? Math.max(sec.start, bar));
    const spansOf = (s, key, c0, c1) => rsecs.filter(x => x.end > Math.max(s.from, c0) && x.start < Math.min(s.to, c1)).map(x => spanAt(key, Math.max(s.from, x.start), x)).filter(sp => !rolls[`${key}@${sp[0]}`]);
    const mark = (list, c0 = -Infinity, c1 = Infinity) => list && list.map(s => ({ ...s, wlines: linesByKey(s.code, plan.noteKeys).map(w => (plan.rollKeys.has(w.key) ? { ...w, spans: spansOf(s, w.key, c0, c1) } : w)) }));
    const rollAt = (key, cyc) => {
      const sec = rsecs[Math.max(0, sg.meta.sectionAt(Math.min(cyc, sg.meta.bars - 0.001)))];
      if (!sec) return null;
      const sp = spanAt(key, cyc, sec), shape = rolls[`${key}@${sp[0]}`], look = rollLook(cwS, sg.id || '', sec.i, shape);
      return look ? { look, top: shape.top } : null;
    };
    const at = job.segmentsAt;
    job = { ...job, segments: mark(job.segments), segmentsAt: at ? (a, b) => mark(at(a, b), RT.cycleAt(a) - 1, RT.cycleAt(b) + 3) : null };
    const P = (() => { if (ct.roles) return { ...ct.roles.widget }; const cs = getComputedStyle(document.documentElement), v = k => cs.getPropertyValue(k.replace('--', '--dk-')).trim() || cs.getPropertyValue(k).trim(); return { ink: v('--ink') || '#fff', muted: v('--muted') || '#888', a1: v('--a1') || '#f4a', a2: v('--a2') || '#fb4' }; })();
    const waves = {}, notes = {}, seen = new Set();
    // the app widgets (code-over-visual D8) from the stage notes the render page sends with each block
    const fsn = () => globalThis.codingMiskFastStageNotes, appW = { S: awSettings(), P: ct.roles ? widgetPalette(ct.roles) : { band: P.ink === '#fff' ? '#000' : '#0d0818', ink: P.ink, comment: P.muted, hit: P.a1, now: P.a2, cur: P.muted, cell: P.muted, inv: P.a2, invInk: '#000' }, notes: (c0, c1) => (fsn() ? notesOfStore(fsn(), () => fsn().instruments)(c0, c1) : []), ctx: { lang: getLang(), font: ct.family, songNotes } };
    cw = { notes, waves, provider: fastWidgets({ notes, waves, instOf: plan.instOf, S: cwS, P, app: appW, rollAt }), addNotes(block, more = {}) { for (const [k, v] of Object.entries(more || {})) if (!rolls[k]) rolls[k] = v; for (const [k, list] of Object.entries(block)) for (const n of list) { const id = `${k}|${n[0]}|${n[2]}`; if (seen.has(id)) continue; seen.add(id); (notes[k] ||= []).push(n); } } };
    if (plan.instruments.length) {
      fastJob = { id: sg.id, progress: 0, phase: 'scope', cancel: () => {} };
      try { if (!(await cwRealScopes(job, plan.instruments, waves, o.realScope === 'always'))) for (const k of Object.keys(waves)) delete waves[k]; }
      catch (e) { fastJob = null; if (e && e.cancelled) { if (frag) return 'cancelled'; toast(t('vidCancelled')); return true; } console.warn('[fast video] scope renders', e); for (const k of Object.keys(waves)) delete waves[k]; }
    }
  }
  // the widget looks (widgets-on-stage D2, D8): the notes of every instrument come back from the render page with each
  // block (kept on globalThis for the checks); scope and spectrum read the code widgets' renders of an instrument when there are some, else the song's wave
  const stageNotes = globalThis.codingMiskFastStageNotes = noteStore();
  job = { ...job, stageNotes: true };
  // code-over-visual D6: with the code over the stage, the render page sends the places of the haps in the code too
  // (lits: [begin, end, code index, places], codes: the codes the render page evaluated)
  const overOn = (frag ? frag.o.show : layout) === 'code-over', lits = [], litCodes = [];
  if (overOn) job = { ...job, lit: true };
  // the haps sounding at cycle c, grouped by the code they were evaluated from: [{ evaluated, spans }]
  const litAt = c => { const by = new Map(); let lo = 0, hi = lits.length; while (lo < hi) { const m = (lo + hi) >> 1; if (lits[m][0] < c - 16) lo = m + 1; else hi = m; } for (let i = lo; i < lits.length && lits[i][0] <= c; i++) { const x = lits[i]; if (x[1] <= c) continue; if (!by.has(x[2])) by.set(x[2], []); const out = by.get(x[2]); for (let k = 0; k < x[3].length; k += 2) out.push([x[3][k], x[3][k + 1]]); } return [...by].map(([k, spans]) => ({ evaluated: litCodes[k], spans })); };
  // with "Real scope and spectrum: Always" (D8), the stage's scope and spectrum instruments are rendered alone too when a
  // widget look or the layer can show in this video (the ones the code widgets rendered are not rendered again);
  // Automatic adds no render
  const SWS = stageWidgets(), waves = cw ? cw.waves : {};
  exportLooks.clear();
  const stageLook = look; // the stage's visual when the export starts (#57)
  const mayShow = (frag && (frag.o.look === 'random' || WIDGET_LOOKS.includes(frag.o.look))) || o.soul !== 'full' && (o.visual === 'song-cycle' || o.visual === 'section-cycle' || WIDGET_LOOKS.includes(String(o.visual === 'stage' ? stageLook : o.visual).replace('fixed:', '')) || WIDGET_LOOKS.includes(own));
  if (o.realScope === 'always' && (mayShow || SWS.sw.layer !== 'off')) {
    const more = stageScopeInstruments(segments, SWS.S, sg.id || '').filter(i => !waves[i]);
    if (more.length) {
      fastJob = { id: sg.id, progress: 0, phase: 'scope', cancel: () => {} };
      try { await cwRealScopes(job, more, waves, true); }
      catch (e) { fastJob = null; if (e && e.cancelled) { if (frag) return 'cancelled'; toast(t('vidCancelled')); return true; } console.warn('[fast video] stage scope renders', e); for (const k of more) delete waves[k]; }
    }
  }
  const instWave = Object.keys(waves).length ? (inst, at, n = 256) => { const wv = waves[inst]; if (!wv) return null; const end = Math.round(at * wv.sr), out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = wv.data[end - n + i] || 0; return out; } : null;
  let stageLogged = false;
  visuals.setTarget({ w: stageA.w, h: stageA.h });
  const fragJ = frag ? { q, comp: fsz.comp, o: frag.o, label: frag.label, code: frag.code, tagline: frag.tagline, msgs: frag.msgs, length: frag.end - frag.start, ct } : null;
  // a fragment's visual and soul view: the song's own, one at random (from the fragment's code), or one chosen
  const pickOf = (choice, list) => (choice === 'random' ? list[hashString(`${frag.code}/${list.length}`) % list.length] : list.includes(choice) ? choice : null);
  // (a fragment's "random" never picks Video: it would need files the viewer did not choose)
  const fragLook = frag ? pickOf(frag.o.look, frag.o.look === 'random' ? looks.filter(l => l !== 'video') : looks) : null;
  // the render of the file (widget-render-styles D7): the fragment's or the video's own, else the stage's
  const fRender = outRender(frag ? frag.o.render : o.render);
  if (frag) soul.force(pickOf(frag.o.soulView, SOUL_VIEWS));
  const EQ = ['kick', 'snare', 'hats', 'bass', 'arp', 'pad', 'hook'];
  // the Video look (stage-video D12, D13): one file per part (the Decode file, the video the stage shows for the song
  // open, else the seeded pick), its frames decoded offline before each frame; its time is the song's (the file time
  // for a track video, the song's seconds modulo the video's length for a stage video), so two exports and a fragment
  // give the same frames
  const partOf = cyc => parts.find(x => cyc >= x.start && cyc < x.end) || parts[parts.length - 1];
  const lookOfPart = p => fragLook || lookFor(o, looks, { n: p.n, section: p.first, own, stage: stageLook });
  const vParts = parts.filter(p => lookOfPart(p) === 'video');
  const vSize = svSizeOf(store.get(SV_KEY, null));
  const vFallback = p => fallbackLookOf(songs ? ((songs[p.n - 1] || {}).song || {}).look : sg.look, looks);
  let vf = null, vCanvas = null;
  const vSrc = new Map(), vFailed = new Set(), VT = tempoClock(job.bpm.map ? job.bpm : sg.meta.bpm.map(Number)), vOff = job.start || 0;
  const vTime = (p, t, dur) => (vSrc.get(p.n).kind === 'track' ? trackTime(vOff + t + dec.video.downbeat, dur) : loopTime(vOff + t - VT.seconds(p.start), dur));
  if (vParts.length) {
    const files = svFiles(), sig = folderSignature(files), live = stageVideo.state();
    for (const p of vParts) {
      if (dec && dec.video) { vSrc.set(p.n, { key: 'track', kind: 'track', file: dec.video.file, name: dec.video.file.name }); continue; }
      const it = songs ? songs[p.n - 1] : null, songId = it && it.song && it.song.id ? it.song.id : `${sg.id || title}${songs ? `/${p.n}` : ''}`;
      // WYSIWYG (D5): the song open on the stage keeps the stage video the stage shows
      let f = !songs && !dec && live.pick && live.cur && live.cur.kind === 'stage' && live.pick.song === svSong() && svSong() === `compose:${sg.id}` ? files.find(x => x.key === live.pick.key) : null;
      if (!f) f = seededPick(files, songId, p.n, sig);
      if (f) vSrc.set(p.n, { key: f.key, kind: 'stage', open: f.open, name: f.name });
    }
    const P = passSizes(fRender, stageA.w, stageA.h, { density: renderDensity() }), work = P && P.w && P.h ? { w: P.w, h: P.h } : null;
    vf = createVideoFrames({ fps: q.fps, need: decodeSize(fRender, stageA, work), size: vSize, log: line => console.info(line) });
    const total = (job.cut || VT.seconds(job.bpm.length) + (job.tail || 0)) - vOff, nFrames = Math.ceil(total * q.fps);
    // the video times of a part's frames, in order (the frames of that part only)
    vf.timesFor = (p, dur) => { const out = []; for (let fi = 0; fi < nFrames; fi++) { const t = fi / q.fps; if (partOf(Math.max(0, VT.cycleAt(vOff + t))) === p) out.push(vTime(p, t, dur)); } return out; };
    if (!vSrc.size) console.info('[fast video] Video: no stage video and no Decode file; the frames use the fallback look');
  }
  const prepareVideo = vf ? async (t, cyc) => {
    vCanvas = null;
    const p = partOf(cyc), src = vSrc.get(p.n);
    if (!src || vFailed.has(p.n) || lookOfPart(p) !== 'video') return;
    const key = `${p.n}:${src.key}`;
    if (vf.key !== key) {
      const file = src.file || await src.open().catch(() => null);
      if (!file || !(await vf.open({ key, kind: src.kind, file }, d => vf.timesFor(p, d)))) { vFailed.add(p.n); if (!file) console.info(`[fast video] Video: "${src.name}" cannot be read; its frames use the fallback look`); return; }
    }
    vCanvas = await vf.frame(vTime(p, t, vf.duration));
  } : null;
  // a look drawn by a module of its own (the Oscilloscope, oscilloscope-visual D2) is loaded before the first frame
  // that uses it, so no frame of the file is drawn black while it arrives: before the render when a part shows it
  // from its start, else before the frame where a section brings it
  const lookAt = cyc => { const p = partOf(cyc); return fragLook || lookFor(o, looks, { n: p.n, section: sg.meta.sectionAt(Math.min(cyc, sg.meta.bars - .001)), own, stage: stageLook }); };
  let oscLoaded = false;
  const loadOsc = async () => { if (oscLoaded) return; oscLoaded = await visuals.loadLook('oscilloscope'); console.info(`[fast video] Oscilloscope: ${oscLoaded ? 'module loaded before the first frame' : 'module not loaded; its frames stay black'}`); oscLoaded = true; };
  if (fragLook === 'oscilloscope' || parts.some(p => lookOfPart(p) === 'oscilloscope')) await loadOsc();
  const prepareFrame = async (t, cyc, fi) => { if (!oscLoaded && lookAt(cyc) === 'oscilloscope') await loadOsc(); if (prepareVideo) await prepareVideo(t, cyc, fi); };
  visuals.hold(true);
  let clockT = 0;
  soul.setClock(() => clockT);
  const run = renderVideo({
    job, canvas: video.canvas, q, writable: disk ? disk.writable : null,
    drawFrame(t, cyc, feed, codeAt, fi) {
      clockT = t;
      const p = parts.find(x => cyc >= x.start && cyc < x.end) || parts[parts.length - 1], item = songs ? songs[p.n - 1] : null;
      const section = sg.meta.sectionAt(Math.min(cyc, sg.meta.bars - .001));
      const said = sayList.filter(x => x.bar <= cyc && cyc < x.bar + 4).pop();
      const doc = item ? item.song : sg.doc;
      fv = {
        cyc, t, master: feed.wave, widgets: cw ? cw.provider : null,
        code: codeAt(cyc), say: said ? said.text : '',
        info: { onAir: true, n: p.n, title: item ? item.title : sg.title, artist: item ? item.artist : '', bar: cyc - p.start, bars: p.end - p.start, bpm: Math.round(sg.meta.bpm[Math.min(sg.meta.bars - 1, Math.floor(cyc))]) || undefined, say: said ? said.text : '', sayAt: said ? said.bar - p.start : 0 },
        soulSrc: doc && doc.sections && doc.tracks ? { key: `fv:${p.n}`, song: doc, ctx: {}, bar: cyc - p.start } : null,
        meta: sg.meta, seed: sg.id || '', captions: fvCaptions, songNotes, doc: sg.doc,
      };
      // code-over-visual: the line typed (D5), the code evaluated and the places of the haps sounding (D6)
      if (overOn) { Object.assign(fv, { cursor: codeAt.cursor ? codeAt.cursor(cyc) : null, lit: litAt(cyc), doc: sg.doc, render: fRender, overFree: frag && fsz.comp.h >= fsz.comp.w ? 'none' : (frag ? 'right' : (S => (S.side === 'whole' ? 'none' : S.side === 'right' ? 'left' : 'right'))(coSettings())) }); }
      const fLook = fragLook || lookFor(o, looks, { n: p.n, section, own, stage: stageLook });
      fv.look = fLook; exportLooks.add(fLook);
      if (!stageLogged && (WIDGET_LOOKS.includes(fLook) || layerOn(SWS.sw, fLook))) { stageLogged = true; console.info(`[fast video] ${WIDGET_LOOKS.includes(fLook) ? fLook : `layer over ${fLook}`}: notes from the render page; stage scopes use ${instWave ? `their instrument rendered alone (${Object.keys(waves).sort().join(', ')}), else ` : ''}the song's wave scaled by each instrument's level`); }
      visuals.drawAt({ now: t * 1000, cyc, look: fLook, feed: { ...feed, store: stageNotes, instWave }, dt: 1 / q.fps, show: fi % 6 === 0, render: fRender, light: renderLight() === 'on' ? 'on' : 'off', density: renderDensity(), video: vCanvas, fallback: vFallback(p), size: vSize });
      if (fragJ) video.composeVertical(fragJ, cyc, t, t, EQ.map(k => Math.min(1, ((feed.raw || {})[k] || 0) * 3)), section);
      else video.composeAt({ layout, q, ct }, cyc, t);
    },
    onProgress: (p, phase) => { if (fastJob) { fastJob.progress = p; fastJob.phase = phase; } },
    onNotes: cw ? (block, more) => cw.addNotes(block, more) : null,
    onStageNotes: block => { for (const [k, list] of Object.entries(block)) for (const n of list) stageNotes.add(k, n); },
    prepareFrame,
    onLit: overOn ? L => { for (const x of L.haps) { const src = L.codes[x[2]]; let k = litCodes.lastIndexOf(src); if (k < 0) k = litCodes.push(src) - 1; lits.push([x[0], x[1], k, x[3]]); } lits.sort((a, b) => a[0] - b[0]); } : null,
  });
  if (preview) preview.stop();
  fastJob = { id: sg.id, progress: 0, phase: 'load', cancel: run.cancel };
  try {
    const r = await run.promise;
    if (frag) { const name = fileName(frag.file, r.ext); saveBlob(name, r.blob); return name; }
    const name = disk ? disk.name : fileName(title, r.ext);
    if (r.blob) saveBlob(name, r.blob);
    const tl = timelineOf(sg, segments, r.onsets, r.seconds, getLang(), dec ? dec.timeline : null);
    setTimeout(() => saveBlob(fileName(title, 'timeline.json'), new Blob([JSON.stringify(tl)], { type: 'application/json' })), 400);
    { const src = { sg, title, songs, seed: seed || sg.id || title, cut, ...(dec ? dec.texts : {}) }; showTexts(saveTexts(textsInfo(src, 'video'), title), () => textsInfo(src, 'video')); }
    if (after) after(title);
    toast(t('vidSaved', { name }));
    return true;
  } catch (e) {
    if (e && e.cancelled) { if (frag) return 'cancelled'; toast(t('vidCancelled')); return true; }
    console.warn('[fast video]', e);
    return false;
  } finally {
    fastJob = null; fv = null;
    soul.setClock(null); soul.force(null); visuals.hold(false); visuals.setTarget(null);
    // the Video look's decoding: the export log line, then the decoder closed (D13)
    if (vf) { const S = vf.stats; globalThis.codingMiskFastVideoStats = { ...S }; console.info(`[fast video] Video: ${S.parts} part(s), decoded at ${[...new Set(S.sizes)].join(', ') || '—'}, ${S.decoded} frames decoded, ${S.reused} reused, ${S.cached} from the loop cache${S.failed.length ? `, failed: ${S.failed.join(', ')}` : ''}`); vf.close(); }
  }
}
// code-widgets D11 (cw-5): the instruments of the scope and spectrum widgets rendered alone, mono at a quarter of the
// sample rate, into waves[instrument]. always: never falls back. Else, after the first render, the renders left are
// weighed against the export without them (one render and the frames): over twice as long, it falls back to the whole
// song's wave and says so (export log, a toast). → true when the waves are kept
async function cwRealScopes(job, instruments, waves, always) {
  const T = tempoClock(job.bpm), start = job.start || 0, total = (job.cut || T.seconds(job.bpm.length) + (job.tail || 0)) - start, DEC = 4;
  for (let i = 0; i < instruments.length; i++) {
    const inst = instruments[i], t0 = performance.now(), sr0 = job.sampleRate || 48000, data = new Float32Array(Math.ceil(total * sr0 / DEC) + 1);
    const r = renderInBlocks({ ...job, only: inst }, { async add(ch, at) { const o = Math.round(at * sr0 / DEC); for (let k = 0; k * DEC < ch[0].length; k++) data[o + k] = (ch[0][k * DEC] + (ch[1] || ch[0])[k * DEC]) / 2; } }, (p, phase) => { if (fastJob) { fastJob.progress = (i + p) / instruments.length * 0.3; fastJob.phase = 'scope'; } });
    if (fastJob) fastJob.cancel = r.cancel;
    await r.promise;
    waves[inst] = { sr: sr0 / DEC, data };
    if (i === 0 && !always) {
      // the export without the renders: one render as long as this one, and the frames (about 5 ms each at 30 frames a
      // second); a test page may lower the limit (globalThis.codingMiskScopeLimit)
      const one = performance.now() - t0, frames = total * 30 * 5, base = one + frames, extra = one * instruments.length, limit = globalThis.codingMiskScopeLimit ?? 1;
      if (extra > base * limit) {
        console.info(`[fast video] scope and spectrum from the whole song: ${instruments.length} renders of ${(one / 1000).toFixed(1)} s would make the export more than twice as long`);
        toast(t('cwScopeFallback'));
        return false;
      }
    }
  }
  console.info(`[fast video] scope and spectrum from their own instruments: ${instruments.join(', ')}`);
  return true;
}
// ---------- fragments and texts for sharing (#57) ----------
const FRAG_KEY = 'coding-misk-fragments', FRAG_N = 'coding-misk-fragment-n';
// stageRatio: the app's stage, for "whole visual" (the scenes draw the same picture at the same proportions)
const stageRatio = () => { const c = $('#stage'), r = c && c.clientHeight ? c.clientWidth / c.clientHeight : 0; return r > 1 ? Math.min(4, r) : 2.4; };
const fragOpts = () => ({ ...fragmentOpts(store.get(FRAG_KEY, {}) || {}), stageRatio: stageRatio() });
const setFragOpt = (k, v) => store.set(FRAG_KEY, { ...fragOpts(), [k]: v });
const nextFragment = () => Math.max(1, +store.get(FRAG_N, 1) || 1);
// the picker's shape: the song JSON when there is one, else the sections alone
function shapeFor(sg) {
  if (sg.session && sg.doc && sg.doc.tracks) {
    // a session with grown songs (radio-profiles D12): tracks are silent until the steps bring them in, fragments start on
    // a step, and the first steps of a grown song (one sound alone, or its silent lead-in) only when nothing else fits
    const sh = shapeOf(sg.doc, absoluteClips), map = buildMap({ tracks: sg.doc.tracks, build: buildSteps(sg.build) }, sh.bars);
    sh.tracks = sh.tracks.map(t => ({ ...t, off: (map[t.id] || {}).off || [] }));
    sh.steps = [...new Set(buildSteps(sg.build).map(x => x.at))];
    sh.leads = sg.session.grown.flatMap(b => sh.steps.filter(x => x >= b).slice(0, 2));
    return sh;
  }
  if (sg.doc && sg.doc.sections && sg.doc.tracks && sg.doc.crescendo) {
    // a Crescendo song (#64): tracks are silent until the build brings them in, and fragments start on a step
    const sh = shapeOf(sg.doc, absoluteClips), map = buildMap(sg.doc, sh.bars);
    sh.tracks = sh.tracks.map(t => ({ ...t, off: (map[t.id] || {}).off || [] }));
    sh.steps = [...new Set(buildSteps(sg.doc).map(x => x.at))];
    return sh;
  }
  if (sg.doc && sg.doc.sections && sg.doc.tracks) return shapeOf(sg.doc, absoluteClips);
  return { bars: sg.meta.bars, sections: sg.meta.sections.map(x => ({ label: x.label, start: x.start, len: x.len })), tracks: [{ type: 'any', clips: [{ start: 0, bars: sg.meta.bars }] }] };
}
// a session's songs joined into one playable song, as its export does
// (grown songs as the radio plays them, radio-profiles D12)
const joinItems = (items, seed, options, id) => sessionPlayable(items, seed, options, id, radio ? radio.airSongs(items) : null);
// a source: a song id, a playlist session id, or a recipe object (the file saved with a radio export)
// → { sg, title, key, seed, songs, cut } or { error }
function fragmentSource(src) {
  if (src && typeof src === 'object') {
    if (!radio || !src.seed) return { error: 'source' };
    const ex = src.export || {}, from = ex.from || 0, items = radio.rebuild(src, from + (ex.count || 1)).slice(from);
    const sg = joinItems(items, src.seed, src.options, 'recipe');
    return { sg, title: `Radio ${src.seed}`, key: `recipe:${src.seed}:${from}`, seed: String(src.seed), songs: items.map(x => ({ song: x.song, title: x.song.title, artist: x.artist || '' })), cut: ex.cut ? { cut: ex.cut, fade: ex.fade || 0 } : null };
  }
  // the Decode tab's track (track-to-code D16): its Full song, the sections named by kind give the picker its weights, the original's
  // span of each fragment goes with its render
  if (src === 'decode') {
    const d = decodeTab && decodeTab.exportSource();
    if (!d) return { error: 'source' };
    return { sg: d.sg, title: d.title, key: `decode:${d.key}`, seed: d.key, songs: null, shape: shapeOf(clone(d.song), absoluteClips), cover: d.cover, textsTitle: d.cover.attribution ? d.title : t('dcHeading'), jobFor: d.fragment };
  }
  const s = playlists.session(src);
  if (s && radio) {
    const items = s.frozen || radio.rebuild(s.recipe, s.count), sg = joinItems(items, s.recipe.seed, s.recipe.options, src);
    return { sg, title: s.title, key: `session:${src}`, seed: String(s.recipe.seed), songs: items.map(x => ({ song: x.song, title: x.song.title, artist: x.artist || '' })) };
  }
  const c = cards.find(x => x.tr.id === src);
  if (!c) return { error: 'source' };
  const sg = c.tr.kind === 'composed' ? playable({ ...prepare(clone(c.tr)), kind: 'composed' }) : c.p;
  return { sg, title: c.tr.title || sg.title, key: `song:${src}`, seed: String(src), songs: null, inspiration: c.tr.inspiration || null };
}
// the facts the texts need: song titles with their start in seconds, genres, length
function textsInfo(src, kind, extra = {}) {
  const sg = src.sg, T = tempoClock(sg.meta.bpm.map(Number)), songs = [];
  if (src.songs) for (const sec of sg.meta.sections) { const n = parseInt(sec.label, 10); if (n && !songs[n - 1]) songs[n - 1] = { title: src.songs[n - 1] ? src.songs[n - 1].title : sec.label, start: T.seconds(sec.start) }; }
  const docs = src.songs ? src.songs.map(x => x.song) : [sg.doc || {}];
  const genres = docs.flatMap(d => (d && d.tags && (d.tags.genres || d.tags.styles)) || (d && typeof d.genre === 'string' ? [d.genre] : []));
  const seconds = src.seconds ?? (src.cut ? src.cut.cut : sg.meta.seconds);
  // a decoded track (track-to-code D16): the rights line, and with Attribution off a title that names nothing
  const cover = src.cover ? { cover: { ...src.cover, lang: getLang() } } : {};
  return { kind, title: src.textsTitle ?? src.title, songs: songs.filter(Boolean), genres, seconds, seed: src.seed, ...(src.inspiration ? { inspiration: src.inspiration } : {}), ...cover, ...extra };
}
function saveTexts(info, base) {
  const tx = textsFor(info);
  setTimeout(() => saveBlob(fileName(base, 'txt'), new Blob([textFile(tx)], { type: 'text/plain' })), 600);
  return tx;
}
// fragments of a source: n at random (length seconds), or one from..to (seconds). Saves one video each, their texts and
// a list. o: the vertical settings (Settings → Video) overridden by opts. Returns { files, items } or { error }.
async function makeFragments(opts = {}) {
  if (fastJob || rec || capture) return { error: 'busy' };
  const src = fragmentSource(opts.source); if (src.error) return src;
  // settings, then what the call says: format, show, aspect, bands (true/false or { tagline, taglineMode, fullLine, vTitle }), rotate, codeMode, label, glitch, or an old layout name
  const pick = ['format', 'show', 'aspect', 'rotate', 'bleed', 'files', 'codeMode', 'label', 'glitch', 'layout', 'look', 'render', 'soulView', 'tagline', 'taglineMode'].reduce((a, k) => (opts[k] !== undefined ? { ...a, [k]: opts[k] } : a), {});
  // bands: true/false for both, or { bands, bandTop, bandBottom, tagline, … }; a call's choice wins over the settings
  const bandObj = typeof opts.bands === 'object' && opts.bands ? opts.bands : opts.bands !== undefined ? { bands: !!opts.bands } : {};
  const bands = 'bands' in bandObj ? { bandTop: bandObj.bands, bandBottom: bandObj.bands, ...bandObj } : bandObj;
  for (const k of ['bandTop', 'bandBottom']) if (opts[k] !== undefined) bands[k] = !!opts[k];
  const o = { ...fragmentOpts({ ...(store.get(FRAG_KEY, {}) || {}), ...pick, ...bands }), stageRatio: stageRatio() };
  const shape = src.shape || shapeFor(src.sg), bpm = src.sg.meta.bpm.map(Number);
  let picks;
  if (opts.from !== undefined && opts.to !== undefined) { const f = fragmentBetween(shape, bpm, +opts.from, +opts.to); if (f.error) return f; picks = [f]; }
  else picks = pickFragments(shape, bpm, { n: Math.max(1, opts.n | 0 || 1), length: +opts.length || o.vLength, seed: `${src.seed}/${opts.seed ?? ''}` });
  if (src.cut) picks = picks.filter(x => x.end <= src.cut.cut + 1e-6);
  if (!picks.length) return { error: 'none' };
  const files = [], items = [];
  let last = null;
  for (let i = 0; i < picks.length; i++) {
    const p = picks[i], n = nextFragment(), code = fragmentCode(src.key, p.start), label = fragmentLabel(code, n);
    // the tagline: the fixed one, or in random mode the fragment's own (the same for the same fragment)
    const tagline = o.bands ? (o.taglineMode === 'random' ? taglineFor(code) : o.tagline) : '';
    if (opts.onProgress) opts.onProgress(i, picks.length);
    const file = `${src.title} · fragment #${String(n).padStart(3, '0')}`;
    // the files chosen (#57): the video, the audio alone (the export format), then texts and the list below
    const want = k => o.files.includes(k), saved = [];
    let stop = false;
    if (want('video')) { const name = await exportVideoFast(src.sg, src.title, { songs: src.songs, dec: src.jobFor ? { job: src.jobFor() } : null, frag: { start: p.start, end: p.end, label: o.label ? label : '', code, tagline, msgs: glitchMessages(code), o, file, noCaptions: !!opts.noCaptions } }); if (name === 'cancelled') stop = true; else if (!name) return { error: 'render', files, items }; else saved.push(name); }
    if (!stop && want('audio')) { const name = await exportFast(src.sg, src.title, null, null, { dec: src.jobFor ? { job: src.jobFor() } : null, frag: { start: p.start, end: p.end, file } }); if (name === 'cancelled') stop = true; else if (!name) return { error: 'render', files, items }; else saved.push(name); }
    if (stop) break;
    const name = saved[0] || file;
    store.set(FRAG_N, n + 1);
    // a session's fragment is named after the song playing at its start
    const info = textsInfo(src, 'fragment', { fragment: { label, start: p.start, end: p.end }, tagline, fullLine: o.fullLine, seed: `${src.seed}/${code}` });
    const at = info.songs.filter(x => x.start <= p.start + 1e-6).pop();
    const fInfo = { ...info, title: at ? at.title : info.title }, tx = want('texts') ? saveTexts(fInfo, file) : textsFor(fInfo);
    last = { tx, info: fInfo };
    files.push(...saved); items.push({ file: name, files: saved, label, start: +p.start.toFixed(3), end: +p.end.toFixed(3), from: clockOf(p.start), to: clockOf(p.end), title: tx.title });
  }
  if (items.length) {
    if (o.files.includes('list')) {
      const list = { source: typeof opts.source === 'object' ? 'recipe' : opts.source, title: src.title, seed: src.seed, format: o.format, show: o.show, aspect: o.aspect, rotate: o.rotate, items };
      setTimeout(() => saveBlob(fileName(`${src.title} · fragments`, 'json'), new Blob([JSON.stringify(list, null, 2) + '\n'], { type: 'application/json' })), 900);
    }
    toast(t('fragSaved', { n: items.length }));
    if (last && !opts.quiet && !opts.onTexts) showTexts(last.tx, () => last.info);
    if (last && opts.onTexts) opts.onTexts(last);
  }
  return { files, items };
}
// the texts of a source, without saving anything (the panel and agents)
function sourceTexts(source, draw = 0) { const src = fragmentSource(source); return src.error ? src : textsFor({ ...textsInfo(src, 'video'), draw }); }
// a texts box (#57): title and description to copy, edit and draw again; info(): the facts textsFor needs
function textsBox(el, tx, info, caption = '') {
  let draw = 0;
  el.innerHTML = `${caption ? `<p class="hint muted small" data-tx-cap>${esc(caption)}</p>` : ''}
    <label class="lbl">${esc(t('textsTitleLbl'))}<input data-tx-title data-no-knob></label>
    <label class="lbl">${esc(t('textsDescLbl'))}<textarea data-tx-desc rows="9" data-no-knob></textarea></label>
    <div class="tp-actions"><button class="btn" data-tx="copy-title">${esc(t('textsCopyTitle'))}</button><button class="btn" data-tx="copy-desc">${esc(t('textsCopyDesc'))}</button><button class="btn" data-tx="draw">${esc(t('textsDraw'))}</button></div>
    <div class="tx-fields">${['tags', 'hashtags', 'category'].map(k => `<label class="lbl tx-field">${esc(t(`texts:${k}`))}<span><input data-tx-${k} readonly data-no-knob><button class="chip" data-tx="copy-${k}">${esc(t('textsCopy'))}</button></span></label>`).join('')}</div>`;
  // the upload fields (#57): tags as a comma list, hashtags spaced, the category
  const fill = x => { el.querySelector('[data-tx-title]').value = x.title; el.querySelector('[data-tx-desc]').value = x.description;
    el.querySelector('[data-tx-tags]').value = (x.tags || []).join(', '); el.querySelector('[data-tx-hashtags]').value = (x.hashtags || []).join(' '); el.querySelector('[data-tx-category]').value = x.category || ''; };
  fill(tx);
  el.onclick = async e => {
    const b = e.target.closest('[data-tx]'); if (!b || b.dataset.tx === 'close') return;
    if (b.dataset.tx === 'draw') { draw++; fill(textsFor({ ...info(), draw })); return; }
    const v = el.querySelector(`[data-tx-${{ 'copy-title': 'title', 'copy-desc': 'desc' }[b.dataset.tx] || b.dataset.tx.slice(5)}]`).value;
    try { await navigator.clipboard.writeText(v); toast(t('textsCopied')); } catch (err) { toast(t('textsCopyFail')); }
  };
}
// the texts panel (#57): shown after a save, with copy and draw again
let textsPanel = null;
function showTexts(tx, info) {
  if (!tx) return;
  if (textsPanel) textsPanel.remove();
  const el = document.createElement('div');
  el.className = 'texts-panel'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', t('textsTitle'));
  el.innerHTML = `<div class="tp-head"><b>${esc(t('textsTitle'))}</b><button class="chip" data-tx-close aria-label="${esc(t('close'))}">✕</button></div><div data-tx-box></div>`;
  document.body.appendChild(el); textsPanel = el;
  textsBox(el.querySelector('[data-tx-box]'), tx, info);
  el.querySelector('[data-tx-close]').addEventListener('click', () => { el.remove(); textsPanel = null; });
}
// the fragments menu (#57): opened by any [data-frag="<song or session id>"] (or a recipe object); random (count, length,
// seed) or from–to; format, what to show, the visual's proportions, turned by 90°; a live preview of the composition
let fragMenu = null;
// the files a fragment saves, in a word or a list
const filesLabel = list => (list.length === F_FILES.length ? t('fragFilesAll') : list.map(k => t(`fragFile:${k}`)).join(' · '));
function openFragMenu(source, anchor) {
  if (fragMenu) { const same = fragMenu.source === source; closeFragMenu(); if (same) return; }
  const o = fragOpts(), el = document.createElement('div');
  el.className = 'frag-menu card'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', t('fragTitle'));
  const sel = (id, list, cur, label) => `<select id="${id}" data-no-knob>${list.map(k => `<option value="${esc(k)}"${k === cur ? ' selected' : ''}>${esc(label(k))}</option>`).join('')}</select>`;
  const looks = ['song', 'random', ...PICK_LOOKS.map(l => l[0])], lookName = k => (k === 'song' || k === 'random' ? t(`fragPick:${k}`) : tx((PICK_LOOKS.find(l => l[0] === k) || [k, k])[1]));
  const views = ['song', 'random', ...SOUL_VIEWS], viewName = k => (k === 'song' || k === 'random' ? t(`fragPick:${k}`) : `${k.toUpperCase()} · ${SOUL_VIEW_NAMES[k]}`);
  const chk = (id, on, label) => `<label class="rx-opt"><input type="checkbox" id="${id}"${on ? ' checked' : ''}> <span>${esc(label)}</span></label>`;
  el.innerHTML = `<div class="tp-head"><b>${esc(t('fragTitle'))}</b><button class="chip" data-fm="close" aria-label="${esc(t('close'))}">✕</button></div>
    <div class="fm-body"><div class="fm-form">
    <div class="rx-group" role="radiogroup" aria-label="${esc(t('fragTitle'))}">
    <label class="rx-opt"><input type="radio" name="fm-kind" value="random" checked> <span>${esc(t('fragRandom'))}</span>
      <input type="number" id="fm-n" min="1" max="20" value="3" aria-label="${esc(t('fragCount'))}" data-no-knob> × <input type="number" id="fm-len" min="5" max="180" value="${o.vLength}" aria-label="${esc(t('fragLength'))}" data-no-knob> s
      ${[15, 30, 60].map(x => `<button class="chip" data-fm-len="${x}">${x}</button>`).join('')}</label>
    <label class="rx-opt"><input type="radio" name="fm-kind" value="between"> <span>${esc(t('fragBetween'))}</span>
      <input id="fm-from" placeholder="1:20" aria-label="${esc(t('fragFrom'))}" data-no-knob size="6"> – <input id="fm-to" placeholder="1:50" aria-label="${esc(t('fragTo'))}" data-no-knob size="6"></label>
    </div>
    <label class="rx-opt"><span>${esc(t('fragFormat'))}</span>${sel('fm-format', Object.keys(F_FORMATS), o.format, k => t(`fragFormat:${k}`))}</label>
    <label class="rx-opt"><span>${esc(t('fragShow'))}</span>${sel('fm-show', F_SHOWS, o.show, k => t(`fragShow:${k}`))}</label>
    <label class="rx-opt"><span>${esc(t('fragAspect'))}</span>${sel('fm-aspect', F_ASPECTS, o.aspect, k => t(`fragAspect:${k}`))}</label>
    <label class="rx-opt"><span>${esc(t('fragLook'))}</span>${sel('fm-look', looks, o.look, lookName)}</label>
    <label class="rx-opt"><span>${esc(t('fragSoulView'))}</span>${sel('fm-soulview', views, o.soulView, viewName)}</label>
    <div class="rx-opt">${chk('fm-band-top', o.bandTop, t('fragBandTop'))}${chk('fm-band-bottom', o.bandBottom, t('fragBandBottom'))}</div>
    <div class="rx-opt">${chk('fm-bleed', o.bleed, t('fragBleed'))}${chk('fm-rotate', o.rotate, t('fragRotate'))}</div>
    <details class="fm-more"><summary>${esc(t('fragMore'))}</summary>
      <label class="rx-opt"><span>${esc(t('fragCode'))}</span>${sel('fm-code', F_CODE, o.codeMode, k => t(`fragCode:${k}`))}</label>
      <div class="rx-opt"><span>${esc(t('setFragTagline'))}</span><input id="fm-tagline" value="${esc(o.tagline)}" maxlength="60" data-no-knob size="22" aria-label="${esc(t('setFragTagline'))}"><button class="dice" data-fm-die title="${esc(t('fragDie'))}" aria-label="${esc(t('fragDie'))}">${DICE}</button><button class="dice" data-fm-revert title="${esc(t('fragRevert'))}" aria-label="${esc(t('fragRevert'))}"${o.tagline === V_DEFAULTS.tagline ? ' hidden' : ''}>${REVERT}</button></div>
      <label class="rx-opt"><span>${esc(t('setFragFull'))}</span><input id="fm-full" value="${esc(o.fullLine)}" maxlength="60" placeholder="${esc(t('setFragFullHint'))}" data-no-knob size="22"></label>
      <div class="rx-opt">${chk('fm-title', o.vTitle, t('setFragTitle'))}${chk('fm-label', o.label, t('setFragLabel'))}${chk('fm-glitch', o.glitch, t('setFragGlitch'))}</div>
      <label class="rx-opt"><span>${esc(t('fragSeed'))}</span><input id="fm-seed" placeholder="${esc(t('fragSeedHint'))}" data-no-knob size="18"></label>
    </details>
    <details class="fm-files"><summary>${esc(t('fragFiles'))}: <span data-fm-files-sum>${esc(filesLabel(o.files))}</span></summary>
      <div class="fm-files-list">${F_FILES.map(k => `<label class="rx-opt"><input type="checkbox" data-fm-file="${k}"${o.files.includes(k) ? ' checked' : ''}> <span>${esc(t(`fragFile:${k}`))}</span></label>`).join('')}</div></details>
    <div class="rx-opt fm-caps"><span class="muted small">${esc(t(capS.on && capS.videos ? 'capExportOn' : 'capExportOff'))} · <a href="#set-captions" data-fm-caps>${esc(t('capExportLink'))}</a></span>${capS.on && capS.videos ? chk('fm-nocap', false, t('capExportNone')) : ''}</div>
    <p class="hint muted small" data-fm-hint>${esc(t('fragHint', { n: String(nextFragment()).padStart(3, '0') }))}</p>
    <div class="tp-actions"><button class="btn primary" data-fm="go">${esc(t('fragGo'))}</button><span class="muted small" data-fm-status></span></div>
    </div><figure class="fm-prev"><canvas id="fm-preview" width="180" height="320" aria-label="${esc(t('vidPreview'))}"></canvas><figcaption class="hint muted small">${esc(t('fragPreviewHint'))}</figcaption></figure>
    <section class="fm-texts" aria-label="${esc(t('textsTitle'))}"><b class="small">${esc(t('textsTitle'))}</b><div data-fm-texts></div></section></div>`;
  (anchor.closest('.songbar, .pl-row, .set-card, .dc-export') || anchor).insertAdjacentElement('afterend', el);
  // what the form says now, saved as the settings so the preview, Settings and the next fragments agree
  const v = id => el.querySelector(id), form = () => ({ format: v('#fm-format').value, show: v('#fm-show').value, aspect: v('#fm-aspect').value, look: v('#fm-look').value, soulView: v('#fm-soulview').value,
    files: [...el.querySelectorAll('[data-fm-file]:checked')].map(x => x.dataset.fmFile), bandTop: v('#fm-band-top').checked, bandBottom: v('#fm-band-bottom').checked, bands: v('#fm-band-top').checked || v('#fm-band-bottom').checked, bleed: v('#fm-bleed').checked, rotate: v('#fm-rotate').checked, codeMode: v('#fm-code').value, tagline: v('#fm-tagline').value, taglineMode: 'fixed', fullLine: v('#fm-full').value, vTitle: v('#fm-title').checked, label: v('#fm-label').checked, glitch: v('#fm-glitch').checked });
  const remember = () => { const f = form(); for (const [k, x] of Object.entries(f)) setFragOpt(k, x); soul.force(previewView()); };
  // the preview shows the chosen soul view; the visual follows the stage (pick it there, or the arrows)
  const previewView = () => { const c = v('#fm-soulview').value; return c === 'random' ? SOUL_VIEWS[0] : SOUL_VIEWS.includes(c) ? c : null; };
  el.addEventListener('change', e => { remember(); if (e.target.dataset.fmFile) v('[data-fm-files-sum]').textContent = filesLabel(fragOpts().files); });
  el.addEventListener('input', e => { if (e.target.matches('#fm-tagline, #fm-full')) remember(); if (e.target.matches('#fm-tagline')) v('[data-fm-revert]').hidden = e.target.value === V_DEFAULTS.tagline; });
  v('#fm-look').addEventListener('change', () => { const c = v('#fm-look').value; if (PICK_LOOKS.some(l => l[0] === c)) setLook(c); });
  video.previewVertical(v('#fm-preview'), () => { const x = fragOpts(); return { ...x, size: fragmentSize(x), next: nextFragment() }; }, c => (song && song.meta ? song.meta.sectionAt(c) : -1));
  soul.force(previewView());
  // the texts beside the form: the source's, then the last fragment's
  const src0 = fragmentSource(source);
  if (!src0.error) textsBox(v('[data-fm-texts]'), textsFor(textsInfo(src0, 'video')), () => textsInfo(src0, 'video'), t('fragTextsSource'));
  fragMenu = { el, source };
  const status = x => { v('[data-fm-status]').textContent = x; };
  el.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || b.closest('[data-fm-texts]')) return;
    if (b.dataset.fmLen) { v('#fm-len').value = b.dataset.fmLen; v('input[value="random"]').checked = true; return; }
    // the die puts another phrase in the tagline, the arrow brings the default back
    if (b.dataset.fmDie !== undefined || b.dataset.fmRevert !== undefined) { v('#fm-tagline').value = b.dataset.fmDie !== undefined ? nextTagline(v('#fm-tagline').value) : V_DEFAULTS.tagline; v('[data-fm-revert]').hidden = v('#fm-tagline').value === V_DEFAULTS.tagline; remember(); return; }
    if (b.dataset.fm === 'close') { closeFragMenu(); return; }
    if (b.dataset.fm !== 'go') return;
    if (fastJob) { fastJob.cancel(); return; }
    remember();
    const kind = el.querySelector('input[name="fm-kind"]:checked').value;
    const opts = { source, seed: v('#fm-seed').value.trim(), noCaptions: !!(v('#fm-nocap') && v('#fm-nocap').checked), onProgress: (i, n) => status(t('fragProgress', { i: i + 1, n })),
      onTexts: last => { if (fragMenu && fragMenu.el === el) textsBox(v('[data-fm-texts]'), last.tx, () => last.info, t('fragTextsLast', { label: last.info.fragment.label })); } };
    if (kind === 'between') {
      const from = parseTime(v('#fm-from').value), to = parseTime(v('#fm-to').value);
      if (Number.isNaN(from) || Number.isNaN(to)) { toast(t('fragBadTime')); return; }
      Object.assign(opts, { from, to });
    } else Object.assign(opts, { n: +v('#fm-n').value || 1, length: +v('#fm-len').value || o.vLength });
    b.textContent = t('fragCancel');
    const r = await makeFragments(opts);
    b.textContent = t('fragGo');
    soul.force(previewView());
    if (r.error) { status(''); toast(t(`fragErr:${r.error}`)); return; }
    status(t('fragDone', { n: r.items.length }));
    v('[data-fm-hint]').textContent = t('fragHint', { n: String(nextFragment()).padStart(3, '0') });
    if (opts.n && r.items.length < opts.n) toast(t('fragFewer', { n: r.items.length }));
  });
}
function closeFragMenu() { if (!fragMenu) return; fragMenu.el.remove(); fragMenu = null; video.previewVertical(null); soul.force(null); }
document.addEventListener('click', e => { const b = e.target.closest('[data-frag]'); if (b) { e.stopPropagation(); openFragMenu(b.dataset.frag, b); } }, true);
globalThis.codingMiskClips = {
  fragments: opts => makeFragments(opts),
  texts: ({ source, draw = 0 } = {}) => sourceTexts(source, draw),
  sources: () => ({ songs: cards.filter(c => c.tr.kind === 'composed').map(c => ({ id: c.tr.id, title: c.tr.title })), sessions: playlists.sessions() }),
  get job() { return fastJob ? { progress: fastJob.progress, phase: fastJob.phase } : null; },
  next: () => nextFragment(),
};
// the playlist row's export of a session (#8): audio rendered fast as one joined song, or a video (the Export display)
async function exportSession(id) {
  const s = playlists.session(id); if (!s || !radio) return;
  if (fastJob) { if (fastJob.id === id) fastJob.cancel(); return; }
  if (sessionVid) return recordSession(id);
  const asVideo = outKind() === 'video';
  if (exportSpeed() === 'fast' && (!asVideo || video.opts().layout !== 'tab')) {
    try {
      const items = s.frozen || radio.rebuild(s.recipe, s.count);
      const sg = joinItems(items, s.recipe.seed, s.recipe.options, id);
      const songs = items.map(x => ({ song: x.song, title: x.song.title, artist: x.artist || '' }));
      if (await (asVideo ? exportVideoFast(sg, s.title, { songs, seed: String(s.recipe.seed) }) : exportFast(sg, s.title, null, null, { songs, seed: String(s.recipe.seed) }))) return;
    } catch (e) { console.warn('[session export]', e); }
    toast(t('exportFastFailed'));
  }
  return recordSession(id, asVideo);
}
$('#tr-export').addEventListener('click', () => exportTrack(compiled, 'track', outKind() === 'video'));
$('#tr-out').innerHTML = outKindButton() + exportGear();
// Continue in radio (#29): the song in Compose is song 0 of a new radio session, from the bar it is at
const continuable = sg => (sg.tracks || []).some(x => x.type !== 'code' && x.type !== 'voice');
function continueInRadio(sg, from = 0) {
  if (!radio || !continuable(sg)) { toast(t('steerWhy:lead')); return; }
  queue = null;
  const { kind, ...plain } = clone(sg);
  radio.continueSong(absoluteClips(plain), from, leadHow({ ...sg, kind: 'composed' }));
  showTab('radio');
}
// how a song plays here, for song 0 of the radio (radio-profiles D2): growing (Crescendo or Live coder) with its profile
// and the controls it has (its configuration, or its trial), so the radio grows it the same; else in blocks, with
// `declared` when its profile or the Live build switch put it there (an undeclared song may take the radio's forced one)
function leadHow(tr) {
  const lv = liveOf(tr);
  if (lv.on && lv.style === 'crescendo' && crescendoOf(tr)) return { profile: controlsProfile(lv.ctl), controls: clone(lv.ctl) };
  return { declared: !!(songProfile(tr) || tr.config || trialOf(tr) || lv.on) };
}
$('#tr-radio').addEventListener('click', () => { const s = sched(); continueInRadio(T, mode === 'track' && isPlaying() && s ? Math.max(0, Math.floor(s.now())) : 0); });

// ---------- arrangiatore: sezioni × tracce ----------
const starts = () => { const out = []; let p = 0; for (const s of T.sections) { out.push(p); p += s.bars; } return out; };
const secIndex = name => T.sections.findIndex(s => s.name === name);
const isWhole = c => c.section !== undefined && c.start === undefined && c.bars === undefined;
// clip che copre esattamente la sezione j (le celle della griglia)
const wholeClip = (tr, j) => tr.clips.find(c => isWhole(c) && c.section === T.sections[j].name);
// posizione assoluta di ogni clip, in battute
function spans(tr) {
  const st = starts();
  return tr.clips.map(c => {
    let s = c.start, b = c.bars;
    if (c.section !== undefined) { const j = secIndex(c.section); if (j < 0) return null; s = s ?? st[j]; b = b ?? (st[j] + T.sections[j].bars - s); }
    return { c, s, e: s + b };
  }).filter(Boolean);
}
// contenuto di una cella: un clip intero, oppure clip parziali ("personalizzati", si modificano nella timeline)
function cellOf(tr, j) {
  const w = wholeClip(tr, j); if (w) return { clip: w };
  const a = starts()[j], b = a + T.sections[j].bars, parts = spans(tr).filter(x => x.s < b && a < x.e);
  return parts.length ? { parts } : null;
}
const curTrack = () => T.tracks[tk];
const baseSettings = type => type === 'code' ? { visual: 'fx' } : type === 'voice' || type === 'spoken' ? { ...VOICE_DEFAULT } : Object.fromEntries(SETTING_FIELDS[type].filter(k => !SOUND_FIELDS.includes(k)).map(k => [k, DEFAULT[type][k]]));
// impostazioni che suonano nella sezione selezionata: traccia + eventuale modifica solo per questa sezione
// clip su cui agiscono pattern e impostazioni "solo qui": nella timeline quello scelto, altrimenti quello della sezione
const focusClip = tr => (arrMode === 'timeline' && tr === curTrack() && selClip !== null && tr.clips[selClip]) || wholeClip(tr, sel);
const eff = tr => { const c = focusClip(tr); return { ...baseSettings(tr.type), ...tr.settings, ...((c && c.set) || {}) }; };
const patOf = tr => { const c = focusClip(tr); const k = editPat && tr === curTrack() && tr.patterns[editPat] ? editPat : c && tr.patterns[c.pattern] ? c.pattern : Object.keys(tr.patterns)[0]; return k; };
const secFull = () => ({ ...SECTION_DEFAULTS, ...SEC() });
// stato v1 equivalente al pattern in modifica (per i passi del preset e le note)
const patState = tr => clipState(secFull(), tr, { pattern: patOf(tr) });
const nextKey = tr => { for (let i = 0; i < 26; i++) { const k = String.fromCharCode(65 + i); if (!tr.patterns[k]) return k; } return 'P' + Date.now() % 1000; };
const DEFAULT_PATTERN = {
  drums: () => ({ rows: Object.fromEntries(Object.entries(GROOVES.trance[1]).filter(([, v]) => v.includes('x'))) }),
  bass: () => ({ preset: 'rolling' }), guitar: () => ({ preset: 'power8' }), arp: () => ({ preset: 'su', speed: '16' }),
  hook: () => ({ preset: 'richiamo' }), pad: () => ({ preset: 'pad' }), texture: () => ({ rhythm: 'bar' }), riser: () => ({}), voice: () => ({}), spoken: () => ({ way: 'refrain', text: 'vocab:night', every: 4 }),
  code: () => ({ code: 'note("a2 ~ c3 [e3 a3]").s("triangle").lpf(1800).gain(.4)' }),
};
const ACT_IDS = { drums: 'kick,snare,hats', bass: 'bass', guitar: 'guitar', arp: 'arp', hook: 'hook', pad: 'pad', texture: 'fx', riser: 'riser', voice: 'fx', spoken: 'fx' };
const trackLabel = tr => tr.name || t(tr.type) || tr.id;

function selectScene(i) {
  if (i < 0 || i >= T.sections.length || i === sel) return;
  sel = i; editPat = null;
  if (!isPlaying()) ended = null;
  saveDraft(); renderArranger(); renderTrackPanel();
}
function selectTrack(i) {
  if (i < 0 || i >= T.tracks.length) return;
  if (i !== tk) { tk = i; editPat = null; selClip = null; }
  saveDraft(); renderArranger(); renderTrackPanel(); highlightTrack();
}
function renderTrackPick() {
  const list = composedTracks();
  if (!list.some(tr => tr.id === T.id)) list.push({ ...T, kind: 'composed' });
  $('#track-pick').innerHTML = list.map(tr => `<option value="${esc(tr.id)}">${esc(tr.id === T.id ? T.title : tr.title)}${!isBuiltin(tr.id) ? ` · ${t('mine')}` : ''}</option>`).join('');
  $('#track-pick').value = T.id;
}
function renderArranger() {
  const total = T.sections.reduce((a, s) => a + s.bars, 0);
  $('#arranger').classList.toggle('tl-mode', arrMode === 'timeline');
  // one key for the view (fix-30, A1): the icon and name of the view in use; pressed, the other view
  { const b = $('#arr-mode-btn'), tl = arrMode === 'timeline', go = t('arrSwitchTo', { view: t(tl ? 'viewSections' : 'viewTimeline') });
    b.dataset.mode = arrMode; b.title = go; b.setAttribute('aria-label', go);
    const h = `${tl ? VIEW_FREE : VIEW_SECTIONS}<span>${esc(t(tl ? 'viewTimeline' : 'viewSections'))}</span>`; if (b.dataset.h !== h) { b.innerHTML = h; b.dataset.h = h; } }
  $('#arr-mode-hint').textContent = arrMode === 'timeline' ? t('timelineHint') : '';
  const own = hasBuild(T), lt = $('#live-toggle'), lv = liveOf(T), crescendo = lv.on && lv.style === 'crescendo';
  lt.setAttribute('aria-pressed', own || lv.on); lt.disabled = own && !crescendo; lt.title = own && !crescendo ? t('liveOwn') : t('liveHint');
  const C = lv.ctl, on = own || lv.on;
  // the profiles as presets on top of the panel; "custom" when a control below was changed by hand
  $('#live-profile').innerHTML = PROFILE_IDS.map(id => `<button class="chip" role="radio" data-profile="${id}" aria-checked="${id === C.id}" aria-pressed="${id === C.id}" title="${esc(t(`profileHint:${id}`))}">${esc(t(`profile:${id}`))}</button>`).join('');
  $('#live-custom').hidden = !C.custom;
  $('#live-profile').title = (songProfile(T) || T.config) && !trialOf(T) ? t('profileDeclared') : t('profileHint');
  { const cfg = cfgOf(T), pl = $('#live-duration option[value="planned"]'); pl.hidden = pl.disabled = !cfg.durationTarget; }
  $('#live-growth').value = C.growth; $('#live-duration').value = C.duration; $('#live-duration').disabled = C.growth !== 'natural';
  $('#live-target-off').hidden = !(targetFreed === T.id && !cfgOf(T).durationTarget);
  renderShape(C, on && crescendo);
  $('#live-style').value = lv.style; $('#live-style').disabled = !on;
  // the Voices group (voice-placement): always shown; a narrator control that cannot apply is disabled and says why:
  // the song does not build live, Narrated growth outside Crescendo, the narrator off (profile-options)
  const narOff = C.narrator === false, why = !on ? 'narratorNeedsLive' : null;
  // (voice-full-controls D15: the narrator on is a switch in the title row of its block; off greys the block)
  $('#live-narrator').setAttribute('aria-pressed', C.narrator !== false);
  $('#live-narrator .vs-txt').textContent = t(C.narrator !== false ? 'switchOn' : 'switchOff');
  if (!$('#live-narrator .ico')) $('#live-narrator .vs-lamp').insertAdjacentHTML('afterend', POWER);
  $('#live-narrator').disabled = !on; $('#live-narrator').title = why ? t(why) : t('voiceSwitchTip', { voice: t('narratorLbl') });
  $('#live-narrator-row').classList.toggle('off', !on || narOff);
  // the Live build off (narrator-ghost-row, Voices note): the block says the song has no narrator, its Sound and
  // Narrator lines fold (their remembered state comes back with the Live build on)
  $('#live-narrator-row').classList.toggle('no-live', !on);
  $('#live-narrator-note').hidden = on;
  const nt = voiceOf(T);
  $('#live-narrator-sub').textContent = nt ? `${t('narratorLbl')} · ${trackLabel(nt)}` : t('narratorLbl');
  $('#live-narrator-style').value = C.narratorStyle || 'auto'; $('#live-narrator-style').disabled = !on || narOff;
  $('#live-narrator-style').title = t(why || (narOff ? 'narratorStyleOff' : 'narratorStyleHint'));
  $('#live-narrated').hidden = false; $('#live-narrated').setAttribute('aria-pressed', C.narrated);
  $('#live-narrated').disabled = !crescendo || narOff; $('#live-narrated').title = t(why || (!crescendo ? 'narratedNeedsCrescendo' : narOff ? 'liveNarratedOff' : 'liveNarratedHint'));
  renderSongVoice();
  renderNarratorParts(why ? t(why) : narOff ? t('voiceOffTip', { voice: t('narratorLbl') }) : '', !on);
  // the live build options: a panel under the "Live build" button; with the Live build off it keeps the code options
  // (comments, technical functions, title, lit notes, line breaks: profile-options) under the title "Code"
  lt.setAttribute('aria-expanded', on);
  $('#live-legend').textContent = t(on ? 'liveBuild' : 'codeOptsLbl');
  $$('[data-live-only="on"]').forEach(el => { el.hidden = !on; });
  $$('[data-live-only="crescendo"]').forEach(el => { el.hidden = !crescendo; });
  // the growth shape belongs to the natural growth (Live coder); the Crescendo growth shows its Opening only
  // (varied-openings D9)
  $('#live-shape').hidden = !crescendo || (C.growth !== 'natural' && C.growth !== 'crescendo');
  $('#live-code').value = C.view; $('#live-gen').value = C.gen; $('#live-comments').value = C.comments; $('#live-names').value = C.names || 'random'; $('#live-name-style').value = C.nameStyle || 'instrument'; $('#live-fns').value = C.functions;
  // (voice and spoken: "V:N code" and "V:T code" in Options, voice-track-tuning D11)
  for (const k of ['tracks', 'notes', 'steps', 'voice', 'spoken']) $(`#live-c-${k}`).setAttribute('aria-pressed', C[k] !== false);
  for (const k of FUNCTION_OPTIONS) $(`#live-f-${k}`).setAttribute('aria-pressed', !!C[k]);
  $('#live-title').setAttribute('aria-pressed', C.title); $('#live-hl').setAttribute('aria-pressed', C.highlights); $('#live-wrap').setAttribute('aria-pressed', C.wrap); $('#live-human').setAttribute('aria-pressed', C.typist === 'human'); $('#live-mistakes').setAttribute('aria-pressed', C.mistakes !== 'off'); $('#live-mistakes').disabled = C.typist !== 'human';
  if (arrMode === 'timeline') renderTimeline(total); else renderCells(total);
  renderSectionPanel(total);
  renderRuler();
  renderPrelude();
}
// the growth shape of the song in Compose (growth-shapes): the three choices, "automatic" showing what the song draws,
// the values it cannot play disabled, and the shape that plays with where each part comes from
function renderShape(C, building) {
  const T2 = { ...T, kind: 'composed' }, f = shapeFacts(T2, SHAPE_STYLES);
  const lead = C.growth === 'crescendo';
  for (const p of ['pace', 'development']) $(`#live-${p}`).closest('.ctrl').hidden = lead;
  if (lead) return renderLead(C, building, T2, f);
  // (the song held as written while it grows away at start: the shape drawn, until the growth comes back)
  const c = building && C.growth === 'natural' && !compiled.pending ? crescendoOf(T2) : null;
  const shape = (c && c.crescendo && c.crescendo.shape) || resolveShape(T2, { user: { opening: C.opening, pace: C.pace, development: C.development }, styles: SHAPE_STYLES });
  // (automatic parts: what the build plays, a calmer development or pace when the drawn one would rush the typing)
  const drawn = resolveShape(T2, { styles: SHAPE_STYLES }), auto = Object.fromEntries(['opening', 'pace', 'development'].map(p => [p, c && c.crescendo && c.crescendo.shape && (C[p] || 'auto') === 'auto' ? c.crescendo.shape[p] : drawn[p]]));
  const fill = (part, list) => {
    const sel = $(`#live-${part}`);
    sel.innerHTML = [`<option value="auto">${esc(t('shapeAutoIs', { v: t(`${part}:${auto[part]}`) }))}</option>`,
      ...list.map(v => { const ok = canPlay(part, v, f); return `<option value="${v}"${ok ? '' : ' disabled'}${ok ? '' : ` title="${esc(t('shapeCannot'))}"`}>${esc(t(`${part}:${v}`))}</option>`; })].join('');
    sel.value = C[part] || 'auto';
  };
  fill('opening', OPENINGS); fill('pace', PACES); fill('development', DEVELOPMENTS);
  const from = p => t(`shapeFrom:${(shape.from || {})[p] || 'seed'}`);
  $('#live-shape-now').textContent = t('shapeNow', { v: ['opening', 'pace', 'development'].map(p => t(`${p}:${shape[p]}`)).join(' · ') });
  $('#live-shape-now').title = ['opening', 'pace', 'development'].map(p => `${t(`${p}Lbl`)}: ${t(`${p}:${shape[p]}`)} (${from(p)})`).join('\n');
}
// the Opening control of the Crescendo growth (varied-openings D9): Auto and the lead openings; a Live-coder-only value
// reads as Auto here and stays stored for Live coder
function renderLead(C, building, T2, f) {
  const c = building && !compiled.pending ? crescendoOf(T2) : null;
  const drawn = (c && c.crescendo && c.crescendo.lead) || resolveLead(T2, { styles: SHAPE_STYLES }) || null;
  const own = LEAD_OPENINGS.includes(C.opening) ? C.opening : 'auto', now = (c && c.crescendo && c.crescendo.lead) || resolveLead(T2, { styles: SHAPE_STYLES, user: own }) || null;
  const sel = $('#live-opening');
  sel.innerHTML = [`<option value="auto">${esc(drawn ? t('shapeAutoIs', { v: t(`opening:${drawn.opening}`) }) : t('shapeAuto'))}</option>`,
    ...LEAD_OPENINGS.map(v => { const ok = canPlay('opening', v, f); return `<option value="${v}"${ok ? '' : ' disabled'}${ok ? '' : ` title="${esc(t('shapeCannot'))}"`}>${esc(t(`opening:${v}`))}</option>`; })].join('');
  sel.value = own;
  $('#live-shape-now').textContent = now ? t('shapeNow', { v: t(`opening:${now.opening}`) }) : '';
  $('#live-shape-now').title = now ? `${t('openingLbl')}: ${t(`opening:${now.opening}`)} (${t(`shapeFrom:${now.from || 'seed'}`)})` : '';
}
// ---------- growth and ending columns (timeline-growth D2-D4) ----------
// the growth column: hidden (a narrow tab), compact (fixed width, default) or open (the written song's scale)
// the grid columns of the growth and the ending (`fr` in the timeline view: no minimum)
const growColW = P => (!P.G ? '' : growView === 'open' ? ` minmax(0, ${P.G}fr)` : ' var(--grow-col)');
const endColW = (P, min) => (P.ending ? ` minmax(${min}, ${P.ending.bars}fr)` : '');
// the open growth keeps the written song's pixels per bar: the arranger grows wider and scrolls (D3)
function openWidth(P, perBar, gaps) {
  const sc = $('.arr-scroll'), trk = parseFloat(getComputedStyle(sc).getPropertyValue('--trk-col')) || 150;
  const fit = Math.max(1, sc.clientWidth - trk - gaps) / Math.max(1, P.W + (P.ending ? P.ending.bars : 0));
  return `${Math.ceil(trk + gaps + (P.bars) * Math.max(perBar, fit))}px`;
}
function arrWidth(P, view, total) {
  if (P.G && growView === 'open') return openWidth(P, view === 'timeline' ? 10 : 0, view === 'timeline' ? 0 : 3 * (T.sections.length + 2));
  if (view !== 'timeline') return '';
  const more = P.ending ? P.ending.bars : 0;
  return P.G ? `calc(var(--trk-col) + var(--grow-col) + ${(total + more) * 10}px)` : `calc(var(--trk-col) + ${(total + more) * 10}px)`;
}
const growToggle = () => `<button class="grow-eye" data-grow-view="${growView}" title="${esc(t(`growView:${growView}`))}" aria-label="${esc(t(`growView:${growView}`))}">${GROW_EYES[growView]}</button>`;
// the growth's name: a growth, or the waypoints a song starts with when it plays without a live build
const growName = () => t(growth() ? 'growCol' : 'wayCol');
// the strip: corner, growth, written sections, ending; every column says where it starts in the played song
function stripHtml(P) {
  const M = compiled.meta, gt = P.G ? clock(M.secondsAt(P.G)) : '';
  const grow = P.G ? `<button class="arr-xcol x-grow" data-xcol="growth" data-col-start="0" data-col-bars="${P.G}" title="${esc(t('growColTip', { name: growName(), bars: P.G, time: gt }))}"><b>${esc(growName())}</b><span>${P.G} · ${gt}</span></button>` : '';
  const end = P.ending ? `<button class="arr-xcol x-end" data-xcol="ending" data-col-start="${P.ending.start}" data-col-bars="${P.ending.bars}" title="${esc(t('endColTip', { name: P.ending.label, bars: P.ending.bars }))}"><b>${esc(P.ending.label)}</b><span>${P.ending.bars}</span></button>` : '';
  return `<span class="arr-corner">${t('sections')}${P.G ? growToggle() : ''}</span>` + grow + T.sections.map((s, i) => `<button class="arr-scene-btn${i > 0 && s.fade ? ' fade' : ''}" data-scene-i="${i}" data-col-start="${P.start(i)}" data-col-bars="${s.bars}" aria-current="${i === sel}">
      <b>${esc(s.name)}</b><span>${s.bars} · ${s.bpmEnd ? `${s.bpm}→${s.bpmEnd}` : s.bpm ?? 138}</span></button>`).join('') + end + '<span class="head"></span>';
}
// where a track plays between two bars of the played song (its clips less its silent spans) and its steps there:
// the build's marks and the bars where it comes in; without a build, where its clips start
function xSpans(tr, a, b) {
  // a narrator track: no clips, a tick per line it says there (narrator-ghost-row D2, the marks of the ghost row)
  if (tr.type === 'voice') return { on: [], ticks: nMarks().filter(x => x.track === tr.id && x.at >= a && x.at < b).map(x => ({ at: x.at, say: x.text, action: 'say' })) };
  let sh = null; try { sh = compiled.doc && compiled.doc.sections && compiled.doc.tracks ? timelineShape(compiled.doc) : null; } catch (e) { sh = null; }
  const st = sh && sh.tracks.find(x => x.id === tr.id); if (!st) return { on: [], ticks: [] };
  let on = (st.clips || []).map(c => [Math.max(a, c.start), Math.min(b, c.start + c.bars)]).filter(([x, y]) => y > x).sort((p, q) => p[0] - q[0]);
  for (const [x0, x1] of st.off || []) on = on.flatMap(([x, y]) => (x1 <= x || x0 >= y ? [[x, y]] : [...(x0 > x ? [[x, x0]] : []), ...(x1 < y ? [[x1, y]] : [])]));
  const merged = [];
  for (const s of on) { const l = merged[merged.length - 1]; if (l && s[0] <= l[1]) l[1] = Math.max(l[1], s[1]); else merged.push([...s]); }
  const build = Array.isArray(compiled.doc.build) && compiled.doc.build.length;
  const ticks = build ? [...(st.marks || []).filter(k => k.at >= a && k.at < b).map(k => ({ at: k.at, say: k.say, action: k.action })), ...(st.off || []).filter(([, x1]) => x1 > a && x1 < b).map(([, x1]) => ({ at: x1, action: 'add' }))]
    : (st.clips || []).filter(c => c.start >= a && c.start < b).map(c => ({ at: c.start, action: 'clip' }));
  const seen = new Set();
  return { on: merged, ticks: ticks.sort((p, q) => p.at - q.at).filter(k => (seen.has(k.at) ? false : seen.add(k.at))) };
}
// a read-only cell of the growth or the ending: hatched, the spans where the track plays, a tick per step
function xCell(tr, i, a, b, kind) {
  const { on, ticks } = xSpans(tr, a, b), w = b - a, tip = ticks.map(k => `${t('liveMark', { n: k.at + 1 })}${k.say ? ` · ${sayText(k.say, getLang())}` : ''}`);
  return `<button class="trk-cell xcell x-${kind}" data-xcell="${i}" data-a="${a}" data-b="${b}" data-ticks="${ticks.map(k => k.at).join(',')}" title="${esc([`${trackLabel(tr)} · ${kind === 'grow' ? growName() : t('endCol')}`, ...tip].join('\n'))}">${on.map(([x, y]) => `<i class="x-on" style="left:${(x - a) / w * 100}%;width:${(y - x) / w * 100}%"></i>`).join('')}${ticks.map(k => `<i class="x-step" style="left:${(k.at - a) / w * 100}%"></i>`).join('')}</button>`;
}
const xCells = (P, tr, i, which) => (which === 'grow' ? (P.G ? xCell(tr, i, 0, P.G, 'grow') : '') : P.ending ? xCell(tr, i, P.ending.start, P.ending.start + P.ending.bars, 'ending') : '');
// ---------- the narrator in the timeline (narrator-ghost-row) ----------
// the name of the ghost row and of the narrator track a first sound edit adds (voice-full-controls D2), in the page's
// language (ly50: Narratore in Italian), so nothing is renamed when the ghost becomes the track
const narratorName = () => t('narratorName');
// where the narrator speaks in the build that plays (D2): what is heard, from the schedule the code is written from;
// kept per compiled build, language and samples manifest (the arranger is drawn often)
const nmarkMemo = new WeakMap();
function nMarks(c = compiled) {
  const b = c && !c.pending && c.build; if (!b) return [];
  const lang = getLang(), m = nmarkMemo.get(b);
  if (m && m.lang === lang && m.files === customFiles) return m.list;
  let list = [];
  try { list = narratorMarks(b, c.ctl || {}, lang, customFiles); } catch (e) { list = []; }
  nmarkMemo.set(b, { lang, files: customFiles, list });
  return list;
}
const nLine = x => t('nLine', { n: x.at + 1, text: x.text });
// the ghost narrator row (D3): the song has no narrator track and its narrator can speak (the Live build on, or its own
// steps); shown empty while the song grows, hidden once built with no line. off: the narrator switched off (dimmed)
function ghostInfo() {
  if (T.tracks.some(x => x.type === 'voice')) return null;
  const lv = liveOf(T);
  if (!hasBuild(T) && !lv.on) return null;
  const pending = !!compiled.pending, marks = nMarks();
  if (!pending && !marks.length) return null;
  return { marks, pending, off: lv.ctl.narrator === false };
}
const ghostTip = g => [t(g.pending ? 'ghostTipPending' : 'ghostTip', { n: g.marks.length }), ...(g.off ? [t('ghostOff')] : [])].join('\n');
// a ghost cell between two bars of the played song (D4, D5): a written section shows how many lines the narrator says
// there, the growth and the ending a tick per line; the tooltip lists them; a click goes to the nearest line (a
// section: its first line), or to the cell's start without one
function nCell(marks, a, b, kind, name) {
  const at = marks.filter(x => x.at >= a && x.at < b), w = Math.max(1, b - a), sec = kind === 'sec';
  const tip = [`${narratorName()} · ${name}`, ...at.map(nLine), at.length ? t(sec ? 'ghostReadSec' : 'ghostReadNear') : t('ghostNone')].join('\n');
  const body = sec ? (at.length ? `❝ ${at.length}` : '') : at.map(x => `<i class="x-step n-step" style="left:${(x.at - a) / w * 100}%"></i>`).join('');
  return `<button class="trk-cell ncell${sec ? '' : ` xcell x-${kind}`}${at.length ? ' on' : ''}" data-ncell="${kind}" data-a="${a}" data-b="${b}" data-ticks="${at.map(x => x.at).join(',')}" title="${esc(tip)}">${body}</button>`;
}
// the round marks of the narrator's lines on a timeline lane of the written bars (from bar g of the played song)
const nDots = (marks, g, total) => marks.filter(x => x.at >= g && x.at < g + total).map(x => `<button class="n-mark" data-nmark="${x.at}" style="left:${(x.at - g) / total * 100}%" title="${esc(nLine(x))}" aria-label="${esc(`${narratorName()} · ${nLine(x)}`)}"></button>`).join('');
// the ghost row: always the last row, a dashed head with no Mute or Solo, the growth and ending cells aligned (D4)
function ghostRow(P, cols, view, total, lines = '') {
  const g = ghostInfo(); if (!g) return '';
  const head = `<div class="trk-head ghost-head"><button class="trk-name ghost-name" data-nghost title="${esc(ghostTip(g))}"><span class="trk-type">${TYPE_ICON.voice}</span><i>${esc(narratorName())}</i></button></div>`;
  const grow = P.G ? nCell(g.marks, 0, P.G, 'grow', growName()) : '', end = P.ending ? nCell(g.marks, P.ending.start, P.ending.start + P.ending.bars, 'ending', P.ending.label || t('endCol')) : '';
  const inW = g.marks.filter(x => x.at >= P.G && x.at < P.G + total);
  const mid = view === 'timeline'
    ? `<div class="trk-lane n-lane" data-ncell="lane" data-a="${P.G}" data-b="${P.G + total}" data-ticks="${inW.map(x => x.at).join(',')}" style="--bars:${total}" title="${esc([narratorName(), ...inW.map(nLine), t('ghostReadNear')].join('\n'))}">${lines}${nDots(g.marks, P.G, total)}</div>`
    : T.sections.map((s, j) => nCell(g.marks, secStart(j), secStart(j) + s.bars, 'sec', s.name)).join('');
  return `<div class="trk-row ghost${g.off ? ' silent' : ''}" data-ghost style="grid-template-columns:${cols}">${head}${grow}${mid}${end}</div>`;
}
// the ghost row's name (D5): Voice: narrator in view in the Voices group, its Sound unfolded and focused
function openNarratorSound() {
  const row = $('#live-narrator-row'); if (!row) return;
  // (the narrator's block is in Compose's Voices view, layouts-and-navigation D13)
  if (composeViews) composeViews.reveal(row);
  const d = row.querySelector('details.vs-part');
  if (d) d.open = true;
  row.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const s = d && d.querySelector('summary'); if (s) s.focus({ preventScroll: true });
}
// the Narrator track that takes the ghost row's place flashes once (D6)
let flashId = null, flashTimer = 0;
function flashTrack(id) {
  flashId = id; clearTimeout(flashTimer);
  flashTimer = setTimeout(() => { flashId = null; $$('#arr-grid .trk-row.flash').forEach(r => r.classList.remove('flash')); }, 1200);
}
const rowClass = (tr, solo) => `trk-row${tr.mute || (solo && !tr.solo) ? ' silent' : ''}${tr.id === flashId ? ' flash' : ''}`;
const trkHead = (tr, i) => `<div class="trk-head" data-act-ids="${ACT_IDS[tr.type] || esc((tr.settings && tr.settings.visual) || 'fx')}">
        <button class="trk-name" data-trk="${i}" title="${esc(tr.type)}"><span class="trk-type">${esc(TYPE_ICON[tr.type] || '·')}</span>${esc(trackLabel(tr))}</button>
        <button class="mini" data-mute="${i}" aria-pressed="${!!tr.mute}" title="${esc(t('mute'))}">M</button><button class="mini" data-solo="${i}" aria-pressed="${!!tr.solo}" title="${esc(t('solo'))}">S</button>
      </div>`;
function arrClasses(P) {
  const a = $('#arranger');
  a.classList.toggle('has-growth', !!P.G);
  for (const v of GROW_VIEWS) a.classList.toggle(`grow-${v}`, !!P.G && growView === v);
}
// vista a sezioni: una cella per traccia e sezione
function renderCells(total) {
  const P = playMap();
  arrClasses(P);
  $('#arr-strip').style.minWidth = $('#arr-grid').style.minWidth = $('.arr-ruler').style.minWidth = arrWidth(P, 'sections', total);
  // sezioni e tracce condividono le stesse colonne: larghezza proporzionale alle battute
  const cols = `var(--trk-col)${growColW(P)} ${T.sections.map(s => `minmax(54px, ${s.bars}fr)`).join(' ')}${endColW(P, '54px')}`;
  $('#arr-strip').style.gridTemplateColumns = cols;
  $('#arr-strip').innerHTML = stripHtml(P);
  const solo = T.tracks.some(tr => tr.solo);
  $('#arr-grid').innerHTML = T.tracks.map((tr, i) => `<div class="${rowClass(tr, solo)}" style="grid-template-columns:${cols}" aria-current="${i === tk}">
      ${trkHead(tr, i)}${xCells(P, tr, i, 'grow')}${T.sections.map((s, j) => {
        // a voice track: how many lines the narrator says in the section, as heard (narrator-ghost-row D2)
        if (tr.type === 'voice') {
          const a = secStart(j), lines = nMarks().filter(x => x.track === tr.id && x.at >= a && x.at < a + s.bars);
          return `<button class="trk-cell voice${lines.length ? ' on' : ''}" data-cell="${i}:${j}" aria-current="${i === tk && j === sel}" title="${esc([`${trackLabel(tr)} · ${s.name}`, ...lines.map(nLine)].join('\n'))}">${lines.length ? `❝ ${lines.length}` : ''}</button>`;
        }
        const c = cellOf(tr, j);
        const cls = !c ? '' : c.clip ? ' on' : ' custom';
        const label = !c ? '' : c.clip ? esc(c.clip.pattern) + (c.clip.set ? '*' : '') : '≈';
        return `<button class="trk-cell${cls}" data-cell="${i}:${j}" aria-current="${i === tk && j === sel}" title="${esc(`${trackLabel(tr)} · ${s.name}`)}">${label}</button>`;
      }).join('')}${xCells(P, tr, i, 'ending')}</div>`).join('') + ghostRow(P, cols, 'sections', total) + '<span class="head"></span>';
}
// vista timeline: clip liberi su una corsia continua, larghezza proporzionale alle battute
const clipLabel = c => esc(c.pattern) + (c.set ? '*' : '');
// live build on the timeline: where the steps keep a track silent (hatched), and the bars where a step changes it
function liveLayer(bmap, tr, total) {
  const m = bmap && bmap[tr.id]; if (!m) return '';
  return m.off.map(([a, b]) => `<i class="build-off" style="left:${a / total * 100}%;width:${(b - a) / total * 100}%" title="${esc(t('liveOff'))}"></i>`).join('')
    + m.marks.map(k => `<i class="build-mark" style="left:${k.at / total * 100}%" title="${esc(`${t('liveMark', { n: k.at + 1 })} · ${k.action}${k.say ? ` · ${sayText(k.say, getLang())}` : ''}`)}"></i>`).join('');
}
function renderTimeline(total) {
  const P = playMap(), st = starts(), minW = arrWidth(P, 'timeline', total);
  arrClasses(P);
  $('#arr-strip').style.gridTemplateColumns = `var(--trk-col)${growColW(P)} ${T.sections.map(s => `minmax(0, ${s.bars}fr)`).join(' ')}${endColW(P, '0px')}`;
  $('#arr-strip').style.minWidth = $('#arr-grid').style.minWidth = $('.arr-ruler').style.minWidth = minW;
  $('#arr-strip').innerHTML = stripHtml(P);
  const solo = T.tracks.some(tr => tr.solo), bmap = compiled.build ? shownBuildMap(total) : null;
  const lines = st.slice(1).map(b => `<i class="sec-line" style="left:${b / total * 100}%"></i>`).join('');
  const cols = `var(--trk-col)${growColW(P)} minmax(0, ${total}fr)${endColW(P, '0px')}`;
  $('#arr-grid').innerHTML = T.tracks.map((tr, i) => `<div class="${rowClass(tr, solo)}" style="grid-template-columns:${cols}" aria-current="${i === tk}">
      ${trkHead(tr, i)}${xCells(P, tr, i, 'grow')}
      <div class="trk-lane" data-lane="${i}" style="--bars:${total}" title="${esc(t('laneAdd'))}">${lines}${tr.type === 'voice' ? nDots(nMarks().filter(x => x.track === tr.id), P.G, total) : liveLayer(bmap, tr, total)}${spans(tr).map(({ c, s: a, e: b }) => {
        const k = tr.clips.indexOf(c);
        return `<button class="clip${isWhole(c) ? '' : ' free'}" data-clip="${i}:${k}" aria-current="${i === tk && k === selClip}" style="left:${a / total * 100}%;width:${(b - a) / total * 100}%" aria-label="${esc(`${trackLabel(tr)} · ${t('cBars', { from: a + 1, to: b })} · ${t('cPattern', { p: c.pattern })}`)}">${clipLabel(c)}<span class="clip-grip" data-grip aria-hidden="true"></span></button>`;
      }).join('')}</div>${xCells(P, tr, i, 'ending')}</div>`).join('') + ghostRow(P, cols, 'timeline', total, lines) + '<span class="head"></span>';
}
// unsaved changes (ly49): the song's own edits (dirty). A configuration trial is not one: it is stored at once and
// undone by ↺ Original configuration (song-own-settings). The last saved version is the user's stored copy (a
// built-in song saved over included), else the built-in song as written
const unsavedNow = () => dirty;
const lastSavedOf = id => user.tracks.find(u => u.id === id) || builtinOf(id) || null;
// ↺ Last saved version (a song of the user's, next to Delete song) and the strip's small ↺ next to Save (any song, only
// while there are unsaved changes); disabled, with its tooltip, when there is nothing to discard or nothing saved
function renderRevert() {
  const builtin = isBuiltin(T.id), saved = lastSavedOf(T.id), on = unsavedNow() && !!saved;
  const b = $('#tr-revert');
  b.hidden = builtin;
  if (!builtin) {
    b.innerHTML = `${RESET_CONFIG}<span>${esc(t('lastSaved'))}</span>`;
    b.setAttribute('aria-disabled', String(!on));
    b.title = saved ? t('lastSavedTip') : t('lastSavedNever');
  }
  const q = $('#tr-revert-quick');
  q.hidden = !on;
  $('#dirty-mark').hidden = !dirty;
  if (!q.querySelector('.ico')) q.innerHTML = RESET_CONFIG;
  const tip = t(builtin && !user.tracks.some(u => u.id === T.id) ? 'revertQuickOrig' : 'revertQuick');
  q.title = tip; q.setAttribute('aria-label', tip);
}
// back to the last saved version: the song's edits go, the song opens as stored (its trial stays)
function revertToSaved() {
  const id = T.id, saved = lastSavedOf(id);
  if (!saved || !unsavedNow()) return;
  leaveSong({ ...saved, kind: 'composed' });
  renderSongs();
  toast(t('lastSavedDone'));
}
function askRevert(trigger, anchor) {
  const id = T.id, saved = lastSavedOf(id);
  if (!saved || !unsavedNow()) return;
  const orig = !user.tracks.some(u => u.id === id);
  confirmInline({ anchor, trigger, key: 'tr-revert', t, esc,
    msg: t(orig ? 'restoreAsk' : 'lastSavedAsk'), ok: t(orig ? 'songOrig' : 'lastSaved'),
    onConfirm: () => { if (T.id === id) revertToSaved(); } });
}
function renderSectionPanel(total) {
  const sc = SEC();
  syncSectionFields();
  if (document.activeElement !== $('#track-title')) $('#track-title').value = T.title;
  if (document.activeElement !== $('#sc-name')) $('#sc-name').value = sc.name;
  if (document.activeElement !== $('#sc-bars')) $('#sc-bars').value = sc.bars;
  $('#sc-fade').value = String(sel === 0 ? 0 : sc.fade || 0);
  $('#sc-fade').disabled = sel === 0;
  $('#sc-crash').checked = !!sc.crash; $('#sc-breath').checked = !!sc.breath; $('#sc-fill').checked = !!sc.fill;
  $('#sc-left').disabled = sel === 0; $('#sc-right').disabled = sel === T.sections.length - 1; $('#sc-del').disabled = T.sections.length === 1;
  $('#dirty').textContent = dirty ? t('unsaved') : '';
  // the fragments menu of the song open here (#57): only for a song in the library, as on its card
  const fragB = $('#tr-frag'); fragB.dataset.frag = T.id; fragB.hidden = !(isBuiltin(T.id) || user.tracks.some(u => u.id === T.id));
  const builtin = isBuiltin(T.id), overridden = user.tracks.some(u => u.id === T.id);
  // a built-in song: ↺ Original song (notes, tracks and configuration, its trial too); one of the user's: Delete song.
  // Disabled (aria-disabled, so the tooltip still shows) when the song itself is as written: a configuration trial
  // alone is undone by ↺ Original configuration
  if (builtin) $('#tr-del').innerHTML = `${RESET_CONFIG}<span>${esc(t('songOrig'))}</span>`; else $('#tr-del').textContent = t('deleteTrack');
  $('#tr-del').classList.toggle('cfg-reset', builtin);
  $('#tr-del').disabled = false;
  $('#tr-del').setAttribute('aria-disabled', String(builtin && !overridden && !unsavedNow()));
  $('#tr-del').title = builtin ? t('restoreOrigTip') : '';
  renderRevert();
  renderTrialMark();
  $('#arr-total').textContent = t('arrTotal', { scenes: T.sections.length, bars: total, time: clock(compiled.meta.seconds) });
  // the number of tracks playing in the chosen section, in view beside Play from section (D13, from P8 b)
  { const n = T.tracks.filter(tr => tr.type !== 'voice' && cellOf(tr, sel)).length, all = T.tracks.filter(tr => tr.type !== 'voice').length; $('#sc-playing').textContent = t('secPlaying', { n, total: all, name: sc.name }); }
  if (composeViews) composeViews.render();
  $('#sc-loop').checked = loopIdx >= 0 && mode === 'track';
  renderTrackPick();
}
const TYPE_ICON = { drums: '◉', bass: '▁', guitar: 'ϟ', arp: '⋰', hook: '♪', pad: '▒', texture: '∿', riser: '↗', code: '{}', voice: '❝', spoken: '❞' };

// clic sulla griglia: nome traccia, mute, solo, cella (seleziona sezione e traccia; se suona salta lì)
$('#arr-grid').addEventListener('click', e => {
  // the narrator's marks and the ghost row (narrator-ghost-row D5): a mark goes to its line, a ghost cell to the line
  // nearest to the click (a section: its first line; none: the cell's start), the name to Voice: narrator. No track
  // is selected: the ghost has no track panel
  if (e.target.closest('[data-nghost]')) return openNarratorSound();
  const nm = e.target.closest('[data-nmark]');
  if (nm) return seekTo(+nm.dataset.nmark);
  const nc = e.target.closest('[data-ncell]');
  if (nc) {
    const a = +nc.dataset.a, b = +nc.dataset.b, r = nc.getBoundingClientRect(), ticks = nc.dataset.ticks ? nc.dataset.ticks.split(',').map(Number) : [];
    const at = a + Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))) * (b - a);
    const bar = !ticks.length ? a : nc.dataset.ncell === 'sec' ? ticks[0] : ticks.reduce((p, q) => (Math.abs(q - at) < Math.abs(p - at) ? q : p));
    return seekTo(Math.max(0, Math.min(playMap().bars - 1, bar)));
  }
  const m = e.target.closest('[data-mute]'), s = e.target.closest('[data-solo]');
  if (m) { const tr = T.tracks[+m.dataset.mute]; tr.mute = !tr.mute || undefined; changed(); return; }
  if (s) { const tr = T.tracks[+s.dataset.solo]; tr.solo = !tr.solo || undefined; changed(); return; }
  const n = e.target.closest('[data-trk]');
  if (n) return selectTrack(+n.dataset.trk);
  // a growth cell: the track's step nearest to the click (the bar under it when the track has none), the track
  // selected; an ending cell: the ending's start (timeline-growth D4)
  const x = e.target.closest('[data-xcell]');
  if (x) {
    const a = +x.dataset.a, b = +x.dataset.b, r = x.getBoundingClientRect(), at = a + Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))) * (b - a);
    const ticks = x.dataset.ticks ? x.dataset.ticks.split(',').map(Number) : [];
    const bar = x.classList.contains('x-ending') ? a : ticks.length ? ticks.reduce((p, q) => (Math.abs(q - at) < Math.abs(p - at) ? q : p)) : Math.floor(at);
    seekTo(Math.max(0, Math.min(playMap().bars - 1, bar)));
    return selectTrack(+x.dataset.xcell);
  }
  const c = e.target.closest('[data-cell]'); if (!c) return;
  const [i, j] = c.dataset.cell.split(':').map(Number);
  if (i !== tk) { tk = i; editPat = null; }
  if (isPlaying() && mode === 'track' && j !== arrSec(compiled.meta.sectionAt(sched().now()))) { playSong(compiled, secStart(j), 'track'); }
  sel = j; editPat = null; saveDraft(); renderArranger(); renderTrackPanel(); highlightTrack();
});
// ---------- timeline: crea, sposta e allunga i clip (si fermano sui clip vicini) ----------
const songBars = () => T.sections.reduce((a, s) => a + s.bars, 0);
// the live build's silent spans and step marks in the arranger's bars (a Crescendo growth is left out)
function shownBuildMap(total) {
  const g = growBars(), map = buildMap(compiled.build, compiled.meta.bars);
  if (!g) return buildMap(compiled.build, total);
  for (const m of Object.values(map)) {
    m.off = m.off.map(([a, b]) => [Math.max(0, a - g), Math.min(total, b - g)]).filter(([a, b]) => b > a);
    m.marks = m.marks.filter(x => x.at >= g && x.at - g < total).map(x => ({ ...x, at: x.at - g }));
  }
  return map;
}
const spanOf = (tr, c) => spans(tr).find(x => x.c === c);
// un clip spostato o allungato smette di seguire la sua sezione e diventa a battute fisse
const toAbs = (tr, c) => { const sp = spanOf(tr, c); delete c.section; c.start = sp.s; c.bars = sp.e - sp.s; return c; };
function bounds(tr, c) {
  const me = spanOf(tr, c), others = spans(tr).filter(x => x.c !== c);
  return { lo: Math.max(0, ...others.filter(x => x.e <= me.s).map(x => x.e)), hi: Math.min(songBars(), ...others.filter(x => x.s >= me.e).map(x => x.s)) };
}
function selectClip(i, k) {
  tk = i; selClip = k; editPat = null;
  const sp = spanOf(T.tracks[i], T.tracks[i].clips[k]);
  if (sp) { const st = starts(); let j = 0; while (j + 1 < st.length && st[j + 1] <= sp.s) j++; sel = j; }
  saveDraft(); renderArranger(); renderTrackPanel(); highlightTrack();
}
function setClipSpan(tr, c, start, bars) {
  toAbs(tr, c);
  const bd = bounds(tr, c);
  start = Math.max(bd.lo, Math.min(start, bd.hi - 1));
  bars = Math.max(1, Math.min(bars, bd.hi - start));
  c.start = start; c.bars = bars;
}
let drag = null;
$('#arr-grid').addEventListener('pointerdown', e => {
  if (arrMode !== 'timeline' || e.button !== 0) return;
  const lane = e.target.closest('.trk-lane'); if (!lane || lane.dataset.lane === undefined) return;
  const i = +lane.dataset.lane, tr = T.tracks[i], rect = lane.getBoundingClientRect(), total = songBars();
  // a voice track has no clips: it speaks on the steps of the live build (the ghost narrator row has no lane index)
  if (!tr || tr.type === 'voice') return;
  const barAt = x => (x - rect.left) / rect.width * total;
  const clipEl = e.target.closest('[data-clip]');
  if (!clipEl) {
    // clic su una zona vuota: nuovo clip di 4 battute (o fino al clip successivo) col pattern in modifica
    const b = Math.max(0, Math.min(total - 1, Math.floor(barAt(e.clientX)))), all = spans(tr);
    if (all.some(x => x.s <= b && b < x.e)) return;
    const next = Math.min(total, ...all.filter(x => x.s > b).map(x => x.s));
    const key = tk === i && editPat && tr.patterns[editPat] ? editPat : Object.keys(tr.patterns)[0];
    if (!key) return;
    tr.clips.push({ start: b, bars: Math.min(4, next - b), pattern: key });
    changed(); selectClip(i, tr.clips.length - 1); return;
  }
  const k = +clipEl.dataset.clip.split(':')[1], c = tr.clips[k], sp = spanOf(tr, c);
  drag = { i, k, c, el: clipEl, total, barAt, bd: bounds(tr, c), s: sp.s, e: sp.e, ns: sp.s, ne: sp.e, x0: e.clientX, moved: false,
    mode: e.target.closest('[data-grip]') ? 'resize' : 'move', grab: barAt(e.clientX) - sp.s };
  clipEl.setPointerCapture(e.pointerId); e.preventDefault();
});
$('#arr-grid').addEventListener('pointermove', e => {
  if (!drag) return;
  if (Math.abs(e.clientX - drag.x0) > 3) drag.moved = true;
  if (!drag.moved) return;
  const b = drag.barAt(e.clientX), len = drag.e - drag.s;
  if (drag.mode === 'move') { drag.ns = Math.max(drag.bd.lo, Math.min(drag.bd.hi - len, Math.round(b - drag.grab))); drag.ne = drag.ns + len; }
  else { drag.ns = drag.s; drag.ne = Math.max(drag.s + 1, Math.min(drag.bd.hi, Math.round(b))); }
  drag.el.style.left = `${drag.ns / drag.total * 100}%`; drag.el.style.width = `${(drag.ne - drag.ns) / drag.total * 100}%`;
});
$('#arr-grid').addEventListener('pointerup', () => {
  if (!drag) return;
  const d = drag; drag = null;
  const tr = T.tracks[d.i];
  if (d.moved && (d.ns !== d.s || d.ne !== d.e)) { toAbs(tr, d.c); d.c.start = d.ns; d.c.bars = d.ne - d.ns; changed(); }
  selectClip(d.i, d.k);
});
// tastiera sul clip scelto: frecce spostano di una battuta, Maiusc + frecce allungano o accorciano, Canc lo toglie
$('#arr-grid').addEventListener('keydown', e => {
  const el = e.target.closest('[data-clip]'); if (!el || arrMode !== 'timeline') return;
  const [i, k] = el.dataset.clip.split(':').map(Number), tr = T.tracks[i], c = tr.clips[k], sp = spanOf(tr, c);
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); tr.clips.splice(k, 1); selClip = null; changed(); renderTrackPanel(); return; }
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  const d = e.key === 'ArrowLeft' ? -1 : 1;
  if (e.shiftKey) setClipSpan(tr, c, sp.s, sp.e - sp.s + d); else setClipSpan(tr, c, sp.s + d, sp.e - sp.s);
  changed(); selectClip(i, k);
  const again = $(`[data-clip="${i}:${k}"]`); if (again) again.focus();
});
// pin: fix a value against the live build steps, or let the steps change it again
$('#track-panel').addEventListener('click', e => {
  const b = e.target.closest('[data-pin]'); if (!b) return;
  const host = b.closest('[data-ptrk]'), tr = host && T.tracks[+host.dataset.ptrk]; if (!tr) return;
  const k = b.dataset.pin, on = (tr.pinned || []).includes(k);
  tr.pinned = on ? tr.pinned.filter(x => x !== k) : [...(tr.pinned || []), k];
  if (!tr.pinned.length) delete tr.pinned;
  changed(); syncTrackPanel();
});
// the Compose controls change the open song only, as a trial (song-own-settings): never another song, never the saved one
// (a change that needs a growth: the choice shows at once and the song grows away, growth-in-background; while the song
// plays, it goes on until the grown song takes over at the same bar)
function liveChanged() {
  composeCompiled();
  if (isPlaying() && mode === 'track') { if (!compiled.pending) playSong(compiled, Math.min(sched().now(), compiled.meta.bars - 1), 'track'); }
  else if (ed && mode === 'track') ed.setCode(compiled.code);
  renderArranger(); if (!$('#tab-brani').hidden) renderSongs();
  wakeGrowWait();
}
// a profile picked: its controls as they are (the changes made by hand go), with the Live build on
$('#live-profile').addEventListener('click', e => {
  const b = e.target.closest('[data-profile]'); if (!b) return;
  const id = PROFILES[b.dataset.profile] ? b.dataset.profile : 'classic';
  tryConfig({ profile: id, live: true, options: {}, ...keepTarget(cfgOf(T)) });
  liveChanged();
});
// the build style: between Classic and Crescendo it picks the profile, as before profiles; in another profile it is
// a change by hand
$('#live-style').addEventListener('change', e => {
  const v = e.target.value === 'crescendo' ? 'crescendo' : 'blocks', c = cfgOf(T);
  if (c.profile === 'classic' || c.profile === 'crescendo') {
    const id = v === 'crescendo' ? 'crescendo' : 'classic', options = cleanOverrides(c.options, PROFILES[id]);
    delete options.build;
    tryConfig({ profile: id, live: true, options, ...keepTarget(c) });
  } else tryConfig({ ...c, live: true, options: cleanOverrides({ ...c.options, build: v }, PROFILES[c.profile]) });
  liveChanged();
});
// back to the song's own configuration (↺): the trial goes
function resetTrial(id) {
  if (!trials[id]) return;
  const { [id]: gone, ...rest } = trials;
  trials = rest; saveTrials();
  if (T.id === id) liveChanged(); else renderSongs();
  toast(t('configBack'));
}
// ↺ Original configuration sits in the song actions next to ↺ Original song (outside the live build panel: the original
// configuration may be the Live build off, with the panel closed); disabled, with its tooltip, when there is no trial
$('#cfg-reset').addEventListener('click', () => { if ($('#cfg-reset').getAttribute('aria-disabled') !== 'true') resetTrial(T.id); });
// the small ↺ beside the "configuration changed" mark in the strip (fix-30): the same action, no confirmation (as ↺ Original configuration)
$('#cfg-reset-quick').addEventListener('click', () => resetTrial(T.id));
// the "configuration changed" mark and the ↺ in the song actions of Compose
// the Compose navigation's extras (D6): the tracks of the song (grey counter) and its length on Arrangement, the
// profile on Growth, a dot on Voices while the narrator speaks
function composeViewInfo(id) {
  try {
    if (id === 'arrangement') { const n = T.tracks.length; return { count: n || null, countTip: n ? t('cpTracks', { n }) : '', status: $('#arr-total') ? $('#arr-total').textContent : '' }; }
    if (id === 'growth') { const lv = liveOf(T), on = hasBuild(T) || lv.on; return { status: on ? t(`profile:${lv.ctl.id}`) : t('cpGrowthOff') }; }
    if (id === 'voices') { const lv = liveOf(T), on = (hasBuild(T) || lv.on) && lv.ctl.narrator !== false; return { live: on, liveTip: on ? t('cpNarratorOn') : '' }; }
  } catch (e) { /* the song not loaded yet */ }
  return {};
}
function renderTrialMark() {
  const on = !!trialOf(T);
  $('#cfg-changed').hidden = !on; $('#cfg-mark').hidden = !on;
  const q = $('#cfg-reset-quick'); if (!q.querySelector('.ico')) q.innerHTML = RESET_CONFIG;
  $('#cfg-reset').innerHTML = `${RESET_CONFIG}<span>${esc(t('configBackLbl'))}</span>`;
  $('#cfg-reset').setAttribute('aria-disabled', String(!on));
}
$('#live-gen').addEventListener('change', e => { setControl('gen', e.target.value); liveChanged(); });
$('#live-growth').addEventListener('change', e => { setControl('growth', e.target.value); liveChanged(); });
// the growth duration (new-song-panel D12): on a song with a length target, Libera (or the fitted growth) removes the
// target and a muted line says so; "In the chosen length" only shows on a song that carries one
$('#live-duration').addEventListener('change', e => {
  const c = cfgOf(T), v = e.target.value;
  if (c.durationTarget && v !== 'planned') { tryConfig(setDuration(c, v)); targetFreed = T.id; }
  else if (v !== 'planned') setControl('duration', v);
  liveChanged();
});
// the growth shape (growth-shapes): each part automatic or one value; a value makes the profile custom
for (const k of ['opening', 'pace', 'development']) $(`#live-${k}`).addEventListener('change', e => { setControl(k, e.target.value); liveChanged(); });
$('#live-code').addEventListener('change', e => { setControl('view', e.target.value); liveChanged(); });
// a comments preset sets its options (code-writing)
$('#live-comments').addEventListener('change', e => { if (COMMENT_PRESETS[e.target.value]) for (const [k, v] of Object.entries(COMMENT_PRESETS[e.target.value])) setControl(k, v); liveChanged(); });
// line names (line-names): Random per song, `$:` or the instrument's name
$('#live-names').addEventListener('change', e => { setControl('names', e.target.value); liveChanged(); });
$('#live-name-style').addEventListener('change', e => { setControl('nameStyle', e.target.value); liveChanged(); });
for (const k of ['tracks', 'notes', 'steps', 'voice', 'spoken']) $(`#live-c-${k}`).addEventListener('click', () => { setControl(k, ctlOf(T)[k] === false); liveChanged(); });
$('#live-fns').addEventListener('change', e => { if (FUNCTION_PRESETS[e.target.value]) for (const [k, v] of Object.entries(FUNCTION_PRESETS[e.target.value])) setControl(k, v); liveChanged(); });
for (const k of FUNCTION_OPTIONS) $(`#live-f-${k}`).addEventListener('click', () => { setControl(k, !ctlOf(T)[k]); liveChanged(); });
$('#live-narrated').addEventListener('click', () => { setControl('narrated', !ctlOf(T).narrated); liveChanged(); });
$('#live-narrator').addEventListener('click', () => { setControl('narrator', ctlOf(T).narrator === false); liveChanged(); });
// the narrator style (voice-controls): automatic (the song's own), explaining or poetic
$('#live-narrator-style').addEventListener('change', e => { setControl('narratorStyle', e.target.value); liveChanged(); });
$('#live-title').addEventListener('click', () => { setControl('title', !ctlOf(T).title); liveChanged(); });
$('#live-hl').addEventListener('click', () => { setControl('highlights', !ctlOf(T).highlights); liveChanged(); });
$('#live-wrap').addEventListener('click', () => { setControl('wrap', !ctlOf(T).wrap); liveChanged(); });
$('#live-human').addEventListener('click', () => { setControl('typist', ctlOf(T).typist === 'human' ? 'exact' : 'human'); liveChanged(); });
$('#live-mistakes').addEventListener('click', () => { setControl('mistakes', ctlOf(T).mistakes === 'off' ? 'on' : 'off'); liveChanged(); });
$('#live-toggle').addEventListener('click', () => {
  const c = cfgOf(T);
  // a song with its own steps in crescendo: the switch goes back to its own steps
  if (hasBuild(T)) tryConfig({ profile: 'classic', live: true, options: cleanOverrides(c.options, PROFILES.classic), ...keepTarget(c) });
  else tryConfig({ ...c, live: !c.live });
  composeCompiled();
  if (isPlaying() && mode === 'track') { if (!compiled.pending) playSong(compiled, sched().now(), 'track'); }
  else if (ed && mode === 'track') ed.setCode(compiled.code);
  renderArranger(); if (!$('#tab-brani').hidden) renderSongs();
  wakeGrowWait();
});
$('#arr-mode-btn').addEventListener('click', () => {
  arrMode = arrMode === 'timeline' ? 'sections' : 'timeline'; store.set('coding-misk-arr-mode', arrMode);
  selClip = null; renderArranger(); renderTrackPanel();
});

// ---------- barra di riproduzione: tempo continuo, clic o trascinamento per spostarsi ----------
// la posizione si calcola sui blocchi delle sezioni, così funziona in entrambe le viste
// one scale for the played song (timeline-growth D5): every column of the strip (growth, written sections, ending)
// says where it starts and how many bars it holds; inside a column the scale is linear
// (#82: updateRuler runs every frame, also right after a live build step changed the editor: measuring there forced a
// layout of the whole page, 20 ms with the CPU slowed 4 times. The measure is kept until the strip or the ruler changes
// size or content, or something scrolls; a click or a drag on the ruler measures afresh)
let rulerMemo = null;
const rulerDirty = () => { rulerMemo = null; };
function rulerGeo(fresh = false) {
  if (fresh || !rulerMemo) {
    const track = $('#ruler-track'), tr = track.getBoundingClientRect();
    rulerMemo = { tr, secs: $$('#arr-strip [data-col-start]').map(b => { const r = b.getBoundingClientRect(); return { left: r.left - tr.left, width: r.width, start: +b.dataset.colStart, bars: +b.dataset.colBars, grow: b.dataset.xcol === 'growth' }; }) };
  }
  return { ...rulerMemo, bars: playMap().bars };
}
{
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(rulerDirty) : null;
  for (const id of ['#ruler-track', '#arr-strip']) { const el = $(id); if (!el) continue; if (ro) ro.observe(el); }
  // (the columns drawn again or the strip's grid changed; not the play head's position, set inside it every frame)
  const strip = $('#arr-strip'), track = $('#ruler-track');
  if (strip && typeof MutationObserver === 'function') {
    new MutationObserver(rulerDirty).observe(strip, { childList: true, subtree: true });
    new MutationObserver(rulerDirty).observe(strip, { attributes: true, attributeFilter: ['style', 'class'] });
  }
  addEventListener('resize', rulerDirty);
  // (a scroll that moves the ruler: the page's or a box around it, not the code panel's)
  document.addEventListener('scroll', e => { const el = e.target; if (el === document || el === document.documentElement || !track || (el.contains && el.contains(track))) rulerDirty(); }, { capture: true, passive: true });
}
function barToX(g, bar) {
  const s = g.secs.find(x => bar < x.start + x.bars) || g.secs[g.secs.length - 1];
  return s ? s.left + Math.min(1, Math.max(0, (bar - s.start) / s.bars)) * s.width : 0;
}
function xToBar(g, x) {
  let s = g.secs[0];
  for (const c of g.secs) if (x >= c.left - 2) s = c;
  if (!s) return 0;
  const raw = s.start + Math.min(1, Math.max(0, (x - s.left) / s.width)) * s.bars;
  // in the growth a click within 4 px of a step lands on the step
  if (s.grow) { const near = playMap().steps.find(b => Math.abs(barToX(g, b) - x) <= 4); if (near !== undefined) return near; }
  return Math.max(0, Math.min(g.bars - .25, Math.round(raw * 4) / 4));
}
function renderRuler() {
  requestAnimationFrame(() => {
    const g = rulerGeo(true), P = playMap(), M = compiled.meta, every = P.bars > 96 ? 8 : 4;
    // the growth: minutes and its steps when compact, nothing in the hidden tab, bars like the song when open
    const inGrow = b => b < P.G, open = growView === 'open';
    let html = '';
    for (let b = 0; b < P.bars; b++) {
      if (inGrow(b) && !open) continue;
      html += `<i class="${b % every === 0 ? 'major' : ''}" style="left:${barToX(g, b)}px">${b % every === 0 ? b + 1 : ''}</i>`;
    }
    if (P.G && growView === 'compact') {
      for (let k = 1, b = 0; b < P.G; k++) {
        while (b < P.G && M.secondsAt(b) < k * 60) b++;
        if (b >= P.G) break;
        html += `<i class="r-min" style="left:${barToX(g, b)}px">${k}'</i>`;
        b++;
      }
    }
    if (P.G && growView !== 'hidden') html += P.steps.map(b => `<i class="r-step" style="left:${barToX(g, b)}px"></i>`).join('');
    $('#ruler-ticks').innerHTML = html;
    $('#ruler-track').setAttribute('aria-valuemax', P.bars);
  });
}
// dove ripartirebbe la musica: la posizione in pausa, oppure l'inizio della sezione selezionata
// a brano finito il cursore resta in fondo finché non si sceglie un altro punto
const cueBar = () => (ended === compiled.id ? compiled.meta.bars : paused && song && paused.id === compiled.id ? paused.cyc : sceneStart(sel));
async function seekTo(bar) {
  ended = null; followClear();
  if (isPlaying() && mode === 'track') return playSong(compiled, bar, 'track');
  if (mode !== 'track') backToTrack();
  song = compiled; paused = { id: compiled.id, cyc: bar };
  const i = arrSec(compiled.meta.sectionAt(bar)); if (i >= 0 && i !== sel) selectScene(i);
}
// (for the checks, spoken-text-on-stage: the caption schedule of the song in Compose, the frame at a bar, the settings,
// a seek, the lane's rows)
globalThis.codingMiskCaptions = {
  lines: () => capsOf(song && song.build ? song : compiled),
  at: (cyc, o = {}) => stageCaptions(cyc, o), settings: () => capS, set: f => { setCaptions(f); if (settingsPage) settingsPage.render(); },
  seek: bar => seekTo(bar), now: () => (isPlaying() && sched() ? sched().now() : null), slug: x => saySlug(x), reload: () => refreshSamples(), late: () => lateCaps.map(x => ({ at: x.at, text: x.text })),
  // (a line heard from bar `at` for `bars` bars, added to the song playing: a long line for the fit check)
  addLine: (text, at, bars = 4, kind = 'voice') => { if (song && song.build) lateCaps.push({ build: song.build, at, until: at + bars, kind, code: 'V', text, step: '', typed: false, speaker: '', seconds: null }); },
  needs: () => prepLines(), helper: () => voiceHelper, pending: () => !!compiled.pending,
  info: cyc => stageInfo(cyc), lane: () => { const el = $('#say'); return { on: el.classList.contains('on'), rows: [...el.querySelectorAll('.cap-row')].map(r => ({ kind: r.dataset.kind, mark: r.dataset.mark, text: r.querySelector('.cap-txt').textContent, icon: !!r.querySelector('.cap-ico'), label: (r.querySelector('.cap-lbl') || {}).textContent || '', italic: r.querySelector('.cap-txt').classList.contains('it'), title: r.title })), tag: (el.querySelector('.cap-tag') || {}).textContent || '' }; },
};
let rulerDrag = null;
$('#ruler-track').addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  const g = rulerGeo(true); rulerDrag = { g, bar: xToBar(g, e.clientX - g.tr.left) };
  $('#ruler-track').setPointerCapture(e.pointerId); e.preventDefault();
});
$('#ruler-track').addEventListener('pointermove', e => { if (rulerDrag) rulerDrag.bar = xToBar(rulerDrag.g, e.clientX - rulerDrag.g.tr.left); });
$('#ruler-track').addEventListener('pointerup', () => { if (!rulerDrag) return; const b = rulerDrag.bar; rulerDrag = null; seekTo(b); });
// keys on the played song: arrows one bar, Page Up and Page Down the previous or next growth step or section,
// Home bar 0, End the last bar (an added ending included)
$('#ruler-track').addEventListener('keydown', e => {
  const P = playMap(), now = isPlaying() && mode === 'track' && sched() ? sched().now() : cueBar(), last = Math.max(0, P.bars - 1);
  const marks = [...new Set([0, ...P.steps, ...compiled.meta.sections.map(s => s.start)])].filter(b => b <= last).sort((a, b) => a - b);
  const prev = () => { const l = marks.filter(b => b < now - .5); return l.length ? l[l.length - 1] : 0; };
  const next = () => marks.find(b => b > now + .01) ?? last;
  const go = { ArrowLeft: () => Math.floor(now) - 1, ArrowRight: () => Math.floor(now) + 1, Home: () => 0, End: () => last, PageUp: prev, PageDown: next }[e.key];
  if (!go) return;
  e.preventDefault(); seekTo(Math.max(0, Math.min(last, go())));
});
// a ogni frame: cursore e tempo (durante il trascinamento segue il puntatore)
function updateRuler(playing) {
  const knob = $('#ruler-knob'); if (!knob || !compiled) return;
  const g = rulerGeo(), s = sched(), P = playMap();
  const played = rulerDrag ? rulerDrag.bar : playing && mode === 'track' && s ? Math.min(s.now(), compiled.meta.bars) : cueBar();
  const pos = Math.max(0, Math.min(P.bars, played));
  const x = barToX(g, pos), w = g.tr.width;
  // il cursore resta dentro la barra anche a fine brano (prima sporgeva e faceva comparire le barre di scorrimento)
  knob.style.left = `${Math.max(7, Math.min(w - 7, x))}px`; $('#ruler-fill').style.width = `${Math.max(0, Math.min(w, x))}px`;
  const tt = `${clock(compiled.meta.secondsAt(played))} / ${clock(compiled.meta.seconds)}`;
  if ($('#ruler-time').textContent !== tt) $('#ruler-time').textContent = tt;
  $('#ruler-track').setAttribute('aria-valuenow', Math.min(P.bars, Math.floor(pos) + 1));
  if (playing && mode === 'track' && s) followKnob(g.tr.left + x);
}
// the arranger follows the playing knob a page at a time (timeline-growth D7): only when it is wider than the screen
// and Follow playback is on; the user's scrolling or a knob drag holds it for 3 s, play and seek clear the hold
const FOLLOW_HOLD = 3000, FOLLOW_AT = .12, FOLLOW_EDGE = .92;
const knobFollow = { hold: 0, ours: 0, to: null, input: 0, scrolls: 0 };
const followClear = () => { knobFollow.hold = 0; };
const followHeld = () => !!rulerDrag || performance.now() < knobFollow.hold;
function followKnob(kx) {
  const sc = $('.arr-scroll'); if (!sc || !follow || followHeld() || (knobFollow.to !== null && performance.now() < knobFollow.ours)) return;
  const max = sc.scrollWidth - sc.clientWidth; if (max <= 1) return;
  const w = sc.clientWidth, at = kx - sc.getBoundingClientRect().left;
  if (at >= 0 && at <= w * FOLLOW_EDGE) return;
  const left = Math.max(0, Math.min(max, Math.round(sc.scrollLeft + at - w * FOLLOW_AT)));
  if (Math.abs(left - sc.scrollLeft) < 2) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  knobFollow.to = left; knobFollow.ours = performance.now() + (reduce ? 300 : 2000); knobFollow.scrolls++;
  sc.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' });
}
{
  const sc = $('.arr-scroll'), hold = () => { knobFollow.hold = performance.now() + FOLLOW_HOLD; knobFollow.to = null; };
  const mark = () => { knobFollow.input = performance.now(); };
  // a horizontal wheel or a touch on the arranger, a pointer on its scrollbar (the scroller itself is the target)
  sc.addEventListener('wheel', e => { if (e.deltaX || e.shiftKey) hold(); }, { passive: true });
  sc.addEventListener('touchstart', () => { mark(); }, { passive: true });
  sc.addEventListener('pointerdown', e => { mark(); if (e.target === sc) hold(); });
  sc.addEventListener('keydown', mark);
  // a scroll the app did not start (ours lasts until 200 ms after it reaches its target, 2 s at most), right after an input of the
  // user's: a re-render alone never holds
  sc.addEventListener('scroll', () => {
    const now = performance.now();
    if (knobFollow.to !== null && now < knobFollow.ours) { if (Math.abs(sc.scrollLeft - knobFollow.to) < 2) knobFollow.ours = Math.min(knobFollow.ours, now + 200); return; }
    knobFollow.to = null;
    if (now - knobFollow.input < 1500) hold();
  }, { passive: true });
}

$('#arr-strip').addEventListener('click', e => {
  // the growth view toggle: hidden, compact, open (timeline-growth D3), remembered
  const v = e.target.closest('[data-grow-view]');
  if (v) { growView = GROW_VIEWS[(GROW_VIEWS.indexOf(growView) + 1) % GROW_VIEWS.length]; store.set('coding-misk-growth-view', growView); renderArranger(); return; }
  // the growth goes to bar 0, the ending to its start (D6)
  const x = e.target.closest('[data-xcol]');
  if (x) return seekTo(x.dataset.xcol === 'growth' ? 0 : +x.dataset.colStart);
  const b = e.target.closest('[data-scene-i]'); if (!b) return;
  const i = +b.dataset.sceneI;
  // a grown song: the written section itself, the first one too (the growth has its own column)
  if (growBars()) return seekTo(secStart(i));
  if (isPlaying() && mode === 'track') return playSong(compiled, sceneStart(i), 'track');
  paused = null; selectScene(i);
});
// the open growth keeps the written song's scale: a new width redraws it
{ let rt = 0; addEventListener('resize', () => { if (growView !== 'open' || !growBars()) return; clearTimeout(rt); rt = setTimeout(renderArranger, 150); }); }
$('#track-title').addEventListener('input', e => { T.title = e.target.value; changed(); renderSource(); });
$('#track-pick').addEventListener('change', e => {
  const tr = composedTracks().find(x => x.id === e.target.value);
  if (!tr || !loadTrack(tr, () => { e.target.value = tr.id; e.target.dispatchEvent(new Event('change')); })) { e.target.value = T.id; return; }
  songLook(tr.look);
  if (mode !== 'track') backToTrack(); else if (ed) { if (isPlaying()) playSong(compiled, 0, 'track'); else ed.setCode(compiled.code); }
});

// ---------- sezioni ----------
const uniqueName = (base, skip = -1) => { let n = base, k = 2; while (T.sections.some((s, i) => i !== skip && s.name === n)) n = `${base} ${k++}`; return n; };
$('#sc-name').addEventListener('change', e => {
  const old = SEC().name, n = uniqueName(e.target.value.trim() || old, sel);
  SEC().name = n;
  for (const tr of T.tracks) for (const c of tr.clips) if (c.section === old) c.section = n;
  changed();
});
$('#sc-bars').addEventListener('change', e => { SEC().bars = Math.max(1, Math.min(64, Math.round(+e.target.value) || 8)); changed(); });
$('#sc-fade').addEventListener('change', e => { const v = +e.target.value; if (v) SEC().fade = v; else delete SEC().fade; changed(); });
for (const k of ['crash', 'breath', 'fill']) $('#sc-' + k).addEventListener('change', e => { if (e.target.checked) SEC()[k] = true; else delete SEC()[k]; changed(); });
// nuova sezione: copia di quella selezionata, con gli stessi clip
$('#sc-add').addEventListener('click', () => {
  const copy = clone(SEC()); copy.name = uniqueName(t('newScene', { n: T.sections.length + 1 })); delete copy.fade;
  for (const tr of T.tracks) { const c = wholeClip(tr, sel); if (c) tr.clips.push({ ...clone(c), section: copy.name }); }
  T.sections.splice(sel + 1, 0, copy);
  sel += 1; editPat = null; changed(); renderTrackPanel();
});
$('#sc-del').addEventListener('click', () => {
  if (T.sections.length === 1) return toast(t('minScene'));
  if (!confirmTwice('scene')) return;
  const name = SEC().name;
  for (const tr of T.tracks) tr.clips = tr.clips.filter(c => c.section !== name);
  T.sections.splice(sel, 1);
  // clip a battute fisse oltre la nuova fine: tagliati
  const total = T.sections.reduce((a, s) => a + s.bars, 0);
  for (const tr of T.tracks) tr.clips = tr.clips.filter(c => c.section !== undefined || c.start < total).map(c => (c.section === undefined && c.start + c.bars > total ? { ...c, bars: total - c.start } : c));
  sel = Math.min(sel, T.sections.length - 1); editPat = null; changed(); renderTrackPanel();
});
const moveScene = d => {
  const j = sel + d; if (j < 0 || j >= T.sections.length) return;
  [T.sections[sel], T.sections[j]] = [T.sections[j], T.sections[sel]];
  sel = j; changed();
};
$('#sc-left').addEventListener('click', () => moveScene(-1));
$('#sc-right').addEventListener('click', () => moveScene(1));
$('#sc-play').addEventListener('click', () => playSong(compiled, sceneStart(sel), 'track'));
$('#sc-loop').addEventListener('change', e => {
  loopIdx = e.target.checked ? sel : -1;
  $$('[data-loop]').forEach(x => x.checked = false);
  if (e.target.checked && !(isPlaying() && mode === 'track')) playSong(compiled, sceneStart(sel), 'track');
});
$('#sc-follow').addEventListener('change', e => { follow = e.target.checked; });
$('#key').addEventListener('change', e => { SEC().key = e.target.value; changed(); });
$('#prog').addEventListener('change', e => { SEC().chords = e.target.value; changed(); });
$('#sc-meter').addEventListener('change', e => { SEC().meter = e.target.value; changed(); renderTrackPanel(); });
$('#sc-swing').addEventListener('input', e => { const v = +e.target.value; if (v) SEC().swing = v; else delete SEC().swing; syncOutputs(); changed(); });
const clampBpm = v => Math.max(60, Math.min(200, Math.round(+v) || 138));
$('#bpm').addEventListener('change', e => { SEC().bpm = clampBpm(e.target.value); syncAll(); changed(); });
$('#bpm-end').addEventListener('change', e => { SEC().bpmEnd = clampBpm(e.target.value); syncAll(); changed(); });
$('#bpm-ramp').addEventListener('click', () => { if (SEC().bpmEnd == null) SEC().bpmEnd = SEC().bpm ?? 138; else delete SEC().bpmEnd; syncAll(); changed(); });
$$('[data-bpm]').forEach(b => b.addEventListener('click', () => { SEC().bpm = clampBpm((SEC().bpm ?? 138) + +b.dataset.bpm); syncAll(); changed(); }));

// ---------- tracce ----------
function addTrack(type) {
  const ids = new Set(T.tracks.map(x => x.id));
  let id = type, k = 2; while (ids.has(id)) id = `${type}-${k++}`;
  const count = T.tracks.filter(x => x.type === type).length;
  const tr = { id, name: `${t(type)}${count ? ' ' + (count + 1) : ''}`, type, settings: baseSettings(type), patterns: { A: DEFAULT_PATTERN[type]() }, clips: [{ section: SEC().name, pattern: 'A' }] };
  T.tracks.push(tr); tk = T.tracks.length - 1; editPat = 'A';
  changed(); renderTrackPanel();
}
$('#tk-add').addEventListener('click', () => addTrack($('#tk-type').value));

// again: the caller's action, run again by the toast's button when unsaved changes ask first; confirmed: asked already
// replace: the song replaces the one open even with the same id (a radio song opened again after more knob moves, #96)
function loadTrack(tr, again = null, confirmed = false, replace = false) {
  if (!confirmed && tr.id !== T.id && dirty && !confirmTwice('load', t('loadConfirm'), again)) return false;
  if (replace || tr.id !== T.id) { T = prepare(tr); dirty = false; }
  sel = 0; tk = 0; editPat = null; selClip = null; paused = null;
  composeCompiled(); wakeGrowWait();
  saveDraft(); syncAll(); renderArranger(); renderTrackPanel(); renderSource();
  return true;
}
const asStored = (fresh = false) => { const o = stamp(clone(T), fresh); delete o.kind; T.created = o.created; T.appVersion = o.appVersion; return o; };
// the trial configuration becomes the song's own (song-own-settings); without a trial the song keeps its own
function keepTrial() {
  const c = trialOf(T);
  if (!c) return;
  T.config = compactConfig(c);
  const { [T.id]: gone, ...rest } = trials; trials = rest; saveTrials();
}
$('#tr-save').addEventListener('click', () => {
  keepTrial();
  const i = user.tracks.findIndex(u => u.id === T.id);
  if (i >= 0) user.tracks[i] = asStored(); else user.tracks.push(asStored());
  dirty = false; saveLibrary(); saveDraft(); renderArranger(); renderSongs(); toast(t('trackSaved'));
});
$('#tr-saveas').addEventListener('click', () => {
  // the copy plays with the trial; the song it comes from stays as saved, its trial taken by the copy
  keepTrial();
  T.id = 'u-' + Date.now(); T.title = t('copyOf', { name: T.title });
  user.tracks.push(asStored(true));
  dirty = false; composeCompiled(); wakeGrowWait();
  saveLibrary(); saveDraft(); renderArranger(); renderSongs(); renderSource(); toast(t('trackSaved'));
});
// Nuovo brano opens and closes the New song panel (new-song-panel D3); Da zero in it makes the empty song of before
// New song (D13): the strip's button opens the Song view with the panel open; in the Song view it opens and closes it
$('#tr-new').addEventListener('click', () => {
  if (!newSong) return;
  if (composeViews && composeViews.view !== composeViews.viewOf($('#new-song'))) { composeViews.reveal('#new-song'); newSong.setOpen(true); $('#new-song').scrollIntoView({ block: 'nearest' }); return; }
  newSong.setOpen(!newSong.open);
});
// Da zero (D4): the empty song, one drum track, no configuration of its own; it reads no value of the panel
function newEmptySong() {
  if (dirty && !confirmTwice('new', t('loadConfirm'), newEmptySong)) return;
  const name = t('newScene', { n: 1 });
  T = prepare({ id: 'u-' + Date.now(), title: t('newTrackTitle'), look, sections: [{ name, bars: 8, bpm: 128, key: 'A', chords: 'epica', meter: '4/4' }],
    tracks: [{ id: 'drums', name: t('drums'), type: 'drums', settings: baseSettings('drums'), patterns: { A: DEFAULT_PATTERN.drums() }, clips: [{ section: name, pattern: 'A' }] }] });
  sel = 0; tk = 0; editPat = null; syncAll(); changed(); renderTrackPanel();
}
// The voice instrument of the song being edited (voice-placement): the same controls in the Voices group and in the
// panel of the voice instrument track, both drawn from the track (its voiceOptions, else what it has). A change
// rewrites the track's lines and clips (rewriteSpoken), with Undo in the toast; a song without one can add one.
const songSpoken = () => T.tracks.find(x => x.type === 'spoken') || null;
// The two voice blocks of the Voices group (voice-full-controls). Each part is drawn once and then only brought up to
// date while its signature (the track, the language, the off reason) stays the same, so a control being dragged keeps
// its drag; folded parts remember whether they were open (in this browser).
const VOICE_FOLDS = 'coding-misk-voice-folds';
const foldOpen = id => !!(store.get(VOICE_FOLDS, {}) || {})[id];
document.addEventListener('toggle', e => {
  const d = e.target; if (!d || !d.dataset) return;
  if (!d.dataset.vfold) return;
  // (parts folded because the Live build is off keep the state the user left them in)
  if (d.closest('.no-live')) return;
  const f = store.get(VOICE_FOLDS, {}) || {};
  // (a group's collapsible head, data-vfold-closed, is stored when closed: it opens the first time, ui-polish D3)
  const keep = 'vfoldClosed' in d.dataset ? !d.open : d.open;
  if (keep) f[d.dataset.vfold] = true; else delete f[d.dataset.vfold];
  store.set(VOICE_FOLDS, f);
}, true);
// (the Voices group of Compose folds as a whole with the radio's collapsible head, voices-pick D6: the chevron, and
// open unless it was left closed; data-vfold-closed stores the closed state)
{ const f = $('#live-voices-fold'); if (f) { f.querySelector('summary').insertAdjacentHTML('afterbegin', CHEVRON); f.open = !foldOpen('compose-voices'); } }
function drawPart(box, sig, html, sync = null) {
  if (!box) return;
  if (box.dataset.sig === sig) { if (sync) sync(box); return; }
  box.dataset.sig = sig; box.innerHTML = html();
}
const narratorSettings = () => ({ ...VOICE_DEFAULT, ...((voiceOf(T) || {}).settings || {}) });
// the narrator block's folded parts: its Sound (the narrator track's settings, the default sound without one) and the
// list of its lines in the build that plays
// noLive: the Live build is off, the narrator cannot speak: both parts folded (narrator-ghost-row, Voices note)
function renderNarratorParts(off, noLive = false) {
  const box = $('#live-narrator-parts'); if (!box) return;
  const tr = voiceOf(T), v = narratorSettings();
  drawPart(box, `parts:${getLang()}`, () => '<div class="vb-sound"></div><div class="vb-nlines"></div>');
  drawPart(box.querySelector('.vb-sound'), JSON.stringify([getLang(), off, tr ? tr.id : '', noLive]), () => voiceSoundHtml({ voice: 'narrator', settings: v, t, esc, off, open: !noLive && foldOpen('compose-narrator-sound') }),
    b => syncVoiceSound(b, { voice: 'narrator', settings: v, t, off }));
  const el = box.querySelector('.vb-nlines'), html = narratorLinesHtml(off, noLive);
  if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; }
}
// The narrator's lines (voice-full-controls, spec "Phrase list of the narrator"): the step lines of the build that
// plays, by bar. A song with its own written steps (Classic or Live build) edits them in place; lines a build makes
// (derived, Crescendo, Live coder) are read-only and say so.
function narratorLines() {
  const b = compiled && compiled.build, lv = liveOf(T), grows = lv.on && lv.style === 'crescendo';
  const own = hasBuild(T) && !grows;
  // (lines a build makes: the ones heard, as the timeline marks them, narrator-ghost-row Q1; written steps: each
  // step's line, edited in place)
  const steps = !b || compiled.pending ? [] : own ? buildSteps(b).filter(x => x.say) : nMarks().map(x => ({ at: x.at, say: x.text, i: -1 }));
  return { steps, own, grows, on: !!b };
}
function narratorLinesHtml(off, noLive = false) {
  const { steps, own, grows, on } = narratorLines(), lang = getLang(), dis = off ? ' disabled' : '';
  const why = !on ? t('narratorNeedsLive') : own ? t('nlOwn') : t(grows ? 'nlGrown' : 'nlDerived');
  const rows = steps.map(x => `<div class="pl-row nl-row" data-nl-step="${x.i}"><div class="pl-bar"><span class="pl-said">${esc(t('liveMark', { n: x.at + 1 }))}</span></div>
      <div class="pl-text">${own ? `<input type="text" data-nl-text maxlength="80" autocomplete="off" spellcheck="false" value="${esc(sayText(x.say, lang))}" aria-label="${esc(t('plText'))}"${dis}>` : `<span>${esc(sayText(x.say, lang))}</span>`}</div></div>`).join('');
  const open = !noLive && foldOpen('compose-narrator-lines');
  return `<details class="voice-part" data-vfold="compose-narrator-lines"${open ? ' open' : ''}><summary><span class="lbl">${esc(t('nlTitle'))}</span> <span class="vs-sum">${esc(`${steps.length} · ${own ? t('nlOwnShort') : t('nlReadOnly')}`)}</span></summary>
    <p class="hint muted small">${esc(why)}</p><div class="pl nl">${rows}</div></details>`;
}
$('#live-voices').addEventListener('change', e => {
  const i = e.target.closest('[data-nl-step]'); if (!i || !e.target.matches('[data-nl-text]')) return;
  const st = (T.build || [])[+i.dataset.nlStep], v = e.target.value.trim(), lang = getLang();
  if (!st || !v) return;
  const before = JSON.parse(JSON.stringify(T.build));
  st.say = typeof st.say === 'object' && st.say ? { ...st.say, [lang]: v } : lang === 'en' || !st.say ? (lang === 'en' ? v : { [lang]: v }) : { en: st.say, [lang]: v };
  narratorEdited.add(v);
  changed(); askSamples();
  // (my-phrases D2, D3: the line is offered to my phrases; the edit's Undo also removes a phrase it created)
  phr.offer(narratorOffer(st, v), { msg: t('plTextChanged'), undo: () => { T.build = before; changed(); } });
});
function vinstSongHtml(sp, off) {
  const ti = T.tracks.indexOf(sp);
  return `<p class="hint muted small">${esc(t('vinstSongHint2'))} <button class="plain link" data-vinst-open="${ti}">${esc(t('vinstOpenTrack'))}</button></p>${voicePanel(trackVoice(sp), { t, esc, mode: 'track', track: sp.id, only: 'main', off })}`;
}
// the Voce: traccia block: title row with its switch (the track's mute), presets, the folded Phrases and Sound parts
// the Voices fold's closed head (voices-pick): whether the narrator speaks and the voice track plays
function composeVoicesSum() {
  const el = $('#live-voices-sum'), row = $('#live-narrator-row'); if (!el || !row) return;
  const sp = songSpoken(), text = voicesFoldSummary(!row.classList.contains('off'), sp ? !sp.mute : null, t);
  if (el.textContent !== text) el.textContent = text;
}
function renderSongVoice() {
  const box = $('#live-vinst'); if (!box) return;
  composeVoicesSum();
  const sp = songSpoken();
  if (!sp) {
    box.classList.remove('off');
    drawPart(box, `none:${getLang()}`, () => `<div class="vb-head"><span class="lbl voices-sub">${esc(t('vinstLbl'))}</span></div><p class="hint muted small">${esc(t('vinstNone'))}</p><button class="btn small" data-vinst-add title="${esc(t('vinstAddHint'))}">${esc(t('vinstAdd'))}</button>`);
    return;
  }
  const muted = !!sp.mute, off = muted ? t('voiceOffTip', { voice: t('vinstLbl') }) : '';
  box.classList.toggle('off', muted);
  drawPart(box, `track:${sp.id}:${getLang()}`, () => `<div class="vb-head"></div><div class="vb-main"></div><div class="vb-parts"><div class="vb-phrases"></div><div class="vb-sound"></div></div>`);
  const head = `<span class="lbl voices-sub">${esc(t('vinstLbl'))} · ${esc(trackLabel(sp))}</span><button class="vswitch" data-vinst-switch aria-pressed="${!muted}" title="${esc(t('voiceSwitchTip', { voice: t('vinstLbl') }))}"><span class="vs-lamp" aria-hidden="true"></span>${POWER}<span class="vs-txt">${esc(t(muted ? 'switchOff' : 'switchOn'))}</span></button>`;
  const set = (sel, html) => { const el = box.querySelector(sel); if (el && el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; } };
  set('.vb-head', head);
  set('.vb-main', vinstSongHtml(sp, off));
  set('.vb-phrases', phrasesPartHtml(sp, off));
  const v = { ...VOICE_DEFAULT, ...(sp.settings || {}) };
  drawPart(box.querySelector('.vb-sound'), JSON.stringify([sp.id, getLang(), off]), () => voiceSoundHtml({ voice: 'spoken', settings: v, t, esc, off, open: foldOpen('compose-spoken-sound') }),
    b => syncVoiceSound(b, { voice: 'spoken', settings: v, t, off }));
}
// the Phrases part of the Voce: traccia block: the phrase list and the phrase options (phrases per song, kind, ways, where)
function phrasesPartHtml(sp, off) {
  const open = foldOpen('compose-spoken-phrases');
  return `<details class="voice-part" data-vfold="compose-spoken-phrases"${open ? ' open' : ''}><summary><span class="lbl">${esc(t('vinstPhrasesPart'))}</span> <span class="vs-sum">${esc(phrasesSummary(sp))}</span></summary>
    ${phraseListHtml(sp, off)}${voicePanel(trackVoice(sp), { t, esc, mode: 'track', track: sp.id, only: 'options', off })}</details>`;
}
// The phrase list (voice-full-controls D5, D6, D16): one row per clip of the voice track, sorted by bar, in the Voices
// group and in the track's panel, from the same rows. Bars are shown as heard in the build that plays (Crescendo and
// Live coder grow G bars first); a Live coder growth still on its way shows the written bars with the growing mark.
function heardBuild() {
  const lv = liveOf(T), grows = lv.on && lv.style === 'crescendo';
  if (!grows) return { G: 0, song: null, growing: false };
  if (compiled.pending) return { G: 0, song: null, growing: true };
  const b = compiled.build, G = b && b.crescendo ? b.crescendo.growth || 0 : 0;
  return { G, song: G > 0 ? b : null, growing: false };
}
// whether a line has its sample on this machine: ok, on its way (asked to the voice helper), or none
function sampleState(sp, texts) {
  const files = spokenContext.files, lang = getLang();
  if (files === null) return 'ok';
  const bank = sayBank(lang, speakerOf(T, sp));
  const ok = x => [bank, bank.replace(/_[a-z0-9]+$/, '')].some(b => slugAt(files[b], saySlug(x)) >= 0);
  if (texts.every(ok)) return 'ok';
  return texts.some(x => sampleAsked.has(`${bank}/${saySlug(x)}`)) ? 'wait' : 'none';
}
const sampleAsked = new Set();
// The samples of new and edited lines (voice-full-controls D8): the dev server's voice helper makes them, one at a time;
// the line is written and shown at once, silent until its sample exists, then it speaks from its next bar (the samples
// are loaded again, no page reload). Without the helper (a built app, another system) the row says how to make it.
let voiceHelper = null;
const helperReady = fetch('/voice/status').then(r => (r.ok ? r.json() : { ok: false })).then(j => { voiceHelper = !!(j && j.ok); lastSweep = j && Number.isInteger(j.sweep) ? j.sweep : 0; }, () => { voiceHelper = false; });
// ---------- my phrases (my-phrases) ----------
let lastSweep = 0;
phr = createPhrases({ store, t, toast, getLang, helper: () => !!voiceHelper, onChange: what => { if (what === 'items' || what === 'settings') phrasesChanged(what); } });
// the collection or how often it is used changed: the narrator of the song in Compose says other lines (its code and
// captions are written again; the growth stays), the tab and the radio console are drawn again
// (in the radio, by hand or away from Compose, every part in a task of its own and coalesced: a line typed on the
// radio and the Undo of its "Saved" toast drew the Voices tab and wrote the song of Compose in the click's task, #82)
let phrasesLater = null;
const idle = fn => (globalThis.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 50));
function phrasesChanged(what) {
  if (mode === 'track' && !hand) {
    try { const was = dirty; changed(); dirty = was; saveDraft(); } catch (e) { /* not ready yet */ }
    if (voicesTab) voicesTab.render();
  } else if (!phrasesLater) {
    phrasesLater = setTimeout(() => {
      phrasesLater = null;
      if (voicesTab) voicesTab.render();
      // (only the song in Compose is written again: changed() would leave the radio; a growth it needs goes away from
      // the page, as every growth of Compose)
      idle(() => { try { if (!(mode === 'track' && !hand)) composeCompiled(); } catch (e) { /* not ready yet */ } });
      // (in a task of its own: the radio reads my phrases only in its console, the typed rows' save buttons)
      if (radio && radio.on) setTimeout(() => { if (radio.on) radio.renderConsole(); }, 0);
    }, 0);
  }
  if (settingsPage && settingsPage.refresh && what === 'settings') settingsPage.refresh();
}
// the user's library, for the samples a delete keeps (D5): saved songs, trashed songs, songs of playlist sessions
function librarySongs() {
  const out = [...(user.tracks || []), ...(user.trash || []).map(e => e && e.song).filter(Boolean)];
  const walk = (v, d = 0) => { if (!v || typeof v !== 'object' || d > 6) return; if (Array.isArray(v.tracks) && Array.isArray(v.sections)) { out.push(v); return; } for (const x of Object.values(v)) walk(x, d + 1); };
  walk(store.get('coding-misk-playlists', null));
  return out;
}
let builtinMemo = null;
const sampleKeys = (except = null) => ({
  builtin: builtinMemo || (builtinMemo = builtinKeys({ songs: BUILTIN, styles: RECIPES })),
  mine: mineKeys(phr.items.filter(p => p.id !== except)),
  songs: songKeys([...librarySongs(), T]),
});
// a line the user wrote whose sample the helper just made (made: true) and that is not saved: temporary (D6)
function listTemp(text, lang, bank, songKey) {
  if (!voiceHelper || !text || phr.isSaved(text, lang, 'voice') || phr.isSaved(text, lang, 'explain') || phr.isSaved(text, lang, 'poetic')) return;
  fetch('/voice/keep', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ add: [{ file: `${bank}/${saySlug(text)}.wav`, ms: phr.tempMs(), song: songKey, text }] }) }).catch(() => {});
}
// on load: every phrase of mine and every saved song leaves the temporary list (a file that became used is never swept)
helperReady.then(() => {
  if (!voiceHelper) return;
  const k = sampleKeys();
  fetch('/voice/keep', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ protect: [...k.mine, ...k.songs] }) }).catch(() => {});
});
// the song playing now (its temporary samples are not swept) and the sweeps of the helper (the manifest read again)
const playingKey = () => { if (!isPlaying()) return null; if (mode === 'radio' && radio && radio.on) { const s = radio.state, it = s && s.stream[s.onAir]; return it ? `radio:${it.id}` : null; } return song ? `compose:${song.id}` : null; };
setInterval(async () => {
  if (!voiceHelper || document.hidden) return;
  const k = playingKey();
  if (k) fetch('/voice/keep', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ playing: [k] }) }).catch(() => {});
  try {
    const j = await (await fetch('/voice/status')).json();
    if (Number.isInteger(j.sweep) && j.sweep !== lastSweep) { lastSweep = j.sweep; await refreshSamples(); if (radio && radio.samplesArrived) radio.samplesArrived(); }
  } catch (e) { /* the helper went away */ }
}, 60000);
// opens the Voci tab on a section (links from Compose, the radio and Settings, D9)
function openVoices(section) { showTab('voci'); loadVoices().then(v => v.show(section), () => {}); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-open-voices]'); if (b) { e.preventDefault(); openVoices(b.dataset.openVoices); } });
// hears a line with a speaker and a voice style (the Voci tab): its sample, made first by the helper when missing (a
// line nobody saved: temporary), played once through the voice's settings
async function hearLine({ text, lang, speaker = '', settings = null, temp = false }) {
  initAudioOnce();
  // (a speaker that does not speak the language: the default voice's line, real-voices D2)
  speaker = speakerIn(lang, speaker);
  const bank = sayBank(lang, speaker), slug = saySlug(text);
  const find = () => [bank, ...(speaker ? [sayBank(lang, '')] : [])].map(b => ({ b, n: slugAt(customFiles[b], slug) })).find(x => x.n >= 0);
  let s = find();
  if ((!s || s.b !== bank) && voiceHelper) {
    try {
      const r = await fetch('/voice/say', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, lang, speaker }) });
      if (r.ok) { const j = await r.json(); if (j.made && temp) listTemp(text, lang, j.bank, 'voci'); await reloadSamples(); s = find(); }
    } catch (e) { /* the default voice, or nothing */ }
  }
  if (!s || !globalThis.superdough) { toast(t(voiceHelper ? 'phNoSample' : 'phNoHelper')); return; }
  const v = { ...VOICE_DEFAULT, ...(settings || {}) };
  try {
    const ctx = globalThis.getAudioContext();
    // (the chain the radio and Compose write, voiceFxValue: pitch and tempo with the phase vocoder, the delay on 3/16 of
    // a cycle at the default tempo; postgain as the code's, voices-pick)
    globalThis.superdough({ s: s.b, n: s.n, ...voiceFxValue(v), postgain: v.gain, orbit: 12 }, ctx.currentTime + 0.1, 4, DEFAULT.bpm / 240);
  } catch (e) { toast(t('phNoSample')); }
}
// the kind and tag of a narrator line the user wrote (D2): explaining, the step's moment; poetic, the entering track
function narratorOffer(st, text) {
  const poetic = narratorStyle(T) === 'poetic', tr = st.add !== undefined ? T.tracks.find(x => x.id === [].concat(st.add)[0]) : null;
  const tag = poetic ? (tr ? tr.type : 'move') : tr ? PHRASES_MOMENT[tr.type] || 'code' : st.at === 0 ? 'start' : st.remove !== undefined ? ([].concat(st.remove).length > 1 ? 'breakdown' : 'less') : null;
  return { text, lang: getLang(), kind: poetic ? 'poetic' : 'explain', tag: tag === 'spoken' ? null : tag, styles: [], source: 'narrator', from: { song: T.title || T.id } };
}
// a line typed in the radio console as a phrase (D2): kind voice, any mood (changed later in Voices), the style
function typedInput(text, lang, sg) {
  const styles = ((sg && sg.tags && sg.tags.styles) || []).slice(0, 3);
  return { text, lang, kind: 'voice', tag: null, styles: styles.slice(0, 1), source: 'radio', from: { song: (sg && sg.title) || '', ...(styles[0] ? { style: styles[0] } : {}) } };
}
const lineSamples = () => {
  const out = [], lang = getLang(), files = spokenContext.files || {};
  const has = (bank, x) => [bank, bank.replace(/_[a-z0-9]+$/, '')].some(b => slugAt(files[b], saySlug(x)) >= 0);
  for (const sp of T.tracks.filter(x => x.type === 'spoken')) {
    const speaker = speakerIn(lang, speakerOf(T, sp)), bank = sayBank(lang, speaker);
    let rows = []; try { rows = phraseRows(T, sp.id, { lang }); } catch (e) { rows = []; }
    // (the lines written here: edited or typed; the vocabulary and the styles' lines come with npm run voices)
    for (const r of rows) if (r.source === 'own') for (const x of r.texts) if (!has(bank, x)) out.push({ text: x, lang, speaker, bank });
  }
  // (the narrator's own written steps)
  const nt = voiceOf(T), nsp = speakerIn(lang, speakerId(nt && nt.settings && nt.settings.speaker)), nb = sayBank(lang, nsp);
  if (hasBuild(T)) for (const st of buildSteps(T)) { const x = st.say && sayText(st.say, lang); if (x && narratorEdited.has(x) && !has(nb, x)) out.push({ text: x, lang, speaker: nsp, bank: nb }); }
  return out.filter(x => x.text.split(/\s+/).length <= MAX_WORDS);
};
// ---------- samples prepared ahead (spoken-text-on-stage D9, D10) ----------
// every line the song in Compose would speak with no sample at all (neither the speaker's nor the default voice's: those
// play the default voice's, D10), from spokenNeeds, kept per build, language, controls and manifest; first lines first
const needMemo = new WeakMap();
function needsOf(build, C) {
  if (!build) return [];
  const lang = getLang(), files = customFiles, key = `${lang}|${JSON.stringify(C || {})}`, m = needMemo.get(build), items = phr ? phr.items : null;
  if (m && m.key === key && m.files === files && m.items === items) return m.list;
  let list = [];
  try {
    // (phrase-any-voice D7: a phrase of mine gets a sample in the bank of each speaker that says it, also when the
    // default voice's sample exists and speaks it meanwhile, lineSample; a built-in line only when no voice has it;
    // the rule shared with the radio, missingNeeds)
    const mine = new Set((items || []).map(p => textIn(p, lang)).filter(Boolean).map(x => saySlug(x)));
    list = missingNeeds(spokenNeeds(build, C || {}, lang, files), files, mine);
  } catch (e) { list = []; }
  needMemo.set(build, { key, files, items, list });
  return list;
}
// the lines to make now: the radio's next song (its first lines first) and the song on air, else the song in Compose
function prepLines() {
  if (mode === 'radio' && radio && radio.on) return (radio.needs ? radio.needs() : []).map(x => ({ ...x, src: 'radio' }));
  if (compiled.pending || !compiled.build) return [];
  return needsOf(compiled.build, compiled.ctl).map(x => ({ ...x, src: 'compose' }));
}
// the progress of the preparation ("voci in preparazione 3/7") and, without the helper, the lines left silent (D9)
const prep = { done: 0, total: 0 };
function prepNote() {
  const box = $('#live-voices'); if (!box) return;
  let el = box.querySelector('#voice-prep');
  const missing = voiceHelper === false ? prepLines() : [];
  const txt = prep.total ? t('voicePrep', { i: prep.done, n: prep.total }) : missing.length ? t('voiceMissing', { n: missing.length }) : '';
  if (!txt) { if (el) el.remove(); }
  else {
    if (!el) { el = document.createElement('p'); el.id = 'voice-prep'; el.className = 'hint muted small voice-prep'; box.appendChild(el); }
    // (my-phrases D9: a missing-sample note links to the Campioni section of the Voci tab)
    if (el.dataset.txt !== txt) { el.dataset.txt = txt; el.textContent = txt + ' '; const a = document.createElement('button'); a.className = 'plain link vt-link'; a.dataset.openVoices = 'samples'; a.textContent = t('phSamplesLink'); el.appendChild(a); }
    el.title = missing.length ? missing.map(x => `${x.bank}: ${x.text}`).slice(0, 20).join('\n') : '';
  }
  if (radio && radio.setPrep) radio.setPrep(prep.total && mode === 'radio' ? t('voicePrep', { i: prep.done, n: prep.total }) : '');
}
// lines that missed their bar while their sample was made (D10, step 3): spoken on the next beat of their bar, else on
// the next bar, never over a line of a higher rank, and captioned when they play
let lateCaps = [];
function playLate(lines) {
  if (!isPlaying() || mode !== 'track' || !song || !song.build || !globalThis.superdough) return;
  const s = sched(), now = s.now(), cps = s.cps, caps = capsOf(song), files = customFiles;
  for (const x of lines) {
    if (x.voice !== 'N' || !(now >= x.at && now < x.at + 2)) continue;
    const kind = 'narrator', busy = at => caps.some(c => c.kind === 'voice' && c.at <= at && at < c.until);
    let at = Math.ceil(now * 4 + 0.01) / 4;
    if (at >= x.at + 1 || busy(at)) at = Math.floor(now) + 1;
    if (at >= x.at + 2 || busy(at)) continue;
    const bank = [x.bank, x.bank.replace(/_[a-z0-9]+$/, '')].find(b => slugAt(files[b], saySlug(x.text)) >= 0);
    if (!bank) continue;
    const n = slugAt(files[bank], saySlug(x.text)), tr = voiceOf(song.build), v = { gain: 1, tempo: 1, ...((tr && tr.settings) || {}) };
    try { globalThis.superdough({ s: bank, n, gain: v.gain, speed: v.tempo, orbit: 15 }, globalThis.getAudioContext().currentTime + (at - now) / cps, 2); } catch (e) { continue; }
    // (the caption: the hold of every caption, captionHold, and the step line of its schedule line as its tag,
    // narrator-caption-sync D3, D5)
    const sec = spokenContext.lengths[`${bank}/${saySlug(x.text)}.wav`] || 1.2, bs = barSecOf(song.meta, at);
    lateCaps.push({ build: song.build, at, until: at + captionHold(sec, bs), kind, code: 'N', text: x.text, step: x.sub || '', typed: false, speaker: x.speaker || '', seconds: sec });
    console.info(`[voice] "${x.text}": its sample came late, spoken on bar ${Math.floor(at) + 1}`);
  }
}
let samplesBusy = false;
// the narrator lines edited in this page (their samples are asked; the song's own lines come with npm run voices)
const narratorEdited = new Set();
async function askSamples() {
  await helperReady;
  if (!voiceHelper || samplesBusy) return;
  samplesBusy = true;
  try {
    let made = 0;
    for (;;) {
      const next = lineSamples().find(x => !sampleAsked.has(`${x.bank}/${saySlug(x.text)}`));
      if (!next) break;
      sampleAsked.add(`${next.bank}/${saySlug(next.text)}`);
      renderSongVoice(); renderTrackPanel();
      try {
        const r = await fetch('/voice/say', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: next.text, lang: next.lang, speaker: next.speaker }) });
        if (r.ok) { made++; const j = await r.json().catch(() => ({})); if (j.made) listTemp(next.text, next.lang, j.bank || next.bank, `compose:${T.id}`); await refreshSamples(); }
      } catch (e) { /* the row keeps saying the sample is missing */ }
    }
    // (no message of its own: the rows say sample ok, and a toast would take the place of an edit's Undo)
    void made;
    // the lines the prepared song would speak with no sample (D9): made one at a time, in batches of up to 6; the
    // manifest read again and the song written again after each batch
    for (;;) {
      const batch = prepLines().filter(x => !sampleAsked.has(`${x.bank}/${saySlug(x.text)}`)).slice(0, 6);
      if (!batch.length) break;
      prep.total = prep.done + batch.length + Math.max(0, prepLines().filter(x => !sampleAsked.has(`${x.bank}/${saySlug(x.text)}`)).length - batch.length);
      prepNote();
      const got = [];
      for (const x of batch) {
        sampleAsked.add(`${x.bank}/${saySlug(x.text)}`);
        try {
          const r = await fetch('/voice/say', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: x.text, lang: x.lang, speaker: x.speaker }) });
          if (r.ok) got.push(x); else console.info(`[voice] "${x.text}": the voice helper could not make it (${x.bank}); it stays silent, shown as the step tag`);
        } catch (e) { console.info(`[voice] "${x.text}": no voice helper; it stays silent`); }
        prep.done++; prepNote();
      }
      if (got.length) {
        if (batch[0].src === 'radio') { await reloadSamples(); if (radio && radio.samplesArrived) radio.samplesArrived(); }
        else {
          // (a line whose text already had a sample, the default voice's, was heard: not played again; the next time
          // it comes up it uses the speaker's new sample, narrator-caption-sync D4)
          const late = lateLines(got, customFiles, getLang());
          await refreshSamples(); playLate(late);
        }
      }
    }
    prep.done = 0; prep.total = 0; prepNote();
  } finally { samplesBusy = false; }
}
// (the preparation looks for work every few seconds: a song opened, generated or grown again, the radio's next song)
setInterval(() => { if (voiceHelper && !samplesBusy && !document.hidden) askSamples(); else if (voiceHelper === false) prepNote(); }, 4000);
// the custom samples and their lengths read again (a new sample of the voice helper): the song is written again with
// them; while it plays, the new code is evaluated on the next bar
// (the samples alone, for the radio's typed lines: the radio writes its songs again itself)
// bank: only that bank is registered again in Strudel (a typed line's new sample: the whole manifest, read a second
// time and registered bank by bank, was a long task of its own, #82)
async function reloadSamples(bank = null) {
  const list = await (await fetch('/samples/strudel.json')).json();
  let lengths = {};
  try { const r = await fetch('/samples/say_lengths.json'); if (r.ok) lengths = await r.json(); } catch (e) {}
  custom = Object.keys(list).filter(k => k !== '_base'); customFiles = list;
  setSpokenContext({ files: list, lengths });
  crescendoCache.clear();
  if (!globalThis.samples) return;
  if (bank && list[bank]) await globalThis.samples({ [bank]: list[bank] }, list._base || '/samples/');
  else await globalThis.samples(list, list._base || '/samples/');
}
async function refreshSamples() {
  await reloadSamples();
  const was = dirty;
  changed();
  dirty = was; saveDraft();
}
const trashBtn = label => `<button class="mini pl-del" data-pl-del aria-label="${esc(label)}" title="${esc(label)}">${BIN}</button>`;
function phraseListHtml(sp, off) {
  const h = heardBuild(), lang = getLang(), dis = off ? ' disabled' : '';
  let rows = [];
  try { rows = phraseRows(T, sp.id, { heard: h.song ? { song: h.song, G: h.G } : null, lang }); } catch (e) { rows = []; }
  const fill = listVocab(rows), barsTxt = list => { const runs = []; for (const b of list.map(x => x + 1)) { const r = runs[runs.length - 1]; if (r && r[1] === b - 1) r[1] = b; else runs.push([b, b]); } return runs.map(([a, z]) => (z > a + 1 ? `${a}–${z}` : z > a ? `${a}, ${z}` : `${a}`)).join(', '); };
  const way = (r) => `<select data-pl-way data-no-knob aria-label="${esc(t('spokenWay'))}"${dis}>${WAYS.map(w => `<option value="${w}"${w === r.way ? ' selected' : ''}>${esc(t(`way:${w}`))}</option>`).join('')}</select>`;
  const src = r => [r.source === 'vocab' ? t('plFromVocab', { g: t(`vocab:${r.group}`) }) : r.source === 'own' ? t('plOwn') : t('plFromStyle'), r.shared > 1 ? t('plShared', { n: r.shared }) : '', r.toTranslate ? t('plToTranslate') : ''].filter(Boolean).join(' · ');
  // (my-phrases D9: a row without its sample links to the Campioni section of the Voci tab)
  const sample = r => { const st = sampleState(sp, r.texts); if (st === 'none') return `<button class="plain link pl-sample none" data-open-voices="samples" title="${esc(t(`plSampleTip:${st}`))} · ${esc(t('phSamplesLink'))}">${esc(t(`plSample:${st}`))}</button>`; return `<span class="pl-sample ${st}" title="${esc(t(`plSampleTip:${st}`))}">${esc(t(`plSample:${st}`))}</span>`; };
  const heardTxt = r => (r.heard ? t('plHeard', { bars: barsTxt(r.heard.said.length ? r.heard.said : [r.heard.start]), w: r.start + 1 }) : r.said.length ? barsTxt(r.said) : t('plSilent'));
  const body = rows.map(r => `<div class="pl-row" data-pl-row="${r.raw}">
      <div class="pl-bar"><input type="number" min="1" step="1" data-pl-start value="${(r.heard ? r.heard.start : r.start) + 1}" aria-label="${esc(t('plBar'))}"${dis}><span class="pl-said">${esc(heardTxt(r))}${h.growing ? ` <span class="pl-growing" title="${esc(t('plGrowingTip'))}">${GROWING}</span>` : ''}</span></div>
      <div class="pl-len"><input type="number" min="1" step="1" data-pl-bars value="${r.bars}" aria-label="${esc(t('plBars'))}"${dis}></div>
      <div class="pl-way">${way(r)}</div>
      <div class="pl-text"><input type="text" data-pl-text maxlength="120" autocomplete="off" spellcheck="false" value="${esc(r.texts.join(' · '))}" placeholder="${esc(t('plTextPh', { n: MAX_WORDS }))}" aria-label="${esc(t('plText'))}"${dis}><span class="pl-src">${esc(src(r))}</span></div>
      <div class="pl-voice">${sample(r)}</div>
      <div class="pl-end">${off ? '' : trashBtn(t('vplRemove'))}</div></div>`).join('');
  const free = freeParts(T, sp.id).length > 0;
  const head = `<div class="pl-head"><label class="ctrl pl-fill" title="${esc(t('plFillHint'))}"><span class="lbl">${esc(t('vinstFillLbl'))}</span><select data-pl-fill data-no-knob${dis}><option value=""${fill === '' ? ' selected' : ''}>—</option>${fill === 'mixed' ? `<option value="mixed" selected disabled>${esc(t('plMixed'))}</option>` : ''}${FILL_GROUPS.map(g => `<option value="${g}"${fill === g ? ' selected' : ''}>${esc(t(`vocab:${g}`))}</option>`).join('')}<option value="mine">${esc(t('phMine'))}</option><option value="browse">${esc(t('phBrowse'))}</option></select></label><p class="hint muted small">${esc(t(h.G ? 'plHintGrown' : 'plHint', { g: h.G + 1 }))}</p></div>`;
  const cols = `<div class="pl-row pl-cols" aria-hidden="true"><span>${esc(t(h.G ? 'plBarHeard' : 'plBar'))}</span><span>${esc(t('plBars'))}</span><span>${esc(t('spokenWay'))}</span><span>${esc(t('plText'))}</span><span>${esc(t('plVoice'))}</span><span></span></div>`;
  const empty = rows.length ? '' : `<p class="hint muted small pl-empty">${esc(t('vplEmpty'))}</p>`;
  const add = `<div class="pl-add"><button class="btn small" data-pl-add title="${esc(free ? t('plAddHint') : t('plNoPart'))}"${off || !free ? ' disabled' : ''}>${esc(t('vplAdd'))}</button><span class="hint muted small">${esc(free ? t('plAddWhere') : t('plNoPart'))}</span></div>`;
  return `<div class="pl" data-pl-track="${esc(sp.id)}">${head}${rows.length ? cols : ''}${body}${empty}${add}</div>`;
}
// one edit of the phrase list: the new song's tracks in place of the old ones, with Undo in the toast
function phraseEdit(next, msg, offer = null) {
  if (!next) return;
  const before = JSON.parse(JSON.stringify(T.tracks));
  T.tracks = next.tracks;
  editPat = null; selClip = null;
  changed(); renderTrackPanel();
  askSamples();
  const undo = () => { T.tracks = before; tk = Math.min(tk, T.tracks.length - 1); editPat = null; selClip = null; changed(); renderTrackPanel(); };
  // (a line typed in the phrase list is offered to my phrases, riding the edit's Undo: my-phrases D3)
  if (offer) phr.offer(offer, { msg, undo }); else toast(msg, { label: t('vinstUndo'), run: undo });
}
const styleWaysOf = () => { const r = RECIPES.filter(x => ((T.tags && T.tags.styles) || []).includes(x.id) && x.spoken && x.spoken.ways); const w = {}; for (const x of r) for (const [k, v] of Object.entries(x.spoken.ways)) if (v > 0) w[k] = (w[k] || 0) + v; return Object.keys(w).sort((a, b) => w[b] - w[a]); };
function phraseListEvent(e) {
  const box = e.target.closest('[data-pl-track]'); if (!box) return false;
  const id = box.dataset.plTrack, rowEl = e.target.closest('[data-pl-row]'), raw = rowEl ? +rowEl.dataset.plRow : -1, el = e.target, h = heardBuild();
  if (e.type === 'click') {
    if (el.closest('[data-pl-del]')) { phraseEdit(removeRow(T, id, raw), t('plRemoved')); return true; }
    if (el.closest('[data-pl-add]')) {
      const g = box.querySelector('[data-pl-fill]').value, r = addRow(T, id, { group: FILL_GROUPS.includes(g) ? g : null, styleWays: styleWaysOf() });
      if (r.error) { toast(t('plNoPart')); return true; }
      phraseEdit(r.song, t('vplAdded', { n: r.start + h.G + 1 }));
      // (the new row's text cell, focused)
      setTimeout(() => { const i = document.querySelector(`#live-vinst [data-pl-row="${r.raw}"] [data-pl-text]`); if (i) { if (!FILL_GROUPS.includes(g)) i.value = ''; i.focus(); } }, 50);
      return true;
    }
    return false;
  }
  if (e.type !== 'change') return false;
  if (el.matches('[data-pl-fill]')) {
    // (my-phrases D4, D9: Le mie frasi fills the rows with phrases of mine; Sfoglia… opens the built-in vocabularies)
    if (el.value === 'browse') { renderSongVoice(); openVoices('vocab'); return true; }
    if (el.value === 'mine') {
      const r = fillMine(T, id, phr.items, { lang: getLang(), styles: (T.tags && T.tags.styles) || [], styleWays: styleWaysOf() });
      if (r.error || !r.filled) { toast(t(r.error === 'empty' ? 'plMineEmpty' : 'plNoPart')); renderSongVoice(); return true; }
      phraseEdit(r.song, t('plFilled', { n: r.filled, g: t('phMine') })); return true;
    }
    const r = fillRows(T, id, el.value, { styleWays: styleWaysOf() });
    if (r.error || !r.filled) { toast(t('plNoPart')); renderSongVoice(); return true; }
    phraseEdit(r.song, t('plFilled', { n: r.filled, g: t(`vocab:${el.value}`) })); return true;
  }
  if (el.matches('[data-pl-way]')) { phraseEdit(editWay(T, id, raw, el.value), t('plWayChanged')); return true; }
  if (el.matches('[data-pl-text]')) {
    const r = editText(T, id, raw, getLang(), el.value);
    if (r.error) { toast(r.error === 'words' ? t('plTooMany', { n: r.n, max: MAX_WORDS }) : t('plEmptyText')); forceVoices(); return true; }
    const tr = T.tracks.find(x => x.id === id), c = tr && tr.clips[raw], n = c ? tr.clips.filter(x => x.pattern === c.pattern).length : 1;
    phraseEdit(r.song, n > 1 ? t('plTextShared', { n }) : t('plTextChanged'), { text: el.value, lang: getLang(), kind: 'voice', tag: null, styles: (T.tags && T.tags.styles) || [], source: 'compose', from: { song: T.title || T.id } }); return true;
  }
  if (el.matches('[data-pl-start]') || el.matches('[data-pl-bars]')) {
    const v = Math.round(+el.value);
    const r = el.matches('[data-pl-start]') ? editBars(T, id, raw, { start: v - 1, G: h.G }) : editBars(T, id, raw, { bars: v, G: h.G });
    if (r.error) { toast(r.error === 'growth' ? t('plInGrowth', { n: r.first + 1 }) : r.error === 'overlap' ? t('plOverlap', { n: r.at + 1 }) : t('plBadBar')); forceVoices(); return true; }
    phraseEdit(r.song, t('plMoved')); return true;
  }
  return false;
}
// the lists drawn again from the song (an edit refused: the old values come back)
function forceVoices() { $$('[data-pl-track]').forEach(b => { const p = b.closest('.vb-phrases'); if (p) p.dataset.html = ''; }); renderSongVoice(); renderTrackPanel(); }
for (const host of ['#live-voices', '#track-panel']) for (const type of ['click', 'change']) $(host).addEventListener(type, e => { if (phraseListEvent(e)) e.stopPropagation(); }, true);
const phrasesSummary = sp => [String((sp.clips || []).length), ...trackVoice(sp).where.map(w => t(`vinstWhere:${w}`))].join(' · ');
// One value per control (voice-full-controls D1): every place that shows a voice's sound writes its track's settings
// here. A song without a narrator track gets one, named Narrator (Narratore in Italian), on the first edit (D2), with
// Undo. (narratorName(): the track's name, the ghost row's too, defined with the narrator in the timeline)
function newNarratorTrack() {
  const ids = new Set(T.tracks.map(x => x.id));
  let id = 'narrator', k = 2;
  while (ids.has(id)) id = `narrator-${k++}`;
  return { id, name: narratorName(), type: 'voice', settings: { ...VOICE_DEFAULT }, patterns: {}, clips: [] };
}
function setVoiceSetting(voice, patch, { undo = false } = {}) {
  let tr = voice === 'narrator' ? voiceOf(T) : songSpoken();
  if (!tr && voice !== 'narrator') return;
  const before = JSON.parse(JSON.stringify(T.tracks)), added = !tr;
  // (the new track takes the ghost row's place, last in the timeline, and flashes once: narrator-ghost-row D6)
  if (!tr) { tr = newNarratorTrack(); T.tracks.push(tr); flashTrack(tr.id); }
  tr.settings = { ...VOICE_DEFAULT, ...(tr.settings || {}) };
  for (const [k, v] of Object.entries(patch)) setSetting(k, v, tr);
  changed();
  if (added) renderTrackPanel(); else syncTrackPanel();
  const back = () => { T.tracks = before; tk = Math.min(tk, T.tracks.length - 1); editPat = null; selClip = null; changed(); renderTrackPanel(); };
  if (added) toast(t('narratorAdded'), { label: t('vinstUndo'), run: back });
  else if (undo) toast(t('voiceStyleSet', { style: t(`voiceStyle:${styleOf(tr.settings)}`) }), { label: t('vinstUndo'), run: back });
}
// the Voce: traccia switch: the track's mute (the timeline's and the track panel's), with Undo
function switchSongVoice() {
  const sp = songSpoken(); if (!sp) return;
  sp.mute = !sp.mute || undefined;
  changed(); renderTrackPanel();
  toast(t(sp.mute ? 'voiceTrackMuted' : 'voiceTrackOn'), { label: t('vinstUndo'), run: () => { const x = songSpoken(); if (x) { x.mute = !x.mute || undefined; changed(); renderTrackPanel(); } } });
}
for (const [type, fn] of [['input', e => e.target.type === 'range'], ['change', e => e.target.tagName === 'SELECT']]) {
  $('#live-voices').addEventListener(type, e => {
    if (!fn(e)) return;
    const ev = soundEvent(e.target);
    if (ev) setVoiceSetting(ev.voice, ev.patch, { undo: !!ev.style });
  });
}
function applySongVoice(id, raw) {
  const before = { tracks: JSON.parse(JSON.stringify(T.tracks)), build: T.build === undefined ? undefined : JSON.parse(JSON.stringify(T.build)) };
  const r = rewriteSpoken(T, id, raw, { recipes: RECIPES, mine: phr.snapshot(getLang()) });
  if (!r) return;
  T.tracks = r.song.tracks; if (r.song.build !== undefined) T.build = r.song.build;
  if (!id) tk = T.tracks.indexOf(r.track);
  editPat = null; selClip = null;
  changed(); renderTrackPanel();
  const undo = () => { T.tracks = before.tracks; if (before.build === undefined) delete T.build; else T.build = before.build; tk = Math.min(tk, T.tracks.length - 1); editPat = null; selClip = null; changed(); renderTrackPanel(); };
  toast(r.placed ? t(r.placed < r.asked ? 'vinstRewroteFewer' : 'vinstRewrote', { n: r.placed, asked: r.asked }) : t('vinstNoPlace'), { label: t('vinstUndo'), run: undo });
}
function songVoiceEvent(el) {
  const box = el.closest('[data-vinst-track]'), add = el.closest('[data-vinst-add]'), open = el.closest('[data-vinst-open]');
  if (el.closest('[data-vinst-switch]')) return switchSongVoice();
  if (add) return applySongVoice(null, { phrases: '1', kind: 'different' });
  if (open) { panelView = 'one'; store.set('coding-misk-panel', panelView); if (composeViews) composeViews.reveal('#track-panel'); selectTrack(+open.dataset.vinstOpen); $('#track-panel').scrollIntoView({ block: 'nearest' }); return; }
  if (!box) return;
  const tr = T.tracks.find(x => x.id === box.dataset.vinstTrack && x.type === 'spoken');
  if (!tr) return;
  const cur = trackVoice(tr);
  if (el.dataset.vinstRedraw !== undefined) return applySongVoice(tr.id, { ...cur, draw: cur.draw + 1 });
  const v = voiceEvent(cur, el, { mode: 'track' });
  if (v) applySongVoice(tr.id, { ...v, draw: cur.draw });
}
for (const host of ['#live-vinst', '#track-panel']) {
  $(host).addEventListener('click', e => { const b = e.target.closest('button'); if (b && (b.closest('[data-vinst-track]') || b.dataset.vinstAdd !== undefined || b.dataset.vinstOpen !== undefined || b.dataset.vinstSwitch !== undefined)) songVoiceEvent(b); });
  $(host).addEventListener('change', e => { if (e.target.dataset.vinst && e.target.closest('[data-vinst-track]')) songVoiceEvent(e.target); });
}
// the panel's artist list follows the Artists tab
function renderArtistPick() { if (newSong) newSong.render(); }
// Genera (new-song-panel D7): one director call with the panel's values, opened unsaved with the chosen profile and
// length as the song's own configuration (no trial mark); the panel stays open and shows the seed used
// confirmed: the press twice for unsaved changes was asked already (Sorprendimi, the Artists tab)
function generateNew(seed = '', confirmed = false) {
  if (!confirmed && dirty && !confirmTwice('new', t('loadConfirm'), () => generateNew(seed))) return false;
  let g;
  try { g = generateSong({ recipes: RECIPES, options: newSongOptions, seed: seed || null }); }
  catch (e) { console.warn('[new song]', e); toast(t('nsFailed')); return false; }
  const tr = { ...g.song, id: 'u-' + Date.now() }, was = dirty;
  dirty = false;
  if (!loadTrack(tr)) { dirty = was; return false; }
  dirty = true; saveDraft(); renderArranger();
  if (mode !== 'track') backToTrack();
  showTab('componi');
  newSong.showSeed(g.seed);
  toast(g.artist ? t('nsDoneArtist', { name: g.artist.name }) : t('nsDone'));
  return true;
}
// Sorprendimi (D13): every value of the panel drawn from a new seed, then Genera with that seed
function surpriseNew() {
  if (dirty && !confirmTwice('new', t('loadConfirm'), surpriseNew)) return;
  const seed = freshSeed();
  newSongOptions.set(surpriseValues(seed, RECIPES, artistsTab ? artistsTab.usable() : []));
  generateNew(seed, true);
}
// a new song by an artist (#35), also from the artist's sheet in the Artists tab (#42): the panel opens with the artist
// picked and generates as before
function newSongFromArtist(a) {
  if (dirty && !confirmTwice('new', t('loadConfirm'), () => newSongFromArtist(a))) return;
  newSong.pickArtist(a.id);
  generateNew('', true);
}
// Compose leaves the song open: the original of a built-in song, else the first song
function leaveSong(src) {
  T = prepare(src || composedTracks()[0] || BUILTIN[0]);
  dirty = false; sel = 0; tk = 0; editPat = null;
  composeCompiled(); wakeGrowWait();
  saveDraft(); syncAll(); renderArranger(); renderTrackPanel(); renderSource();
  if (mode === 'track' && ed && !isPlaying()) ed.setCode(compiled.code);
}
// "Delete song" asks in a strip under the buttons (#68): a saved song of the user's goes to the trash, an unsaved
// one is discarded, a built-in song gets its original back
$('#tr-del').addEventListener('click', e => {
  if (e.currentTarget.getAttribute('aria-disabled') === 'true') return;
  const id = T.id, orig = builtinOf(id), stored = user.tracks.some(u => u.id === id);
  confirmInline({ anchor: e.currentTarget.closest('.actions'), trigger: e.currentTarget, key: 'tr-del', t, esc,
    msg: t(orig ? 'restoreAsk' : stored ? 'trashAsk' : 'discardAsk'), ok: t(orig ? 'songOrig' : 'songDelete'),
    onConfirm: () => {
      if (T.id !== id) return;
      if (!orig && stored) { trashUserSong(id); return; }
      user.tracks = user.tracks.filter(u => u.id !== id);
      if (trials[id]) { const { [id]: gone, ...rest } = trials; trials = rest; saveTrials(); }
      saveLibrary(); leaveSong(orig); renderSongs();
      toast(orig ? t('restored') : t('trackDeleted'));
    } });
});
$('#tr-revert').addEventListener('click', e => {
  if (e.currentTarget.getAttribute('aria-disabled') === 'true') return;
  askRevert(e.currentTarget, e.currentTarget.closest('.actions'));
});
$('#tr-revert-quick').addEventListener('click', e => askRevert(e.currentTarget, $('#cp-strip')));
// a song of the user's (composed, or a hand-coded version) to the trash: it leaves every playlist, Compose moves off it;
// a song playing keeps playing, the queue skips it
function trashUserSong(id) {
  const sg = [...user.tracks, ...user.codeSongs].find(x => x.id === id);
  if (!sg || isBuiltin(id)) return false;
  Object.assign(user, trashSong(user, id, new Date()));
  saveLibrary();
  playlists.removeSong(id);
  if (T.id === id) leaveSong();
  cards = []; renderSongs();
  toast(t('trashMoved', { title: sg.title }), { label: t('trashRestore'), run: () => restoreFromTrash(id) });
  return true;
}
// a built-in song is hidden in this browser (D3b): to the trash with no copy, out of every playlist and song menu
function hideBuiltinSong(id) {
  const c = libraryCards().find(x => x.tr.id === id);
  if (!c || !isBuiltin(id)) return false;
  Object.assign(user, hideSong(user, id, c.tr.title, new Date()));
  saveLibrary();
  playlists.removeSong(id);
  if (T.id === id) leaveSong();
  cards = []; renderSongs(); renderTrackPick();
  toast(t('trashMoved', { title: c.tr.title }), { label: t('trashRestore'), run: () => restoreFromTrash(id) });
  return true;
}
function restoreFromTrash(id) {
  const e = trashList(user).find(x => x.id === id); if (!e) return;
  Object.assign(user, restoreSong(user, id));
  saveLibrary(); cards = []; renderSongs(); renderTrackPick();
  toast(t('trashRestored', { title: entryTitle(e) }));
}
function forgetFromTrash(id) {
  const e = trashList(user).find(x => x.id === id); if (!e) return;
  Object.assign(user, deleteForGood(user, id));
  saveLibrary(); renderSongs();
  toast(t('trashGone', { title: entryTitle(e) }));
}
// Settings → Library: every hidden built-in song back in the list (their trash entries go too)
function showHiddenSongs() { const n = (user.hidden || []).length; Object.assign(user, showHidden(user)); saveLibrary(); cards = []; renderSongs(); renderTrackPick(); return n; }
function emptyTheTrash() { Object.assign(user, emptyTrash(user)); saveLibrary(); renderSongs(); toast(t('trashEmptied')); }

// ---------- controlli ----------
const opts = (box, list) => {
  const v = box.value;
  box.innerHTML = list.map(([val, l]) => `<option value="${esc(val)}">${esc(tx(l))}</option>`).join('');
  if (v) box.value = v;
};
const named = obj => Object.entries(obj).map(([k, v]) => [k, v[0]]);
const NUM4 = { max: 4, step: .1, fmt: 'num' };
// [tipo, chiave, etichetta, opzioni] delle impostazioni di ogni tipo di traccia; "ramp" = valore anche a fine sezione
const CONTROLS = {
  drums: [['select', 'kit', 'drumMachine', () => MACHINES.map(k => [k, machineLabel(k)])], ['range', 'gain', 'volume', { ramp: 1 }], ['cutoff', 'cutoff', 'filter', { ramp: 1 }], ['range', 'drive', 'drive', NUM4], ['range', 'grit', 'grit']],
  bass: [['select', 'wave', 'sound', allWaves], ['range', 'gain', 'volume', { ramp: 1 }],
    ['cutoff', 'cutoff', 'filter', { ramp: 1 }], ['select', 'move', 'filterMove', () => MOVES], ['range', 'reso', 'reso', { max: 30, step: 1, fmt: 'num' }], ['range', 'drive', 'drive', NUM4]],
  arp: [['select', 'wave', 'sound', allWaves], ['range', 'gain', 'volume', { ramp: 1 }],
    ['cutoff', 'cutoff', 'filter', { ramp: 1 }], ['select', 'move', 'filterMove', () => MOVES],
    ['range', 'reso', 'reso', { max: 30, step: 1, fmt: 'num' }], ['range', 'drive', 'drive', NUM4], ['range', 'delay', 'delay']],
  hook: [['select', 'mode', 'mode', () => MODES], ['select', 'wave', 'sound', allWaves], ['range', 'gain', 'volume', { ramp: 1 }],
    ['cutoff', 'cutoff', 'filter', { ramp: 1 }], ['select', 'move', 'filterMove', () => MOVES], ['range', 'fm', 'fm', { max: 8, step: .5, fmt: 'num' }],
    ['select', 'octave', 'octaveOpt', () => [['3', '3'], ['4', '4'], ['5', '5']]], ['select', 'harmony', 'harmony', () => HARMONIES], ['range', 'drive', 'drive', NUM4], ['select', 'vowel', 'vowel', () => VOWELS], ['range', 'grit', 'grit'], ['range', 'delay', 'delay']],
  guitar: [['select', 'type', 'type', () => named(GUITAR_TYPES)], ['range', 'gain', 'volume', { ramp: 1 }],
    ['cutoff', 'cutoff', 'filter', { ramp: 1 }], ['range', 'drive', 'drive', { max: 8, step: .1, fmt: 'num' }],
    ['select', 'octave', 'tuning', () => [['0', t('standard')], ['-2', t('dropTuning')], ['-12', t('lowOpt')]]], ['select', 'width', 'width', () => [['double', t('doubleOpt')], ['mono', t('mono')]]], ['range', 'room', 'reverb']],
  pad: [['select', 'wave', 'sound', allWaves], ['range', 'gain', 'volume', { ramp: 1 }],
    ['cutoff', 'cutoff', 'filter', { ramp: 1 }], ['select', 'move', 'filterMove', () => MOVES], ['range', 'drive', 'drive', NUM4], ['range', 'room', 'reverb']],
  texture: [['select', 'sample', 'sample', allSamples], ['range', 'gain', 'volume', { ramp: 1 }], ['range', 'grit', 'grit'], ['range', 'room', 'reverb']],
  riser: [['range', 'gain', 'volume'], ['select', 'bars', 'length', () => ['2', '4', '8', '16'].map(n => [n, t('nBars', { n })])],
    ['select', 'dir', 'direction', () => [['up', t('up')], ['down', t('down')]]]],
  code: [['select', 'visual', 'visualOpt', () => VISUALS.map(v => [v, v])]],
  voice: [['select', 'speaker', 'speaker', () => [['', t('speakerDefault')], ...SPEAKERS.map(k => [k, speakerLabel(k, getLang(), t)])]], ['range', 'gain', 'volume'], ['range', 'pitch', 'pitch', { min: .5, max: 2, step: .05, fmt: 'num' }], ['range', 'tempo', 'voiceTempo', { min: .25, max: 2, step: .05, fmt: 'num' }], ['cutoff', 'cutoff', 'filter'],
    ['range', 'hpf', 'lowCut', { max: 2000, step: 10, fmt: 'num' }], ['range', 'drive', 'drive', NUM4], ['range', 'room', 'reverb'], ['range', 'delay', 'delay']],
};
// the voice instrument (voice-instrument): the voice settings; no speaker named: one drawn, never the narrator's
CONTROLS.spoken = [['select', 'speaker', 'speaker', () => [['', t('speakerDrawn')], ...SPEAKERS.map(k => [k, speakerLabel(k, getLang(), t)])]], ...CONTROLS.voice.slice(1)];
// suoni per strumento: quelli scelti a mano, poi tutti gli strumenti General MIDI e i synth caricati
function allWaves() {
  const map = (globalThis.soundMap && globalThis.soundMap.get && globalThis.soundMap.get()) || {}, have = new Set(WAVES.map(([k]) => k.split(',')[0]));
  const more = Object.entries(map).filter(([k, v]) => v && v.data && (v.data.type === 'soundfont' || (v.data.type === 'synth' && !/^(user|one|white|pink|brown|crackle)$/.test(k))) && !have.has(k)).map(([k]) => [k, prettyName(k)]).sort((a, b) => a[1].localeCompare(b[1]));
  return [...WAVES, ...more];
}
function allSamples() {
  const map = (globalThis.soundMap && globalThis.soundMap.get && globalThis.soundMap.get()) || {}, have = new Set([...TEXTURES, ...custom]);
  const more = Object.entries(map).filter(([k, v]) => !k.startsWith('_') && v && v.data && v.data.type === 'sample' && !(v.data.baseUrl || '').includes('tidal-drum-machines') && !have.has(k)).map(([k]) => k).sort();
  return [...TEXTURES, ...custom, ...more].map(x => [x, x]);
}
// preset di ogni tipo (nel pattern)
const PRESET_LIST = { bass: () => named(BASS), guitar: () => named(GUITAR_PATTERNS), arp: () => named(ARPS), hook: () => named(HOOKS), pad: () => named(PADS) };
const NOTE_TYPES = ['bass', 'arp', 'hook'];
// filtro su scala logaritmica 100 Hz … 20 kHz (20 kHz = aperto)
const cutToRange = c => Math.round(Math.log(c / 100) / Math.log(200) * 100);
const rangeToCut = v => Math.round(100 * Math.pow(200, v / 100));

function settingHtml([type, key, label, o]) {
  const id = `set-${key}`;
  if (type === 'select') return `<div class="ctrl" data-ctl="${key}"><label class="lbl" for="${id}">${t(label)}</label><select id="${id}" data-set="${key}"></select></div>`;
  const opt = typeof o === 'object' ? o : {};
  const attrs = type === 'cutoff' ? 'data-cut="1" min="0" max="100" step="1"' : `min="${opt.min || 0}" max="${opt.max || 1}" step="${opt.step || .01}"${opt.fmt ? ` data-fmt="${opt.fmt}"` : ''}`;
  // hardware theme (hardware-compact D8): a knob in its cluster on desktop, a fader row on a phone
  const slider = (sid, k) => `<input type="range" id="${sid}" data-set="${k}" ${attrs} data-fader="phone">`;
  const pin = `<button type="button" class="pin" data-pin="${key}" hidden>📌</button>`;
  const ramp = opt.ramp ? `<button type="button" class="ramp" data-set-ramp="${key}" aria-label="${esc(t('rampToggle'))}" title="${esc(t('rampToggle'))}">${RAMP}</button>` : '';
  const end = opt.ramp ? `<div class="end" data-end-for="${key}" hidden><div class="row"><label class="lbl" for="${id}End">${esc(t('endOf', { name: t(label) }))}</label><output id="${id}End-o"></output></div>${slider(id + 'End', key + 'End')}</div>` : '';
  return `<div class="ctrl" data-ctl="${key}"><div class="row"><label class="lbl" for="${id}">${t(label)}</label>${pin}${ramp}<output id="${id}-o"></output></div>${slider(id, key)}${end}</div>`;
}
// the track panel's controls grouped by meaning (hardware-compact D8, R1): a menu stays next to the value it modifies.
// Outside the hardware theme a group is display: contents and --o keeps each control in its old place.
const CTRL_GROUP = { gain: 'sound', cutoff: 'filter', move: 'filter', reso: 'filter', hpf: 'filter', pitch: 'voice', tempo: 'voice',
  drive: 'colour', grit: 'colour', fm: 'colour', vowel: 'colour', room: 'space', delay: 'space', width: 'space' };
const GROUP_ORDER = ['sound', 'voice', 'filter', 'colour', 'space'];
function ctrlGroupsHtml(type) {
  const list = (type === 'voice' || type === 'spoken' ? [['vstyle']] : []).concat(CONTROLS[type] || []);
  const groups = {};
  list.forEach((c, n) => {
    const html = (c[0] === 'vstyle' ? vstyleHtml() : settingHtml(c)).replace('<div class="ctrl"', `<div class="ctrl" style="--o:${n}"`);
    // in a group the menus come first, then the values (the filter's movement right after the filter)
    const g = CTRL_GROUP[c[1]] || 'sound', menu = c[0] === 'select' || c[0] === 'vstyle';
    (groups[g] = groups[g] || []).push({ html, menu: menu && g === 'sound' });
  });
  // --g: the control's place in the grouped order (neon-compact N1); the group's name (shown as its label in neon and
  // light) and --n, its number of controls, which sizes the group's box on desktop (neon-compact N7)
  let k = 0;
  return GROUP_ORDER.filter(g => groups[g]).map(g => `<div class="cgrp" data-grp="${g}" role="group" aria-label="${esc(t('ctrlGrp:' + g))}" style="--n:${groups[g].length}">${[...groups[g].filter(x => x.menu), ...groups[g].filter(x => !x.menu)].map(x => x.html.replace(/style="--o:(\d+)"/, (m, o) => `style="--o:${o};--g:${k++}"`)).join('')}</div>`).join('');
}
// the voice style picker of a voice track's panel (voice-full-controls D3): the same list as the Voices group, the
// style the settings match, else Custom
// (a style not in the allowed set of the track's speaker carries a mark, voice-style-combos D6; syncPanel keeps it)
const vstyleHtml = () => `<div class="ctrl" data-ctl="vstyle"><label class="lbl">${esc(t('voiceStyleLbl'))}</label><select data-vstyle data-no-knob>${[...Object.keys(VOICE_STYLES), 'custom'].map(s => styleOptionHtml(s, { disabled: s === 'custom', t, esc })).join('')}</select></div>`;
// note per gradi: una griglia passi × gradi (basso e arpeggio: note dell'accordo 0-3, hook: gradi della scala 0-7)
const noteCols = (tr, pat) => { const n = meterSteps(secFull().meter); return tr.type === 'hook' || (tr.type === 'arp' && pat.speed === '8') ? n / 2 : n; };
const noteRows = tr => tr.type === 'hook' ? [7, 6, 5, 4, 3, 2, 1, 0] : [3, 2, 1, 0];
const simpleNotes = s => !s || /^[-\d~\s]+$/.test(s);
const noteTokens = (s, n) => { const tk = (s || '').trim().split(/\s+/).filter(Boolean); return Array.from({ length: n }, (_, i) => tk.length ? tk[i % tk.length] : '~'); };

// un modulo del rack: nome, acceso/spento, codice Strudel che aggiunge, valori, ordine
const devValue = (name, v) => name === 'time' ? `${+(v * 16).toFixed(2)}/16` : name === 'recover' ? `${v} s` : name === 'phase' ? `${Math.round(v * 100)}%` : String(v);
// drawn icons of a device row (rack-compact D1): up, down, details, remove
const DEV_ICO = {
  up: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 10l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  down: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  det: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 5h10M3 8h10M3 11h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  x: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};
// which devices of a track are open (rack-compact D4): one flag per rack index, per song and track, in the browser
const RACK_OPEN = 'coding-misk-rack-open';
const rackOpenKey = tr => `${T.id}:${tr.id}`;
const rackOpen = tr => { const a = (store.get(RACK_OPEN, {}) || {})[rackOpenKey(tr)]; return Array.isArray(a) ? a : []; };
function setRackOpen(tr, flags) {
  const all = store.get(RACK_OPEN, {}) || {}, v = Array.from({ length: (tr.rack || []).length }, (_, k) => !!flags[k]);
  if (v.some(Boolean)) all[rackOpenKey(tr)] = v; else delete all[rackOpenKey(tr)];
  store.set(RACK_OPEN, all);
}
// the rack's open and closed devices as remembered, without drawing the panel again
function showRackOpen(tr, rack) {
  if (!rack) return;
  const fl = rackOpen(tr);
  rack.querySelectorAll('[data-dev]').forEach(el => {
    const i = +el.dataset.dev, o = !!fl[i], body = el.querySelector('.dev-body'), btn = el.querySelector('[data-dev-open]');
    el.classList.toggle('open', o); if (body) body.hidden = !o; if (btn) btn.setAttribute('aria-expanded', String(o));
  });
  const all = rack.querySelector('[data-rack-all]');
  if (all) all.textContent = t((tr.rack || []).every((_, k) => fl[k]) ? 'rackCloseAll' : 'rackOpenAll');
}
// one value of a device as a control: a slider for a number, a menu for a choice; main: the row's control (no label
// shown, the name in aria-label; a movement device's knob keeps its drawn mark)
// (kc: the main control's knob colour in ALU and GRAFITE, theme-alu D11, from knobColours: 1-4, 0 neutral)
function devArgHtml(d, i, spec, a, x, main = false, kc = 0) {
  const [name, kind, , lo, hi, step] = x, id = `dev-${i}-${name}`, label = t(name === 'amount' && d.device === 'path' ? 'arg_pathAmount' : 'arg_' + name);
  const knob = spec.knob === name;
  const tip = knob ? ` title="${esc(t(hasLive(d) ? 'moveKnobLiveTip' : 'moveKnobTip'))}"` : name === 'phase' ? ` title="${esc(t(d.device === 'pump' ? 'phaseTipPump' : d.device === 'gate' ? 'phaseTipGate' : 'phaseTip'))}"` : '';
  const aria = main ? ` aria-label="${esc(t('devMain', { name: tx(spec.label), arg: label }))}"` : '';
  const input = kind === 'choice'
    ? `<select id="${id}" data-dev-arg="${i}:${name}"${aria}>${lo.map(v => `<option value="${v}"${v === a[name] ? ' selected' : ''}>${esc(x[4] ? choiceLabel(x, v, getLang()) : devValue(name, v))}</option>`).join('')}</select>`
    : `<input type="range" id="${id}" data-dev-arg="${i}:${name}" min="${lo}" max="${hi}" step="${step}" value="${a[name]}"${aria} data-fader="h"${main ? ' data-alu-knob' : ''}>`;
  const out = kind === 'choice' ? '' : `<output data-dev-out="${i}:${name}"></output>`;
  if (main) return `<div class="ctrl dev-main${knob ? ' dev-knob' : ''}${kind === 'choice' ? ' dev-main-choice' : ''}"${kind === 'choice' ? '' : ` data-kc="${kc}"`}${tip}>${knob ? `<span class="dev-mark">${KNOB_LIVE}</span>` : ''}${input}${out}</div>`;
  if (kind === 'choice') return `<div class="ctrl"${tip}><label class="lbl" for="${id}">${esc(label)}</label>${input}</div>`;
  return `<div class="ctrl"${tip}><div class="row"><label class="lbl" for="${id}">${esc(label)}</label>${out}</div>${input}</div>`;
}
// a device (rack-compact D1-D3): one row (switch, name, small graph, main control, tools) and its details under it
// (large graph, the other values, the code). The record dot of the live bus belongs first in .dev-tools.
function deviceHtml(d, i, tr, open = false) {
  const spec = DEVICES[d.device]; if (!spec) return '';
  const a = deviceArgs(d), n = (tr.rack || []).length, label = tx(spec.label), main = mainArg(d.device);
  // a Sweep's from and to take the range of its target
  const args = spec.args.map(x => { const r = spec.argRange && spec.argRange(x[0], a); return r ? [x[0], x[1], x[2], ...r] : x; });
  const mainX = args.find(x => x[0] === main), rest = args.filter(x => x !== mainX);
  // the device's graph (rack-graphs D3): small in the row, large in the details; drawn by syncRack
  const graph = `<div class="dgraph dgraph-card${d.device === 'gate' ? ' dgraph-gate' : ''}" data-dev-graph="${i}" data-dg-size="card"${d.device === 'gate' ? ` title="${esc(t('gateGraphTip'))}"` : ''}></div>`;
  const body = d.device === 'path' ? pathCardHtml(d, i, tr) : rest.length ? `<div class="dev-args">${rest.map(x => (x[1] === 'steps'
    // a Gate's pattern (sound-modulation D13): 16 toggles in the pattern editor's step row and a menu of presets
    ? `<div class="ctrl dev-steps"><div class="row"><label class="lbl" for="dev-${i}-${x[0]}">${esc(t('arg_' + x[0]))}</label><select id="dev-${i}-${x[0]}" data-dev-preset="${i}:${x[0]}"><option value="">${esc(t('gatePreset'))}</option>${Object.entries(x[3]).map(([v, l]) => `<option value="${v}"${v === a[x[0]] ? ' selected' : ''}>${esc(l[getLang()] || l.en)}</option>`).join('')}</select></div><div class="steps">${String(a[x[0]]).split('').map((c, j) => `<button class="step" data-g="${Math.floor(j / 4)}" data-dev-step="${i}:${x[0]}:${j}" aria-pressed="${c === 'x'}" aria-label="${esc(t('gateStep', { n: j + 1 }))}"></button>`).join('')}</div></div>`
    : devArgHtml(d, i, spec, a, x))).join('')}</div>` : '';
  return `<div class="device${d.on === false ? ' off' : ''}${open ? ' open' : ''}" data-dev="${i}">
    <div class="dev-row"><button class="led" data-dev-on="${i}" aria-pressed="${d.on !== false}" aria-label="${esc(t('onoff', { name: label }))}"></button>
      <b class="dev-name" title="${esc(label)}">${esc(label)}</b>
      <div class="dgraph dgraph-mini dev-mini" data-dev-mini="${i}" data-dg-size="mini" aria-hidden="true"></div>
      ${mainX ? devArgHtml(d, i, spec, a, mainX, true, knobColours(tr.rack)[i]) : `<span class="dev-none">${esc(t('devNoValues'))}</span>`}
      <span class="dev-tools">${gestTagHtml(d, i)}${recDotHtml(d, i, tr)}<button class="mini dev-ico dev-up" data-dev-move="${i}:-1" ${i === 0 ? 'disabled' : ''} aria-label="${esc(t('moveUp'))}" title="${esc(t('moveUp'))}">${DEV_ICO.up}</button><button class="mini dev-ico dev-down" data-dev-move="${i}:1" ${i === n - 1 ? 'disabled' : ''} aria-label="${esc(t('moveDown'))}" title="${esc(t('moveDown'))}">${DEV_ICO.down}</button><button class="mini dev-ico dev-det" data-dev-open="${i}" aria-expanded="${open}" aria-controls="devb-${i}" aria-label="${esc(t('devDetails', { name: label }))}" title="${esc(t('devDetailsTip'))}">${DEV_ICO.det}</button><button class="mini dev-ico dev-x" data-dev-del="${i}" aria-label="${esc(t('remove'))}" title="${esc(t('remove'))}">${DEV_ICO.x}</button></span></div>
    <div class="dev-body" id="devb-${i}"${open ? '' : ' hidden'}>
      ${graph}${knobRecHtml(d, i, tr)}${body}
      <div class="dev-order"><button class="btn small" data-dev-move="${i}:-1" ${i === 0 ? 'disabled' : ''}>${DEV_ICO.up}<span>${esc(t('moveUp'))}</span></button><button class="btn small" data-dev-move="${i}:1" ${i === n - 1 ? 'disabled' : ''}>${DEV_ICO.down}<span>${esc(t('moveDown'))}</span></button></div>
      <code class="dev-code" data-dev-code="${i}"></code>
    </div>
  </div>`;
}
// a Path's card (sound-modulation D14): read-only, its target, points, bars and a small drawn curve, and presets that
// replace it; editing the points by hand comes with the knobs
const trackSpan = tr => { const sp = (tr.clips || []).map(c => spanOf(tr, c)); return sp.length ? [Math.min(...sp.map(x => x.s)), Math.max(...sp.map(x => x.e))] : [0, songBars()]; };
function pathCardHtml(d, i, tr) {
  const spec = DEVICES.path, a = deviceArgs(d), pts = pathPoints(a);
  const tgt = choiceLabel(spec.args[0], a.target, getLang()), smooth = choiceLabel(spec.args[2], a.smooth, getLang());
  // (the curve is the device's graph since rack-graphs: as written dashed, as the Strength knob makes it solid)
  // (the Strength knob, live knobs D16, is the main control of the row: rack-compact D2)
  return `<div class="dev-args dev-path">
    <div class="ctrl"><label class="lbl" for="dev-${i}-ppreset">${esc(t('pathPresetLbl'))}</label><select id="dev-${i}-ppreset" data-dev-ppreset="${i}"><option value="">${esc(t('gatePreset'))}</option>${Object.entries(PATH_PRESETS).map(([k, l]) => `<option value="${k}">${esc(tx(l))}</option>`).join('')}</select></div>
    <p class="dev-path-sum" title="${esc(t('pathReadOnly'))}">${esc(t('pathSummary', { target: tgt, n: pts.length, from: pts.length ? Math.floor(pts[0][0]) + 1 : 1, to: pts.length ? Math.ceil(pts[pts.length - 1][0]) : 1, smooth }))}</p>
  </div>`;
}
// what a device's graph needs from the song (rack-graphs D2): the track type, the song's bars and tempo, where the
// track's clips start (a Sweep starts with each clip)
const graphCtx = tr => ({ type: tr.type, bars: Math.max(1, songBars()), bpm: (T.sections[0] && T.sections[0].bpm) || 120, starts: [...new Set((tr.clips || []).map(c => (spanOf(tr, c) || { s: 0 }).s))] });
function syncRack(tr, host = document) {
  (tr.rack || []).forEach((d, i) => {
    const spec = DEVICES[d.device]; if (!spec) return;
    const a = deviceArgs(d), code = host.querySelector(`[data-dev-code="${i}"]`);
    if (code) code.textContent = spec.code(a, tr.type);
    for (const [name] of spec.args) { const o = host.querySelector(`[data-dev-out="${i}:${name}"]`); if (o) o.textContent = d.device === 'path' && name === 'amount' ? `×${a[name]}` : devValue(name, a[name]); }
    renderDeviceGraph(host.querySelector(`[data-dev-graph="${i}"]`), d, graphCtx(tr));
    renderDeviceGraph(host.querySelector(`[data-dev-mini="${i}"]`), d, graphCtx(tr));
    if (d.path && d.device !== 'path') renderDeviceGraph(host.querySelector(`[data-dev-gesture="${i}"]`), gestureGraph(d), graphCtx(tr));
  });
  knobMarksChanged();
}
// selezionando una traccia, il suo blocco nel codice viene evidenziato e portato in vista
function highlightTrack() {
  const tr = curTrack(), view = ed && ed.editor;
  if (!tr || !view || mode !== 'track') return;
  try {
    const doc = view.state.doc.toString(), head = `// ========== ${[...new Set([tr.name || tr.id, tr.type])].join(' · ')} ==========`;
    const from = doc.indexOf(head); if (from < 0) return;
    const next = doc.indexOf('\n// ========== ', from + head.length), to = next < 0 ? doc.length : next;
    view.dispatch({ selection: { anchor: from, head: to } });
    // il riquadro che scorre è #edhost, non lo scroller di CodeMirror
    const host = $('#edhost'), at = view.coordsAtPos(from);
    if (at) host.scrollTop += at.top - host.getBoundingClientRect().top - 8;
  } catch (e) {}
}

// pannello traccia nella timeline: il clip scelto (battute, pattern, elimina) o come aggiungerne uno
function clipBlock(tr) {
  const c = selClip !== null && tr.clips[selClip];
  if (!c) return '';
  const sp = spans(tr).find(x => x.c === c);
  return `<div class="tp-plays"><span class="lbl">${esc(t('clipInfo', { from: sp.s + 1, to: sp.e }))}</span>
    <div class="clip-ctl"><div class="ctrl"><label class="lbl" for="clip-start">${t('clipStart')}</label><input id="clip-start" type="number" min="1" step="1" value="${sp.s + 1}"></div>
      <div class="ctrl"><label class="lbl" for="clip-bars">${t('clipBars')}</label><input id="clip-bars" type="number" min="1" step="1" value="${sp.e - sp.s}"></div>
      <button class="btn danger" id="clip-del">${t('clipDelete')}</button></div></div>`;
}
const viewSwitch = () => `<div class="tp-view chips" role="group" aria-label="${esc(t('panelView'))}"><button class="chip" data-view="full" aria-pressed="${panelView === 'full'}">${esc(t('viewFull', { name: SEC().name }))}</button><button class="chip" data-view="one" aria-pressed="${panelView === 'one'}">${t('viewOne')}</button><button class="chip" data-view="all" aria-pressed="${panelView === 'all'}">${t('viewAll')}</button></div>`;
// ogni pannello traccia ha identificativi propri (p<indice>_nome): nella vista estesa ce ne sono molti insieme
const pfx = (ti, html) => html.replace(/\b(id|for|aria-controls)="([^"]+)"/g, (m, a, v) => `${a}="p${ti}_${v}"`);
const role = el => ((el && el.id) || '').replace(/^p\d+_/, '');
// controlli principali di una scheda compatta (i primi disponibili per il tipo)
const QUICK = ['gain', 'cutoff', 'drive', 'room', 'delay'];
// passi che suonano in una sezione (solo lettura), per vedere chi suona su quali colpi
function hitsOf(tr, clip) {
  const n = meterSteps(secFull().meter), pat = tr.patterns[clip.pattern] || {};
  if (tr.type === 'drums') { const rows = Object.values(pat.rows || {}).map(r => fitSteps(r, n)); return Array.from({ length: n }, (_, i) => rows.some(r => r[i] === 'x') ? 'x' : '.').join(''); }
  if (['bass', 'guitar', 'arp', 'hook', 'pad'].includes(tr.type)) return channelSteps(clipState(secFull(), tr, clip), tr.type);
  return '';
}
function renderSectionRack() {
  const box = $('#track-panel'), active = T.tracks.map((tr, i) => ({ tr, i, c: cellOf(tr, sel) })).filter(x => x.c);
  box.innerHTML = `<div class="tp-top">${viewSwitch()}</div>
    <div class="tp-scope"><span class="lbl">${t('settingsScope')}</span>
      <div class="chips"><button class="chip" data-scope="track" aria-pressed="${scope === 'track'}">${t('scopeTrack')}</button><button class="chip" data-scope="section" aria-pressed="${scope === 'section'}">${esc(t('scopeSection', { name: SEC().name }))}</button></div></div>
    <div class="srack">${active.map(({ tr, i, c }) => {
      const ctls = (CONTROLS[tr.type] || []).filter(x => QUICK.includes(x[1])).slice(0, 3);
      const hits = c.clip ? hitsOf(tr, c.clip) : '';
      return `<div class="scard${tr.mute ? ' silent' : ''}" data-scard="${i}">
        <div class="sc-head" data-act-ids="${ACT_IDS[tr.type] || esc((tr.settings && tr.settings.visual) || 'fx')}">
          <span class="trk-type">${esc(TYPE_ICON[tr.type] || '·')}</span><b>${esc(trackLabel(tr))}</b>
          <button class="mini" data-cmute="${i}" aria-pressed="${!!tr.mute}" title="${esc(t('mute'))}">M</button><button class="mini" data-csolo="${i}" aria-pressed="${!!tr.solo}" title="${esc(t('solo'))}">S</button>
          <button class="btn small" data-edit-trk="${i}">${t('editTrack')}</button></div>
        <div class="chips">${c.parts ? `<span class="note">${t('customCell')}</span>` : Object.keys(tr.patterns).map(k => `<button class="chip small" data-cpat="${i}:${esc(k)}" aria-pressed="${c.clip.pattern === k}">${esc(k)}</button>`).join('') + `<button class="chip small" data-cpat="${i}:" aria-pressed="false">${t('silent')}</button>`}</div>
        ${hits ? `<div class="hits" style="grid-template-columns:repeat(${hits.length}, minmax(0, 1fr))">${[...hits].map((h, k) => `<i class="${h === 'x' ? 'on' : ''}" data-g="${Math.floor(k / 4) % 4}"></i>`).join('')}</div>` : ''}
        <div class="ctrls">${ctls.map(([type, key, label]) => {
          const attrs = type === 'cutoff' ? 'data-cut="1" min="0" max="100" step="1"' : 'min="0" max="1" step="0.01"';
          return `<div class="ctrl"><div class="row"><label class="lbl" for="cs-${i}-${key}">${t(label)}</label><output data-cs-out="${i}:${key}"></output></div><input type="range" id="cs-${i}-${key}" data-cset="${i}:${key}" data-fader="h" ${attrs}${type !== 'cutoff' && key === 'drive' ? ' max="4" step="0.1"' : ''}></div>`;
        }).join('')}</div>
        ${(tr.rack || []).length ? `<p class="rack-sum">Rack: ${tr.rack.map(d => esc(tx((DEVICES[d.device] || { label: d.device }).label)) + (d.on === false ? ' (off)' : '')).join(' → ')}</p>` : ''}
      </div>`;
    }).join('') || `<p class="note">${t('nothingPlays')}</p>`}</div>`;
  syncSectionRack();
}
function syncSectionRack() {
  $$('#track-panel [data-cset]').forEach(inp => {
    const [i, key] = inp.dataset.cset.split(':'), tr = T.tracks[+i]; if (!tr) return;
    const v = eff(tr)[key]; if (v === null || v === undefined) return;
    if (document.activeElement !== inp) inp.value = inp.dataset.cut ? cutToRange(v) : v;
    const o = $(`[data-cs-out="${i}:${key}"]`);
    if (o) o.textContent = inp.dataset.cut ? (v >= 18000 ? '∞' : `${v} Hz`) : key === 'drive' ? String(v) : `${Math.round(v * 100)}%`;
  });
}

function renderTrackPanel() {
  if (panelView === 'all') return renderSectionRack();
  const box = $('#track-panel');
  if (!T.tracks.length) { box.innerHTML = `<div class="tp-top">${viewSwitch()}</div><p class="note">${t('noTracks')}</p>`; return; }
  // vista estesa: un pannello completo per ogni traccia che suona nella sezione selezionata
  // voice tracks have no clips: they show with the tracks of every section
  const list = panelView === 'full' ? T.tracks.map((_, i) => i).filter(i => cellOf(T.tracks[i], sel) || T.tracks[i].type === 'voice') : [tk];
  box.innerHTML = `<div class="tp-top">${viewSwitch()}</div>` + (list.length
    ? list.map(i => `<div class="tp-host${panelView === 'full' ? ' tp-full' : ''}" data-ptrk="${i}" aria-current="${i === tk}">${panelHtml(i)}</div>`).join('')
    : `<p class="note">${t('nothingPlays')}</p>`);
  $$('#track-panel [data-ptrk]').forEach(fillPanel);
  knobMarksChanged();
}
// ---------- code numbers in the knobs' colours (theme-alu D13) ----------
// In the open track's block of the code (its "// ===== name · type =====" header to the next one), each coloured knob's
// device code as the rack writes it, and in it the knob's number: ranges with the knob's colour for the code panel's
// marks (src/code-themes/install.js; drawn only in ALU and GRAFITE on the Alu code theme). A block written another way
// (functions, the hidden mixer) finds nothing. The same ranges can come later from the Live coder's slider(...).
function knobMarks(doc) {
  const tr = mode === 'track' ? curTrack() : null;
  if (!tr || !(tr.rack || []).length) return [];
  const cols = knobColours(tr.rack);
  if (!cols.some(Boolean)) return [];
  const head = `// ========== ${[...new Set([tr.name || tr.id, tr.type])].join(' · ')} ==========`, from = doc.indexOf(head);
  if (from < 0) return [];
  const next = doc.indexOf('\n// ========== ', from + head.length), block = doc.slice(from, next < 0 ? doc.length : next), out = [];
  tr.rack.forEach((d, i) => {
    const m = cols[i] && d.on !== false ? knobNumber(d, tr.type) : null;
    if (!m) return;
    for (let at = block.indexOf(m.code); at >= 0; at = block.indexOf(m.code, at + m.code.length)) out.push({ from: from + at + m.at, to: from + at + m.at + m.len, c: cols[i] });
  });
  return out.sort((x, y) => x.from - y.from);
}
// the open track or its rack changed: the marks and the editor's .knob(n) sliders take the new colours
function knobMarksChanged() {
  try { codeThemes.marksChanged(); } catch (e) {}
  for (const el of (globalThis.miskKnobSliders || new Map()).values()) { const c = knobSliderColour(+el.dataset.n); if ((el.dataset.kc || '') !== (c ? String(c) : '')) el.dataset.kc = c ? String(c) : ''; }
}
// the colour of knob n's slider in the editor: its device's knob colour when the device is on the open track
function knobSliderColour(n) {
  const e = mode === 'track' ? liveKnobs(T.tracks).find(x => x.n === n) : null;
  return e && e.track === tk ? knobColours(T.tracks[tk].rack)[e.device] || 0 : 0;
}
// Compose a part (material-generator, D11): a new pattern from the song's key, chords, meter and style; the seed is
// <song id>:<track id>:<number>, so the same number gives the same part. With a preset: keep its rhythm or its notes.
const composeNums = {};
let composeEnergy = 0.5;
// a guitar track composes a riff or power chords (pattern-followups D3), remembered while the page is open
let composeGuitar = 'riff';
const composeNumOf = tr => composeNums[`${T.id}:${tr.id}`] || 1;
function composeRow(tr, pat) {
  if (!KIND_OF_TYPE[tr.type]) return '';
  const varies = pat.preset && presetOf(tr.type, pat.preset);
  return `<div class="tp-compose">
      <button class="btn small" id="pt-compose" title="${esc(t('composeTip'))}">${COMPOSE}<span>${esc(t('composePart'))}</span></button>
      <label class="tp-cnum" for="pt-cnum"><span class="lbl">#</span><input type="number" id="pt-cnum" min="1" max="9999" step="1" value="${composeNumOf(tr)}" aria-label="${esc(t('composeNum'))}" title="${esc(t('composeTip'))}"></label>
      ${tr.type === 'guitar' ? `<label class="tp-cguitar" for="pt-cguitar" title="${esc(t('composeGuitarTip'))}"><span class="lbl">${esc(t('composeGuitar'))}</span><select id="pt-cguitar">${['riff', 'chords'].map(k => `<option value="${k}"${composeGuitar === k ? ' selected' : ''}>${esc(t(`composeGuitar_${k}`))}</option>`).join('')}</select></label>` : ''}
      <div class="ctrl tp-cen" title="${esc(t('composeEnergyTip'))}"><div class="row"><label class="lbl" for="pt-cenergy">${esc(t('composeEnergy'))}</label><output id="pt-cenergy-o">${Math.round(composeEnergy * 100)}%</output></div><input type="range" id="pt-cenergy" data-fader="h" min="0" max="1" step="0.05" value="${composeEnergy}"></div>
      ${varies ? `<button class="btn small" id="pt-keep-rhythm" title="${esc(t('keepRhythmTip'))}">${RHYTHM}<span>${esc(t('keepRhythm'))}</span></button><button class="btn small" id="pt-keep-notes" title="${esc(t('keepNotesTip'))}">${NOTES}<span>${esc(t('keepNotes'))}</span></button>` : ''}
    </div>`;
}
// The sound dice (random-sound-params D5, app/sound-dice): a new sound for this track within its style, from the seed
// "<song id>:<track id>:sound:<n>"; lock chips keep groups of settings across rolls. The locks and the FM device the
// dice added are remembered per song and track in the browser (not in the song file). The sounds rolled are kept on the
// track (track.soundRolls, D10): one chip each, the lit one is the sound the track has; «New sound» takes the highest
// number plus one; the number field applies a number by itself (a chip restores, a new number rolls)
const DICE_KEY = 'coding-misk-sound-dice';
const diceKey = tr => `${T.id}:${tr.id}`;
const diceMem = tr => { const all = store.get(DICE_KEY, {}) || {}, m = all[diceKey(tr)]; return m && typeof m === 'object' ? { locks: Array.isArray(m.locks) ? m.locks : [], fm: m.fm || null } : { locks: [], fm: null }; };
const setDiceMem = (tr, patch) => { const all = store.get(DICE_KEY, {}) || {}; all[diceKey(tr)] = { ...diceMem(tr), ...patch }; store.set(DICE_KEY, all); };
let diceNumTimer = null;
function diceRow(tr) {
  const groups = DICE_GROUPS[tr.type];
  if (!groups) return '';
  const R = composeStyle(), locks = new Set(diceMem(tr).locks), H = tr.soundRolls, cur = H && H.cur, nums = rollNumbers(H);
  const off = R ? '' : ` disabled title="${esc(t('diceNoStyle'))}"`;
  const hist = nums.length ? `<div class="tp-dhist" role="group" aria-label="${esc(t('diceHistory'))}"><span class="lbl" title="${esc(t('diceHistoryTip'))}">${esc(t('diceHistory'))}</span>
      <div class="chips">${nums.map(n => `<button class="chip pat-chip" data-droll="${n}" aria-pressed="${n === cur}" title="${esc(t('diceChipTip', { n }))}"><span class="pat-k">#${n}</span></button>`).join('')}</div></div>` : '';
  return `${hist}<div class="tp-dice" role="group" aria-label="${esc(t('diceGroup'))}">
      <button class="btn small" id="pt-dice"${off || ` title="${esc(t('diceTip'))}"`}>${DICE}<span>${esc(t('diceRoll'))}</span></button>
      <label class="tp-cnum" for="pt-dnum"><span class="lbl">#</span><input type="number" id="pt-dnum" min="1" max="9999" step="1" value="${cur || ''}" placeholder="${nextRollNumber(H)}" aria-label="${esc(t('diceNum'))}" title="${esc(t('diceNumTip'))}"${R ? '' : ' disabled'}></label>
      <span class="lbl tp-dlocks-lbl" title="${esc(t('diceLockTip'))}">${LOCK}<span>${esc(t('diceKeep'))}</span></span>
      <div class="chips tp-dlocks">${groups.map(g => `<button class="chip" data-dlock="${g}" aria-pressed="${locks.has(g)}" title="${esc(t('diceLockTip'))}">${esc(t(`diceLock:${g}`))}</button>`).join('')}</div>
    </div>`;
}
// what an Undo gives back: the track's settings, rack, the dice's FM device and the history as they were
const diceBefore = tr => ({ settings: clone(tr.settings), rack: tr.rack ? clone(tr.rack) : undefined, fm: diceMem(tr).fm, rolls: tr.soundRolls ? clone(tr.soundRolls) : undefined });
const diceUndo = (who, before) => ({ label: t('patUndo'), run: () => {
  who.settings = before.settings;
  if (before.rack) who.rack = before.rack; else delete who.rack;
  if (before.rolls) who.soundRolls = before.rolls; else delete who.soundRolls;
  setDiceMem(who, { fm: before.fm });
  changed(); renderTrackPanel();
} });
// roll number n (a new number: «New sound», or a number typed without a chip); the sound left is kept in its entry
function rollTrackSound(tr, n = nextRollNumber(tr.soundRolls)) {
  const R = composeStyle();
  if (!R || !DICE_GROUPS[tr.type]) { toast(t('diceNoStyle')); return; }
  const mem = diceMem(tr), full = { ...baseSettings(tr.type), ...tr.settings };
  const out = rollSound({ track: { ...tr, settings: full }, recipe: R, seedBase: `${T.id}:${tr.id}:sound`, n, locks: mem.locks, energy: composeEnergy, owned: mem.fm });
  if (!out) return;
  const before = diceBefore(tr), kept = keepCurrent(tr.soundRolls, tr, mem.fm);
  for (const k of DICE_KEYS) {
    if (k in out.settings) { if (JSON.stringify(out.settings[k]) !== JSON.stringify(full[k])) tr.settings[k] = out.settings[k]; }
    else if (k in tr.settings) delete tr.settings[k];
  }
  if (out.rack.length || tr.rack) tr.rack = out.rack;
  setDiceMem(tr, { fm: out.owned });
  tr.soundRolls = addRoll(kept, n, soundSnapshot(tr, out.owned));
  changed(); renderTrackPanel();
  toast(t('diceRolled', { n }), diceUndo(tr, before));
}
// back to sound n of the history: exactly its entry (the sound left is kept in its own entry first)
function restoreTrackSound(tr, n) {
  const H = tr.soundRolls, e = rollEntry(H, n);
  if (!e || H.cur === n) return;
  const mem = diceMem(tr), before = diceBefore(tr), kept = keepCurrent(H, tr, mem.fm);
  applySnapshot(tr, e);
  setDiceMem(tr, { fm: e.fm || null });
  tr.soundRolls = { cur: n, rolls: kept.rolls };
  changed(); renderTrackPanel();
  toast(t('diceBack', { n }), diceUndo(tr, before));
}
// the number field applies by itself: a chip's number restores it, a new number rolls it, the lit number does nothing
function applyDiceNum(tr, input) {
  clearTimeout(diceNumTimer); diceNumTimer = null;
  const n = Math.round(+input.value), H = tr.soundRolls;
  if (!(n >= 1 && n <= 9999) || (H && H.cur === n)) return;
  const refocus = document.activeElement === input, id = input.id;
  if (rollEntry(H, n)) restoreTrackSound(tr, n); else rollTrackSound(tr, n);
  if (refocus) { const el = document.getElementById(id); if (el) el.focus(); }
}
// the style of the song for the generator: its first style tag, else the style closest to its tempo and meter
function composeStyle() {
  const tag = ((T.tags || {}).styles || []).map(styleId).find(id => RECIPES.some(r => r.id === id));
  const id = tag || (RECIPES.length ? stylesNear(T, RECIPES)[0] : null);
  return RECIPES.find(r => r.id === id) || null;
}
// a new pattern on the next letter, selected; keep: null (compose), 'rhythm' or 'notes' (vary the preset)
const composedShapes = {};
const melodyShapeOf = (why = []) => why.some(w => /^polymeter/.test(w)) ? 'polymeter' : why.includes("tail A A A A'") ? 'tail' : why.includes('call and response') ? 'call-response' : null;
function composePattern(tr, keep = null) {
  const sec = secFull(), cur = tr.patterns[patOf(tr)] || {}, n = composeNumOf(tr), kind = KIND_OF_TYPE[tr.type];
  const R = composeStyle(), part = R && R[tr.type] ? R[tr.type] : {};
  const ch = eff(tr), harmony = { key: sec.key, mode: (tr.type === 'hook' && ch.mode) || 'minor', chords: sec.chords, shared: T.shared || {} };
  const riff = tr.type === 'guitar' && !keep ? { riff: composeGuitar === 'riff' } : {};
  const out = compose(kind, { seed: `${T.id}:${tr.id}:${n}`, style: part.material || {}, harmony, meter: sec.meter, energy: composeEnergy, type: tr.type, ...riff, ...(keep ? { from: cur.preset, keep } : {}) });
  if (!out || !out.idea) { toast(t('composeNone')); return; }
  let idea = out.idea;
  // a drum track with only the kick (or without it) keeps its rows: the kick and the beat are often two tracks
  if (tr.type === 'drums') {
    const rows = cur.rows ? Object.keys(cur.rows) : cur.idea && cur.idea.beat ? Object.keys(cur.idea.beat).filter(k => k !== 'grid') : [];
    const { grid, bd, ...rest } = idea.beat;
    if (rows.length && rows.every(r => r === 'bd')) idea = { beat: { grid, bd } };
    else if (rows.length && !rows.includes('bd')) idea = { beat: { grid, ...rest } };
  }
  const k = nextKey(tr);
  tr.patterns[k] = { ...(tr.type === 'arp' && cur.speed ? { speed: cur.speed } : {}), idea };
  composeNums[`${T.id}:${tr.id}`] = n + 1;
  // the shape of a composed melody (changed tail, call and response, polymeter), shown in the toast and on the
  // pattern's chip until the page reloads (#76: kept out of the song format)
  const shape = melodyShapeOf(out.why);
  if (shape) composedShapes[`${T.id}:${tr.id}:${k}`] = shape;
  editPat = k; changed(); renderTrackPanel();
  toast(t('composedPart', { p: k, n }) + (shape ? ` · ${t(`melodyShape:${shape}`)}` : ''));
}
// Patterns (pattern-library, D5 and D7): the listen button next to a track's preset menu opens its pattern in the
// Patterns tab with the track's sound, the section's key and progression and the song's tempo (the song stops); Save as
// pattern keeps the selected pattern among the user's own, with the context of the section it first plays in
// the "over" settings of a track's pattern: the track's sound and settings, the selected section's key, progression,
// meter and tempo (shared by the listen button and the pattern preview, pattern-preview D2)
function patternOver(tr) {
  const sec = secFull(), e = eff(tr);
  return { sound: e[soundKey(tr.type)], key: sec.key, chords: sec.chords, meter: sec.meter, bpm: sec.bpm, ...(tr.type === 'hook' ? { mode: e.mode } : {}), settings: { ...e } };
}
function listenPattern(tr) {
  const key = patOf(tr), pat = tr.patterns[key] || {}, over = patternOver(tr);
  stop();
  const plain = pat.preset && !pat.idea && !pat.steps && !pat.notes;
  let ok = false;
  if (plain) ok = patternsTab.open({ kind: kindOfPreset(tr.type, pat.preset), id: pat.preset, over });
  if (!ok) {
    const draft = savedFromTrack(T, tr, key, { name: `${trackLabel(tr)} · ${T.title}`, fallback: songStyleFallback() });
    ok = patternsTab.open({ item: { kind: draft.kind, type: tr.type, name: draft.name, pattern: draft.pattern, sound: draft.sound, settings: draft.settings, context: draft.context, defaults: { ...KIND_DEFAULTS[draft.kind] }, styles: draft.styles, draft }, over });
  }
  showTab('pattern');
}
// ---------- the pattern preview (pattern-preview) ----------
// a small second player for the selected pattern of a track: its 4-bar loop (loopSong, without the beat, with the
// track's rack), with the track's sound and level and the selected section's harmony and tempo. It rides the song's
// scheduler while the song plays and plays alone while it is stopped (src/player/preview.js); it never changes the
// player bar. Tracks with a preset or groove menu only (code and texture tracks come later, owner decision 5).
const PREVIEW_TYPES = tr => tr && (tr.type === 'drums' || !!PRESET_LIST[tr.type]);
function previewSource(id, key) {
  const tr = T.tracks.find(x => x.id === id);
  if (!PREVIEW_TYPES(tr)) return null;
  // (the pattern it played was deleted: it stops)
  if (key && !tr.patterns[key]) return null;
  // the selected pattern while its track is the one being edited, else the one it was playing
  const k = tr === curTrack() ? patOf(tr) : key && tr.patterns[key] ? key : null;
  if (!k || !tr.patterns[k]) return null;
  const over = patternOver(tr);
  const loop = loopSong({ kind: Object.keys(KIND_TYPE).find(k => KIND_TYPE[k] === tr.type), type: tr.type, pattern: tr.patterns[k], name: trackLabel(tr) }, { ...over, beat: false, rack: tr.rack });
  // riding, the loop starts with the selected section: the compiler starts a section's progression on its first bar
  const shift = sceneStart(sel);
  const orbit = previewOrbit(T.tracks);
  return { song: T.id, key: k, loop, bpm: over.bpm, shift, orbit, sig: JSON.stringify([loop, shift, orbit]) };
}
preview = createPreview({
  sched, busy: () => !!(rec || capture || fastJob),
  source: previewSource, compile: loop => compileSong(loop),
  onChange: () => syncPreviewButtons(),
});
function syncPreviewButtons() {
  if (!preview) return;
  const st = preview.state, busy = !!(rec || capture || fastJob);
  $$('#track-panel .pt-preview').forEach(b => {
    const host = b.closest('[data-ptrk]'), tr = host ? T.tracks[+host.dataset.ptrk] : null, on = !!(st && tr && st.id === tr.id);
    if (b.getAttribute('aria-pressed') !== String(on)) {
      b.setAttribute('aria-pressed', on); b.innerHTML = on ? STOP : LISTEN;
      const tip = t(on ? 'ptPreviewStop' : 'ptPreview'); b.title = tip; b.setAttribute('aria-label', tip);
    }
    if (b.disabled !== busy) b.disabled = busy;
  });
  // the headphones on the pattern in preview (after-tests-oct28 D9)
  $$('#track-panel [data-ptrk]').forEach(host => {
    const tr = T.tracks[+host.dataset.ptrk];
    host.querySelectorAll('.pat-chip').forEach(ch => {
      const on = !!(st && tr && st.id === tr.id && st.key === ch.dataset.editPat), icon = ch.querySelector('.pat-pv');
      ch.classList.toggle('pv', on);
      if (on && !icon) ch.insertAdjacentHTML('afterbegin', `<span class="pat-pv">${LISTEN}</span>`);
      else if (!on && icon) icon.remove();
    });
  });
}
function previewBtn(tr) { const on = !!(preview && preview.state && preview.state.id === tr.id), tip = esc(t(on ? 'ptPreviewStop' : 'ptPreview')); return `<button type="button" class="btn small icon pt-preview" id="pt-preview" aria-pressed="${on}" title="${tip}" aria-label="${tip}"${rec || capture || fastJob ? ' disabled' : ''}>${on ? STOP : LISTEN}</button>`; };
// for the browser checks (tools/check-preview.cjs)
globalThis.codingMiskPreview = preview;
// (and what the bar counter counts: the song in Compose, written or grown, and the song playing)
// the code Copy gives now (tools/check-decode.cjs: the decoded code keeps its top line group with its helpers)
globalThis.codingMiskCopy = () => currentCode();
globalThis.codingMiskBars = () => ({ compose: { bars: compiled.meta.bars, pending: !!compiled.pending, growth: growBars(), cue: cueBar(), map: (({ pre, G, W, end, bars, ending, steps }) => ({ pre, G, W, end, bars, ending, steps, view: growView, sel, tk }))(playMap()), follow: { on: follow, held: followHeld(), scrolls: knobFollow.scrolls }, narrator: (g => ({ ghost: !!g, off: g ? g.off : null, pending: g ? g.pending : null, marks: nMarks().map(({ at, text, track }) => ({ at, text, track })) }))(ghostInfo()) }, song: song && song.meta ? { id: song.id, bars: song.meta.bars, loop: !!song.loop } : null });
// the styles a pattern saved from a song with no style tags links (pattern-followups D1): its artist's, or the styles
// its style line names
const songStyleFallback = () => fallbackStyles(T, { recipes: RECIPES, artists: [...BUILTIN_ARTISTS, ...(store.get('coding-misk-artists', []) || [])] });
function savePattern(tr) {
  const saved = patternsStore.add(savedFromTrack(T, tr, patOf(tr), { name: `${trackLabel(tr)} · ${T.title}`, fallback: songStyleFallback() }));
  toast(t('ptSavedPattern', { name: saved.name }), { label: t('ptOpenTab'), run: () => { showTab('pattern'); patternsTab.open({ saved: saved.id }); } });
}

// ---------- one pattern row (after-tests-oct28 D9, pp1 #84) ----------
// The patterns of the track in one row: Niente, the patterns with marks (in the chosen section or clip, used elsewhere,
// in preview, being edited), + New and Delete; a status line says what is edited and what the song plays there, with
// Use in section, Try on a copy, Replace and Restore. Editing stays live: a change is heard wherever the pattern is used.
// per pattern, while the song stays open: the pattern when editing it started (Restore) and the pattern it copies
const patSnaps = new Map(), patCopies = new Map();
const patKey = (tr, k) => `${T.id}:${tr.id}:${k}`;
// where the panel's choices land: the chosen section (its whole clip, or partial clips), or the chosen clip in Free
// timeline; null in Free timeline with no clip chosen
function patTarget(tr) {
  if (arrMode === 'timeline') {
    const c = tr === curTrack() && selClip !== null && tr.clips[selClip];
    if (!c) return null;
    const sp = spans(tr).find(x => x.c === c);
    return { clip: c, name: t('patClipName', { from: sp ? sp.s + 1 : 1, to: sp ? sp.e : 1 }) };
  }
  const cell = cellOf(tr, sel);
  return { clip: (cell && cell.clip) || null, custom: !!(cell && cell.parts), name: SEC().name };
}
// the places a pattern plays, by section name (Free timeline: the clip's bars)
function patPlaces(tr, k, skip = null) {
  const st = starts(), out = [];
  for (const sp of spans(tr)) {
    if (sp.c.pattern !== k || sp.c === skip) continue;
    const names = T.sections.filter((sec, j) => st[j] < sp.e && sp.s < st[j] + sec.bars).map(sec => sec.name);
    out.push(arrMode === 'timeline' || !names.length ? t('patClipName', { from: sp.s + 1, to: sp.e }) : names.join(', '));
  }
  return [...new Set(out)];
}
function snapOf(tr, k) {
  const id = patKey(tr, k);
  if (!patSnaps.has(id) && tr.patterns[k]) patSnaps.set(id, clone(tr.patterns[k]));
  return patSnaps.get(id);
}
function patternRow(tr, key) {
  const tg = patTarget(tr), here = tg && tg.clip ? tg.clip.pattern : null, pv = preview && preview.state && preview.state.id === tr.id ? preview.state.key : null;
  const used = k => tr.clips.some(c => c.pattern === k), elsewhere = k => tr.clips.some(c => c.pattern === k && c !== (tg && tg.clip));
  const chip = k => {
    const sh = composedShapes[`${T.id}:${tr.id}:${k}`], inSong = here === k, other = !inSong && elsewhere(k);
    const tip = [inSong ? `${t('patInSong')}: «${tg.name}»` : '', other ? `${t('patLegUsed')}: ${patPlaces(tr, k).join(' · ')}` : '', sh ? t('melodyShapeTip', { shape: t(`melodyShape:${sh}`) }) : ''].filter(Boolean).join(' · ');
    return `<button class="chip pat-chip${inSong ? ' in-song' : ''}${other ? ' used' : ''}${pv === k ? ' pv' : ''}" data-edit-pat="${esc(k)}" aria-pressed="${k === key}"${tip ? ` title="${esc(tip)}"` : ''}>${pv === k ? `<span class="pat-pv">${LISTEN}</span>` : ''}<span class="pat-k">${esc(k)}</span>${inSong ? `<span class="pat-badge">${esc(t('patInSong'))}</span>` : other ? '<span class="pat-used" aria-hidden="true"></span>' : ''}</button>`;
  };
  const nothingOn = !!(tg && !tg.custom && !tg.clip);
  const silentChip = tg && tg.custom ? '' : `<button class="chip pat-none" data-play-pat="" aria-pressed="${nothingOn}"${tg ? ` title="${esc(t('patSilentTip', { where: tg.name }))}"` : ' disabled'}>${t('silent')}</button>`;
  const inUse = used(key), last = Object.keys(tr.patterns).length === 1;
  const delTip = inUse ? t('patDelInUse', { p: key, where: patPlaces(tr, key).join(' · ') }) : last ? t('lastPattern') : t('patDelTip', { p: key });
  // the status line
  let status = '';
  const btn = (id, label, tip = '') => `<button class="btn small" id="${id}"${tip ? ` title="${esc(tip)}"` : ''}>${esc(label)}</button>`;
  const acts = [];
  if (!tg) status = inUse ? t('patStatusUsedLoose', { p: key }) : t('patStatusLoose', { p: key });
  else if (tg.custom) status = t('patCustomCell', { where: tg.name });
  else if (here === key) status = t('patStatusSong', { p: key });
  else if (inUse) status = here ? t('patStatusElse', { p: key, where: tg.name, q: here }) : t('patStatusElseNone', { p: key, where: tg.name });
  else status = here ? t('patStatusFree', { p: key, q: here }) : t('patStatusFreeNone', { p: key, where: tg.name });
  if (tg && !tg.custom && here !== key) acts.push(btn('pat-use', t('patUseIn', { p: key, where: tg.name })));
  const src = patCopies.get(patKey(tr, key));
  if (src && tr.patterns[src] && !inUse && used(src)) acts.push(btn('pat-replace', t('patReplace', { a: src, b: key }), t('patReplaceTip', { a: src, b: key })));
  if (inUse) acts.push(btn('pat-copy', t('patTryCopy'), t('patTryCopyTip', { p: key })));
  const snap = snapOf(tr, key);
  if (snap && JSON.stringify(snap) !== JSON.stringify(tr.patterns[key])) acts.push(btn('pat-restore', t('patRestore', { p: key }), t('patRestoreTip', { p: key })));
  const legend = `<span class="pat-leg"><span class="pat-badge">${esc(t('patInSong'))}</span> ${esc(t('patLegIn'))}</span><span class="pat-leg"><span class="pat-used"></span> ${esc(t('patLegUsed'))}</span><span class="pat-leg">${esc(t('patLegFree'))}</span><span class="pat-leg"><span class="pat-pv">${LISTEN}</span> ${esc(t('patLegPv'))}</span><span class="pat-leg"><span class="pat-edit"></span> ${esc(t('patLegEdit'))}</span>`;
  return `<div class="tp-pats tp-pats-song"><span class="lbl">${esc(t('patsSong'))}</span><p class="hint pat-hint">${esc(t('patsSongHint'))}</p>
      <div class="chips">${silentChip}${Object.keys(tr.patterns).map(chip).join('')}<button class="chip" id="pt-new">${t('newPattern')}</button><button class="chip" id="pt-del"${inUse || last ? ' disabled' : ''} title="${esc(delTip)}">${t('deletePattern')}</button></div>
      <p class="pat-status${tg ? '' : ' pat-notarget'}">${esc(status)}${tg ? '' : `<span class="muted pat-how">${esc(t('patNoTarget'))}</span>`}</p>
      ${acts.length ? `<div class="pat-acts">${acts.join('')}</div>` : ''}
      <p class="pat-legend">${legend}</p></div>`;
}
function panelHtml(ti) {
  const tr = T.tracks[ti];
  const key = patOf(tr), pat = tr.patterns[key] || {}, c = cellOf(tr, sel), n = meterSteps(secFull().meter);
  const cols = `style="grid-template-columns:repeat(${n}, minmax(0, 1fr))"`;
  const stepBtns = (attr, label) => Array.from({ length: n }, (_, i) => `<button type="button" class="step" data-g="${Math.floor(i / 4) % 4}" ${attr}="${i}" aria-label="${esc(t('stepAria', { name: label, n: i + 1 }))}"></button>`).join('');
  let editor = '';
  if (tr.type === 'drums') {
    editor = `<div class="ctrl"><label class="lbl" for="pt-groove">${t('groove')}</label><div class="pt-presetrow"><select id="pt-groove"></select><button type="button" class="btn small icon pt-listen" id="pt-listen" title="${esc(t('ptListen'))}" aria-label="${esc(t('ptListen'))}">${FLASK}</button>${previewBtn(tr)}</div></div>
      <div class="seq"><span></span><div class="stepnums" ${cols}>${Array.from({ length: n }, (_, i) => `<span>${i + 1}</span>`).join('')}</div>
      ${ROWS.map(([id, label]) => `<span class="rowlbl">${label}</span><div class="steps" ${cols}>${Array.from({ length: n }, (_, i) => `<button type="button" class="step" data-g="${Math.floor(i / 4) % 4}" data-row="${id}" data-i="${i}" aria-label="${esc(t('stepAria', { name: label, n: i + 1 }))}"></button>`).join('')}</div>`).join('')}</div>
      <p class="idea-code" id="pt-idea" hidden></p>`;
  } else if (PRESET_LIST[tr.type]) {
    editor = `<div class="pt-top"><div class="ctrl"><label class="lbl" for="pt-preset">${t('preset')}</label><div class="pt-presetrow"><select id="pt-preset"></select><button type="button" class="btn small icon pt-listen" id="pt-listen" title="${esc(t('ptListen'))}" aria-label="${esc(t('ptListen'))}">${FLASK}</button>${previewBtn(tr)}</div></div>
      ${tr.type === 'arp' ? `<div class="ctrl"><label class="lbl" for="pt-speed">${t('speed')}</label><select id="pt-speed"><option value="16">${t('sixteenths')}</option><option value="8">${t('eighths')}</option></select></div>` : ''}</div>
      <div class="chsteps" data-n="${n}"${tr.type === 'hook' || tr.type === 'arp' ? ` title="${esc(t('stepsMaskHint'))}"` : ''}><div class="row"><span class="lbl">${t('chSteps')}</span><span class="hint" id="pt-steps-state"></span><button type="button" class="btn small" id="pt-steps-reset">${t('stepsReset')}</button></div>
        <div class="steps" ${cols}>${stepBtns('data-ps', t(tr.type))}</div>
        <p class="idea-code" id="pt-idea" hidden></p></div>`;
    if (NOTE_TYPES.includes(tr.type)) {
      const nc = noteCols(tr, pat), ncols = `style="grid-template-columns:repeat(${nc}, minmax(0, 1fr))"`;
      editor += `<div class="notes"><div class="row"><span class="lbl">${t('notesLbl')}</span><span class="hint">${t(tr.type === 'hook' ? 'notesHintHook' : 'notesHintChord')}</span><button type="button" class="btn small" id="pt-notes-reset">${t('notesReset')}</button></div>
        <div class="notegrid${simpleNotes(pat.notes) ? '' : ' locked'}">${noteRows(tr).map(d => `<span class="rowlbl">${tr.type === 'hook' ? d : t('deg' + d)}</span><div class="steps" ${ncols}>${Array.from({ length: nc }, (_, i) => `<button type="button" class="step note" data-g="${Math.floor(i / (nc / (n / 4))) % 4}" data-nd="${d}" data-ni="${i}" aria-label="${esc(`${d} · ${i + 1}`)}"></button>`).join('')}</div>`).join('')}</div>
        <input id="pt-notes" type="text" spellcheck="false" autocomplete="off" placeholder="${esc(t('notesPlaceholder'))}"></div>`;
    }
  } else if (tr.type === 'texture') {
    editor = `<div class="ctrl"><label class="lbl" for="pt-rhythm">${t('rhythm')}</label><select id="pt-rhythm"></select></div>`;
  } else if (tr.type === 'code') {
    editor = `<label class="lbl" for="pt-code">${t('codeLbl')}</label><textarea id="pt-code" rows="5" spellcheck="false"></textarea><p class="note">${t('codeHint')}</p>`;
  } else if (tr.type === 'spoken') {
    editor = spokenEditor(tr, key, pat);
  } else if (tr.type === 'voice') {
    // the phrases this voice speaks: the comments of the live build steps
    const steps = compiled.build ? buildSteps(compiled.build).filter(x => x.say && voiceOf(T, x) === tr) : [];
    editor = `<p class="note">${t('voiceHint')}</p>${steps.length ? `<ul class="voice-lines">${steps.map(x => `<li><b>${t('liveMark', { n: x.at + 1 })}</b> ${esc(sayText(x.say, getLang()))}</li>`).join('')}</ul>` : `<p class="note">${t('voiceNone')}</p>`}`;
  } else editor = `<p class="note">${t('riserHint')}</p>`;
  return pfx(ti, `
    <div class="tp-head">
      <span class="trk-type big">${esc(TYPE_ICON[tr.type] || '·')}</span>
      <div class="ctrl grow"><label class="lbl" for="tk-name">${t('trackName')} · ${esc(t(tr.type))}</label><input id="tk-name" type="text" maxlength="40" autocomplete="off"></div>
      <div class="actions">
        <button class="btn icon" id="tk-up" aria-label="${esc(t('moveUp'))}" ${ti === 0 ? 'disabled' : ''}>${ARROW_UP}</button>
        <button class="btn icon" id="tk-down" aria-label="${esc(t('moveDown'))}" ${ti === T.tracks.length - 1 ? 'disabled' : ''}>${ARROW_DOWN}</button>
        <button class="btn" id="tk-dup">${t('duplicate')}</button>
        <button class="btn danger" id="tk-del">${t('removeTrack')}</button>
      </div>
    </div>
    ${tr.type === 'voice' ? '' : arrMode === 'timeline' ? clipBlock(tr) : ''}
    ${tr.type === 'voice' ? '' : `${patternRow(tr, key)}
    <div class="tp-pats tp-pats-make"><span class="lbl">${esc(t('patsMake'))}</span>
      <div class="chips">${PATTERN_TYPES.includes(tr.type) ? `<button class="chip pt-savepat" id="pt-savepat" title="${esc(t('ptSaveTip'))}">${KEEP}<span>${esc(t('ptSaveAs'))}</span></button>` : ''}</div>
      ${composeRow(tr, pat)}</div>`}
    <div class="tp-editor">${editor}</div>
    <div class="tp-scope"${tr.type === 'voice' ? ' hidden' : ''}><span class="lbl">${t('settingsScope')}</span>
      <div class="chips"><button class="chip" data-scope="track" aria-pressed="${scope === 'track'}">${t('scopeTrack')}</button><button class="chip" data-scope="section" aria-pressed="${scope === 'section'}" ${focusClip(tr) ? '' : 'disabled'}>${esc(arrMode === 'timeline' && selClip !== null ? t('scopeClip') : t('scopeSection', { name: SEC().name }))}</button></div></div>
    ${diceRow(tr)}
    <div class="ctrls">${ctrlGroupsHtml(tr.type)}</div>
    ${rackHtml(tr)}`);
}
// the rack of a track (rack-compact): its header with the map and Open all / Close all, the map, one row per device
// and the add menu; an empty rack is one line (D5)
function rackHtml(tr) {
  const list = tr.rack || [], open = rackOpen(tr);
  const add = `<div class="rack-add"><select id="rk-type" aria-label="${esc(t('addDevice'))}">${['note', 'sound', ...(MOVE_TYPES.includes(tr.type) ? ['move'] : [])].map(kind => `<optgroup label="${esc(t(kind === 'note' ? 'devNote' : kind === 'move' ? 'devMove' : 'devSound'))}">${Object.entries(DEVICES).filter(([k, d]) => d.kind === kind && deviceFits(k, tr.type)).map(([k, d]) => `<option value="${k}">${esc(tx(d.label))}</option>`).join('')}</optgroup>`).join('')}</select><button class="btn" id="rk-add">${t('addDevice')}</button></div>`;
  const mapBtn = `<button type="button" class="mini rack-map-btn" data-rack-map aria-expanded="false" aria-label="${esc(t('rackMapBtn'))}" title="${esc(t('rackMapBtn'))}">${INFO_ICON}</button>`;
  if (!list.length) return `<div class="tp-rack rack-empty"><div class="row"><span class="lbl">Rack</span>${mapBtn}<span class="hint">${esc(t('rackEmpty'))}</span>${add}</div>${rackMapHtml()}</div>`;
  const all = list.every((_, k) => open[k]);
  return `<div class="tp-rack"><div class="row"><span class="lbl">Rack</span>${mapBtn}<span class="hint">${t('rackHint')}</span><button type="button" class="btn small rack-all" data-rack-all>${esc(t(all ? 'rackCloseAll' : 'rackOpenAll'))}</button></div>
      ${rackMapHtml()}
      <div class="rack-list">${list.map((d, i) => deviceHtml(d, i, tr, !!open[i])).join('')}</div>
      ${add}
    </div>`;
}
// the line of a voice instrument's pattern (voice-instrument): how it speaks, its text (own, or drawn from the
// vocabulary), the values of its way, and where it speaks in the song with the words it says now
function spokenEditor(tr, key, pat) {
  const lang = getLang(), src = typeof pat.text === 'string' && pat.text.startsWith('vocab:') ? pat.text : pat.text ? 'own' : 'auto';
  const txt = l => (!pat.text || src !== 'own' ? '' : typeof pat.text === 'string' ? (l === 'en' ? pat.text : '') : Array.isArray(pat.text) ? pat.text.map(x => x[l] || x.en).join(' · ') : pat.text[l] || '');
  let placed = [];
  try { placed = placeSpoken(T, lang).filter(p => p.track === tr.id && p.key === key); } catch (e) { placed = []; }
  const bars = [...new Set(placed.flatMap(p => p.starts.map(s => s.bar + 1)))].sort((a, b) => a - b), said = placed[0] ? placed[0].texts.join(' · ') : '';
  const others = T.tracks.filter(x => x !== tr && x.type !== 'voice' && x.type !== 'spoken');
  const sel = (id, label, list, v) => `<div class="ctrl"><label class="lbl" for="${id}">${esc(label)}</label><select id="${id}">${list.map(([k, l]) => `<option value="${esc(k)}"${String(v) === String(k) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
  const way = WAYS.includes(pat.way) ? pat.way : 'passage';
  // the voice instrument of this track (voice-placement): the same controls as the Voices group; a change rewrites the
  // track's lines and clips
  return `<div class="tp-vinst"><span class="lbl">${esc(t('vinstLbl'))}</span><p class="hint muted small">${esc(t('vinstSongHint2'))}</p>${voicePanel(trackVoice(tr), { t, esc, mode: 'track', track: tr.id })}${phraseListHtml(tr, '')}</div>
    <p class="note">${esc(t('spokenHint'))}</p>
    <div class="sp-grid">
      ${sel('sp-way', t('spokenWay'), WAYS.map(w => [w, t(`way:${w}`)]), way)}
      ${sel('sp-src', t('spokenSource'), [['own', t('spokenOwn')], ['auto', t('spokenAuto')], ...VOCAB_GROUPS.map(g => [`vocab:${g}`, t('spokenVocab', { g: t(`vocab:${g}`) })])], src)}
      ${way === 'refrain' ? `<div class="ctrl"><label class="lbl" for="sp-every">${esc(t('spokenEvery'))}</label><input id="sp-every" type="number" min="1" max="64" step="1" value="${pat.every || 4}"></div>` : ''}
      ${way === 'chop' ? `<div class="ctrl"><label class="lbl" for="sp-slices">${esc(t('spokenSlices'))}</label><input id="sp-slices" type="number" min="2" max="32" step="1" value="${pat.slices || 8}"></div>
        <div class="ctrl sp-wide"><label class="lbl" for="sp-rhythm">${esc(t('spokenRhythm'))}</label><input id="sp-rhythm" type="text" spellcheck="false" autocomplete="off" value="${esc(pat.rhythm || '0 1 2 3 4 5 6 7')}"></div>` : ''}
      ${way === 'passage' || way === 'opening' ? sel('sp-before', t('spokenBefore'), [['', t('spokenNoBefore')], ...others.map(x => [x.id, trackLabel(x)])], pat.before || '') : ''}
    </div>
    ${src === 'own' ? `<div class="sp-texts"><div class="ctrl"><label class="lbl" for="sp-en">${esc(t('spokenTextEn'))}</label><input id="sp-en" type="text" maxlength="120" autocomplete="off" value="${esc(txt('en'))}"></div>
      <div class="ctrl"><label class="lbl" for="sp-it">${esc(t('spokenTextIt'))}</label><input id="sp-it" type="text" maxlength="120" autocomplete="off" value="${esc(txt('it'))}"></div></div>` : ''}
    <p class="note sp-where">${bars.length ? esc(t('spokenWhere', { bars: bars.join(', '), text: said })) : esc(t('spokenNowhere'))}</p>`;
}
const panelQ = host => name => host.querySelector(`#p${host.dataset.ptrk}_${name}`);
// riempie i menu di un pannello e lo allinea ai dati
function fillPanel(host) {
  const tr = T.tracks[+host.dataset.ptrk], q = panelQ(host);
  if (q('pt-groove')) opts(q('pt-groove'), [['', t('pickGroove')], ...Object.entries(GROOVES).map(([k, v]) => [k, v[0]])]);
  if (q('pt-preset')) opts(q('pt-preset'), PRESET_LIST[tr.type]());
  if (q('pt-rhythm')) opts(q('pt-rhythm'), named(TEX_RHYTHMS));
  host.querySelectorAll('select[data-set]').forEach(s => { const ctl = (CONTROLS[tr.type] || []).find(x => x[1] === s.dataset.set); if (ctl) opts(s, ctl[3]()); });
  syncPanel(host);
}
function syncTrackPanel() {
  if (panelView === 'all') return syncSectionRack();
  $$('#track-panel [data-ptrk]').forEach(syncPanel);
}
function syncPanel(host) {
  const tr = T.tracks[+host.dataset.ptrk], q = panelQ(host); if (!tr || !q('tk-name')) return;
  const key = patOf(tr), pat = tr.patterns[key] || {}, e = eff(tr), c = focusClip(tr), over = (c && c.set) || {};
  const all = sel2 => host.querySelectorAll(sel2), active = el => document.activeElement === el;
  // the pattern row follows the edits (Restore appears once the pattern changed, after-tests-oct28 D9); replaced only
  // when its markup changes
  const prow = host.querySelector('.tp-pats-song');
  if (prow && tr.type !== 'voice') { const html = pfx(+host.dataset.ptrk, patternRow(tr, key)); if (prow._html !== html) { prow.outerHTML = html; const nr = host.querySelector('.tp-pats-song'); if (nr) nr._html = html; } }
  if (!active(q('tk-name'))) q('tk-name').value = trackLabel(tr);
  all('[data-set]').forEach(i => {
    const v = e[i.dataset.set]; if (v === null || v === undefined) return;
    if (!active(i)) i.value = i.dataset.cut ? cutToRange(v) : v;
    const o = host.querySelector('#' + i.id + '-o');
    if (o && i.type === 'range') o.textContent = i.dataset.cut ? (v >= 18000 ? '∞' : `${v} Hz`) : i.dataset.fmt === 'num' ? String(v) : `${Math.round(v * 100)}%`;
  });
  all('[data-vstyle]').forEach(x => { if (!active(x)) x.value = styleOf(e); markStyleOptions(x, { t, speaker: e.speaker || '', any: !e.speaker && tr.type === 'spoken' }); });
  all('[data-set-ramp]').forEach(b => { const on = e[b.dataset.setRamp + 'End'] != null; b.setAttribute('aria-pressed', on); const end = host.querySelector(`[data-end-for="${b.dataset.setRamp}"]`); if (end) end.hidden = !on; });
  // values the live build steps change: a pin shows whether the track's own value is fixed against them
  const sk = compiled.build ? stepKeys(compiled.build, tr.id) : {};
  all('[data-pin]').forEach(b => {
    const k = b.dataset.pin, on = (tr.pinned || []).includes(k), bars = (sk[k] || []).map(x => x + 1).join(', ');
    b.hidden = !bars && !on; b.setAttribute('aria-pressed', on);
    b.title = on ? t('pinOn') : t('pinOff', { bars });
  });
  all('[data-ctl]').forEach(x => x.classList.toggle('over', Object.keys(over).some(k => k === x.dataset.ctl || k === x.dataset.ctl + 'End')));
  // an idea (idea-model): the step row shows what it plays, a read-only line shows it as code
  const drumRows = tr.type === 'drums' && pat.idea && !pat.rows ? ideaRows(pat.idea, meterSteps(secFull().meter)) : pat.rows || {};
  if (tr.type === 'drums') all('[data-row]').forEach(b => b.setAttribute('aria-pressed', (drumRows[b.dataset.row] || '')[b.dataset.i] === 'x'));
  if (q('pt-idea')) {
    q('pt-idea').hidden = !pat.idea;
    if (pat.idea) { q('pt-idea').textContent = ideaCode(patState(tr), tr.type, T.shared || {}); q('pt-idea').title = t('ideaCodeHint'); }
  }
  if (q('pt-preset')) q('pt-preset').value = pat.preset || (DEFAULT_PATTERN[tr.type] ? DEFAULT_PATTERN[tr.type]().preset : '') || '';
  if (q('pt-speed')) q('pt-speed').value = pat.speed || '16';
  if (q('pt-rhythm')) q('pt-rhythm').value = pat.rhythm || 'bar';
  if (q('pt-code') && !active(q('pt-code'))) q('pt-code').value = pat.code || '';
  if (host.querySelector('[data-ps]')) {
    const steps = channelSteps(patState(tr), tr.type);
    all('[data-ps]').forEach(b => b.setAttribute('aria-pressed', steps[b.dataset.ps] === 'x'));
    q('pt-steps-state').textContent = pat.steps ? t('stepsCustom') : pat.idea ? t('stepsIdea') : t('stepsPreset');
    q('pt-steps-reset').disabled = !pat.steps;
  }
  if (q('pt-notes')) {
    if (!active(q('pt-notes'))) q('pt-notes').value = pat.notes || '';
    const tokens = noteTokens(pat.notes, noteCols(tr, pat));
    all('[data-nd]').forEach(b => b.setAttribute('aria-pressed', simpleNotes(pat.notes) && !!pat.notes && tokens[b.dataset.ni] === b.dataset.nd));
    q('pt-notes-reset').disabled = !pat.notes;
  }
  syncRack(tr, host);
}
// scrive un'impostazione: per tutta la traccia, o solo per il clip della sezione selezionata
function setSetting(k, v, tr = curTrack()) {
  const c = focusClip(tr);
  // (a voice's sound is one value, its track's settings: never a clip's, voice-full-controls D1)
  if (scope === 'section' && c && tr.type !== 'voice' && tr.type !== 'spoken') { c.set = { ...(c.set || {}), [k]: v }; return; }
  tr.settings[k] = v;
  if (c && c.set) { delete c.set[k]; if (!Object.keys(c.set).length) delete c.set; }
  // a value the live build steps would change: changing it fixes it, so it wins over the steps until unpinned
  const base = k.replace(/End$/, '');
  if (compiled.build && stepKeys(compiled.build, tr.id)[base] && !(tr.pinned || []).includes(base)) tr.pinned = [...(tr.pinned || []), base];
}
const editPattern = fn => { const tr = curTrack(), key = patOf(tr); tr.patterns[key] = tr.patterns[key] || {}; fn(tr.patterns[key], tr); changed(); syncTrackPanel(); };

// il pannello dove avviene l'azione diventa la traccia selezionata (nella vista estesa ce ne sono tanti)
function hostTrack(e) {
  const host = e.target.closest('[data-ptrk]'); if (!host) return false;
  const ti = +host.dataset.ptrk;
  if (ti !== tk) { tk = ti; editPat = null; selClip = null; saveDraft(); renderArranger(); $$('#track-panel [data-ptrk]').forEach(h => h.setAttribute('aria-current', +h.dataset.ptrk === tk)); }
  return true;
}
$('#track-panel').addEventListener('input', e => {
  if (e.target.dataset.cset) { const [i, key] = e.target.dataset.cset.split(':'); const v = e.target.dataset.cut ? rangeToCut(+e.target.value) : +e.target.value; setSetting(key, v, T.tracks[+i]); changed(); syncSectionRack(); return; }
  if (!hostTrack(e)) return;
  // a device's slider (a movement device's knob among them, sound-modulation D16): the value at once on the card, the
  // song compiled again at most every 120 ms while the hand moves, evaluated 150 ms after the last change while playing
  if (e.target.dataset.devArg && e.target.type === 'range') {
    const [i, name] = e.target.dataset.devArg.split(':'), tr = curTrack(), d = tr.rack[+i], host = e.target.closest('[data-ptrk]');
    // (knobs-in-note K1: the knob of a Sweep or an LFO while the song plays moves the notes sounding, the song waits for
    // the hand to let go; the card shows the value meanwhile)
    if (DEVICES[d.device].knob === name && knobMove(tk, +i, +e.target.value)) {
      const o = host && host.querySelector(`[data-dev-out="${i}:${name}"]`); if (o) o.textContent = devValue(name, +e.target.value);
      if (host) for (const g of ['graph', 'mini']) renderDeviceGraph(host.querySelector(`[data-dev-${g}="${i}"]`), { ...d, [name]: +e.target.value }, graphCtx(tr));
      const en = knobEntry(tk, +i), k = knobOf(d); if (en && k) showKnob(en.n, (+e.target.value - k.value) / ((k.max - k.min) || 1));
      return;
    }
    d[name] = +e.target.value; syncRack(tr, host);
    if (d.device === 'path' && host) { const box = document.createElement('div'); box.innerHTML = pathCardHtml(d, +i, tr); for (const sel of ['.dev-path-sum']) { const old = host.querySelector(`[data-dev="${i}"] ${sel}`), nw = box.querySelector(sel); if (old && nw) old.replaceWith(nw); } }
    devArgSoon(); return;
  }
  const k = e.target.dataset.set;
  if (k) { let v = e.target.value; if (e.target.type === 'range') v = e.target.dataset.cut ? rangeToCut(+v) : +v; setSetting(k, v); changed(); syncTrackPanel(); return; }
  if (role(e.target) === 'tk-name') { curTrack().name = e.target.value; changed(); return; }
  if (role(e.target) === 'pt-cnum') { const v = Math.round(+e.target.value); if (v >= 1) composeNums[`${T.id}:${curTrack().id}`] = v; return; }
  if (role(e.target) === 'pt-dnum') { const inp = e.target, tr = curTrack(); clearTimeout(diceNumTimer); diceNumTimer = setTimeout(() => { if (inp.isConnected) applyDiceNum(tr, inp); }, 1000); return; }
  if (role(e.target) === 'pt-cguitar') { composeGuitar = e.target.value === 'chords' ? 'chords' : 'riff'; return; }
  if (role(e.target) === 'pt-cenergy') { composeEnergy = +e.target.value; const o = e.target.closest('.tp-cen').querySelector('output'); if (o) o.textContent = `${Math.round(composeEnergy * 100)}%`; return; }
  if (role(e.target) === 'pt-code') { const v = e.target.value; clearTimeout(codeTimer); codeTimer = setTimeout(() => editPattern(p => { p.code = v; }), 400); return; }
  if (role(e.target) === 'pt-notes') { const v = e.target.value.trim(); if (!v || /^[-\d~\s[\]<>]+$/.test(v)) editPattern(p => { if (v) p.notes = v; else delete p.notes; }); }
});
let codeTimer = 0;
// changed() for a device's slider: at once, then at most every 120 ms while it moves, and once after the last move
let devArgAt = 0, devArgTimer = 0;
function devArgSoon() {
  clearTimeout(devArgTimer);
  const wait = 120 - (performance.now() - devArgAt);
  if (wait <= 0) { devArgAt = performance.now(); changed(); return; }
  devArgTimer = setTimeout(() => { devArgAt = performance.now(); changed(); }, wait);
}
// ---------- knobs inside the note (knobs-in-note, step 6 of #95) ----------
// While the song plays in Compose, the knob of a Sweep on a filter or of an LFO on the filter or the pitch moves the
// notes already sounding through its live bus (K1, src/sounds/live-bus.js): the song is not touched while the hand
// moves. When the hand lets go (the range's change, or 400 ms after its last move as D16) the value is written into the
// song and evaluated, and the new notes read a fresh bus; with the device's record dot on, the gesture is saved as the
// device's path of offsets instead (K3) and the set value stays. Stopped, or another device: as in step 5 (D16).
// A hand on a knob whose device has a gesture wins over it: the live offset is the hand's value minus the gesture's.
const liveBus = createLiveBus();
// (for the checks: tools/check-knobs-in-note.cjs)
globalThis.miskLiveBusState = () => liveBus.state;
// the record dot of a device: off by default on every device (open question 2 of knobs-in-note, owner 2026-11-26);
// kept per track and device while the page is open, never in the song
const REC_DOT_DEFAULT = false;
const recDots = new Map();
const recKey = (tr, d) => `${tr.id}|${moveKey(d)}`;
const recOn = (tr, d) => (recDots.has(recKey(tr, d)) ? recDots.get(recKey(tr, d)) : REC_DOT_DEFAULT);
let knobHold = null;
const composeLive = () => isPlaying() && !seeking && !!song && song === compiled && mode === 'track' && !hand && !rec;
const knobEntry = (ti, di) => liveKnobs(T.tracks).find(x => x.track === ti && x.device === di) || null;
const nowBar = () => { try { return sched() ? sched().now() : 0; } catch (e) { return 0; } };
const trackStarts = tr => [...new Set((tr.clips || []).map(c => (spanOf(tr, c) || { s: 0 }).s))].sort((a, b) => a - b);
// the gesture's offset at song bar `bar` (0 without one)
const gestureAt = (d, bar) => { const pts = gesturePoints(d); return pts.length ? pathAt(pts, bar, d.path.smooth === 'step' ? 'step' : 'linear') : 0; };
// the live bus's value for the hand at `value` (in the bus's unit: the knob's for an LFO, the control's over da for a
// Sweep, whose change depends on where the sweep is)
function handOffset(tr, d, value, bar) {
  const lm = liveMap(d), k = knobOf(d);
  if (!lm || !k) return 0;
  const rec = gestureAt(d, bar), dv = value - k.value;
  if (!lm.sweep) return dv - rec;
  const a = deviceArgs(d), st = trackStarts(tr);
  return (sweepOffsetAt(a, bar, st, dv) - sweepOffsetAt(a, bar, st, rec)) / lm.da;
}
// the hand moved device di of track ti to `value`: true when the live bus took it (else the caller writes the value)
function knobMove(ti, di, value) {
  const tr = T.tracks[ti], d = tr && tr.rack && tr.rack[di];
  if (!d || !hasLive(d) || !composeLive()) return false;
  const e = knobEntry(ti, di);
  if (!e) return false;
  if (knobHold && (knobHold.ti !== ti || knobHold.di !== di)) knobRelease();
  if (!knobHold) knobHold = { ti, di, n: e.n, value, samples: [], rec: recOn(tr, d), old: d.path || null, set: knobOf(d).value, timer: 0 };
  knobHold.value = value;
  liveBus.set(e.n, handOffset(tr, d, value, nowBar()));
  knobSample();
  clearTimeout(knobHold.timer); knobHold.timer = setTimeout(knobIdle, 400);
  return true;
}
// (#96, kn1/kn2: a hand that holds still on the knob has not let go: the release re-draws the card, and a drag going on
// would lose its knob. With a pointer down on a device's knob the release waits for the pointer to go up.)
let knobPointer = false;
const knobIdle = () => { if (!knobPointer) knobRelease(); };
$('#track-panel').addEventListener('pointerdown', e => {
  const c = e.target.closest && e.target.closest('.ctrl');
  if (c && c.querySelector('input[type=range][data-dev-arg]') && e.target.closest('input[type=range], .knob, .fader, .aknob')) knobPointer = true;
}, true);
const knobLetGo = () => { if (!knobPointer) return; knobPointer = false; if (knobHold) knobRelease(); };
window.addEventListener('pointerup', knobLetGo, true); window.addEventListener('pointercancel', knobLetGo, true);
// a sample of the gesture at the sixteenth: the value heard (the hand's) as an offset from the set value
function knobSample() {
  const h = knobHold;
  if (!h || !h.rec) return;
  h.samples.push([Math.floor(nowBar() * 16) / 16, h.value - h.set]);
}
function knobRelease() {
  const h = knobHold;
  if (!h) return;
  knobHold = null; clearTimeout(h.timer);
  const tr = T.tracks[h.ti], d = tr && tr.rack && tr.rack[h.di];
  if (!d) { liveBus.zero(h.n); return; }
  if (h.rec && h.samples.length) {
    // a first gesture takes one of the song's 8 path buses (K3): refused with a note when none is left
    if (!d.path && pathBuses(T.tracks).length >= PATH_MAX_SONG) { toast(t('gestureFull', { n: PATH_MAX_SONG })); liveBus.zero(h.n); renderTrackPanel(); return; }
    const path = recordedPath(h.old, h.samples);
    if (path) d.path = path; else delete d.path;
  } else tr.rack = setKnob(tr.rack, moveKey(d), h.value);
  liveBus.release(h.n);
  changed(); renderTrackPanel();
}
// every frame: a Sweep's offset follows the song's bar, the gesture's samples, a released hand when the song stops;
// ten times a second the knobs of devices with a gesture follow it (the card's and the editor's)
let knobShown = 0;
function knobTick() {
  const h = knobHold;
  if (h) {
    const tr = T.tracks[h.ti], d = tr && tr.rack && tr.rack[h.di];
    if (!d || !composeLive()) knobRelease();
    else { if ((liveMap(d) || {}).sweep) liveBus.set(h.n, handOffset(tr, d, h.value, nowBar())); knobSample(); }
  }
  if (performance.now() - knobShown < 100 || !isPlaying() || song !== compiled) return;
  knobShown = performance.now();
  const tr = curTrack(), host = $('#track-panel');
  if (!tr || !host) return;
  const bar = nowBar();
  (tr.rack || []).forEach((d, i) => {
    if (!d.path || (knobHold && knobHold.di === i && knobHold.ti === tk)) return;
    const k = knobOf(d), inp = k && host.querySelector(`input[data-dev-arg="${i}:${k.arg}"]`);
    if (!inp || document.activeElement === inp) return;
    const v = Math.max(k.min, Math.min(k.max, k.value + gestureAt(d, bar)));
    inp.value = String(v);
    const o = host.querySelector(`[data-dev-out="${i}:${k.arg}"]`); if (o) o.textContent = devValue(k.arg, Math.round(v * 100) / 100);
    const e = knobEntry(tk, i); if (e) showKnob(e.n, (v - k.value) / ((k.max - k.min) || 1));
  });
}
// the editor's slider of `.knob(n)` (K4): a device's knob moves like the card's (-1 to 1 of its range around the set
// value); a knob typed by hand in the code moves its bus and stays where it is left
function editorKnob(n, u, released) {
  const e = song === compiled ? liveKnobs(T.tracks).find(x => x.n === n) : null;
  const d = e && T.tracks[e.track].rack[e.device];
  if (!d) { liveBus.set(n, u); return; }
  const k = knobOf(d);
  if (knobMove(e.track, e.device, Math.max(k.min, Math.min(k.max, k.value + u * (k.max - k.min)))) && released) knobRelease();
}
function editorKnobInfo(n) {
  const e = liveKnobs(T.tracks).find(x => x.n === n), tr = e && T.tracks[e.track], d = tr && tr.rack[e.device];
  if (!d) return null;
  return { label: `${tr.name || t(tr.type)} · ${tx(MOVE_DEVICES[d.device].label)}`, c: knobSliderColour(n), u: knobHold && knobHold.n === n ? (knobHold.value - knobOf(d).value) / ((knobOf(d).max - knobOf(d).min) || 1) : 0 };
}
// the record dot of a device's knob (K3): one small button, the first of the card's tools; only on a device whose knob
// moves a held note
function recDotHtml(d, i, tr) {
  if (!hasLive(d)) return '';
  return `<button type="button" class="mini rec-dot" data-dev-rec="${i}" aria-pressed="${recOn(tr, d)}" aria-label="${esc(t('recDot'))}" title="${esc(t('recDotTip'))}"></button>`;
}
// on the row: a device with a recorded gesture says so without opening its details (#96, fx31-4); a click opens them
function gestTagHtml(d, i) {
  if (!hasGesture(d)) return '';
  return `<button type="button" class="mini dev-gest" data-dev-gest="${i}" title="${esc(t('gestureTagTip', { n: gesturePoints(d).length }))}">${esc(t('gestureTag'))}</button>`;
}
// under the knob's graph: what the dot does, or the recorded gesture's curve and its clear button
function knobRecHtml(d, i, tr) {
  if (!hasLive(d)) return '';
  const on = recOn(tr, d), n = d.path ? gesturePoints(d).length : 0;
  return `<div class="dev-rec" data-dev-recrow="${i}"><span class="hint">${esc(n ? t('gestureSum', { n }) : t(on ? 'recArmed' : 'recHint'))}</span>${n ? `<button type="button" class="mini" data-dev-recclear="${i}">${esc(t('gestureClear'))}</button>` : ''}</div>${n ? `<div class="dgraph dgraph-card" data-dev-gesture="${i}" data-dg-size="card"></div>` : ''}`;
}
// the gesture drawn as a path of the knob's values over the song (rack-graphs' path graph)
function gestureGraph(d) {
  const k = knobOf(d), pts = gesturePoints(d);
  return { device: 'path', target: d.device === 'sweep' ? deviceArgs(d).target : 'volume', points: pts.map(([b, o]) => [b, Math.max(k.min, Math.min(k.max, k.value + o))]), smooth: d.path.smooth === 'step' ? 'step' : 'linear', tag: t('gestureTag'), label: t('gestureTag') };
}
$('#track-panel').addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const map = e.target.closest('.tp-rack') && e.target.closest('.tp-rack').querySelector('.rack-map:not([hidden])');
  if (!map) return;
  map.hidden = true; const btn = map.closest('.tp-rack').querySelector('[data-rack-map]'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); e.stopPropagation();
});
$('#track-panel').addEventListener('change', e => {
  if (e.target.dataset.devArg && e.target.type === 'range' && knobHold) { knobRelease(); return; }
  if (!hostTrack(e)) return;
  const tr = curTrack(), r = role(e.target);
  if (r === 'pt-dnum') return applyDiceNum(tr, e.target);
  if (e.target.matches('select[data-set]')) { setSetting(e.target.dataset.set, e.target.value); changed(); syncTrackPanel(); return; }
  // a voice style (voice-full-controls D3): its seven values at once, speaker and volume kept
  if (e.target.matches('select[data-vstyle]')) { const st = VOICE_STYLES[e.target.value]; if (st) { for (const [k, v] of Object.entries(st)) setSetting(k, v, tr); changed(); syncTrackPanel(); } return; }
  if ((r === 'clip-start' || r === 'clip-bars') && selClip !== null && tr.clips[selClip]) {
    const c = tr.clips[selClip], sp = spanOf(tr, c);
    const start = r === 'clip-start' ? Math.round(+e.target.value) - 1 : sp.s, bars = r === 'clip-bars' ? Math.round(+e.target.value) : sp.e - sp.s;
    setClipSpan(tr, c, start, bars); changed(); renderTrackPanel(); return;
  }
  if (e.target.matches('select[data-dev-ppreset]')) {
    // a Path's preset replaces its target and points (D14); a target another path of the track has is refused
    const i = +e.target.dataset.devPpreset, [s0, e0] = trackSpan(tr), p = pathPreset(e.target.value, s0, e0); if (!p) return;
    if ((tr.rack || []).some((x, j) => j !== i && x.device === 'path' && (x.target || 'filter') === p.target)) { toast(t('movePathTarget')); renderTrackPanel(); return; }
    if ((tr.rack || []).some(x => x.device === 'sweep' && (x.target || 'filter') === p.target)) { toast(t('movePathSweep')); renderTrackPanel(); return; }
    tr.rack[i] = { ...p, ...(tr.rack[i].on === false ? { on: false } : {}) }; changed(); renderTrackPanel(); return;
  }
  if (e.target.matches('select[data-dev-preset]')) {
    const [i, name] = e.target.dataset.devPreset.split(':'); if (!e.target.value) return;
    tr.rack[+i][name] = e.target.value; changed(); renderTrackPanel(); return;
  }
  if (e.target.matches('select[data-dev-arg]')) {
    const [i, name] = e.target.dataset.devArg.split(':'); const v = e.target.value; tr.rack[+i][name] = isNaN(+v) ? v : +v;
    // a Sweep's new target brings its own from, to and curve (Hz for the filters, 0-1 for the sends)
    if (tr.rack[+i].device === 'sweep' && name === 'target' && SWEEP_DEFAULTS[v]) { Object.assign(tr.rack[+i], SWEEP_DEFAULTS[v]); changed(); renderTrackPanel(); return; }
    changed(); syncRack(tr, e.target.closest('[data-ptrk]')); return;
  }
  if (r === 'pt-preset') editPattern(p => { p.preset = e.target.value; delete p.steps; delete p.idea; });
  if (r === 'pt-speed') { editPattern(p => { p.speed = e.target.value; delete p.steps; }); renderTrackPanel(); }
  if (r === 'pt-rhythm') editPattern(p => { p.rhythm = e.target.value; });
  // the voice instrument's line (voice-instrument)
  if (r.startsWith('sp-')) {
    const v = e.target.value, num = Math.round(+v);
    editPattern(p => {
      if (r === 'sp-way') { p.way = v; if (v !== 'refrain' && v !== 'chop') delete p.every; if (v !== 'refrain') delete p.times; if (v !== 'chop') { delete p.slices; delete p.rhythm; } if (v !== 'passage' && v !== 'opening') delete p.before; }
      if (r === 'sp-src') { if (v === 'own') p.text = { en: getLang() === 'it' ? '' : '…', it: getLang() === 'it' ? '…' : '' }; else if (v === 'auto') delete p.text; else p.text = v; if (p.text && typeof p.text === 'object') p.text = Object.fromEntries(Object.entries(p.text).filter(([, x]) => x)); }
      if (r === 'sp-en' || r === 'sp-it') { const k = r.slice(3), cur = Array.isArray(p.text) ? { en: p.text.map(x => x.en).join(' · '), it: p.text.map(x => x.it || x.en).join(' · ') } : p.text && typeof p.text === 'object' ? { ...p.text } : typeof p.text === 'string' && !p.text.startsWith('vocab:') ? { en: p.text } : {}; if (v.trim()) cur[k] = v.trim(); else delete cur[k]; if (Object.keys(cur).length) p.text = cur; else delete p.text; }
      if (r === 'sp-every' && num >= 1) p.every = Math.min(64, num);
      if (r === 'sp-slices' && num >= 2) p.slices = Math.min(32, num);
      if (r === 'sp-rhythm') { const ok = v.trim().split(/\s+/).every(x => x === '~' || (/^\d+$/.test(x) && +x < (p.slices || 8))); if (ok) p.rhythm = v.trim().replace(/\s+/g, ' '); else toast(t('spokenRhythmBad')); }
      if (r === 'sp-before') { if (v) p.before = v; else delete p.before; }
    });
    renderTrackPanel();
    return;
  }
  if (r === 'pt-groove') { const g = GROOVES[e.target.value]; if (g) editPattern(p => { p.rows = Object.fromEntries(Object.entries(g[1]).filter(([, v]) => v.includes('x')).map(([k, v]) => [k, fitSteps(v, meterSteps(secFull().meter))])); }); e.target.value = ''; }
  if (r === 'tk-name' && !tr.name.trim()) { tr.name = t(tr.type); changed(); renderArranger(); }
});
// a Gate's step: open or closed; a pattern needs one of each (sound-modulation D13). From the step row or a click on
// the Gate's graph (rack-graphs D3)
function gateToggle(tr, i, name, j) {
  const d = tr.rack[i], next = gateToggled(deviceArgs(d)[name], j);
  if (!next) { toast(t('gateOneEach')); return; }
  d[name] = next; changed(); renderTrackPanel();
}
$('#track-panel').addEventListener('click', e => {
  const gg = e.target.closest('.dgraph-gate[data-dev-graph]');
  if (gg) {
    if (!hostTrack(e)) return;
    const tr = curTrack(), i = +gg.dataset.devGraph, j = gateStepAt(gg, e.clientX);
    if (tr && tr.rack && tr.rack[i] && tr.rack[i].device === 'gate' && j >= 0) gateToggle(tr, i, 'pattern', j);
    return;
  }
  const b = e.target.closest('button'); if (!b) return;
  // the movement map (rack-graphs D4): opens under the rack's title, Escape or × closes it
  if (b.dataset.rackMap !== undefined || b.dataset.rackMapClose !== undefined) {
    const rack = b.closest('.tp-rack'), map = rack && rack.querySelector('.rack-map'), btn = rack && rack.querySelector('[data-rack-map]');
    if (!map) return;
    const open = b.dataset.rackMap !== undefined ? map.hidden : false;
    map.hidden = !open; btn.setAttribute('aria-expanded', String(open));
    (open ? map.querySelector('[data-rack-map-close]') : btn).focus();
    return;
  }
  if (b.dataset.view) { panelView = b.dataset.view; store.set('coding-misk-panel', panelView); renderTrackPanel(); return; }
  if (b.dataset.editTrk !== undefined) { panelView = 'one'; store.set('coding-misk-panel', panelView); tk = +b.dataset.editTrk; editPat = null; saveDraft(); renderArranger(); renderTrackPanel(); highlightTrack(); return; }
  if (b.dataset.cmute !== undefined) { const x = T.tracks[+b.dataset.cmute]; x.mute = !x.mute || undefined; changed(); renderTrackPanel(); return; }
  if (b.dataset.csolo !== undefined) { const x = T.tracks[+b.dataset.csolo]; x.solo = !x.solo || undefined; changed(); renderTrackPanel(); return; }
  if (b.dataset.cpat !== undefined) {
    const [i, k] = b.dataset.cpat.split(':'), x = T.tracks[+i], c = wholeClip(x, sel);
    if (!k) x.clips = x.clips.filter(y => y !== c); else if (c) c.pattern = k;
    changed(); renderTrackPanel(); return;
  }
  if (b.dataset.scope && panelView === 'all') { scope = b.dataset.scope; renderTrackPanel(); return; }
  if (!hostTrack(e)) return;
  const tr = curTrack(); if (!tr) return;
  const r = role(b);
  const n = meterSteps(secFull().meter);
  // editing the steps of an idea writes them out: the pattern keeps the steps, the idea goes (idea-model)
  const writeOut = p => { if (p.idea) { delete p.idea; toast(t('ideaWrittenOut')); } };
  if (b.dataset.row) return editPattern(p => { if (p.idea && !p.rows) p.rows = Object.fromEntries(Object.entries(ideaRows(p.idea, n)).filter(([, v]) => v.includes('x'))); writeOut(p); p.rows = p.rows || {}; const a = fitSteps(p.rows[b.dataset.row] || '', n).split(''); a[+b.dataset.i] = a[+b.dataset.i] === 'x' ? '.' : 'x'; const s = a.join(''); if (s.includes('x')) p.rows[b.dataset.row] = s; else delete p.rows[b.dataset.row]; });
  if (b.dataset.ps !== undefined) return editPattern((p, t2) => { const a = channelSteps(patState(t2), t2.type).split(''); a[+b.dataset.ps] = a[+b.dataset.ps] === 'x' ? '.' : 'x'; p.steps = a.join(''); writeOut(p); });
  if (r === 'pt-steps-reset') return editPattern(p => { delete p.steps; });
  if (b.dataset.nd !== undefined) {
    const pat = tr.patterns[patOf(tr)] || {};
    if (!simpleNotes(pat.notes)) return toast(t('notesLocked'));
    return editPattern((p, t2) => { const tk2 = noteTokens(p.notes, noteCols(t2, p)); tk2[+b.dataset.ni] = tk2[+b.dataset.ni] === b.dataset.nd ? '~' : b.dataset.nd; if (tk2.every(x => x === '~')) delete p.notes; else p.notes = tk2.join(' '); });
  }
  if (r === 'pt-notes-reset') return editPattern(p => { delete p.notes; });
  if (r === 'clip-del') { tr.clips.splice(selClip, 1); selClip = null; changed(); renderTrackPanel(); return; }
  if (r === 'rk-add') {
    const kind = ($('#p' + tk + '_rk-type') || {}).value, moves = (tr.rack || []).filter(d => DEVICES[d.device] && DEVICES[d.device].kind === 'move');
    // at most two movement devices on a track and one Pump (sound-modulation D1)
    if (DEVICES[kind] && DEVICES[kind].kind === 'move' && (moves.length >= MOVE_MAX || (kind === 'pump' && moves.some(d => d.device === 'pump')))) { toast(t(kind === 'pump' && moves.some(d => d.device === 'pump') ? 'movePumpOne' : 'moveMax')); return; }
    // a Gate and a Pump both dip the gain: one of them on a track (D13)
    if ((kind === 'gate' || kind === 'pump') && moves.some(d => d.device === 'gate' || d.device === 'pump')) { toast(t(moves.some(d => d.device === kind) ? (kind === 'pump' ? 'movePumpOne' : 'moveGateOne') : 'moveGatePump')); return; }
    // a new Path starts from a preset on a target the track has free: a fade in, else the filter opening (D14)
    if (kind === 'path') {
      const [s0, e0] = trackSpan(tr), taken = new Set((tr.rack || []).filter(x => x.device === 'path' || x.device === 'sweep').map(x => x.target || 'filter'));
      const name = ['fadein', 'open'].find(k => !taken.has(pathPreset(k, s0, e0).target));
      if (!name) { toast(t('movePathTarget')); return; }
      tr.rack = [...(tr.rack || []), pathPreset(name, s0, e0)]; setRackOpen(tr, { [tr.rack.length - 1]: true }); changed(); renderTrackPanel(); return;
    }
    // a device just added opens and the others close (rack-compact D4)
    tr.rack = [...(tr.rack || []), newDevice(kind)]; setRackOpen(tr, { [tr.rack.length - 1]: true }); changed(); renderTrackPanel(); return;
  }
  if (b.dataset.devStep !== undefined) { const [i, name, j] = b.dataset.devStep.split(':'); return gateToggle(tr, +i, name, +j); }
  // the record dot and the gesture's clear button (knobs-in-note K3)
  if (b.dataset.devRec !== undefined) { const d = tr.rack[+b.dataset.devRec]; recDots.set(recKey(tr, d), !recOn(tr, d)); renderTrackPanel(); return; }
  if (b.dataset.devRecclear !== undefined) { const d = tr.rack[+b.dataset.devRecclear]; delete d.path; changed(); renderTrackPanel(); return; }
  if (b.dataset.devOn !== undefined) { const d = tr.rack[+b.dataset.devOn]; if (d.on === false) delete d.on; else d.on = false; changed(); renderTrackPanel(); return; }
  if (b.dataset.devDel !== undefined) { const fl = rackOpen(tr).slice(); fl.splice(+b.dataset.devDel, 1); tr.rack.splice(+b.dataset.devDel, 1); setRackOpen(tr, fl); if (!tr.rack.length) delete tr.rack; changed(); renderTrackPanel(); return; }
  if (b.dataset.devMove) {
    const [i, d] = b.dataset.devMove.split(':').map(Number), j = i + d; if (j < 0 || j >= tr.rack.length) return;
    const fl = rackOpen(tr).slice(); [fl[i], fl[j]] = [!!fl[j], !!fl[i]];
    [tr.rack[i], tr.rack[j]] = [tr.rack[j], tr.rack[i]]; setRackOpen(tr, fl); changed(); renderTrackPanel();
    // the focus follows the device to its new place
    const host = $(`#track-panel [data-ptrk="${tk}"] [data-dev="${j}"] [data-dev-move="${j}:${d}"]`) || $(`#track-panel [data-ptrk="${tk}"] [data-dev="${j}"] [data-dev-open]`); if (host) host.focus();
    return;
  }
  // details of a device and Open all / Close all (rack-compact D3, D4): shown in place, remembered per song and track
  if (b.dataset.devGest !== undefined) { const i = +b.dataset.devGest, fl = rackOpen(tr).slice(); fl[i] = true; setRackOpen(tr, fl); showRackOpen(tr, b.closest('.tp-rack')); return; }
  if (b.dataset.devOpen !== undefined) { const i = +b.dataset.devOpen, fl = rackOpen(tr).slice(); fl[i] = !fl[i]; setRackOpen(tr, fl); showRackOpen(tr, b.closest('.tp-rack')); return; }
  if (b.dataset.rackAll !== undefined) { const all = (tr.rack || []).every((_, k) => rackOpen(tr)[k]); setRackOpen(tr, (tr.rack || []).map(() => !all)); showRackOpen(tr, b.closest('.tp-rack')); return; }
  if (b.dataset.setRamp) { const k = b.dataset.setRamp + 'End', ev = eff(tr); setSetting(k, ev[k] == null ? ev[b.dataset.setRamp] : null); changed(); syncTrackPanel(); return; }
  if (b.dataset.scope) { scope = b.dataset.scope; renderTrackPanel(); return; }
  // the pattern row (after-tests-oct28 D9): a chip chooses what to edit and preview, the song does not change; editing
  // starts there (Restore brings the pattern back to this moment)
  if (b.dataset.editPat !== undefined) { const k = b.dataset.editPat; editPat = k; if (tr.patterns[k]) patSnaps.set(patKey(tr, k), clone(tr.patterns[k])); renderTrackPanel(); return; }
  // Niente: the track is silent in the chosen section, or the chosen clip goes
  if (b.dataset.playPat !== undefined) {
    if (arrMode === 'timeline') { if (selClip !== null && tr.clips[selClip]) { tr.clips.splice(selClip, 1); selClip = null; changed(); renderTrackPanel(); } return; }
    const c = wholeClip(tr, sel);
    tr.clips = tr.clips.filter(x => x !== c); changed(); renderTrackPanel(); return;
  }
  if (r === 'pat-use') {
    const k = patOf(tr), tg = patTarget(tr), before = clone(tr.clips);
    if (!tg || tg.custom) return;
    if (arrMode === 'timeline') tr.clips[selClip].pattern = k;
    else { const c = wholeClip(tr, sel); if (c) c.pattern = k; else tr.clips.push({ section: SEC().name, pattern: k }); }
    const who = tr;
    changed(); renderTrackPanel();
    toast(t('patUsedIn', { p: k, where: tg.name }), { label: t('patUndo'), run: () => { who.clips = before; changed(); renderTrackPanel(); } });
    return;
  }
  if (r === 'pat-copy') {
    const k = patOf(tr), k2 = nextKey(tr);
    tr.patterns[k2] = clone(tr.patterns[k]); patCopies.set(patKey(tr, k2), k); patSnaps.set(patKey(tr, k2), clone(tr.patterns[k2]));
    editPat = k2; changed(); renderTrackPanel();
    toast(t('patCopied', { a: k, b: k2 }));
    return;
  }
  if (r === 'pat-replace') {
    const k = patOf(tr), from = patCopies.get(patKey(tr, k)), before = clone(tr.clips), who = tr;
    if (!from) return;
    tr.clips.forEach(c => { if (c.pattern === from) c.pattern = k; });
    changed(); renderTrackPanel();
    toast(t('patReplaced', { a: from, b: k }), { label: t('patUndo'), run: () => { who.clips = before; changed(); renderTrackPanel(); } });
    return;
  }
  if (r === 'pat-restore') {
    const k = patOf(tr), snap = patSnaps.get(patKey(tr, k)), before = clone(tr.patterns[k]), who = tr;
    if (!snap) return;
    tr.patterns[k] = clone(snap); changed(); renderTrackPanel();
    toast(t('patRestored', { p: k }), { label: t('patUndo'), run: () => { who.patterns[k] = before; changed(); renderTrackPanel(); } });
    return;
  }
  if (r === 'pt-compose') return composePattern(tr);
  if (r === 'pt-dice') return rollTrackSound(tr);
  if (b.dataset.droll !== undefined) return restoreTrackSound(tr, +b.dataset.droll);
  if (b.dataset.dlock) { const g = b.dataset.dlock, l = new Set(diceMem(tr).locks); if (l.has(g)) l.delete(g); else l.add(g); setDiceMem(tr, { locks: [...l] }); b.setAttribute('aria-pressed', String(l.has(g))); return; }
  if (r === 'pt-listen') return listenPattern(tr);
  if (r === 'pt-preview') { if (labPreview) labPreview.stop(); preview.toggle(tr.id, patOf(tr)); syncPreviewButtons(); return; }
  if (r === 'pt-savepat') return savePattern(tr);
  if (r === 'pt-keep-rhythm') return composePattern(tr, 'rhythm');
  if (r === 'pt-keep-notes') return composePattern(tr, 'notes');
  if (r === 'pt-new') { const k = nextKey(tr); tr.patterns[k] = clone(tr.patterns[patOf(tr)] || DEFAULT_PATTERN[tr.type]()); patSnaps.set(patKey(tr, k), clone(tr.patterns[k])); editPat = k; changed(); renderTrackPanel(); return; }
  if (r === 'pt-del') {
    const k = patOf(tr);
    if (Object.keys(tr.patterns).length === 1) return toast(t('lastPattern'));
    if (tr.clips.some(c => c.pattern === k)) return toast(t('patternInUse', { p: k }));
    delete tr.patterns[k]; patCopies.delete(patKey(tr, k)); patSnaps.delete(patKey(tr, k)); editPat = null; changed(); renderTrackPanel(); return;
  }
  if (r === 'tk-dup') { const copy = clone(tr); const ids = new Set(T.tracks.map(x => x.id)); let id = tr.id + '-2', k = 3; while (ids.has(id)) id = `${tr.id}-${k++}`; copy.id = id; copy.name = t('copyOf', { name: trackLabel(tr) }); delete copy.solo; T.tracks.splice(tk + 1, 0, copy); tk += 1; changed(); renderTrackPanel(); return; }
  if (r === 'tk-up' || r === 'tk-down') { const j = tk + (r === 'tk-up' ? -1 : 1); if (j < 0 || j >= T.tracks.length) return; [T.tracks[tk], T.tracks[j]] = [T.tracks[j], T.tracks[tk]]; tk = j; changed(); renderTrackPanel(); return; }
  if (r === 'tk-del') { if (!confirmTwice('track', t('confirmRemoveTrack', { name: trackLabel(tr) }))) return; T.tracks.splice(tk, 1); tk = Math.max(0, Math.min(tk, T.tracks.length - 1)); editPat = null; changed(); renderTrackPanel(); }
});

// tema dell'interfaccia: neon (predefinito), chiaro (light-theme: una variante chiara del neon, il palco resta scuro),
// hardware con manopole, display e LED, ALU e GRAFITE (theme-alu D8: l'ALU scuro, data-ui="alu" con data-alu="dark").
// Si sceglie sempre direttamente: "Segui il sistema" e la variante ALU non ci sono più; chi li aveva passa una volta
// al tema che il sistema indicava in quel momento (src/theme-pick.js).
let ui = 'neon';
{
  const sysLight = globalThis.matchMedia ? matchMedia('(prefers-color-scheme: light)').matches : false;
  const picked = pickUi(k => store.get(k, null), sysLight);
  ui = picked.ui;
  if (picked.migrated) { store.set(UI_KEY, ui); for (const k of OLD_KEYS) { try { localStorage.removeItem(k); } catch (e) { /* storage off */ } } }
}
const applyUi = () => { syncAll(); if (globalThis.codingMiskSoulDisplay) globalThis.codingMiskSoulDisplay.themeChanged(); };
const setUi = v => { ui = UIS.includes(v) ? v : 'neon'; store.set(UI_KEY, ui); applyUi(); };
// hw-checks D5: HW only, stored apart from the theme: check boxes as keys or levers, and «Tutto ambra»
const HW_CHECKS = ['keys', 'levers'];
let hwChecks = store.get('coding-misk-hw-checks', 'keys'); if (!HW_CHECKS.includes(hwChecks)) hwChecks = 'keys';
let hwAmber = store.get('coding-misk-hw-amber', false) === true;
const setHwChecks = v => { hwChecks = HW_CHECKS.includes(v) ? v : 'keys'; store.set('coding-misk-hw-checks', hwChecks); syncAll(); };
const setHwAmber = on => { hwAmber = !!on; store.set('coding-misk-hw-amber', hwAmber); syncAll(); };
// the ☰ panel's theme tiles (theme-alu D14), the same component as Settings → Appearance; the names translate in renderStatic
$('#ui-menu-tiles').outerHTML = themeTiles({ attr: 'data-uitheme', cur: ui, t, labelledby: 'ui-menu-theme', i18n: true }).replace('class="theme-tiles"', 'class="theme-tiles" id="ui-menu-tiles"');
$$('[data-uitheme]').forEach(b => b.addEventListener('click', () => setUi(b.dataset.uitheme)));
// theme and language in a small panel opened from the top bar (header-menu D2); focus starts on the pressed theme
popPanel({ button: $('#open-menu'), panel: $('#ui-menu'), close: $('#ui-menu-close'), focus: () => $('#ui-menu [data-uitheme][aria-pressed="true"]') || $('#ui-menu [data-uitheme]') });
const setLook = l => {
  if (HIDDEN_LOOKS.includes(l)) l = 'palco'; if (!LOOKS.some(([k]) => k === l)) return;
  // the look that keeps drawing while the first video picture loads (stage-video D9)
  if (l === 'video' && look !== 'video') lookBeforeVideo = look;
  look = l; soulBase = l; store.set('coding-misk-look', l); syncAll();
  // the folders are read (and scanned once per session) only when the Video look needs them (D9)
  if (l === 'video' && svFolders) svFolders.need();
  if (stageVideo) { stageVideo.tick(); syncSvChip(); }
};
// a song's own visual, unless the listener is watching the soul; a song never sets Video, and while the user has chosen
// Video a song's own look does not replace it (stage-video D1)
const songLook = l => { if (l && l !== 'video' && look !== 'video') setLook(l); };

// a look picked while the radio plays becomes the radio's look (the stage by default; the studio, #28, is set aside)
$('#looks').addEventListener('change', e => {
  // picking another visual while the Soul display overrides the stage unplugs the cable
  const v = e.target.value;
  if (v === 'soul') return;
  if (soulOverride) soulDisplay.act('override');
  setLook(v); if (mode === 'radio' && radio && radio.on) store.set('coding-misk-radio-look', v); });
// the render menu beside the looks (widget-render-styles D8)
$('#renders').addEventListener('change', e => { render = renderOf(e.target.value); store.set('coding-misk-render', render); e.target.value = render; });
// the arrows beside the menu: the previous or next visual, round the list
$$('[data-look-step]').forEach(b => b.addEventListener('click', () => {
  const i = PICK_LOOKS.findIndex(([k]) => k === look), n = PICK_LOOKS.length;
  const v = PICK_LOOKS[((i < 0 ? 0 : i) + +b.dataset.lookStep + n) % n][0];
  if (soulOverride) soulDisplay.act('override');
  setLook(v); if (mode === 'radio' && radio && radio.on) store.set('coding-misk-radio-look', v);
}));
// the page's stage mode "Code over" (code-over-visual D2): optional, off by default; the code drawn over the stage on
// an overlay canvas, the editor left as it is; kept in full screen, remembered
function syncCodeOver() {
  const S = codeOverSettings(store.get(CO_KEY, null)), on = S.stage, w = $('#stagewrap'), c = $('#stage-over'), say = $('#say');
  w.classList.toggle('co-on', on); c.hidden = !on;
  $('#code-over-btn').setAttribute('aria-pressed', String(on));
  // the caption lane: the middle of the free side (D7)
  const mid = S.side === 'right' ? (100 - S.width) / 2 : S.side === 'left' ? (S.width + 100) / 2 : 50;
  w.style.setProperty('--co-say-x', `${mid}%`); w.style.setProperty('--co-say-w', S.side === 'whole' ? 'calc(100% - 32px)' : `${100 - S.width - 3}%`);
  if (say) say.dataset.coSide = S.side;
  coLane = { on, side: S.side, width: S.width };
  if (!on) { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); }
}
$('#code-over-btn').addEventListener('click', () => { store.set(CO_KEY, { ...codeOverSettings(store.get(CO_KEY, null)), stage: !codeOverSettings(store.get(CO_KEY, null)).stage }); syncCodeOver(); });
syncCodeOver();
// the app widgets in the editor (code-over-visual D8): redrawn after each stage frame from the playing pattern's notes
function drawEditorWidgets(cyc) {
  if (!globalThis.miskAppWidgets || !globalThis.miskAppWidgets.size || !isPlaying()) return;
  try {
    const cur = codeThemes.current, X = songAt(song, cyc);
    drawAppWidgets(awSettings(), liveNotes, cyc, widgetPalette(cur.roles), { meter: X.meter, key: X.key, lang: getLang(), render: 'normal', font: cur.family, songNotes: songNotesFor(song) }, cur.px || 14);
  } catch (e) { console.warn('[app widgets]', e); }
}
// a frame of the overlay, after each stage frame (the render pass never touches it)
const overTimes = globalThis.codingMiskOverTimes = [];
function drawStageOver(cyc) {
  const c = $('#stage-over');
  if (c.hidden) return;
  const r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2), W = Math.round(r.width * d), H = Math.round(r.height * d);
  if (!W || !H) return;
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const t0 = performance.now();
  try { video.stageOver(c, cyc, d); } catch (e) { console.warn('[code over]', e); }
  overTimes.push(performance.now() - t0); if (overTimes.length > 600) overTimes.shift();
}
$('#fs').addEventListener('click', () => {
  const w = $('#stagewrap');
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (w.requestFullscreen) w.requestFullscreen().catch(() => toast(t('fsNo')));
    else toast(t('fsNo'));
  } catch (e) { toast(t('fsNo')); }
});

function syncOutputs() {
  $('#sc-swing-o').textContent = `${Math.round((SEC().swing || 0) * 100)}%`;
}
// accordi delle progressioni nella tonalità della sezione (sono scritti in La e trasposti)
function renderProgOptions() {
  const tr = (KEYS.find(k => k[0] === secFull().key) || KEYS[4])[1];
  opts($('#prog'), Object.entries(PROGS).map(([k, v]) => [k, `${tx(v[0])} · ${v[1].map(c => chordName(c, tr)).join(' ')}`]));
}
// campi della sezione selezionata: tempo, tonalità, accordi, metro, swing
function syncSectionFields() {
  renderProgOptions();
  const sc = secFull();
  if (document.activeElement !== $('#bpm')) $('#bpm').value = sc.bpm;
  $('#key').value = sc.key; $('#prog').value = sc.chords; $('#sc-meter').value = sc.meter; $('#sc-swing').value = sc.swing;
  $('#bpm-ramp').setAttribute('aria-pressed', sc.bpmEnd != null);
  $('#bpm-end-row').hidden = sc.bpmEnd == null;
  if (sc.bpmEnd != null && document.activeElement !== $('#bpm-end')) $('#bpm-end').value = sc.bpmEnd;
  $('#sc-swing-o').textContent = `${Math.round((sc.swing || 0) * 100)}%`;
}
// the "Claude" look's transcript option beside the render menu (spoken-text-on-stage D4, C2): shown on that look only
function syncTranscript() { const b = $('#transcript'); if (!b) return; b.hidden = look !== 'claude'; b.setAttribute('aria-pressed', String(claudeTranscript())); }
$('#transcript').addEventListener('click', () => { store.set(TRANSCRIPT_KEY, !claudeTranscript()); syncTranscript(); });
// the quick switch of the stage widgets (stage-app-widgets D5): on and off in one press, the last mode kept; hidden on
// the looks the panels never go over (Monitor, Roll, the "Claude" look, the soul)
function syncWidgetsBtn() {
  const b = $('#sw-btn'); if (!b) return;
  const sw = stageSettings(store.get(SW_KEY, null));
  b.hidden = soulOverride || FULL_LOOKS.includes(look);
  b.setAttribute('aria-pressed', String(sw.layer !== 'off'));
}
$('#sw-btn').addEventListener('click', () => { store.set(SW_KEY, stageSettings(toggleLayer(stageSettings(store.get(SW_KEY, null))))); syncWidgetsBtn(); if (settingsPage) settingsPage.render(); });
// the Oscilloscope look's settings on the stage (oscilloscope-smudge D8): a button shown only with the look, a panel
// with the same controls as the Settings card; the stage reads the settings each frame, so a change shows on the next
// (the button, Close, Escape and a click outside through the shared panel helper, header-menu D1)
const oscPop = popPanel({ button: $('#osc-btn'), panel: $('#osc-panel'), close: $('#osc-panel-close'),
  onOpen: () => { $('#osc-panel-body').innerHTML = oscRows(oscSettings(store.get(OSC_KEY, null)), t, { fader: true }); $('#osc-panel').dataset.lang = getLang(); oscPanelPlace(); } });
function oscPanel(open) { if (open) oscPop.open(); else oscPop.close(); }
// the panel starts under the toolbar, wherever its rows end (one row on a desktop, two on a phone, full screen)
function oscPanelPlace() {
  const p = $('#osc-panel'), row = $('#osc-btn').closest('.hud-row'); if (!p || p.hidden || !row) return;
  const w = $('#stagewrap').getBoundingClientRect(), r = row.getBoundingClientRect();
  p.style.setProperty('--osc-top', `${Math.max(0, Math.round(r.bottom - w.top + 8))}px`);
}
window.addEventListener('resize', oscPanelPlace);
document.addEventListener('fullscreenchange', () => requestAnimationFrame(oscPanelPlace));
function syncOscBtn() {
  const b = $('#osc-btn'), p = $('#osc-panel'); if (!b || !p) return;
  const on = look === 'oscilloscope' && !soulOverride;
  b.hidden = !on;
  if (!on && !p.hidden) oscPanel(false);
  else if (!p.hidden && p.dataset.lang !== getLang()) oscPanel(true);
}
for (const ev of ['input', 'change', 'click']) $('#osc-panel-body').addEventListener(ev, e => { if (oscHandle(e, store, 'panel') && ev === 'click') oscSync($('#osc-panel-body'), store); });
document.addEventListener(OSC_EVENT, e => { if (e.detail && e.detail.from !== 'panel' && !$('#osc-panel').hidden) oscSync($('#osc-panel-body'), store); });
function syncAll() {
  syncTranscript();
  syncWidgetsBtn();
  syncOscBtn();
  document.documentElement.dataset.look = look;
  $('#stagewrap').dataset.soul = soulOverride;
  $('#soul-ctl').hidden = !soulOverride;
  // the soul shows in the visual menu, locked until the Soul display is plugged into the stage
  { const o = $('#looks option[value="soul"]'); if (o) { o.disabled = !soulOverride; o.innerHTML = soulOverride ? esc(t('soulLook')) : `${esc(t('soulLook'))} ${LOCK}`; o.title = soulOverride ? '' : t('soulLockedHint'); } }
  { const a = uiAttrs(ui); document.documentElement.dataset.ui = a.ui; if (a.alu) document.documentElement.dataset.alu = a.alu; else delete document.documentElement.dataset.alu; }
  { const d = document.documentElement.dataset; if (hwChecks === 'levers') d.hwChecks = 'levers'; else delete d.hwChecks; if (hwAmber) d.hwAmber = ''; else delete d.hwAmber; }
  $$('[data-uitheme]').forEach(b => b.setAttribute('aria-pressed', ui === b.dataset.uitheme));
  syncSectionFields();
  syncTrackPanel();
  $('#looks').value = soulOverride ? 'soul' : look;
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', getLang() === b.dataset.lang));
  syncOutputs();
}

// the layouts (layouts-and-navigation D1, D2): the chosen layout, its sizes and handles; the stage bar's form (D4)
// the panels' placement (layouts-and-navigation D9): read and normalised once at start; the views of groups 4, 6 and 7
// mount their panels from it, nothing else writes it in this change
const panelPlacement = globalThis.codingMiskPanels = loadPlacement(store);
// Compose in four views (D13): the panels moved into their views, the navigation, the remembered view
composeViews = globalThis.codingMiskComposeViews = createComposeViews({ root: $('#tab-componi'), store, t, placement: panelPlacement, icons: COMPOSE_ICONS, switchIcon: NAV_SWITCH, allIcon: NAV_ALL, helpIcon: HELP_Q, help: () => GUIDE_HELP.componi || null, info: composeViewInfo });
const pageLayout = globalThis.codingMiskLayout = createLayout({ store, t, onChange: d => { document.dispatchEvent(new CustomEvent('misk-layout', { detail: d })); } });
globalThis.codingMiskStageBar = createStageBar({ bar: $('#stagebar'), more: $('#stagebar-more'), t });
// the stage hidden or shown, pinned or not, another layout: the bar measures its form again (D4)
document.addEventListener('misk-layout', () => globalThis.codingMiskStageBar.fit());
// the code column's buttons in a menu when the column is narrow (layouts-and-navigation 3.1)
globalThis.codingMiskCodeMenu = createCodeMenu({ col: $('#codecol'), btn: $('#code-more'), menu: $('#code-menu'),
  items: ['#code-follow', '#code-full', '#hand-save', '#hand-from-wrap', '#share', '#copy', '#save-code'].map(s => $(s)) });
// pannello del codice: largo fino al 50% dello schermo, richiudibile, a schermo intero (Esc per uscire)
{
  const col = $('#codecol');
  // the code hidden to a button, per layout (layouts-and-navigation D2; the old coding-misk-code-collapsed is read once
  // by src/layout/sizes.js and no longer written)
  const syncCollapsed = () => $('#code-collapse').setAttribute('aria-pressed', String(pageLayout.codeHidden()));
  syncCollapsed();
  $('#code-collapse').addEventListener('click', () => { pageLayout.setCodeHidden(!pageLayout.codeHidden()); syncCollapsed(); });
  document.addEventListener('misk-layout', syncCollapsed);
  const setFull = v => { col.classList.toggle('full', v); $('#code-full').setAttribute('aria-pressed', v); };
  $('#code-full').addEventListener('click', () => setFull(!col.classList.contains('full')));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && col.classList.contains('full')) setFull(false); });
  // the full-screen code ends above the player bar (its height changes with the theme and the width)
  { const pb = $('.pbar'), setH = () => document.documentElement.style.setProperty('--pbar-h', `${pb.offsetHeight}px`); setH(); if (window.ResizeObserver) new ResizeObserver(setH).observe(pb); }
  // the header's height for what sticks under it (the code column in L1, the column in L2; layouts-and-navigation D3)
  { const hd = $('header.bar'), setH = () => document.documentElement.style.setProperty('--hdr-h', `${hd.offsetHeight}px`); setH(); if (window.ResizeObserver) new ResizeObserver(setH).observe(hd); }
  // code-follow: the toggle; pressed while paused it follows at once and stays on
  followSync();
  $('#code-follow').addEventListener('click', () => {
    if (followPaused()) { followUntil = 0; followSync(); followScroll(followIdx); return; }
    if (glide) { cancelAnimationFrame(glide); glide = null; }
    followOn = !followOn; store.set('coding-misk-code-follow', followOn); followUntil = 0; followSync();
  });
  // manual scrolling of the panel starts the pause; the app's own glide sets scrollTop and listens to none of these
  const eh = $('#edhost'), SCROLL_KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'];
  eh.addEventListener('wheel', followPause, { passive: true });
  eh.addEventListener('touchmove', followPause, { passive: true });
  eh.addEventListener('keydown', e => { if (SCROLL_KEYS.includes(e.key)) followPause(); });
  eh.addEventListener('pointerdown', e => { if (e.target === eh && e.offsetX >= eh.clientWidth) followPause(); });
}

// tab
const TABS = ['componi', 'brani', 'decode', 'playlist', 'impostazioni', 'generi', 'radio', 'artisti', 'stili', 'guida', 'lezioni', 'suoni', 'voci', 'pattern', 'riferimenti'];
let cards = [];
// two modes (#42): Listen to make and hear music, Groove Lab for its material and for learning
const APP_MODES = { ascolta: ['componi', 'brani', 'decode', 'playlist', 'radio'], lab: ['artisti', 'stili', 'generi', 'suoni', 'voci', 'pattern', 'guida', 'lezioni', 'riferimenti'] };
const modeOf = tab => Object.keys(APP_MODES).find(m => APP_MODES[m].includes(tab)) || null;
let modeTabs = store.get('coding-misk-mode-tabs', {});
if (!modeTabs || typeof modeTabs !== 'object') modeTabs = {};
function setMode(m) {
  $$('.mode-btn').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  $$('.tab').forEach(b => { b.hidden = !!m && b.dataset.modeOf !== m; });
}
// the Groove Lab's nine views on the section navigation (layouts-and-navigation D3, D6, D7): the form the navigation
// setting gives (Automatic: the index with the tab at least 760 px wide, tabs below), the last view remembered in
// coding-misk-section-views (the old remembered Groove Lab tab read the first time), a grey counter where the app
// knows how many things a view holds
let sectionViews = normalizeViews(store.get(VIEWS_KEY, null));
const LAB_NAMES = { artisti: 'tabArtisti', stili: 'tabStili', generi: 'tabGeneri', suoni: 'tabSuoni', voci: 'tabVoci', pattern: 'tabPattern', guida: 'tabGuida', lezioni: 'tabLezioni', riferimenti: 'tabRiferimenti' };
const labView = () => viewToOpen(sectionViews, 'lab', APP_MODES.lab, modeTabs.lab);
function labCount(id) {
  try {
    if (id === 'artisti') return artistsTab ? artistsTab.usable().length : null;
    if (id === 'stili') return allStyles().length;
    if (id === 'generi') return new Set(allStyles().map(r => r.genre || 'experimental')).size;
    if (id === 'voci') return phr ? phr.items.length : null;
    if (id === 'pattern') return savedPatterns(store.get(PATTERNS_KEY, [])).length;
    if (id === 'guida') return guideMod ? guideMod.GUIDE.length : null;
    if (id === 'lezioni') return LESSONS.length;
    if (id === 'riferimenti') return REFS.length;
  } catch (e) { /* a tab not built yet */ }
  return null;
}
const labNav = createNav({
  host: $('#lab-nav'), section: 'lab', label: () => t('labTabs'), store, t, switchIcon: NAV_SWITCH, allIcon: NAV_ALL,
  measure: () => $('#main'), helpIcon: HELP_Q,
  // the open view's Guide card (none on the Guide itself, ui-polish-help-voices-complexity D1)
  help: () => { const v = modeOf(curTab) === 'lab' ? curTab : labView(); return v === 'guida' ? null : GUIDE_HELP[v] || null; },
  views: () => APP_MODES.lab.map(id => { const n = labCount(id); return { id, name: t(LAB_NAMES[id]), icon: LAB_ICONS[id], panel: `tab-${id}`, count: n || null, countTip: n ? t(`labCount:${id}`, { n }) : '', attrs: { 'data-tab': id, 'data-mode-of': 'lab' } }; }),
  current: () => (modeOf(curTab) === 'lab' ? curTab : labView()),
  onSelect: id => showTab(id),
  onForm: f => { $('#main').dataset.labNav = f; },
});
$$('.mode-btn').forEach(b => b.addEventListener('click', () => { const m = b.dataset.mode, last = m === 'lab' ? labView() : modeTabs[m]; showTab(APP_MODES[m].includes(last) ? last : APP_MODES[m][0]); }));
function showTab(name) {
  // (the help popover belongs to the section it was opened in)
  if (globalThis.codingMiskHelpPop) globalThis.codingMiskHelpPop.close();
  // the pattern preview belongs to Compose (pattern-preview D4)
  if (name !== 'componi' && preview) preview.stop();
  // and the FM lab's to the Sounds tab (fm-groove-lab D3)
  if (name !== 'suoni' && labPreview) labPreview.stop();
  const m = modeOf(name);
  if (m) { setMode(m); modeTabs[m] = name; store.set('coding-misk-mode-tabs', modeTabs); }
  else $$('.mode-btn').forEach(b => b.setAttribute('aria-pressed', false));
  if (m === 'lab') { sectionViews = { ...normalizeViews(store.get(VIEWS_KEY, null)), lab: name }; store.set(VIEWS_KEY, sectionViews); }
  $('#lab-nav').hidden = m !== 'lab';
  $('#main').classList.toggle('lab-on', m === 'lab');
  $$('.tab').forEach(x => x.setAttribute('aria-selected', x.dataset.tab === name));
  for (const id of TABS) $('#tab-' + id).hidden = id !== name;
  if (name === 'brani' && cards.length) renderSongs();
  if (name === 'suoni') renderSounds();
  if (name === 'lezioni' && !builtTabs.has('lezioni')) renderLessons();
  if (name === 'riferimenti' && !builtTabs.has('riferimenti')) renderRefs();
  if (name === 'guida' && !builtTabs.has('guida')) loadGuide().then(() => { if (!builtTabs.has('guida')) renderGuide(); }, () => {});
  // the Patterns tab: shown, or closed (its new parts that were not saved go)
  if (name === 'pattern' && patternsTab) patternsTab.render();
  else if (curTab === 'pattern' && patternsTab) patternsTab.closed();
  curTab = name;
  if (name === 'radio' && radio) radio.render();
  if (name === 'decode') { if (decodeTab) decodeTab.render(); else loadDecode().catch(() => {}); }
  if (name === 'playlist' && playlistsTab) playlistsTab.render();
  if (name === 'impostazioni') {
    if (settingsPage) settingsPage.render();
    else loadSettings().then(p => { if (curTab === 'impostazioni') p.render(); }, () => {});
    if (svFolders) svFolders.rescan();
  }
  if (name === 'generi' && genresTab) genresTab.render();
  if (name === 'voci') { if (voicesTab) voicesTab.render(); else loadVoices().then(v => { if (curTab === 'voci') v.render(); }, () => {}); }
  $('#open-settings').setAttribute('aria-pressed', name === 'impostazioni');
  if (name !== 'impostazioni') prevTab = name;
  if (name === 'stili' && stylesTab) stylesTab.render();
  if (name === 'artisti' && artistsTab) artistsTab.render();
// for the browser checks (tools/check-radio.cjs)
globalThis.codingMiskRadio = radio;
  store.set('coding-misk-tab', name);
  if (m === 'lab') labNav.render();
  pageHeading(name);
}
$$('.head-tabs .tab').forEach(tb => tb.addEventListener('click', () => showTab(tb.dataset.tab)));
// the page's one h1 (controls-polish D5): hidden on screen, it names the open tab for screen readers
function pageHeading(name = curTab) {
  const h = $('#page-h1'), b = $(`.tab[data-tab="${name}"]`) || $(`.snav-item[data-tab="${name}"] .snav-name`);
  if (h) h.textContent = !name ? 'coding-misk' : `coding-misk · ${name === 'impostazioni' ? t('settings') : b ? b.textContent.trim() : name}`;
}
// arrow keys on every row of tabs and on the two mode buttons (controls-polish D5): Left / Right open the previous /
// next visible tab, Home / End the first / last; the row may draw itself again on the click, so focus goes to the
// element with the same data attribute afterwards
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  const row = e.target.closest && e.target.closest('[role="tablist"], .modes'); if (!row) return;
  const ITEM = '[role="tab"], .mode-btn', items = [...row.querySelectorAll(ITEM)].filter(x => !x.hidden && !x.disabled && x.offsetParent !== null);
  const cur = e.target.closest(ITEM), i = items.indexOf(cur); if (i < 0 || items.length < 2) return;
  e.preventDefault();
  const j = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
  const next = items[j], attr = [...next.attributes].find(a => a.name.startsWith('data-') && !a.name.startsWith('data-i18n') && a.name !== 'data-ico');
  next.click();
  const again = next.isConnected || !attr ? next : document.querySelector(`[${attr.name}="${CSS.escape(attr.value)}"]`);
  if (again) again.focus();
});

// ---------- guide (#48) ----------
// one card per feature (src/guide.js); "Show me" opens the feature and flashes its control; a "?" next to each
// tab's intro opens the card of that tab
const MODE_NAME = { ascolta: 'modeListen', lab: 'modeLab' };
let guideMod = null;
const loadGuide = () => lazyMod('guide', () => import('./guide.js'), $('#guide')).then(m => (guideMod = m));
function renderGuide() {
  if (!guideMod) return;
  const { GUIDE, guideText } = guideMod;
  builtTabs.add('guida');
  const row = (k, v) => (v ? `<dt>${esc(t(k))}</dt><dd>${guideText(tx(v))}</dd>` : '');
  const part = p => `<div class="g-sub" id="g-${p.id}"><h4>${esc(tx(p.title))}</h4><dl class="g-row">${row('guideWhat', p.what)}${row('guideHow', p.how)}${row('guideKnow', p.know)}</dl></div>`;
  const scope = c => (c.scope ? `<div class="g-sub"><h4>${esc(t('guideScope'))}</h4><div class="g-scope-wrap"><table class="g-scope"><tr><th>${esc(t('guideScopeWhat'))}</th><th>${esc(t('guideScopeNow'))}</th><th>${esc(t('guideScopeNext'))}</th></tr>${c.scope.map(r => `<tr><td>${esc(tx(r.what))}</td><td>${esc(tx(r.now))}</td><td>${esc(tx(r.next))}</td></tr>`).join('')}</table></div></div>` : '');
  $('#guide').innerHTML = `<div class="g-index">${GUIDE.map(c => `<button class="chip" data-g-chip="${c.id}">${esc(tx(c.title))}</button>`).join('')}</div>
    <div class="g-cards">${GUIDE.map(c => `<article class="card g-card" id="g-${c.id}">
      <h3>${esc(tx(c.title))}${c.mode ? `<span class="g-mode">${esc(t(MODE_NAME[c.mode]))}</span>` : ''}</h3>
      <dl class="g-row">${row('guideWhat', c.what)}${row('guideHow', c.how)}${row('guideKnow', c.know)}</dl>
      ${(c.parts || []).map(part).join('')}${scope(c)}
      <div class="g-actions"><button class="btn" data-g-show="${c.id}">${iconLabel(TARGET, t('guideShow'))}</button></div>
    </article>`).join('')}</div>`;
}
function flash(el) { if (!el) return; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('g-flash'); setTimeout(() => el.classList.remove('g-flash'), 2000); }
function openGuide(id) { showTab('guida'); loadGuide().then(() => requestAnimationFrame(() => flash($('#g-' + id))), () => {}); }
function showFeature(id) {
  const c = guideMod && guideMod.GUIDE.find(x => x.id === id); if (!c) return;
  if (c.tab && c.tab !== 'impostazioni') showTab(c.tab);
  // a card of a whole mode (the section navigation): that mode opens on its last view when the control is hidden
  else if (!c.tab && c.mode && c.show && $(c.show) && $(c.show).hidden) { const mb = $(`.mode-btn[data-mode="${c.mode}"]`); if (mb) mb.click(); }
  // a control inside Settings: the page opens on its section (settings-index D9)
  const inSettings = c.tab === 'impostazioni' && c.show && c.show.startsWith('#set-');
  if (inSettings && $('#tab-impostazioni').hidden) showTab('impostazioni');
  // (Settings loads on first use, lazy-load: its section opens once the module is there)
  if (inSettings) afterSettings(() => setTimeout(() => flash(settingsCard(c.show)), 60));
  else {
    // a Compose part: the view that holds it first (layouts-and-navigation D13, task 7.3)
    if (c.tab === 'componi' && composeViews && c.show) composeViews.reveal(c.show);
    setTimeout(() => flash($(c.show)), 60);
  }
}
$('#guide').addEventListener('click', e => {
  const chip = e.target.closest('[data-g-chip]'); if (chip) { const el = $('#g-' + chip.dataset.gChip); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
  const sh = e.target.closest('[data-g-show]'); if (sh) showFeature(sh.dataset.gShow);
});
// the section's help (ui-polish-help-voices-complexity D1, D2): Radio, Compose, the Groove Lab and Settings have the
// icon at the end of their navigation; Songs, Playlists and Decode have no navigation row, so the same icon (same look,
// .snav-help) stands at the top right of the section's head row (fix-30, un1): the intro's row, or Decode's strip with
// a file (data-own, drawn by src/decode/tab.js). Every one opens the help popover; the Guide's texts load on first use.
const helpCard = tab => GUIDE_HELP[tab];
const HELP_INLINE = ['brani', 'playlist', 'decode'];
const helpBtn = (id, own = false) => `<button type="button" class="snav-help btn icon sec-help" data-g-help="${id}"${own ? ' data-own' : ''} aria-haspopup="dialog" aria-expanded="false" title="${esc(t('helpSection'))}" aria-label="${esc(t('helpSection'))}">${HELP_Q}</button>`;
globalThis.codingMiskHelpBtn = helpBtn;
function ensureHelp(tab) {
  const sec = $('#tab-' + tab), id = helpCard(tab);
  if (!sec || !id) return;
  const own = sec.querySelector('.sec-help[data-own]'), head = sec.querySelector(':scope > .sec-help:not([data-own])');
  // (Decode's strip has its own; the head's icon then goes)
  if (own) { if (head) head.remove(); sec.classList.remove('has-sec-help'); return; }
  if (head || !sec.querySelector(':scope > .intro')) return;
  sec.classList.add('has-sec-help');
  sec.insertAdjacentHTML('afterbegin', helpBtn(id));
}
for (const tab of HELP_INLINE) { const sec = $('#tab-' + tab); if (sec) { new MutationObserver(() => ensureHelp(tab)).observe(sec, { childList: true, subtree: true }); ensureHelp(tab); } }
const helpPop = globalThis.codingMiskHelpPop = createHelpPop({ t, tx, load: loadGuide, openGuide, linkIcon: TARGET, closeIcon: CROSS });

// ---------- Strudel lessons ----------
function renderLessons() {
  builtTabs.add('lezioni');
  $('#lessons').innerHTML = LESSONS.map((l, i) => {
    const [title, text, tryit] = tx(l);
    return `<article class="card lesson">
      <div class="step-n">${String(i + 1).padStart(2, '0')} / ${LESSONS.length}</div>
      <h3>${esc(title)}</h3><p>${esc(text)}</p>
      <pre><code>${esc(l.code)}</code></pre>
      <p class="try">${t('tryIt')} ${esc(tryit)}</p>
      <div><button class="btn primary" data-lesson="${i}">${iconLabel(PLAY, t('loadPlay'))}</button></div>
    </article>`;
  }).join('');
}
$('#lessons').addEventListener('click', e => {
  const b = e.target.closest('[data-lesson]'); if (!b) return;
  const l = LESSONS[+b.dataset.lesson];
  loadFree(l.code, { kind: 'lesson', get name() { return tx(l)[0]; } });
});

// ---------- brani ----------
// the card's tempo, bars and length: the length as its own profile plays it (cardLen), the timeline as written
const songLenText = c => { const L = cardLen(c); return t('songMeta', { bpm: c.p.meta.bpmLabel, bars: L.bars, time: clock(L.seconds) }); };
function songCard(c, i) {
  const { tr, p } = c, m = p.meta, L = cardLen(c), composed = tr.kind === 'composed';
  const ticks = Array.from({ length: Math.max(0, Math.floor(m.bars / 4) - 1) }, (_, k) => `<i style="left:${(k + 1) * 4 / m.bars * 100}%"></i>`).join('');
  const sg = songOf(c), kind = kindOf(sg), own = composed && !isBuiltin(tr.id);
  return `<article class="card lesson song" data-song-card="${i}" data-song-id="${esc(tr.id)}">
    <div class="song-head"><span class="badge kind-${kind}">${t(`k:${kind}`)}</span>${sg.mine ? `<span class="badge">${t('mine')}</span>` : ''}${sg.buildStyle === 'crescendo' ? `<span class="badge build-badge" title="${esc(t('fBuilds'))}">${esc(t('b:crescendo'))}</span>` : ''}
      ${composed && trialOf(tr) ? `<span class="cfg-trial"><span class="badge cfg-changed">${esc(t('configChanged'))}</span><button class="chip small cfg-reset" data-act="cfg-reset" title="${esc(t('configBackTip'))}" aria-label="${esc(t('configBackLbl'))}">${RESET_CONFIG}</button></span>` : ''}
      <span class="song-meta"><span class="song-len">${esc(songLenText(c))}</span>${tr.created ? ` · ${esc(t('cardCreated', { d: new Date(tr.created).toLocaleDateString(getLang() === 'it' ? 'it-IT' : 'en-GB') }))}` : ''}</span>${songsView.starButton(tr.id)}</div>
    <h3>${esc(tr.title)}</h3>
    ${tr.style ? `<p>${esc(tx(tr.style))}</p>` : ''}
    ${tr.version && tr.from ? `<p class="note">${esc(t('versionOf', { title: tr.fromTitle || tr.from }))}</p>` : ''}
    ${(() => { const vs = user.codeSongs.filter(v => v.from === tr.id); return vs.length ? `<div class="song-versions"><span class="lbl">${esc(t('versions'))}</span> ${vs.map(v => `<button class="chip small" data-version="${esc(v.id)}">v${v.version}</button>`).join(' ')}</div>` : ''; })()}
    <div class="song-tags">${songsView.tagsHtml(sg)}${own ? ` <button class="chip small" data-act="tags" aria-expanded="false">${t('tagsEdit')}</button>` : ''}</div>
    ${own ? '<div class="song-tags-edit" hidden></div>' : ''}
    <div class="timeline" data-tl="${i}">
      ${m.sections.map(sec => `<button class="sec${/drop/i.test(sec.key) ? ' drop' : ''}" style="flex:${sec.len}" data-seek="${sec.start}" title="${esc(t('barsRange', { a: sec.start + 1, b: sec.start + sec.len }))}" aria-label="${esc(t('seekAria', { name: sec.label, bar: sec.start + 1 }))}">${esc(sec.label)}</button>`).join('')}
      <span class="ticks">${ticks}</span><span class="head"></span>
    </div>
    <div class="songbar">
      <span class="btn-cluster">
        <button class="btn primary" data-act="play">${iconLabel(PLAY, t('songPlay'))}</button>
        <button class="btn" data-act="pause" hidden></button>
        <button class="btn" data-act="stop" hidden>${iconLabel(STOP, t('stop'))}</button>
      </span>
      ${outCombo(`<button class="btn" data-act="export" data-export="${esc(tr.id)}">${iconLabel(EXPORT, t('exportWav'))}</button>`)}
      ${composed ? `<button class="btn" data-frag="${esc(tr.id)}" title="${esc(t('fragTip'))}">${iconLabel(SCISSORS, t('fragBtn'))}</button>` : ''}
      <span class="btn-cluster">
        <button class="btn" data-act="playlist" aria-expanded="false">${t('addToPlaylist')}</button>
        ${composed && continuable(tr) ? `<button class="btn" data-act="radio" title="${esc(t('continueRadioTip'))}">${iconLabel(RADIO, t('continueRadio'))}</button>` : ''}
        ${composed ? `<button class="btn" data-act="open">${t('openInCompose')}</button>` : `<button class="btn" data-act="code">${t('editCode')}</button>${user.code[tr.id] && !tr.version ? `<button class="btn danger" data-act="restore">${t('restoreOrig')}</button>` : ''}`}
      </span>
      <span class="time">${t('songTime', { t: '0:00', total: clock(L.seconds), bar: 1, bars: L.bars })}</span>
      <label class="loop"><input type="checkbox" data-loop="${i}"> ${t('loopSection')}</label>
    </div>
    ${m.sections.length > 1 ? `<div class="trans"><span class="lbl">${t('transitions')}</span>
      ${m.sections.slice(1).map((sec, k) => `<button class="chip" data-seek="${Math.max(0, sec.start - 2)}">${esc(m.sections[k].label)} → ${esc(sec.label)}</button>`).join('')}
    </div>` : ''}
    <button class="song-del" data-act="delete" title="${esc(t('songDeleteTip'))}" aria-label="${esc(t('songDeleteAria', { title: tr.title }))}">${BIN}</button>
  </article>`;
}
// a card as a song for search and filters (#34): kind, tags, whether it is the user's
function isMine(tr) { return tr.kind === 'composed' ? !isBuiltin(tr.id) || user.tracks.some(u => u.id === tr.id) : !!user.code[tr.id] || !!tr.version; }
function songOf(c) {
  const { tr, p } = c;
  // songs generated before #34 have no origin: their id still tells
  return { id: tr.id, title: tr.title, style: tr.style, tags: tr.tags, origin: tr.origin || (/^endless-/.test(tr.id) ? 'endless' : undefined), code: tr.kind !== 'composed', build: tr.kind === 'composed' && hasBuild(tr), buildStyle: tr.buildStyle, created: tr.created,
    mine: isMine(tr), bpm: parseFloat(p.meta.bpmLabel) || 0, seconds: cardLen(c).seconds };
}
// every style, built-in and the user's (also the invalid ones), for tag names and filters
function allStyles() { return [...BUILTIN_STYLES, ...((stylesTab && stylesTab.mine) || []).filter(r => r && r.id && !BUILTIN_STYLES.some(b => b.id === r.id))]; }
// playlists (#36): favourites are the first one; the queue plays a playlist song after song
const playlists = createPlaylistStore(store);
let queue = null, shuffleOn = !!store.get('coding-misk-shuffle', false), repeatMode = REPEATS.includes(store.get('coding-misk-repeat', 'off')) ? store.get('coding-misk-repeat', 'off') : 'off';
const cardIndex = id => libraryCards().findIndex(c => c.tr.id === id);
// starts a song of the library by id (as its card's play button); false when it cannot start.
// In a playlist with mix on, a saved song starts the mix stream instead
function playById(id) {
  // a radio session (#38): with Mix, its songs join the stream; else the radio replays it, then the queue moves on
  if (isSession(id)) {
    if (mixOn && queue && repeatMode !== 'one' && mixParts(id)) return startMix(id);
    const s = playlists.session(id); if (!s || !radio) return false;
    mixS = null;
    radio.playSession(s, { onEnd: () => { if (!advanceFrom(id)) stop(); } });
    return true;
  }
  const i = cardIndex(id);
  if (i < 0) return false;
  if (mixOn && queue && repeatMode !== 'one' && mixSong(id)) return startMix(id);
  mixS = null;
  startCard(i, 0);
  return true;
}

// ---------- playlist mix (#23) ----------
// Two saved songs on one timeline, the next one mixed in under the end of the one playing; when it comes on
// air the window moves on, as in the radio. Code songs and the end of the queue stop the stream with a cut.
let mixOn = !!store.get('coding-misk-playlist-mix', false), mixS = null, mixN = 0;
const barsOfSong = sg => sg.sections.reduce((a, x) => a + x.bars, 0);
// each saved song plays with the profile it has alone (radio-profiles D2 without the radio's forced profile): its own,
// configuration, or its trial (song-own-settings); a growing one is its grown build, with the controls it has alone
// (kept in mixCtl, by song object)
const mixCtl = new WeakMap();
function mixSong(id) {
  const c = libraryCards().find(x => x.tr.id === id); if (!c || c.tr.kind !== 'composed') return null;
  const lv = liveOf(c.tr), g = lv.on && lv.style === 'crescendo' ? crescendoOf(c.tr) : null;
  if (!g) { const { kind, ...sg } = c.tr; return absoluteClips(clone(sg)); }
  const { kind, ...gs } = clone(g), out = absoluteClips(gs);
  out.onAir = { profile: controlsProfile(lv.ctl), from: 0, free: lv.ctl.duration === 'free', mix: true };
  mixCtl.set(out, clone(lv.ctl));
  return out;
}
// the songs an item brings to the mix: a saved song, or the songs of a radio session (frozen, or rebuilt as heard)
const sessionSongs = new Map();
function mixParts(id) {
  if (!isSession(id)) { const sg = mixSong(id); return sg ? [sg] : null; }
  const s = playlists.session(id); if (!s || !radio) return null;
  // (a session's grown songs keep the controls they had on air: the Compose ones of a song 0, the Custom ones, else the
  // profile's own on air)
  if (!sessionSongs.has(id)) sessionSongs.set(id, (s.frozen || radio.rebuild(s.recipe, s.count)).map(x => {
    const sg = absoluteClips(clone(x.song)), g = x.grown;
    if (sg.onAir && g && (g.controls || g.custom)) mixCtl.set(sg, clone(g.controls || customControls(g.custom)));
    return sg;
  }));
  return sessionSongs.get(id);
}
// ---------- a playlist's song in Compose (playlist-open-in-compose) ----------
// the songs of a session for its menu (D2): [{ title, artist, seconds | null }]; stored when frozen, else the songs the
// mix rebuilt, else a quick rebuild without the growth (the same titles and artists, no length)
const songSecs = sg => (sg.sections || []).reduce((a, x) => a + x.bars * 240 / (((x.bpm || 120) + (x.bpmEnd ?? x.bpm ?? 120)) / 2), 0);
function sessionList(id) {
  const s = playlists.session(id); if (!s || !radio) return [];
  if (s.frozen) return s.frozen.map(x => ({ title: x.song.title, artist: x.artist || '', seconds: songSecs(x.song) }));
  const heard = sessionSongs.get(id);
  return radio.rebuild({ ...s.recipe, growth: undefined }, s.count).map((x, i) => ({ title: x.song.title, artist: x.artist || '', seconds: heard && heard[i] ? songSecs(heard[i]) : null }));
}
// a saved song opens as the Songs tab opens it (D1); one song of a session as the Radio's Open in Compose opens the song
// on air (D2): the song as the director wrote it, with the profile it played with, a copy. What plays stops (D4); the
// playlist and the session never change
async function openFromPlaylist(id, index = 0) {
  if (!isSession(id)) { const i = libraryCards().findIndex(c => c.tr.id === id); if (i < 0) return; await stop(); openCard(i); return; }
  const s = playlists.session(id); if (!s || !radio) return;
  const i = Math.max(0, Math.min(s.count - 1, index | 0));
  // (only up to the chosen song; a frozen session keeps its stored song: a grown one opens as the director wrote it when
  // the rebuild still gives the same grown song, else as heard, written out in Classic)
  // (a Live coder song takes a second or two to grow: the toast says so first, painted before the work)
  const upTo = async () => { toast(t('plOpening')); await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); return radio.rebuild(s.recipe, i + 1, null, { plain: true, only: i })[i]; };
  let item;
  if (s.frozen) {
    const f = s.frozen[i]; if (!f) return;
    if (f.song.onAir) {
      const fresh = await upTo();
      if (!fresh || !fresh.plain || JSON.stringify(fresh.song) !== JSON.stringify(f.song)) {
        const { onAir, ...sg } = clone(f.song);
        await radio.openInCompose({ ...sg, config: { profile: 'classic', live: false } });
        toast(t('plOpenedHeard', { title: sg.title })); return;
      }
      item = { ...f, plain: fresh.plain };
    } else item = f;
  } else item = await upTo();
  if (!item) return;
  const sg = radio.composeCopy(item); if (!sg) return;
  await radio.openInCompose(sg);
  if (T.id !== sg.id) return;
  toast(t(!s.frozen && sessionOutdated(s, APP_VERSIONS) ? 'plOpenedOld' : 'plOpened', { title: sg.title }));
}
const mixActive = () => !!(mixS && song && song === mixS.p);
// the song after the last one of the window, from the queue, mixed in when it is a saved song
function extendMix() {
  if (mixS.items.length > 1) return;
  const last = mixS.items[0];
  let next = null;
  if (last.part + 1 < last.parts.length) next = { id: last.id, parts: last.parts, part: last.part + 1 };
  else { const id = queue && queue.peek(), parts = id && mixParts(id); if (parts) next = { id, parts, part: 0 }; }
  if (!next) return;
  const sg = next.parts[next.part];
  last.transition = playlistTransition(last.song, sg);
  mixS.items.push({ ...next, song: sg, n: ++mixN, start: last.start + last.bars - overlapOf(last.transition), bars: barsOfSong(sg) });
}
function mixPlayable() {
  const w = windowSong(mixS.items.map(x => ({ song: x.song, n: x.n, start: x.start, transition: x.transition })));
  const first = mixS.items[0], W = { ...w, id: `mix-${first.id}`, title: first.song.title, kind: 'composed' };
  // a window of Classic songs plays as before; with a grown song, each song in its own view, as the radio does (the next
  // one hidden when it grows), radio-profiles D2
  const prof = x => (x.song.onAir ? x.song.onAir.profile : 'classic');
  if (mixS.items.every(x => prof(x) === 'classic')) return playable(W);
  return radioPlayable(W, mixS.items.map((x, i) => ({ n: x.n, prefix: `s${x.n}-`, start: x.start, song: x.song, title: x.song.title, profile: prof(x), custom: mixCtl.has(x.song),
    ctl: mixCtl.get(x.song) || (x.song.onAir ? airControls(prof(x), x.song.onAir.free) : resolveProfile('classic')), show: i === 0 ? 'air' : prof(x) === 'classic' ? 'visible' : 'hidden' })));
}
function startMix(id) {
  const parts = mixParts(id), sg = parts && parts[0];
  if (!sg) return false;
  mixS = { items: [{ id, parts, part: 0, song: sg, n: ++mixN, start: 0, bars: barsOfSong(sg) }] };
  extendMix();
  mixS.p = mixPlayable();
  songLook(sg.look);
  playSong(mixS.p, 0, 'free');
  return true;
}
// every frame while the mix plays: the next song comes on air at the end of the current one
function mixTick(cyc) {
  if (!mixActive() || hand || resumeTo !== null) return;
  const cur = mixS.items[0];
  if (mixS.items.length < 2 || cyc < cur.start + cur.bars) return;
  // the queue moves on when an item ends (a session moves on after its last song)
  if (queue && mixS.items[1].id !== cur.id) queue.next({ auto: true });
  mixS.items.shift(); extendMix();
  const p = mixPlayable(), fresh = !!(p.air || mixS.p.air);
  mixS.p = p; song = p; typing = null; built = buildSteps(p.build).filter(x => x.at <= Math.floor(cyc)).length;
  // (songs shown one by one, radio-profiles D2: the new song on air appears whole now, in its own view)
  if (fresh) { ed.setCode(codeNow(p, Math.floor(cyc))); ed.evaluate(); }
  warmVoices(p); source = { kind: 'song', name: p.title, id: p.id }; renderSource();
  songLook(mixS.items[0].song.look);
  pbLast = '';
}
// plays a playlist (or a list of ids) from a song: ids in order, name for the player bar
function playQueue(listId, ids, startId = null) {
  const pl = playlists.get(listId), name = pl ? songsView.listName(pl) : '';
  queue = createQueue({ ids, start: startId, shuffle: shuffleOn, repeat: repeatMode, exists: id => (isSession(id) ? !!playlists.session(id) : cardIndex(id) >= 0), name, listId });
  if (!queue.current || !playById(queue.current)) { queue = null; toast(t('plEmpty')); }
  pbLast = '';
}
// end of a song: the next one of the queue, the same one again (repeat one), or nothing
function advance() { return advanceFrom(currentSongId()); }
function advanceFrom(id) {
  if (queue && queue.current === id) { const next = queue.next({ auto: true }); return next !== null && playById(next); }
  if (repeatMode === 'one' && id !== null) return playById(id);
  return false;
}
const songsView = createSongsView({ bar: $('#songs-bar'), list: $('#songs'), t, tx, esc, store, styles: allStyles, playlists, toast,
  trash: { list: () => trashList(user), daysLeft: e => daysLeft(e, new Date()), date: iso => new Date(iso).toLocaleDateString(getLang() === 'it' ? 'it-IT' : 'en-GB'),
    restore: restoreFromTrash, forget: forgetFromTrash, empty: emptyTheTrash, purge: purgeOld },
  onPlayList: (listId, ids) => playQueue(listId, ids), onChange: () => queueCardLengths() });
playlistsTab = createPlaylistsTab({ root: $('#tab-playlist'), t, esc, clock, playlists, confirmTwice, toast,
  songs: () => [...libraryCards().map(c => ({ id: c.tr.id, title: c.tr.title, kind: kindOf(songOf(c)), seconds: cardLen(c).seconds })),
    ...playlists.all.flatMap(l => l.songs).filter(isSession).map(id => { const s = playlists.session(id); return s && { id, title: s.title, kind: 'session', seconds: 0, count: s.count, frozen: !!s.frozen, old: sessionOutdated(s, APP_VERSIONS) }; }).filter(Boolean)],
  video: id => exportSession(id),
  freeze: id => { const s = playlists.session(id); if (!s || !radio) return; playlists.freeze(id, radio.rebuild(s.recipe, s.count)); sessionSongs.delete(id); toast(t('plFrozen')); },
  sessionOf: id => playlists.session(id),
  canOpen: id => (isSession(id) ? !!playlists.session(id) : libraryCards().some(c => c.tr.id === id && c.tr.kind === 'composed')),
  sessionList: id => sessionList(id), openInCompose: (id, index) => openFromPlaylist(id, index),
  play: (listId, ids, startId) => playQueue(listId, ids, startId),
  userSong: id => user.tracks.find(u => u.id === id) || null,
  newSongId: () => { let id; do id = 'u-' + Date.now().toString(36) + Math.floor(Math.random() * 1e4); while (user.tracks.some(u => u.id === id)); return id; },
  addSongs: list => { if (!list.length) return; user.tracks.push(...list.map(x => stamp(clone(x)))); saveLibrary(); cards = []; renderSongs(); },
  onChange: () => { if (!$('#tab-brani').hidden) { songsView.renderBar(); songsView.apply(); } } });
// ---------- the Decode tab (track-to-code) ----------
// the decoded track plays on Strudel's clock (D12): the tab gives the cycle and the code of the moment, the player starts
// the scheduler there and answers with the audio time of that cycle, where the tab starts the original
// (its code loads on first open, lazy-load D1: the backup's Decode records load it too)
const loadDecode = () => lazyMod('decode', () => import('./decode/tab.js'), $('#tab-decode')).then(m => { if (!decodeTab) makeDecodeTab(m.createDecodeTab); return decodeTab; });
function makeDecodeTab(createDecodeTab) {
decodeTab = createDecodeTab({ root: $('#tab-decode'), app: {
  t, esc, toast, confirmInline,
  ctx: () => { initAudioOnce(); return globalThis.getAudioContext(); },
  output: () => { try { const c = globalThis.getSuperdoughAudioController && globalThis.getSuperdoughAudioController(); return c && c.output; } catch (e) { return null; } },
  mode: () => mode,
  othersPlaying: () => isPlaying() && mode !== 'decode',
  lang: getLang, files: () => customFiles, cols: codeCols, widgets: cwSettings,
  stopOthers: () => { if (radio && radio.on) radio.stopped(); if (preview) preview.stop(); if (isPlaying() && mode !== 'decode') { paused = null; ed.stop(); } },
  play: decodePlay,
  swap: w => { decodeSwap = w; },
  controller: () => { try { return globalThis.getSuperdoughAudioController && globalThis.getSuperdoughAudioController(); } catch (e) { return null; } },
  // Open in Compose (D15): the decoded song becomes a song of the user's and opens in Compose
  openInCompose: s => {
    const tr = stamp({ ...clone(s) }, true);
    user.tracks.push(tr); saveLibrary(); renderSongs();
    // (the toast's button opens the copy already saved, not a second one, fix-32)
    const open = (confirmed = false) => {
      if (!loadTrack({ ...tr, kind: 'composed' }, () => open(true), confirmed)) return false;
      if (mode !== 'track') backToTrack(); else if (ed && !isPlaying()) ed.setCode(compiled.code);
      showTab('componi'); if (composeViews) composeViews.show('arrangement', { scroll: false }); toast(t('dcOpened'));
      return true;
    };
    return open();
  },
  outCombo, exportJob: decodeExportJob, exportDecode, openFragments: (source, anchor) => { if (!fragMenu || fragMenu.source !== source) openFragMenu(source, anchor); },
  stopCode: () => { decodeNext = null; decodeSwap = null; typing = null; if (ed && mode === 'decode') ed.stop(); },
  // a video without sound (decode-library): a placeholder in the code column, nothing evaluated, other players stopped
  showCode: (code, name, level) => {
    if (mode !== 'decode') { if (radio && radio.on) radio.stopped(); if (preview) preview.stop(); setHand(false); resumeTo = null; paused = null; if (ed) ed.stop(); }
    decodeNext = null; decodeSwap = null; typing = null; mode = 'decode';
    source = { kind: 'decode', name, level: level || '' }; renderSource();
    if (ed) ed.setCode(code);
  },
  source: (name, level) => { source = { kind: 'decode', name, level }; renderSource(); },
  ended: () => { decodeNext = null; decodeSwap = null; typing = null; if (ed && mode === 'decode') ed.stop(); if (decodeRec) { decodeRec.ending = true; setTimeout(() => decodeRec && decodeRec.finish(false), 2500); } },
} });
}
Object.defineProperty(globalThis, 'codingMiskDecode', { get: () => decodeTab, configurable: true });
// for the browser checks (tools/check-decode.cjs, Open in Compose): the code of the song in Compose at a bar, as it plays
globalThis.codingMiskCompose = { codeAt: bar => (compiled && compiled.codeAt && !compiled.pending ? codeFor(compiled, bar) : null), pending: () => !!(compiled && compiled.pending), song: () => JSON.parse(JSON.stringify(T)) };
function renderSongs() {
  const composed = composedTracks().map(tr => (tr.id === T.id ? { ...tr, ...T, kind: 'composed' } : tr));
  // the cards only need the written song's meta: never grow every song for the list (a growth can take seconds)
  cards = [...composed, ...codedTracks()].map(cardOf);
  songsView.setSongs(cards.map(songOf));
  songsView.renderBar();
  $('#songs').innerHTML = cards.map(songCard).join('');
  $('#songs-hint').innerHTML = `${t('seekHint')} ${t('codedIntro')}`;
  songsView.apply();
}
// tags of one of the user's songs, edited from its card
function saveTags(id, tags) {
  const clean = Object.fromEntries(Object.entries(tags).filter(([, v]) => v.length));
  const i = user.tracks.findIndex(u => u.id === id);
  if (i < 0) return;
  if (Object.keys(clean).length) user.tracks[i].tags = clean; else delete user.tracks[i].tags;
  if (T.id === id) { if (user.tracks[i].tags) T.tags = clone(clean); else delete T.tags; }
  saveLibrary();
}
// avvia un brano dalla card: i brani a scene si caricano anche nell'arrangiatore
function startCard(i, bar) {
  const { tr, p } = cards[i];
  if (tr.kind === 'composed') {
    if (!loadTrack(tr, () => startCard(i, bar))) return;
    songLook(tr.look);
    // the card's timeline is the written song: a bar on it is a bar of the written part, after a growth span
    return playSong(compiled, bar > 0 ? bar + cardGrowBars() : 0, 'track');
  }
  if (!(song && song.id === tr.id)) songLook(tr.look);
  playSong(p, bar, 'free');
}
// the Songs tab's Open in Compose, also the Playlists tab's for a saved song (playlist-open-in-compose D1)
function openCard(i) {
  const { tr } = cards[i];
  if (!loadTrack(tr, () => openCard(i))) return false;
  songLook(tr.look);
  if (mode !== 'track') backToTrack(); else if (ed && !isPlaying()) ed.setCode(compiled.code);
  showTab('componi'); if (composeViews) composeViews.show('arrangement', { scroll: false }); return true;
}
$('#songs').addEventListener('click', e => {
  const card = e.target.closest('[data-song-card]'); if (!card) return;
  const i = +card.dataset.songCard, { tr, p } = cards[i];
  const ver = e.target.closest('[data-version]');
  if (ver) { const j = cardIndex(ver.dataset.version); if (j >= 0) { const el = $(`#songs [data-song-id="${CSS.escape(ver.dataset.version)}"]`); if (el) { el.hidden = false; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1200); } } return; }
  const star = e.target.closest('[data-star]');
  if (star) {
    const on = songsView.toggleFav(star.dataset.star), lbl = t(on ? 'favRemove' : 'favAdd');
    star.setAttribute('aria-pressed', on); star.setAttribute('aria-label', lbl); star.title = lbl;
    return;
  }
  const panel = e.target.closest('.sv-tags-panel');
  if (panel) {
    const c = e.target.closest('[data-tg]');
    if (c) c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true');
    if (e.target.closest('[data-tags-done]')) {
      const pick = g => [...panel.querySelectorAll(`[data-tg="${g}"][aria-pressed="true"]`)].map(x => x.dataset.v);
      saveTags(tr.id, { genres: pick('genres'), styles: pick('styles'), free: parseFree(panel.querySelector('[data-tg-free]').value) });
      toast(t('tagsSaved')); renderSongs();
    }
    return;
  }
  const act = e.target.closest('[data-act]');
  if (act) {
    const a = act.dataset.act;
    if (a === 'tags') {
      const box = card.querySelector('.song-tags-edit'), open = box.hidden;
      box.hidden = !open; act.setAttribute('aria-expanded', open);
      box.innerHTML = open ? songsView.tagsPanel(tr) : '';
      return;
    }
    if (a === 'playlist') {
      const open = card.querySelector('.sv-pl-menu');
      if (open) { open.remove(); act.setAttribute('aria-expanded', 'false'); return; }
      card.querySelector('.songbar').insertAdjacentHTML('afterend', songsView.playlistMenu(tr.id));
      act.setAttribute('aria-expanded', 'true'); return;
    }
    // a song outside the playing queue ends it; one inside moves the queue there
    if (a === 'play') { if (queue && !queue.jump(tr.id)) queue = null; return startCard(i, 0); }
    if (a === 'pause') return togglePlay();
    if (a === 'cfg-reset') return resetTrial(tr.id);
    if (a === 'stop') return stop();
    if (a === 'radio') return continueInRadio({ ...tr, tags: tr.tags || songOf({ tr, p }).tags }, 0);
    if (a === 'export') {
      const v = outKind() === 'video';
      if (tr.kind === 'composed') { if (!rec && !fastJob && !loadTrack(tr)) return; return exportTrack(rec || fastJob ? null : compiled, 'track', v); }
      return exportTrack(p, 'free', v);
    }
    if (a === 'open') return openCard(i);
    if (a === 'code') { if (ed) ed.stop(); paused = null; song = p; mode = 'free'; source = { kind: 'song', name: tr.title, id: tr.id }; renderSource(); if (ed) ed.setCode(p.code); updateShare(); return; }
    // every song goes to the trash after a confirmation in the card (#68): the user's songs and versions with a copy,
    // a built-in song is hidden (D3b)
    if (a === 'delete') { songsView.confirm({ anchor: act, trigger: act, key: 'delete', msg: t('trashAsk'), ok: t('songDelete'), onConfirm: () => (isBuiltin(tr.id) ? hideBuiltinSong(tr.id) : trashUserSong(tr.id)) }); return; }
    if (a === 'restore') { if (!confirmTwice('restore-' + tr.id)) return; delete user.code[tr.id]; saveLibrary(); renderSongs(); toast(t('restored')); return; }
  }
  const chip = e.target.closest('.trans [data-seek]');
  if (chip) return startCard(i, +chip.dataset.seek);
  const tl = e.target.closest('.timeline');
  if (tl) {
    const r = tl.getBoundingClientRect();
    // da tastiera (detail 0) si va all'inizio della sezione, col puntatore al punto esatto
    const bar = e.detail === 0 ? +e.target.closest('[data-seek]').dataset.seek : (e.clientX - r.left) / r.width * p.meta.bars;
    return startCard(i, bar);
  }
});
// local only (decode round 14, d12h): the beat tracker's files from this machine's shared folder into this origin's
// cache, a few seconds after the start (BEAT_THIS_LOCAL is '' outside the owner's local dev server)
if (BEAT_THIS_LOCAL) setTimeout(() => seedBeatThisLocal(), 3000);
$('#songs').addEventListener('change', e => {
  const cb = e.target.closest('[data-loop]'); if (!cb) return;
  const { tr } = cards[+cb.dataset.loop];
  const active = song && song.id === tr.id && isPlaying();
  loopIdx = cb.checked ? (active ? song.meta.sectionAt(sched().now()) : 0) : -1;
  $$('[data-loop]').forEach(x => { if (x !== cb) x.checked = false; });
  $('#sc-loop').checked = false;
});

// trasporto, a ogni frame: tempo per battuta, ripetizione, stop a fine brano, scena che segue la riproduzione
const pauseLabel = () => isPlaying() ? t('pause') : paused ? t('resume') : t('pause');
// volume master di Strudel a 0,6: la somma degli strumenti nei drop supera 1 e saturerebbe l'uscita
const MASTER = .6;
// the push of a song into the master limiter (level-headroom): the headroom of its styles, 1 when none sets it
const songPush = sg => { try { return stylePush(sg && sg.tags && sg.tags.styles, RECIPES); } catch (e) { return 1; } };
// the master level and the limiter on Strudel's output (src/sounds/limiter.js), installed again when Strudel makes a
// new output; the push follows the song that plays
function applyMaster() {
  try {
    const ctl = globalThis.getSuperdoughAudioController && globalThis.getSuperdoughAudioController();
    if (ctl && ctl.output && ctl.output.destinationGain) setMasterLevel(ctl.output, MASTER, songPush(song));
  } catch (e) {}
}
// global volume (#32): a gain node after the master output, so WAV exports (taken from the master) keep their level
let volume = Math.max(0, Math.min(100, +store.get('coding-misk-volume', 100))), muted = !!store.get('coding-misk-muted', false), volNode = null, volFor = null;
function applyVolume() {
  try {
    const out = globalThis.getSuperdoughAudioController && globalThis.getSuperdoughAudioController().output.destinationGain;
    if (!out) return;
    if (volFor !== out) {
      const ctx = out.context;
      volNode = ctx.createGain(); volNode.connect(ctx.destination);
      out.disconnect(ctx.destination); out.connect(volNode); volFor = out;
    }
    const g = muted ? 0 : volume / 100;
    if (Math.abs(volNode.gain.value - g) > 1e-4) volNode.gain.setTargetAtTime(g, volNode.context.currentTime, .02);
  } catch (e) {}
}
// minimal speaker icons, drawn with the text colour like the other keys
const SPK = (extra) => `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6h2.5L8 3v10L4.5 10H2z" fill="currentColor" stroke="none"/>${extra}</svg>`;
// shuffle and repeat icons in the same line style (#36)
const ICON = body => `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const SPK_SHUFFLE = ICON('<path d="M2 4.5h2.5c3 0 4 7 7 7H14M2 11.5h2.5c1.2 0 2-1.1 2.7-2.5M9 6.6c.7-1.2 1.4-2.1 2.5-2.1H14"/><path d="M12.5 3l1.5 1.5L12.5 6M12.5 10l1.5 1.5L12.5 13"/>');
const SPK_MIX = ICON('<path d="M2 12c4 0 5-8 12-8M2 4c4 0 5 8 12 8"/><circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none"/>');
const SPK_REPEAT = ICON('<path d="M3 7V6a2 2 0 0 1 2-2h8M11 2l2 2-2 2M13 9v1a2 2 0 0 1-2 2H3M5 14l-2-2 2-2"/>');
const SPK_HIGH = SPK('<path d="M10.5 5.5a3.5 3.5 0 0 1 0 5"/><path d="M12.5 3.5a6.3 6.3 0 0 1 0 9"/>'), SPK_LOW = SPK('<path d="M10.5 5.5a3.5 3.5 0 0 1 0 5"/>'), SPK_OFF = SPK('<path d="M11 6l4 4M15 6l-4 4"/>');
function renderVolume() {
  for (const id of ['pb-volume', 'radio-volume']) { const el = document.getElementById(id); if (el && +el.value !== volume) el.value = volume; }
  for (const id of ['pb-volume-out', 'radio-volume-out']) { const el = document.getElementById(id); if (el) el.textContent = `${volume}%`; }
  const icon = muted || !volume ? SPK_OFF : volume < 40 ? SPK_LOW : SPK_HIGH;
  for (const id of ['pb-mute', 'radio-mute']) { const el = document.getElementById(id); if (el) { el.setAttribute('aria-pressed', muted); if (el.dataset.icon !== icon) { el.innerHTML = icon; el.dataset.icon = icon; } } }
}
function setVolume(v) { volume = Math.max(0, Math.min(100, Math.round(v))); if (volume > 0) muted = false; store.set('coding-misk-volume', volume); store.set('coding-misk-muted', muted); renderVolume(); applyVolume(); }
function toggleMute() { muted = !muted; store.set('coding-misk-muted', muted); renderVolume(); applyVolume(); }
$('#pb-volume').addEventListener('input', e => setVolume(+e.target.value));
$('#pb-mute').addEventListener('click', toggleMute);
renderVolume();
// for the browser checks (tools/check-player.cjs): the node after the master output
globalThis.codingMiskVolume = { node: () => volNode, master: () => volFor };
// the song moves on (tempo, live build steps, radio, the end): every frame, and while the tab is in the background
// (no frames there) from a worker's timer, which the browser does not stop
function songTick() {
  const s = sched();
  if (!(song && s && isPlaying() && !seeking)) return;
  if (mode === 'decode') {
    if (decodeSwapTick(s)) return;
    if (song.build) { if (resumeTo !== null) resumeBuild(song, s, s.now()); else if (!hand) liveBuild(song, s, s.now()); widgetTick(song, s); }
    else decodeBuild(s, s.now());
    return;
  }
  const m = song.meta, cyc = s.now();
  const ahead = Math.min(m.bars - 1, Math.floor(s.lastEnd + s.cps * .1));
  const target = m.bpm[ahead] / 240;
  if (Math.abs(s.cps - target) > 1e-6) s.setCps(target);
  // the loop of the Patterns tab: it never ends; a change plays from the next bar
  if (song.loop) { if (loopNext && s.lastEnd + .1 * s.cps >= loopNext.at) { song = loopNext.p; loopNext = null; source = { kind: 'pattern', name: song.title }; renderSource(); ed.setCode(codeFor(song, 0)); ed.evaluate(); } return; }
  if (resumeTo !== null) resumeBuild(song, s, cyc);
  else if (song.build && !hand && !freshSoon) liveBuild(song, s, cyc);
  if (mode === 'radio' && radio && !hand && resumeTo === null) radio.tick(cyc);
  widgetTick(song, s);
  mixTick(cyc);
  if (loopIdx >= 0) {
    const sec = m.sections[loopIdx];
    if (sec && cyc >= sec.start + sec.len) playSong(song, sec.start, mode);
  } else if (cyc >= m.bars && mode !== 'radio' && !hand && resumeTo === null && !(!rec && advance())) { stop(); if (mode === 'track') ended = compiled.id; if (rec && rec.id === song.id && !rec.ending) rec.ending = performance.now(); }
}
try {
  const clock = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 100)'], { type: 'text/javascript' })));
  clock.onmessage = () => { if (document.hidden) { applyMaster(); songTick(); if (preview) preview.tick(); if (radioPreview) radioPreview.tick(); if (labPreview) labPreview.tick(); } };
} catch (e) {}
const songsTab = $('#tab-brani');
(function transport() {
  requestAnimationFrame(transport);
  // the device graphs' playheads (rack-graphs D2): the song's bar while it plays (the radio's cards take off their
  // song's start), still when stopped
  try { tickGraphs(isPlaying() && !seeking ? sched().now() : null); } catch (e) {}
  // the live knobs (knobs-in-note): a Sweep's offset, the gesture's samples and replay; never while a real-time export
  // records the page
  try { liveBus.enabled = !rec; knobTick(); } catch (e) {}
  applyMaster();
  applyVolume();
  if (decodeTab) decodeTab.frame();
  // a real time export of a decoded track stops when the track is stopped before its end (nothing is saved)
  if (decodeRec && decodeRec.cap && !decodeRec.ending && !decodeTab.playing && performance.now() - decodeRec.t0 > 4000) decodeRec.finish(true);
  if (decodeTab && curTab === 'decode') decodeTab.exportLabel();
  if (radio) { renderPlayerBar(); refreshPlayHere(); }
  const s = sched();
  const playing = isPlaying();
  if (song && s && playing && !seeking) {
    songTick();
  }
  if (preview) preview.tick();
  if (radioPreview) radioPreview.tick();
  if (labPreview) { labPreview.tick(); if (curTab === 'suoni') sounds.syncLab(); }
  syncPreviewButtons();
  if (song && s && isPlaying() && !seeking) {
    const m = song.meta, cyc = s.now();
    // segue la sezione che suona, ma non mentre si sta scrivendo in un campo del brano
    const typing = document.activeElement && document.activeElement.matches('input, select, textarea') && document.activeElement.closest('#tab-componi');
    if (mode === 'track' && follow && !typing) { const i = arrSec(m.sectionAt(cyc)); if (i >= 0 && i !== sel) selectScene(i); }
  }
  // registrazione: aggancio all'uscita master, coda di riverbero, etichette dei pulsanti
  if (capture) capture.tap();
  if (rec) {
    tapMaster();
    if (rec.ending && performance.now() - rec.ending > 2500 && rec.recorder.state === 'recording') rec.recorder.stop();
    if (!rec.ending && !playing && !seeking && rec.recorder.state === 'recording' && performance.now() - (rec.started || (rec.started = performance.now())) > 3000) rec.ending = performance.now();
  }
  const job = rec || fastJob;
  const recLabel = rec ? t('exporting', { t: clock(song && s ? song.meta.secondsAt(s.now()) : 0), total: clock(rec.total) })
    : fastJob ? t(`fast:${fastJob.phase}`, { p: Math.round(fastJob.progress * 100) }) : null;
  $$('[data-export-mini]').forEach(b => { const on = (fastJob && fastJob.id === b.dataset.exportMini) || (sessionVid && sessionVid.id === b.dataset.exportMini), l = !on ? '' : fastJob ? `${Math.round(fastJob.progress * 100)}%` : '●'; if (b.textContent !== l || (!l && !b.querySelector('.ico'))) b.innerHTML = l ? esc(l) : EXPORT; b.classList.toggle('rec', !!on); });
  $$('[data-export]').forEach(b => { const l = job && (b.dataset.export === job.id || (b.id === 'tr-export' && (rec || fastJob.id === compiled.id))) ? recLabel : t('exportWav'); if (b.textContent !== l) b.innerHTML = l === recLabel ? esc(l) : iconLabel(EXPORT, l); b.classList.toggle('rec', !!(job && l === recLabel)); });
  // the audio or video displays next to Export and Record; locked while anything records
  { const txt = outLabel(), busy = !!(rec || capture || fastJob);
    $$('[data-out-lcd]').forEach(el => { if (el.textContent !== txt) el.textContent = txt; const b = el.parentElement; if (b.disabled !== busy) b.disabled = busy; }); }
  // pulsanti di trasporto
  const playBtn = $('#play'), state = playing || (decodeTab && decodeTab.playing) ? 'playing' : paused ? 'paused' : 'stopped';
  if (playBtn.dataset.state !== state) {
    playBtn.dataset.state = state;
    playBtn.setAttribute('aria-pressed', state === 'playing');
    playBtn.innerHTML = state === 'playing' ? iconLabel(PAUSE, t('pause')) : iconLabel(PLAY, paused ? t('resume') : 'Play');
  }
  // the captions of what is heard over the stage (spoken-text-on-stage D3): the lane, hidden on the "Claude" look that
  // draws its own replies (D4); while the user types by hand only the voice track shows (tp7)
  { const sayEl = $('#say'), f = playing && resumeTo === null && song && s ? stageCaptions(s.now(), { hand }) : NO_CAPTIONS;
    const html = look === 'claude' && capS.claude ? '' : captionHtml(f, capS, { label: capLabel, name: capName });
    // (fitted again when the stage changes size: full screen, the window, the Code over side or width)
    const fitKey = html && `${html}|${capStage || `${sayEl.parentElement.clientWidth}x${sayEl.parentElement.clientHeight}`}|${coLane.on}${coLane.side}${coLane.width}`;
    if (html && (html !== lastCapHtml || fitKey !== lastCapFit)) { sayEl.innerHTML = html; sayEl.dataset.rows = f.rows.length; fitLane(sayEl); lastCapFit = fitKey; }
    if (html) lastCapHtml = html;
    const where = capS.where === 'top' ? 'top' : 'bottom';
    if (sayEl.dataset.where !== where) sayEl.dataset.where = where;
    sayEl.classList.toggle('on', !!html); }
  // avanzamento nell'arrangiatore
  updateRuler(playing);
  const head = $('#arr-strip .head');
  if (head) {
    // (the column that plays: a written section, the growth or the ending, timeline-growth D5)
    const trackCyc = playing && mode === 'track' && s ? s.now() : -1;
    const cols = $$('#arr-strip [data-col-start]'), b = trackCyc < 0 ? null : cols.find(x => trackCyc >= +x.dataset.colStart && trackCyc < +x.dataset.colStart + +x.dataset.colBars) || null;
    head.hidden = !b;
    if (b) head.style.left = `${b.offsetLeft + Math.min(1, (trackCyc - +b.dataset.colStart) / +b.dataset.colBars) * (b.offsetWidth - 2)}px`;
    const lh = $('#arr-grid .head');
    if (lh) { lh.hidden = !b; if (b) lh.style.left = head.style.left; }
    cols.forEach(x => x.classList.toggle('playing', x === b));
  }
  // avanzamento e pulsanti nelle card
  // (#82: only while the Songs tab shows its cards; every card was read and written every frame from any tab)
  if (!songsTab || !songsTab.hidden) $$('[data-song-card]').forEach(card => {
    const c = cards[+card.dataset.songCard]; if (!c) return;
    const mine = song && song.id === c.tr.id;
    const active = playing && mine, isPaused = !playing && paused && mine;
    const m = mine ? song.meta : c.p.meta, L = mine ? m : cardLen(c), cyc = active ? s.now() : isPaused ? paused.cyc : 0;
    // (the card's timeline is the written song: a grown song in Compose plays its growth span before it)
    const off = mine && mode === 'track' ? cardGrowBars() : 0, w = c.p.meta;
    card.querySelector('.head').style.left = `${Math.min(100, Math.max(0, cyc - off) / w.bars * 100)}%`;
    const cur = active || isPaused ? w.sectionAt(cyc - off) : -1;
    card.querySelectorAll('.sec').forEach((x, j) => x.classList.toggle('on', j === cur));
    const label = t('songTime', { t: clock(m.secondsAt(cyc)), total: clock(L.seconds), bar: Math.min(L.bars, Math.floor(cyc) + 1), bars: L.bars });
    const te = card.querySelector('.time');
    if (te.textContent !== label) te.textContent = label;
    const pb = card.querySelector('[data-act=pause]'), sb = card.querySelector('[data-act=stop]');
    pb.hidden = sb.hidden = !(active || isPaused);
    const pl = active ? t('pause') : t('resume');
    if (pb.textContent !== pl) pb.innerHTML = iconLabel(active ? PAUSE : PLAY, pl);
  });
})();

// ---------- suoni: browser completo (src/sounds/browser.js) ----------
// "Usa nella traccia": kit per la batteria, suono per basso, arpeggio, hook e pad, campione per la texture
function useSound(it) {
  const pick = types => { const c = curTrack(); return c && types.includes(c.type) ? c : T.tracks.find(x => types.includes(x.type)); };
  let tr, key, value;
  if (it.cat === 'drums') { tr = pick(['drums']); key = 'kit'; value = it.group; }
  else if (it.cat === 'instruments' || it.cat === 'synths') { tr = pick(['bass', 'arp', 'hook', 'pad']); key = 'wave'; value = it.name; }
  else { tr = pick(['texture']); key = 'sample'; value = it.name; }
  if (!tr) return t('sbNoTarget', { kind: t(it.cat === 'drums' ? 'drums' : key === 'wave' ? 'sbMelodic' : 'texture') });
  tr.settings[key] = value; changed(); renderTrackPanel();
  return t('sbUsed', { sound: it.cat === 'drums' ? machineLabel(it.group) : value, track: trackLabel(tr), song: T.title });
}
// "Try on a pattern" (pattern-library, D5): bass sounds on a bassline, keys and pads on chords, the rest on a melody
function tryPattern(it) {
  const n = `${it.name} ${prettyName(it.name)}`.toLowerCase();
  const kind = /bass/.test(n) ? 'basslines' : /piano|organ|pad|string|choir|vibra|marimba|celesta|bell|brass|guitar|harp/.test(n) ? 'chords' : 'melodies';
  const id = kind === 'basslines' ? 'rolling' : kind === 'chords' ? (/pad|string|choir|brass/.test(n) ? 'pad' : 'comp') : 'neon';
  showTab('pattern');
  patternsTab.open({ kind, id, over: { sound: it.name } });
}
// the FM cards (fm-groove-lab): heard through their own preview, never the player bar; "Use in track" puts the card's
// wave and FM device on the melodic track selected in Compose
const fmTarget = () => { const c = curTrack(); return c && ['bass', 'arp', 'hook', 'pad'].includes(c.type) ? c : null; };
function useFm(card, amount) {
  const tr = fmTarget();
  if (!tr) return t('fmUseNone');
  tr.settings.wave = card.carrier;
  tr.rack = [...(tr.rack || []).filter(d => d && d.device !== 'fm'), cardDevice(card, amount)];
  changed(); renderTrackPanel();
  return t('sbUsed', { sound: tx(card.name), track: trackLabel(tr), song: T.title });
}
// one preview at a time (fm-groove-lab D3): a card stops the Compose preview and the radio's
function labStart(kind) {
  if (preview) preview.stop();
  if (radioPreview && radioPreview.state) { radioPv = null; radioPreview.stop(); }
  return labPreview.start(kind, kind);
}
const fmLab = {
  toggle: kind => { const st = labPreview.state; if (st && st.id === kind) { labPreview.stop(); return false; } return labStart(kind); },
  play: kind => labStart(kind),
  playing: () => (labPreview && labPreview.state ? labPreview.state.id : null),
  busy: () => !!(rec || capture || fastJob),
  target: () => { const tr = fmTarget(); return tr ? trackLabel(tr) : null; },
  use: useFm,
};
const sounds = createSoundBrowser({ root: $('#sounds'), store, t, tx, esc, getCustom: () => custom, play: (code, name) => loadFree(code, { kind: 'sound', name }), stop, useSound, toast, scheduler: sched, tryPattern, fmLab });
function renderSounds() { sounds.render(); }
// the lab preview: the card's code (its tempo and one line), its own orbit and analyser for the scope; the mode and
// the FM amount play from the next bar (a new sig), and the FM rise starts on the bar it starts from (align)
labPreview = createPreview({
  sched, busy: () => !!(rec || capture || fastJob),
  source: kind => {
    const x = sounds.lab(kind);
    if (!x) return null;
    return { song: 'fmlab', key: kind, loop: cardCode(x.card, x.mode, x.amount), bpm: x.card.bpm, shift: 0, orbit: LAB_ORBIT, analyze: LAB_ANALYZER, align: true, sig: JSON.stringify([kind, x.mode, x.amount]) };
  },
  compile: loop => (typeof loop === 'string' ? loop : compileSong(loop)),
  onChange: () => sounds.syncLab(),
});
// for the browser checks (tools/check-fm-lab.cjs)
globalThis.codingMiskLabPreview = labPreview;

// ---------- player bar (#32) ----------
// the library in the order of the Songs tab: composed songs, then hand-written code songs
function libraryCards() { if (!cards.length) { const composed = composedTracks().map(tr => (tr.id === T.id ? { ...tr, ...T, kind: 'composed' } : tr)); cards = [...composed, ...codedTracks()].map(cardOf); } return cards; }
function currentSongId() { return mixActive() ? mixS.items[0].id : mode === 'track' ? T.id : mode === 'free' && song ? song.id : null; }
function neighbour(dir) {
  if (mode === 'radio' && radio && radio.on) return dir > 0 ? radio.skip() : radio.restart();
  const id = currentSongId(), list = libraryCards();
  // a playlist playing: its order (shuffle and repeat included)
  if (queue && queue.current === id) { const next = dir > 0 ? queue.next() : queue.prev(); return next === null ? -1 : list.findIndex(c => c.tr.id === next); }
  // the order the user sees in the Songs tab (search, filters, sorting); the full list when the song is filtered out
  songsView.setSongs(list.map(songOf));
  const shown = songsView.order(), k = shown.indexOf(id);
  if (k >= 0) { const next = shown[k + dir]; return next === undefined ? -1 : list.findIndex(c => c.tr.id === next); }
  const i = list.findIndex(c => c.tr.id === id);
  return i < 0 ? -1 : i + dir >= 0 && i + dir < list.length ? i + dir : -1;
}
function goNeighbour(dir) {
  // Decode (decode-library D15): the track before or after in the list or mixtape the open track came from
  if (decodeInBar()) { if (decodeTab.canStep(dir)) decodeTab.step(dir); return; }
  const j = neighbour(dir);
  if (typeof j !== 'number' || j < 0) return;
  const wasPlaying = isPlaying(), { tr, p } = cards[j];
  if (wasPlaying) { if (queue) return playById(tr.id); return startCard(j, 0); }
  if (tr.kind === 'composed') { if (loadTrack(tr, () => goNeighbour(dir)) && mode !== 'track') backToTrack(); return; }
  if (ed) ed.stop(); paused = null; song = p; mode = 'free'; source = { kind: 'song', name: tr.title, id: tr.id }; renderSource(); if (ed) ed.setCode(p.code); updateShare();
}
// timeline in the bar: drag to move inside what is playing (a song, or the song on air in the radio)
let pbSeeking = false;
function seekRange() {
  if (mode === 'radio' && radio && radio.on) { const rs = radio.state, it = rs.stream[rs.onAir]; return { from: it.start, bars: it.bars }; }
  if (mixActive()) { const it = mixS.items[0]; return { from: it.start, bars: it.bars }; }
  if (song && song.meta) return { from: 0, bars: song.meta.bars };
  return null;
}
$('#pb-seek').addEventListener('input', e => { pbSeeking = true; e.target.style.setProperty('--pos', `${e.target.value / 10}%`); });
$('#pb-seek').addEventListener('change', e => {
  pbSeeking = false;
  if (decodeTab && decodeTab.open && (mode === 'decode' || decodeTab.playing)) return decodeTab.seek(+e.target.value / 1000 * decodeTab.duration);
  const r = seekRange(); if (!r) return;
  const bar = Math.min(r.bars - .25, Math.round(+e.target.value / 1000 * r.bars * 4) / 4);
  if (mode === 'radio' && radio && radio.on) return radio.seek(bar);
  if (mode === 'track') return seekTo(bar);
  const at = r.from + bar;
  if (song) { if (isPlaying()) playSong(song, at, mode); else paused = { id: song.id, cyc: at }; }
});
$('#pb-src').addEventListener('click', e => { const tab = e.currentTarget.dataset.tab; if (tab) showTab(tab); });
$('#pb-here').addEventListener('click', e => { const tab = e.currentTarget.dataset.tab; if (tab) playFrom(tab); });
$('#pb-prev').addEventListener('click', () => goNeighbour(-1));
$('#pb-next').addEventListener('click', () => goNeighbour(1));
var pbLast = '', pbTitle = '';
function renderPlayerBar() {
  const s = sched(), playing = isPlaying(), onRadio = mode === 'radio' && radio && radio.on, rs = onRadio ? radio.state : null;
  let title = T.title, pos = '', bars = null;
  // the bar counter (pattern-preview, player-bar D7): bar n / total of what plays, counted from 1
  const count = (cyc, from, total) => ({ n: Math.max(1, Math.min(total, Math.floor(cyc - from) + 1)), total });
  if (onRadio && rs) {
    const it = rs.stream[rs.onAir], cyc = playing && s ? s.now() : rs.paused ?? it.start;
    title = it.title; bars = count(cyc, it.start, it.bars);
    // the time of the song on air
    const m = song && song.meta;
    if (m && m.secondsAt) { const t0 = m.secondsAt(it.start); pos = `${clock(Math.max(0, m.secondsAt(Math.min(cyc, m.bars)) - t0))} / ${clock(m.secondsAt(Math.min(m.bars, it.start + it.bars)) - t0)}`; }
  } else if (song && (playing || (paused && paused.id === song.id))) {
    const m = song.meta, cyc = playing && s ? s.now() : paused.cyc;
    title = mode === 'track' ? T.title : song.title || source.name || title;
    pos = `${clock(m.secondsAt(Math.min(cyc, m.bars)))} / ${clock(m.seconds)}`;
    bars = song.loop ? { n: ((Math.floor(cyc) % m.bars) + m.bars) % m.bars + 1, total: m.bars } : count(cyc, 0, m.bars);
    if (mixActive()) { const it = mixS.items[0], t0 = m.secondsAt(it.start); title = it.song.title; pos = `${clock(Math.max(0, m.secondsAt(Math.min(cyc, m.bars)) - t0))} / ${clock(m.secondsAt(Math.min(m.bars, it.start + it.bars)) - t0)}`; bars = count(cyc, it.start, it.bars); }
  } else if (mode === 'free' && source && source.name) title = source.name;
  // the radio stopped and still the source: Play starts a new session (play-source D1)
  else if (mode === 'radio' && !onRadio) title = t('tabRadio');
  // stopped in Compose: the bar Play starts from, of the song in Compose (the written one while it still grows)
  else if (mode === 'track' && compiled && compiled.meta) bars = count(cueBar(), 0, compiled.meta.bars);
  // the decoded track (track-to-code, playback spec: The player bar): file time, the code's bar counter
  const dec = decodeTab && decodeTab.open && (mode === 'decode' || decodeTab.playing) ? decodeTab : null;
  if (dec) {
    const f = dec.fileNow(), m = dec.model;
    title = dec.title; pos = `${clock(f)} / ${clock(dec.duration)}`;
    bars = m && m.barSeconds ? count(Math.max(0, (f - m.downbeat) / m.barSeconds), 0, Math.max(1, Math.ceil((dec.duration - m.downbeat) / m.barSeconds))) : null;
  }
  // timeline position (not while the user drags it)
  const seek = $('#pb-seek'), sr = seekRange();
  seek.disabled = !sr || (mode === 'free' && !(source && source.kind === 'song') && !onRadio);
  // while the timeline is dragged: the bar under the thumb
  if (pbSeeking && sr) bars = count(sr.from + +seek.value / 1000 * sr.bars, sr.from, sr.bars);
  if (!pbSeeking && dec) { const v = Math.round(Math.max(0, Math.min(1, dec.fileNow() / (dec.duration || 1))) * 1000); if (+seek.value !== v) { seek.value = v; seek.style.setProperty('--pos', `${v / 10}%`); } seek.disabled = false; }
  else if (!pbSeeking && sr) {
    const cyc = onRadio ? (playing && s ? s.now() : rs && rs.paused !== undefined ? rs.paused : sr.from) : playing && s ? s.now() : paused && song && paused.id === song.id ? paused.cyc : mode === 'track' ? cueBar() : 0;
    const v = Math.round(Math.max(0, Math.min(1, (cyc - sr.from) / sr.bars)) * 1000);
    if (+seek.value !== v) { seek.value = v; seek.style.setProperty('--pos', `${v / 10}%`); }
  }
  if (!onRadio && queue && queue.current === currentSongId()) { const q = queue.position; pos = `${queue.name} · ${q.n} / ${q.total}${pos ? ` · ${pos}` : ''}`; }
  const onair = onRadio && !radio.paused;
  const canNav = !dec && (onRadio || (currentSongId() !== null && (mode === 'track' || (source && source.kind === 'song'))));
  // Decode: Previous and Next only with a list or mixtape context, each disabled at its end (decode-library D15)
  const decTab = dec;
  const canPrev = decTab ? decTab.canStep(-1) : canNav, canNext = decTab ? decTab.canStep(1) : canNav;
  const barTxt = bars ? t('pbBar', bars) : '';
  // the source and its tab (play-source D2), the quick button for the tab in view when its object is not the source (D4)
  const from = sourceTab(), here = curTab ? tabObject(curTab) : null, showHere = !!(here && !here.isSource());
  pbTitle = title || '';
  const key = [title, pos, barTxt, onair, canPrev, canNext, shuffleOn, repeatMode, !!dec, from, showHere && here.name, curTab, getLang()].join('|');
  if (key === pbLast) return;
  pbLast = key;
  { const b = $('#pb-src'); b.hidden = !from; if (from) { const n = tabName(from); b.dataset.tab = from; b.innerHTML = `<span class="pb-src-t"><span class="pb-src-w">${esc(t('pbFromWord'))} </span>${esc(n)}</span>${CHEVRON}`; b.title = t('pbFromTip', { tab: n }); b.setAttribute('aria-label', t('pbFromTip', { tab: n })); } }
  { const b = $('#pb-here'); b.hidden = !showHere; if (showHere) { const tip = t('pbHereTip', { name: here.name, tab: tabName(curTab), now: title || '' }); b.dataset.tab = curTab; b.innerHTML = iconLabel(PLAY, t('pbHere')); b.title = tip; b.setAttribute('aria-label', tip); } }
  $('#pb-title').textContent = title || ''; $('#pb-pos').textContent = pos; { const k = barTxt.indexOf(' '); $('#pb-bar').innerHTML = k > 0 ? `<span class="pb-bar-w">${esc(barTxt.slice(0, k + 1))}</span>${esc(barTxt.slice(k + 1))}` : esc(barTxt); }
  // the hidden stage's strip (layouts-and-navigation D2): the title, the time and the bar of what plays
  $('#ss-title').textContent = title || ''; $('#ss-time').textContent = pos; $('#ss-bar').textContent = barTxt;
  $('#pb-onair').classList.toggle('on', onair);
  $('#pbar').classList.toggle('radio', onRadio);
  $('#pb-prev').disabled = !canPrev; $('#pb-next').disabled = !canNext;
  renderModes(onRadio);
}
// shuffle and repeat (#36): remembered, off in the radio
const REPEAT_ICON = { off: SPK_REPEAT, all: SPK_REPEAT, one: SPK_REPEAT + '<b class="pb-one">1</b>' };
function renderModes(onRadio = mode === 'radio' && radio && radio.on) {
  const sh = $('#pb-shuffle'), rp = $('#pb-repeat');
  sh.setAttribute('aria-pressed', shuffleOn); sh.disabled = !!onRadio;
  rp.setAttribute('aria-pressed', repeatMode !== 'off'); rp.disabled = !!onRadio; rp.dataset.mode = repeatMode;
  rp.innerHTML = REPEAT_ICON[repeatMode];
  const mx = $('#pb-mix'); mx.setAttribute('aria-pressed', mixOn); mx.disabled = !!onRadio;
  const tip = t(`repeat:${repeatMode}`); rp.title = tip; rp.setAttribute('aria-label', tip);
}
$('#pb-shuffle').innerHTML = SPK_SHUFFLE;
$('#pb-mix').innerHTML = SPK_MIX;
// playlist mix on or off: applies from the next song started
$('#pb-mix').addEventListener('click', () => { mixOn = !mixOn; store.set('coding-misk-playlist-mix', mixOn); toast(t(mixOn ? 'mixOnToast' : 'mixOffToast')); pbLast = ''; renderPlayerBar(); });
$('#pb-shuffle').addEventListener('click', () => {
  shuffleOn = !shuffleOn; store.set('coding-misk-shuffle', shuffleOn);
  if (queue) queue.setShuffle(shuffleOn);
  pbLast = ''; renderPlayerBar();
});
$('#pb-repeat').addEventListener('click', () => {
  repeatMode = REPEATS[(REPEATS.indexOf(repeatMode) + 1) % REPEATS.length]; store.set('coding-misk-repeat', repeatMode);
  if (queue) queue.setRepeat(repeatMode);
  pbLast = ''; renderPlayerBar();
});

// ---------- radio ----------
// recipes from styles/ (the same files the command line reads); the radio plays the director's songs
const BUILTIN_STYLES = usableRecipes(Object.values(import.meta.glob('../styles/*.json', { eager: true, import: 'default' })));
// the styles the radio uses: built-ins plus the user's valid styles (Styles tab), kept in this one array
const RECIPES = BUILTIN_STYLES.slice();
// invented styles (invented-styles, #51): made from the built-in styles only, so a seed gives the same style in every
// browser; never named like a style, an artist or a genre; never a copy of a style the user kept
const inventFor = (seed, { genre = null, base = null } = {}) => {
  try {
    const avoid = [...BUILTIN_ARTISTS, ...(artistsTab ? artistsTab.usable() : [])].map(a => a.name);
    const nameOf = id => { const r = BUILTIN_STYLES.find(x => x.id === id); return r ? tx(r.name) : id; };
    return inventStyle(seed, BUILTIN_STYLES, { genre, base, avoid, kept: stylesTab ? stylesTab.mine : [], lang: getLang() === 'it' ? 'it' : 'en', nameOf }).recipe;
  } catch (e) { console.warn('[invent]', e); return null; }
};
const keepStyle = r => (stylesTab ? stylesTab.keepInvented(r) : null);
stylesTab = createStylesTab({ root: $('#tab-stili'), t, tx, esc, store, builtins: BUILTIN_STYLES, toast, getLang,
  invent: seed => inventFor(seed),
  // the trial card's Ascolta in radio: the style goes on trial in the radio
  onTrial: r => { showTab('radio'); if (radio) radio.tryStyle(r); },
  onChange: () => { RECIPES.splice(0, RECIPES.length, ...usableRecipes(stylesTab.usable())); if (radio) radio.render(); },
  // the user's songs tagged with a renamed style keep the link (#34)
  onRadio: ids => { showTab('radio'); if (radio && !radio.playStyles(ids)) toast(t('genreNoStyle')); },
  onRename: (from, to) => {
    for (const tr of [...user.tracks, T]) if (tr.tags && tr.tags.styles) tr.tags.styles = tr.tags.styles.map(id => (id === from ? to : id));
    saveLibrary();
  },
  // a preset named in a style's sheet opens in the Patterns tab (pattern-library, D4)
  onPattern: (kind, id) => { showTab('pattern'); patternsTab.open({ kind, id }); } });
RECIPES.splice(0, RECIPES.length, ...usableRecipes(stylesTab.usable()));
// the Patterns tab (pattern-library, #72): the loop plays through the player above; Add to song changes the song open
// in Compose (marked changed, not saved)
// the Voci tab (my-phrases D9)
// (its code loads on first open, lazy-load D1)
const loadVoices = () => lazyMod('voices', () => import('./voices/voices-tab.js'), $('#tab-voci')).then(m => { if (!voicesTab) makeVoicesTab(m.createVoicesTab); return voicesTab; });
function makeVoicesTab(createVoicesTab) {
voicesTab = createVoicesTab({ root: $('#tab-voci'), phr, store, t, tx, esc, getLang, toast, helper: () => !!voiceHelper, files: () => customFiles,
  combos: combosStore, radioOn: () => !!(radio && radio.on),
  recipes: RECIPES, songs: BUILTIN, library: () => librarySongs(), keys: except => sampleKeys(except), hear: x => hearLine(x),
  samplesChanged: async () => { await refreshSamples(); if (radio && radio.samplesArrived) radio.samplesArrived(); } });
}
patternsTab = createPatternsTab({ root: $('#patterns'), t, tx, esc, store, toast, recipes: () => RECIPES,
  loop: { play: (sg, uid, title) => playLoop(sg, uid, title), stop: () => { loopNext = null; return stop(); }, state: loopState },
  codeOf: sg => loopPlayable(sg).code,
  onStyle: id => { showTab('stili'); stylesTab.openStyle(id); },
  addToSong: (it, cfg) => {
    const res = addPatternToSong(T, it, { sound: cfg && cfg.sound, base: baseSettings(it.type), name: t(it.type), section: SEC().name });
    // a saved pattern added to the song in Compose counts as one use (saved-patterns-list D5)
    if (it.src === 'mine' && it.id) patternsStore.markUsed(it.id);
    tk = res.track; editPat = res.key; selClip = null;
    // the song changes without moving the player: the loop goes on
    if (mode === 'track') changed(); else { dirty = true; saveDraft(); compiled = playable({ ...T, kind: 'composed' }); renderArranger(); }
    renderTrackPanel();
    return t(res.created ? 'plAddedNew' : 'plAdded', { p: res.key, track: trackLabel(T.tracks[res.track]), song: T.title });
  } });
// for the browser checks (tools/check-patterns.cjs): the song open in Compose
globalThis.codingMiskPatterns = { tab: patternsTab, compose: () => ({ T: JSON.parse(JSON.stringify(T)), sel, dirty }) };
// for the browser check of my phrases (tools/check-voices-tab.cjs)
globalThis.codingMiskPhrases = { phr, get tab() { return voicesTab; }, combos: combosStore, code: () => (ed && ed.code) || '', manifest: () => customFiles, reload: () => refreshSamples(), keys: () => { const k = sampleKeys(); return { builtin: k.builtin.size, mine: [...k.mine], songs: k.songs.size }; } };
// artists from artists/ plus the user's (Artists tab)
const BUILTIN_ARTISTS = Object.values(import.meta.glob('../artists/*.json', { eager: true, import: 'default' })).sort((a, b) => a.name.localeCompare(b.name));
artistsTab = createArtistsTab({ root: $('#tab-artisti'), t, tx, esc, store, builtins: BUILTIN_ARTISTS, styles: () => RECIPES, toast, onCompose: a => newSongFromArtist(a), onChange: () => { if (radio) radio.render(); renderArtistPick(); } });
renderArtistPick();
// genres (#43): every genre with its styles, songs and artists; play it in the radio or see its songs
genresTab = createGenresTab({ root: $('#tab-generi'), t, tx, esc, face: a => artistsTab.face(a),
  styles: () => allStyles(), artists: () => artistsTab.usable(),
  songs: () => { const by = Object.fromEntries(allStyles().map(r => [r.id, r])); return libraryCards().map(c => ({ genres: genresOf(c.tr.tags, id => by[id] && (by[id].genre || 'experimental')) })); },
  onStyle: id => { showTab('stili'); stylesTab.openStyle(id); },
  onSongs: g => { songsView.onlyGenre(g); showTab('brani'); },
  onRadio: ids => { showTab('radio'); if (radio && !radio.playStyles(ids)) toast(t('genreNoStyle')); },
  // invent a style of this genre and try it in the radio (invented-styles D8)
  onInvent: g => { showTab('radio'); if (radio && !radio.inventIn(g)) toast(t('inventFailed')); } });
// preloads the spoken comments of a song, silently, as playSong does
// the radio's next song (#54): every zone of its soundfonts loads, without sound, while the song on air plays, so a broken
// zone is in the register before its first note
let preloaded = '';
// (the code of each step written in a task of its own, the page free between them: in one block it took up to 170 ms
// with the CPU slowed 4 times, #82; a newer window stops it)
let preloadJob = 0;
// the radio's latest window handed to the player (a skip that waits for its first voices gives way to a newer one)
let radioWin = null;
// (#82, too-late bursts: the window's samples too, the drum machine hits and the sample banks its code plays, in the
// order its steps bring them in from `bar`, then the rest of the window (the next song, hidden); before, only a console
// change loaded its samples ahead, and a song's own drum machine loaded on its first note, "took too long")
const preloadSounds = (p, bar = 0) => {
  const key = p && p.meta ? `${p.title}|${p.meta.bpm.length}` : '';
  if (!key || key === preloaded || !globalThis.soundMap) return;
  preloaded = key;
  const job = ++preloadJob, done = names => preloadFonts(names, { soundMap: globalThis.soundMap, play: v => globalThis.superdough(v, globalThis.getAudioContext().currentTime + .2, .05) })
    .then(n => { if (n) console.info(`[sounds] next song: ${n} soundfont zones loaded (${names.join(', ')})`); }, () => {});
  const bars = p.meta.bars, from = Math.max(0, Math.floor(bar));
  // (a window with its sound code, a grown song's: the code of its next few steps first, then the sound code for the
  // rest, as writing every step's code of a long grown song costs seconds; Classic: every step, as before)
  const segs = (p.build ? [...new Set([from, ...buildSteps(p.build).map(x => x.at).filter(a => a > from && a < bars)])].sort((a, b) => a - b) : [from]).slice(0, p.soundCode ? 6 : Infinity), codes = [];
  const next = () => {
    if (job !== preloadJob) return;
    const t0 = performance.now();
    while (segs.length && performance.now() - t0 < 12) { const c = codeFor(p, segs.shift()); codes.push(c); warmSamples(samplesOf(c)); }
    if (segs.length) { setTimeout(next, 0); return; }
    const all = p.soundCode ? p.soundCode() : codes.join('\n');
    warmSamples(samplesOf(all));
    done(soundfontsIn(all));
  };
  next();
};
// Samples loaded ahead through one queue (#82): at most SAMPLE_PAR at a time, each started in a task of its own, a
// silent hit 3 s ahead (a hit scheduled sooner than its sample loads logs "took too long"). A console change's samples
// go first; a sample already loaded or queued is skipped. (36 samples fetched all at once, as a console change did,
// skipped no scheduler window even with the CPU slowed 4 times: the fetches and the decoding run off the page; the
// limit only keeps a whole song's samples from holding the console's back)
const SAMPLE_PAR = 6, sampleDone = new Set(), sampleWait = new Map(), sampleQueue = [];
let sampleBusy = 0;
const sampleMap = () => (globalThis.soundMap && globalThis.soundMap.get && globalThis.soundMap.get()) || {};
// (the samples a code plays; a voice bank is loaded by the voice queue)
const samplesOf = code => { const map = sampleMap(); return samplesIn(code, name => { const s = map[name], d = s && s.data; if (!d || d.type !== 'sample' || /^say_/.test(name)) return 0; return Array.isArray(d.samples) ? d.samples.length : 1; }); };
function warmSamples(list, first = false) {
  const out = [], front = [];
  for (const v of list) {
    const k = `${v.s}:${v.n}`;
    if (sampleDone.has(k)) { out.push(Promise.resolve()); continue; }
    let w = sampleWait.get(k);
    if (!w) { let res; w = { v, k, p: new Promise(r => { res = r; }) }; w.res = res; sampleWait.set(k, w); (first ? front.push(w) : sampleQueue.push(w)); }
    else if (first) { const i = sampleQueue.indexOf(w); if (i >= 0) { sampleQueue.splice(i, 1); front.push(w); } }
    out.push(w.p);
  }
  if (front.length) sampleQueue.unshift(...front);
  pumpSamples();
  return Promise.all(out);
}
function pumpSamples() {
  while (sampleBusy < SAMPLE_PAR && sampleQueue.length) {
    const w = sampleQueue.shift();
    sampleBusy++;
    setTimeout(() => {
      let one;
      try { one = Promise.resolve(globalThis.superdough({ s: w.v.s, n: w.v.n, gain: 0 }, globalThis.getAudioContext().currentTime + 3, .05)); } catch (e) { one = Promise.reject(e); }
      // (a sample that never answers does not hold the queue: 4 s at most)
      Promise.race([one.then(() => sampleDone.add(w.k), () => {}), new Promise(r => setTimeout(r, 4000))]).then(() => { sampleWait.delete(w.k); sampleBusy--; w.res(); pumpSamples(); });
    }, 0);
  }
}
// for the checks: the queue's state, and samples warmed through it ([{ s, n }])
globalThis.codingMiskWarm = list => warmSamples(list, true);
globalThis.codingMiskSamples = { get pending() { return sampleQueue.length + sampleBusy; }, done: () => [...sampleDone] };
// Voice samples loaded ahead one at a time, each in a task of its own (#82): all of a song's samples loading together
// made the scheduler late with the CPU slowed ("took too long", "skip query: too late"). A sample already loaded or
// queued is skipped; warmOne resolves once its sample is loaded (a silent hit, gain 0).
const voiceDone = new Set(), voiceQueued = new Set(), voiceQueue = [];
let voicePumping = false;
const voicePath = v => ((customFiles[v.s] || [])[v.n]) || `${v.s}:${v.n}`;
const warmOne = v => { try { return Promise.resolve(globalThis.superdough({ s: v.s, n: v.n, gain: 0 }, globalThis.getAudioContext().currentTime + .3, .05)).then(() => { voiceDone.add(voicePath(v)); }, () => {}); } catch (e) { return Promise.resolve(); } };
// now: the samples of the window going on air go before those of a later song; a few (a typed line) load at once, not
// behind the sample loading (that one can take seconds with the CPU slowed)
function queueVoices(list, now = false) {
  const add = [];
  for (const v of list) { const k = voicePath(v); if (voiceDone.has(k)) continue; if (voiceQueued.has(k)) { if (!now) continue; const i = voiceQueue.findIndex(x => voicePath(x) === k); if (i < 0) continue; voiceQueue.splice(i, 1); } voiceQueued.add(k); add.push(v); }
  if (now && add.length <= 4) for (const v of add) warmOne(v).then(() => voiceQueued.delete(voicePath(v)));
  else if (now) voiceQueue.unshift(...add);
  else voiceQueue.push(...add);
  pumpVoices();
}
function pumpVoices() {
  if (voicePumping || !voiceQueue.length) return;
  voicePumping = true;
  const v = voiceQueue.shift();
  // (a sample that never answers does not hold the others back: 3 s at most)
  Promise.race([warmOne(v), new Promise(r => setTimeout(r, 3000))]).then(() => { voiceQueued.delete(voicePath(v)); voicePumping = false; setTimeout(pumpVoices, 0); });
}
// a radio window about to start on "bar": the samples of its first 4 bars loaded first (at most `wait` ms, ~100), then
// the rest one at a time, in bar order (voices: [{ s, n, at }] from the radio, at in the window's bars)
// (Compose's Play and seek: at most COLD_WAIT ms, and the samples before "bar" queued after the others, for a later seek
// back, narrator-caption-sync D6)
const COLD_WAIT = 400;
async function voicesFirst(voices, bar, wait = 100) {
  const due = voices.filter(v => v.at >= Math.floor(bar)).sort((a, b) => a.at - b.at);
  const first = due.filter(v => v.at < bar + 4 && !voiceDone.has(voicePath(v)));
  if (first.length && wait > 0) await Promise.race([Promise.all(first.map(warmOne)), new Promise(r => setTimeout(r, wait))]);
  queueVoices(due, true);
  if (wait === COLD_WAIT) queueVoices(voices.filter(v => v.at < Math.floor(bar)).sort((a, b) => a.at - b.at));
}
// the sounds of tracks brought in by a console change (console-add-ahead D4): every string of the tracks (values and
// keys: a drum row's key names its hit) that names a sound of the sound map, and the hits of a drum machine they name;
// soundfonts get every zone loaded (preloadFonts), samples one silent hit per sample of the bank (a texture plays
// `n("3 7")` of its bank; up to WARM_N of them). The loads run together, each started in a task of its own; fonts
// already loaded this way are not loaded again. (#82: no drum machine was ever loaded ahead, see soundsOfTracks, and only
// the first sample of a bank: both loaded on the entry bar, late)
const warmedFonts = new Set(), WARM_N = 12;
function soundsOfTracks(tracks) {
  // (the sound map keeps a drum machine's sounds in lower case, "rolandtr808_bd", while a track names "RolandTR808":
  // compared as written, no hit of a machine was ever loaded ahead, #82)
  const map = (globalThis.soundMap && globalThis.soundMap.get && globalThis.soundMap.get()) || {}, keys = Object.keys(map), names = new Set(), banks = new Set(), words = new Set();
  const walk = v => {
    if (typeof v === 'string') { const w = v.toLowerCase(); words.add(w); if (map[v]) names.add(v); else if (map[w]) names.add(w); else if (w.length > 2 && keys.length && keys.some(k => k.startsWith(`${w}_`))) banks.add(w); }
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { words.add(k.toLowerCase()); walk(x); }
  };
  for (const t of tracks || []) walk({ settings: t.settings, sound: t.sound, bank: t.bank, patterns: t.patterns });
  // (a drum machine: the hits the tracks name; all of its sounds only when they name none)
  const hits = [];
  for (const b of banks) { const all = keys.filter(k => k.startsWith(`${b}_`)), named = all.filter(k => words.has(k.slice(b.length + 1))); hits.push(...(named.length ? named : all)); }
  return [...new Set([...hits, ...names])].slice(0, 48);
}
async function warmTracks(tracks) {
  let names = [];
  try { names = soundsOfTracks(tracks); } catch (e) { return 0; }
  const map = (globalThis.soundMap && globalThis.soundMap.get()) || {}, ac = globalThis.getAudioContext && globalThis.getAudioContext();
  if (!ac || !globalThis.superdough) return 0;
  // (a silent hit 3 s ahead: one scheduled sooner than its sample loads logs "took too long", which the checks read as
  // a sound loaded late on its bar)
  const play = v => globalThis.superdough(v, globalThis.getAudioContext().currentTime + 3, .05);
  // (the samples of a bank: as many as it has, at most WARM_N; a voice bank is loaded by the voice queue)
  const count = s => { const d = s && s.data && s.data.samples; return Array.isArray(d) ? d.length : d && typeof d === 'object' ? Math.max(1, ...Object.values(d).map(x => (Array.isArray(x) ? x.length : 1))) : 1; };
  // (fonts each started in a task of its own, a font that never answers given up after 4 s; samples through the sample
  // queue, first in it, #82)
  const loads = [], samples = [];
  for (const name of names) {
    const s = map[name];
    const fonts = s && s.data && Array.isArray(s.data.fonts);
    if (!fonts) { if (!name.startsWith('say_') && s && s.data && s.data.type === 'sample') for (let i = 0, all = Math.min(WARM_N, count(s)); i < all; i++) samples.push({ s: name, n: i }); continue; }
    await new Promise(r => setTimeout(r, 0));
    const one = warmedFonts.has(name) ? Promise.resolve() : preloadFonts([name], { soundMap: globalThis.soundMap, play }).then(() => warmedFonts.add(name));
    loads.push(Promise.race([one.catch(() => {}), new Promise(r => setTimeout(r, 4000))]));
  }
  loads.push(warmSamples(samples, true));
  await Promise.all(loads);
  return names.length;
}
globalThis.codingMiskVoiceQueue = { get pending() { return voiceQueue.length + (voicePumping ? 1 : 0); } };
const warmVoices = sg => { try { queueVoices(voiceSamples(sg.build, getLang(), customFiles), true); } catch (e) {} };
// the radio's saved pattern preview: the pattern's loop in the song's key, chords and tempo, on an orbit well above the
// window's, the radio ducked to a quarter (12 dB) and never paused; it stops when the song on air changes
radioPreview = createPreview({
  sched, busy: () => !!(capture || fastJob),
  source: (id, key) => {
    if (!radioPv || radioPv.item.id !== id || !radio || !radio.on) return null;
    const st = radio.state, it = st && st.stream[st.onAir];
    if (!it || String(it.n) !== String(key)) return null;
    const c = radioPv.ctx, item = radioPv.item;
    const loop = loopSong({ ...item, kind: item.kind || 'basslines' }, { sound: item.sound ?? undefined, key: c.key, chords: c.chords, mode: (item.context || {}).mode || 'minor', bpm: c.bpm, meter: c.meter, beat: false, settings: item.settings });
    return { song: `radio:${it.n}`, key: String(it.n), loop, bpm: c.bpm, shift: 0, orbit: 40, sig: JSON.stringify(loop) };
  },
  compile: loop => compileSong(loop), duck: () => 0.25,
  // (the console redraws its listen buttons from the preview's state on its own)
  onChange: () => {},
});
globalThis.codingMiskRadioPreview = radioPreview;
// the options of how a song is made (new-song-panel D1): the radio's values and the New song panel's, apart
radioOptions = createSongOptions({ store, key: RADIO_KEY, recipes: RECIPES, artists: () => artistsTab.usable(), userPatterns: () => forRadio(patternsStore.list()) });
newSongOptions = createSongOptions({ store, key: NEW_SONG_KEY, recipes: RECIPES, artists: () => artistsTab.usable(), userPatterns: () => forRadio(patternsStore.list()), from: radioOptions });
newSong = createNewSongPanel({ root: $('#new-song'), button: $('#tr-new'), t, tx, esc, store, options: newSongOptions, radioOptions, recipes: RECIPES, artists: () => artistsTab.usable(), face: a => artistsTab.face(a), keepArtist: a => artistsTab.keep(a), invent: inventFor, keepStyle, toast, getLang, userPatterns: () => patternsStore.list(),
  onScratch: () => newEmptySong(), onGenerate: seed => generateNew(seed), onSurprise: () => surpriseNew() });
radio = createRadio({
  liveBus, root: $('#tab-radio'), placement: panelPlacement, t, tx, esc, store, options: radioOptions, recipes: RECIPES, toast, getLang, artists: () => artistsTab.usable(), face: a => artistsTab.face(a), keepArtist: a => artistsTab.keep(a), invent: inventFor, keepStyle,
  // the user's saved patterns join the songs where they fit (pattern-library; material-generator D10); the console
  // also reads their save date and use counts for its sorts (saved-patterns-list D5)
  userPatterns: () => forRadio(patternsStore.list(), { meta: true }),
  // a saved pattern queued from the console (Add as a new track, Replace) counts as one use
  onPatternUsed: id => patternsStore.markUsed(id),
  // a pattern the radio's track card made, saved from its Save key (console-track-card D7)
  savePattern: p => patternsStore.add(p),
  // the assistant's menu and its unavailable line open Settings → AI (ai-assistant D5)
  openSettings: () => { showTab('impostazioni'); afterSettings(() => { const c = settingsCard('#set-ai'); if (c) { c.scrollIntoView({ block: 'start', behavior: 'smooth' }); c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 1200); } }); },
  // the samples of the lines typed in the console (voice-full-controls D10): read again once the voice helper made them
  reloadSamples: bank => reloadSamples(bank),
  // the samples manifest, for the voices of Next changes (after-tests-oct28 D2)
  voiceFiles: () => customFiles,
  // my phrases (my-phrases): the snapshot a new session records, the lines typed in the console offered to the
  // collection (kind voice, the style's vocabulary group and the style), their samples temporary while unsaved, the
  // late save of the console's typed rows
  mine: () => phr.snapshot(getLang()),
  onTyped: ({ text, lang, song: sg }) => phr.offer(typedInput(text, lang, sg), { use: true }),
  onSampleMade: ({ text, lang, bank, song: sg }) => listTemp(text, lang, bank, `radio:${sg.id}`),
  typedSaved: (text, lang) => phr.isSaved(text, lang, 'voice'),
  saveTyped: x => { const r = phr.add(typedInput(x.text, x.lang, x.song), { use: true }); if (!r.error) toast(t('phSaved')); },
  player: {
    // a saved pattern heard before it goes in (radio-arrangement D9): toggle(item, { key, chords, bpm, meter, n })
    preview: {
      toggle: (item, ctx) => { const st = radioPreview.state; if (st && radioPv && radioPv.item.id === item.id) { radioPreview.stop(); radioPv = null; return false; } radioPv = { item, ctx }; return radioPreview.start(item.id, String(ctx.n)); },
      stop: () => { radioPv = null; radioPreview.stop(); },
      get on() { return radioPreview.state && radioPv ? radioPv.item.id : null; },
    },
    makePlayable: (sg, songs) => radioPlayable(sg, songs),
    // a radio song grows away from the page (radio-profiles stage 4)
    grow: (song, ctx) => growAway(song, ctx),
    // and a grown song is steered there (radio-profiles stage 5: commands as waypoints)
    steer: args => growAway(null, null, args),
    // the song on air steered in the console worker (incremental-steering D6): its console changes are steered there, so
    // the results kept for its other commands (a cancel, a typed line, the console's other buttons) serve them too, and
    // the other way round; never cancelled by a newer console change
    steerOnAir: args => growAway(null, null, args, null, 'console', null, true),
    // a Classic song steered there too (console-add-ahead D4: the console's "+" and "−")
    steerClassic: args => growAway(null, null, null, args, 'console'),
    // a Classic song steered there on a press of the console (#82), in the growth worker as a grown song's command
    steerPlain: args => growAway(null, null, null, args),
    // the growth and plan workers started ahead, with a session (#82)
    warm: () => warmLanes(),
    // a grown song's console change steered there, with the director's view (console-add-ahead D4)
    steerAhead: args => growAway(null, null, args, null, 'console'),
    // (a Classic song of an old session that grows after its steering: grown there too)
    growAhead: (song, ctx) => growAway(song, ctx, null, null, 'console'),
    // a console change dropped while its steering runs (a newer press, a push): its promise fails with "cancelled" and
    // its answer is left out. (incremental-steering D6: the worker is not stopped, as it keeps the song's steering
    // results; the next steering waits behind it and reuses what it steered, instead of steering every command again in
    // a new worker)
    // (a cancelled job still waiting in the page is never sent, #82)
    cancelAhead: () => { const L = lanes.console; if (!L.worker || !L.waits.size) return; for (const [id, w] of L.waits) if (!w.keep) { w.reject(new Error('cancelled')); L.waits.delete(id); } L.queue = L.queue.filter(j => L.waits.has(j.id)); },
    // the kept steering results of a song that left the air (its owner tag), or of every song ('*'), dropped in the
    // workers that steer (incremental-steering D6)
    forgetSteer: tag => { for (const k of ['grow', 'console']) { const L = lanes[k]; if (L.worker) L.worker.postMessage({ forget: tag }); } },
    // the sounds of the tracks a console change brings in, loaded and warmed at gain 0 before its bar (console-add-ahead
    // D4): resolves when done (each sound in a task of its own; a sound that never answers is given up after 4 s)
    warmTracks: tracks => warmTracks(tracks),
    // the main thread's cost of the last step evaluated by the transport, in ms (console-add-ahead D2)
    lastStep: () => lastStepMs,
    // (the window's sounds loaded ahead from its first bar, #82: before, only a window handed over while playing was)
    start: (p, bar, o) => { songLook(store.get('coding-misk-radio-look', 'palco')); return playSong(p, bar, 'radio', { voices: o && o.voices }).then(r => { setTimeout(() => { if (song === p) preloadSounds(p, bar); }, 0); return r; }); },
    // the next song's voice samples, as it will be written on air (#82)
    preloadVoices: list => queueVoices(list),
    // a typed line's sample loaded and decoded at once ({ s, n }): resolves once its buffer is ready, so the line is
    // put on a bar only then (#82: a sample still decoding on its bar was skipped, the line lost)
    loadVoice: v => { const k = voicePath(v); if (voiceDone.has(k)) return Promise.resolve(); voiceQueued.add(k); return warmOne(v).then(() => { voiceQueued.delete(k); }); },
    // resume after a pause: by hand, the user's code goes on
    resumeAt: (p, bar) => playSong(p, bar, 'radio', { keepHand: true }),
    // a new window while the radio plays: the code on air does not change, the steps to come do
    swap: p => {
      if (mode !== 'radio' || !song) return;
      radioWin = p;
      const s = sched(), cyc = s ? s.now() : 0;
      // (a window whose song on air changed while songs are shown one by one, radio-profiles D7: the new song's code
      // appears whole now, in its own view)
      // (a window still waiting to put its code in the editor is replaced by this one, which puts its own)
      const fresh = ((p.air || song.air) && p.id !== song.id || !!freshSoon) && !hand;
      song = p; typing = null; typingSoon = null; built = buildSteps(p.build).filter(x => x.at <= Math.floor(cyc)).length; cwAt = Math.floor(cyc);
      // (the soundfonts of the window loaded in a task of its own: finding them writes the code of every step, #82)
      warmVoices(p); setTimeout(() => { if (song === p) preloadSounds(p, cyc); }, 0); source = { kind: 'radio', name: p.title }; renderSource();
      // (#82: the new code goes into the editor and is evaluated in a task of its own, not in the frame of the song
      // change: the window holds the next song already, so the sound is the same; the steps and widgets wait for it)
      if (fresh) {
        const me = freshSoon = { p, bar: Math.floor(cyc) };
        setTimeout(() => { if (freshSoon !== me) return; freshSoon = null; if (mode !== 'radio' || song !== p || hand) return; ed.setCode(codeNow(p, me.bar)); ed.evaluate(); }, 0);
      }
    },
    // skip: the new window takes over now, its first song starts on "bar"
    // (its first bars' voice samples loaded first, #82: at most 100 ms, and never past the bar it starts on)
    jump: async (p, bar, o) => {
      if (mode !== 'radio' || !song) return;
      radioWin = p;
      if (o && o.voices) { const s = sched(), left = s && s.cps ? ((bar - s.now()) / s.cps) * 1000 - 60 : 0; await voicesFirst(o.voices, bar, Math.min(100, left)); }
      else warmVoices(p);
      // (stopped, or another window handed over, meanwhile)
      if (mode !== 'radio' || !song || radioWin !== p || !isPlaying()) return;
      setHand(false); resumeTo = null;
      song = p; typing = null; built = buildSteps(p.build).filter(x => x.at <= bar).length; cwAt = bar;
      source = { kind: 'radio', name: p.title }; renderSource();
      ed.setCode(codeNow(p, bar)); ed.evaluate();
      setTimeout(() => { if (song === p) preloadSounds(p, bar); }, 0);
    },
    stop: () => stop(),
    volume: () => ({ volume, muted }),
    setVolume: v => setVolume(v),
    toggleMute: () => toggleMute(),
    renderVolume: () => renderVolume(),
    // stops the sound and gives the bar it stopped at
    halt: () => { const s = sched(), cyc = s ? s.now() : 0; ed.stop(); return cyc; },
    capture: () => startCapture(),
    captureVideo: o => startVideoCapture(o),
    // Record makes audio or video, from the display next to it (#27)
    outKind: () => outKind(), outKindButton: () => outKindButton(),
    // the radio's fast export (#8): a range of songs or minutes; null cancels the export running
    exporting: () => !!fastJob, exportRadio: range => exportRadio(range),
    // the gear beside the radio's Export: Settings → Video and export (#53, export-gear-playlist D1), as every export row
    openVideoSettings: () => openExportSettings(),
    now: () => (sched() ? sched().now() : 0),
    saveSong: sg => { user.tracks.push({ ...clone(sg), id: 'u-' + Date.now() }); saveLibrary(); renderSongs(); toast(t('trackSaved')); },
    // sessions into playlists (#38): the lists to pick from, and adding (null: a new playlist)
    playlists: () => playlists.all.map(l => ({ id: l.id, name: songsView.listName(l) })),
    addSession: (listId, item) => { const l = listId ? playlists.get(listId) : playlists.create(t('newPlaylist')); if (!l) return; playlists.addSession(l.id, item); toast(t('plSessionAdded', { name: songsView.listName(l) })); if (playlistsTab) playlistsTab.render(); },
    // the song opens ready to play, not playing
    // before: the radio's stop, run only once the song opens (fix-32: unsaved changes ask first, the radio plays on)
    openSong: async function openSong(sg, before = null) {
      const tr = { ...clone(sg), kind: 'composed' };
      // (the same id too: a radio song opened again replaces the copy open, so its unsaved edits are asked about)
      if (dirty && !confirmTwice('load', t('loadConfirm'), () => openSong(sg, before))) return false;
      if (before) await before();
      await stop(); if (loadTrack(tr, null, true, true)) { if (mode !== 'track') backToTrack(); showTab('componi'); if (composeViews) composeViews.show('arrangement', { scroll: false }); } },
  },
});
radio.render();

// ---------- riferimenti ----------
function renderRefs() {
  builtTabs.add('riferimenti');
  $('#refs').innerHTML = REFS.map(([title, d, u]) => `<a class="card ref" href="${u}" target="_blank" rel="noopener"><strong>${esc(tx(title))} ↗</strong><span>${esc(tx(d))}</span></a>`).join('');
}

// ---------- lingua ----------
function renderStatic() {
  // a static button with data-ico draws its drawn icon before the label (controls-polish)
  $$('[data-i18n]').forEach(x => {
    if (x.dataset.ico) x.innerHTML = iconLabel(ICON_BY_NAME[x.dataset.ico] || '', t(x.dataset.i18n));
    else if (x.dataset.icoEnd) x.innerHTML = `<span class="ico-l">${esc(t(x.dataset.i18n))}</span>${ICON_BY_NAME[x.dataset.icoEnd] || ''}`;
    else x.textContent = t(x.dataset.i18n);
  });
  $$('[data-ico]:not([data-i18n])').forEach(x => { if (!x.querySelector('.ico')) x.innerHTML = ICON_BY_NAME[x.dataset.ico] || ''; });
  $$('[data-i18n-html]').forEach(x => { x.innerHTML = t(x.dataset.i18nHtml); });
  $$('[data-i18n-aria]').forEach(x => { x.setAttribute('aria-label', t(x.dataset.i18nAria)); });
  $$('[data-i18n-title]').forEach(x => { x.title = t(x.dataset.i18nTitle); });
  followSync();
  // the handles' names, the layout chooser and the stage bar's form with the new labels (layouts-and-navigation)
  if (globalThis.codingMiskLayout) globalThis.codingMiskLayout.relabel();
  if (globalThis.codingMiskStageBar) globalThis.codingMiskStageBar.relabel();
  if (globalThis.codingMiskSoulDisplay) syncSoulNote();
  if (!$('#lab-nav').hidden) labNav.render(true);
  opts($('#key'), KEYS.map(k => [k[0], k[2]]));
  opts($('#tk-type'), ['drums', 'bass', 'guitar', 'arp', 'hook', 'pad', 'texture', 'riser', 'code', 'voice', 'spoken'].map(k => [k, `${TYPE_ICON[k]}  ${t(k)}`]));
  opts($('#sc-meter'), METERS.map(([k]) => [k, k]));
  opts($('#sc-fade'), [['0', t('cut')], ['1', t('fade1')], ['2', t('fadeN', { n: 2 })], ['4', t('fadeN', { n: 4 })], ['8', t('fadeN', { n: 8 })]]);
  if (radio) radio.render();
  if (stylesTab) stylesTab.render();
  if (artistsTab) artistsTab.render();
  if (patternsTab) patternsTab.render();
  renderArtistPick();
  $('#tr-new').innerHTML = `${PLUS}<span>${esc(t('newTrack'))}</span>${CHEVRON}`;
  $('#looks').innerHTML = PICK_LOOKS.map(([k, l]) => `<option value="${k}">${esc(tx(l))}</option>`).join('') + `<option value="soul" disabled>${esc(t('soulLook'))} ${LOCK}</option>`;
  $('#looks').value = soulOverride ? 'soul' : look;
  $('#renders').innerHTML = RENDERS.map(([k, l]) => `<option value="${k}">${esc(tx(l))}</option>`).join('');
  $('#renders').value = render;
  $('#play').dataset.state = '';
  pageHeading();
}
function renderAll() {
  renderStatic(); renderSongs(); renderSounds(); renderSource(); renderArranger(); renderTrackPanel();
  // (Lessons, References and the Guide are built when first shown, lazy-load D2)
  if (builtTabs.has('lezioni')) renderLessons();
  if (builtTabs.has('riferimenti')) renderRefs();
  if (builtTabs.has('guida')) renderGuide();
  syncAll();
}
function changeLang(l) {
  setLang(l);
  compiled = compiled.pending ? heldCompiled() : playable({ ...T, kind: 'composed' });
  renderAll();
  if (decodeTab) decodeTab.render();
  if (mode === 'track' && ed && !isPlaying()) ed.setCode(compiled.code);
}
$$('[data-lang]').forEach(b => b.addEventListener('click', () => changeLang(b.dataset.lang)));
// settings page (#31): the gear opens it, a second press goes back to the tab before
// (its code loads on first open, lazy-load D1)
const loadSettings = () => lazyMod('settings', () => import('./settings/settings.js'), $('#tab-impostazioni')).then(m => { if (!settingsPage) makeSettings(m.createSettings); return settingsPage; });
// a layout chosen in the ☰ menu or in another tab: the Settings page shows it at once (its row and the changed mark)
document.addEventListener('misk-layout', () => { if (settingsPage && curTab === 'impostazioni') settingsPage.render(); });
function makeSettings(createSettings) {
settingsPage = createSettings({ root: $('#tab-impostazioni'), t, tx, esc, store, looks: PICK_LOOKS, toast, confirmTwice,
  app: {
    // the "Stage videos" card (stage-video D10)
    get stageVideos() { return svFolders; },
    // decoded tracks (track-to-code D3): their records travel in the backup without the files' handles
    // (decode-library D14): the 100 used last by default, every record in batches with "Include all Decode analyses"; the
    // import compares with the light index; mixtapes and folder names without handles (D11)
    decodes: {
      // (the Decode tab's code loads first when it was not opened yet, lazy-load D4)
      recent: n => loadDecode().then(d => d.store.recent(n), () => []),
      each: (fn, batch) => loadDecode().then(d => d.store.each(fn, batch), () => 0),
      import: list => loadDecode().then(d => d.store.importMany(list), () => 0),
      mixtapes: () => loadDecode().then(d => d.panel.exportMixtapes(), () => null),
      importMixtapes: v => loadDecode().then(d => d.panel.importMixtapes(v), () => 0),
    },
    // voices and phrases (my-phrases D3, D4, D6): the card's settings, the space of the samples, the link to the Voci tab
    phrases: {
      settings: () => phr.settings, set: patch => phr.setSettings(patch), count: () => phr.items.length, open: s => openVoices(s),
      space: async () => {
        if (!voiceHelper) { const n = Object.entries(customFiles).filter(([b]) => /^say_/.test(b)).reduce((a, [, l]) => a + l.length, 0); return t('setPhSpaceNoHelper', { n }); }
        try { const u = await (await fetch('/voice/usage')).json(); const all = Object.values(u.banks || {}).flat(); return `${sizeText(all.reduce((a, x) => a + x.b, 0))} · ${all.length}`; } catch (e) { return '—'; }
      },
    },
    // texts on stage (spoken-text-on-stage D7)
    setCaptions: f => setCaptions(f), capsSkipNext: v => (v === undefined ? capsSkipNext : (capsSkipNext = !!v)),
    ui: () => ui, setUi: v => setUi(v), layout: () => pageLayout.layout(), setLayout: l => pageLayout.setLayout(l), hwChecks: () => hwChecks, setHwChecks: v => setHwChecks(v), hwAmber: () => hwAmber, setHwAmber: on => setHwAmber(on), lang: () => getLang(), setLang: l => changeLang(l),
    // code themes (code-themes D6): the settings, a change, and the theme Automatic uses now
    codeTheme: { settings: () => codeThemes.settings(), set: patch => codeThemes.set(patch), autoName: l => codeThemes.autoName(l), get current() { return codeThemes.current; } },
    volume: () => volume, setVolume: v => setVolume(v),
    // code widgets (code-widgets D1): a stopped song shows its code with the new settings; a playing one takes them at
    // its next step, section or evaluation
    // stage-app-widgets D5: the quick switch above the visual follows the card
    stageWidgetsChanged: () => syncWidgetsBtn(),
    widgetsChanged: () => { globalThis.miskWidgets = { ...widgetGroups(), roll: (globalThis.miskWidgets || {}).roll || null }; if (ed && !isPlaying() && mode === 'track' && compiled) ed.setCode(compiled.codeAt ? codeFor(compiled, 0) : compiled.code); markMuted(); },
    // the video recorder is made after the settings: a page opened on the settings gets its preview below
    videoPreview: el => { try { video.preview(el); } catch (e) {} },
    // code-over-visual D13: the Code over card's preview; a change of its settings reaches the stage at once
    coPreview: el => { try { video.previewOver(el); } catch (e) {} },
    codeOverChanged: () => { try { syncCodeOver(); } catch (e) {} },
    fragmentsFromRecipe: (recipe, anchor) => openFragMenu(recipe, anchor),
    stageRatio: () => stageRatio(),
    fragPreview: (el, opts) => { try { video.previewVertical(el, opts, c => (song && song.meta ? song.meta.sectionAt(c) : -1)); } catch (e) {} },
    liveOpenWindow: () => liveLink.openWindow(), liveOpenRoom: () => liveLink.openRoom(), liveOn: () => { try { return liveLink.on; } catch (e) { return false; } },
    // hidden built-in songs (#68, D3b): how many, and all of them shown again
    hiddenSongs: () => (user.hidden || []).length, showHiddenSongs: () => showHiddenSongs(),
    setRender: v => { render = renderOf(v); store.set('coding-misk-render', render); $('#renders').value = render; },
    radioSettings: () => (radio ? radio.settings : { transition: 'artist', harmony: 'artist', profile: 'artist', scope: 'song', material: 'mix' }), setRadio: (k, v) => radio && radio.setOption(k, v),
  } });
}
$('#open-settings').addEventListener('click', () => showTab($('#tab-impostazioni').hidden ? 'impostazioni' : prevTab));

renderAll();
startHardware();
// the Guide tab held the Strudel lessons before #48: a tab remembered from then opens the lessons, once
if (!store.get('coding-misk-guide-v', 0)) {
  if (store.get('coding-misk-tab', '') === 'guida') store.set('coding-misk-tab', 'lezioni');
  if (modeTabs.lab === 'guida') { modeTabs.lab = 'lezioni'; store.set('coding-misk-mode-tabs', modeTabs); }
  store.set('coding-misk-guide-v', 1);
}
{ const tb = store.get('coding-misk-tab', 'componi'); if (TABS.includes(tb)) showTab(tb); }
// the work area is built and its tab shown: it appears now, in place (light-start D3)
document.documentElement.dataset.ready = '1';
updateShare();
// the soul scene (#46): the radio's song on air (with the director's plan), or the song playing elsewhere
const soul = createSoulScene({
  store, isHw: () => ui === 'hw', baseLook: () => soulBase,
  getSource(cyc) {
    if (fv) return fv.soulSrc;
    if (mode === 'radio' && radio && radio.on) return radio.soulSource(cyc);
    const it = mixActive() ? mixS.items[0] : null, sg = it ? it.song : song && song.doc;
    if (!sg || !sg.sections || !sg.tracks) return null;
    return { key: `song:${sg.id || sg.title}`, song: sg, ctx: {}, bar: it ? cyc - it.start : cyc };
  },
  onChange: () => syncSoul(),
});
globalThis.codingMiskSoul = soul;
// the Soul display (#46, phase 2): hidden in a bay beside the stage; with override on, the stage shows the soul
const soulDisplay = createSoulDisplay({
  stagewrap: $('#stagewrap'), row: $('#stagerow'), scene: soul, store, isHw: () => ui === 'hw',
  getCyc: () => (isPlaying() ? sched().now() : 0), isPlaying,
  onOverride: on => { soulOverride = on; syncAll(); },
  // L2 and L3: the display takes the stage's place, the stage goes to size zero and the cable is off (D5)
  inPlace: () => ['l2', 'l3'].includes(document.documentElement.dataset.layoutNow),
  onOpen: () => syncSoulNote(),
  onNoCable: () => flashSoulNote(),
  onStage: () => { if (stageVideo) stageVideo.tick(); },
});
globalThis.codingMiskSoulDisplay = soulDisplay;
// the stage bar's note while the display stands in the stage's place: the cable plug is not available there
// (the full text when the bar has room for it, else a short one, measured by the stage bar (ly22); the tooltip and
// the accessible name always carry the full text)
// (fix-30, dp6: the bar keeps the song's readout; the short note flashes over it for about 2 s only when the person
// tries to plug the cable, the display's override key, and never changes the bar's form)
let soulNoteTimer = 0;
function flashSoulNote() {
  const n = $('#soul-note');
  n.title = t('soulCableOffTip'); n.setAttribute('aria-label', t('soulCableOff'));
  n.innerHTML = `${CABLE_OFF}<span>${esc(t('soulCableOffShort'))}</span>`;
  n.hidden = false;
  clearTimeout(soulNoteTimer);
  soulNoteTimer = setTimeout(() => { n.hidden = true; }, 2000);
}
function syncSoulNote() {
  if (soulDisplay.open && soulDisplay.place === 'in') return;
  clearTimeout(soulNoteTimer); $('#soul-note').hidden = true;
}
document.addEventListener('misk-layout', () => { soulDisplay.relayout(); syncSoulNote(); });
function syncSoul() {
  $('#soul-name').textContent = soul.label;
  $('#soul-ctl [data-soul="lock"]').setAttribute('aria-pressed', soul.locked);
}
$('#soul-ctl').addEventListener('click', e => {
  const b = e.target.closest('[data-soul]'); if (!b) return;
  if (b.dataset.soul === 'lock') soul.locked = !soul.locked; else soul[b.dataset.soul]();
});
syncSoul();
// what plays, for the studio scene (#28) and the video's title card (#27): the radio's song on air, or the song playing elsewhere
function stageInfo(cyc) {
  // (the step line of the moment becomes the prompt of the "Claude" look; say becomes the line heard)
  const stepOf = i => (i && i.say ? { text: i.say, at: i.sayAt } : null);
  if (fv) return { ...fv.info, ...capInfo(stageCaptions(cyc, { history: true }), fv.info.bar - cyc, stepOf(fv.info)) };
  if (mode === 'radio' && radio && radio.on) { const i = radio.info(cyc); return i ? { ...i, ...capInfo(stageCaptions(cyc, { history: true }), i.bar - cyc, stepOf(i)) } : i; }
  if (!song || !song.meta) return { title: T.title };
  const it = mixActive() ? mixS.items[0] : null, rel = it ? cyc - it.start : cyc;
  const said = saidSteps(song).filter(x => x.at <= cyc).pop(), step = said ? { text: sayText(said.say, getLang()), at: said.at - (it ? it.start : 0) } : null;
  return { title: it ? it.song.title : mode === 'track' ? T.title : song.title, bar: rel, bars: it ? it.bars : song.meta.bars, bpm: Math.round((song.meta.bpm || [])[Math.max(0, Math.floor(cyc))] || 0) || undefined, ...capInfo(stageCaptions(cyc, { history: true, hand }), rel - cyc, step) };
}
// The captions now (spoken-text-on-stage): { rows, tag, history } of the fast video's song, the radio's song on air or
// the song playing. o: hand (typing by hand), history (the "Claude" look's exchanges)
function stageCaptions(cyc, o = {}) {
  if (fv) return fv.captions ? captionFrame(fv.captions, cyc, capS, { ...o, video: true, barSec: barSecOf(fv.meta, cyc) }) : NO_CAPTIONS;
  if (mode === 'radio' && radio && radio.on) { const r = radio.captions(); return r ? captionFrame(r.lines, cyc, capS, { ...o, offset: r.offset, barSec: barSecOf(song && song.meta, cyc) }) : NO_CAPTIONS; }
  if (!song || !song.build) return NO_CAPTIONS;
  const late = lateCaps.length ? lateCaps.filter(x => x.build === song.build) : null;
  return captionFrame(late && late.length ? [...capsOf(song), ...late].sort((a, b) => a.at - b.at) : capsOf(song), cyc, capS, { ...o, barSec: barSecOf(song.meta, cyc) });
}
// what the looks read from the captions (D4): say and sayAt, the line heard now (the Studio monitor types it), with its
// kind; prompt and promptAt, the step line (the "Claude" look's prompt); captions, the frame with its history, every bar
// moved by `shift` (from the song's bars to the info's own: a song of the radio counts from its start). The "Claude"
// look draws its replies only with the card's "Replies in the Claude look" on
function capInfo(f, shift, step) {
  const top = f.rows[0] || null, mv = r => ({ ...r, at: r.at + shift, until: r.until + shift });
  return {
    say: top ? top.text : '', sayAt: top ? top.at + shift : 0, sayKind: top ? top.kind : null, sayLen: top && top.len ? top.len : 0, sayWho: top && top.kind !== 'step' ? capLabel(top.kind) : '',
    prompt: step ? step.text : '', promptAt: step ? step.at : 0,
    captions: capS.on && capS.claude ? { rows: f.rows.map(mv), tag: f.tag, history: f.history.map(mv), marks: capS.marks, transcript: claudeTranscript() } : null,
  };
}
// the section around a cycle for the widget looks (widgets-on-stage D5): the fast video's song, the radio's song on air,
// the song playing; null: the stage counts sections of 8 bars
function stageSection(cyc) {
  const of = m => { if (!m || !m.sections || !m.sections.length) return null; const s = m.sections[Math.max(0, m.sectionAt(Math.min(cyc, m.bars - 0.001)))]; return s ? { start: s.start, end: s.start + s.len } : null; };
  if (fv) return of(fv.meta);
  if (mode === 'radio' && radio && radio.on) {
    const rs = radio.state, it = rs && rs.stream[rs.onAir], doc = it && it.song;
    if (!doc || !Array.isArray(doc.sections)) return null;
    let at = it.start;
    for (const x of doc.sections) { if (cyc < at + x.bars) return { start: at, end: at + x.bars }; at += x.bars; }
    return null;
  }
  return song && song.meta ? of(song.meta) : null;
}
// the section around a cycle with its name, its number and the next one, for the text interfaces of the Terminal render
// and the "Claude" look (widget-render-styles D10): { label, i, n, end, next } or null
function stageSectionInfo(cyc) {
  const of = m => {
    if (!m || !m.sections || !m.sections.length) return null;
    const i = Math.max(0, m.sectionAt(Math.min(cyc, m.bars - 0.001))), s = m.sections[i], nx = m.sections[i + 1];
    return s ? { label: s.label, i, n: m.sections.length, end: s.start + s.len, next: nx ? nx.label : null } : null;
  };
  if (fv) return of(fv.meta);
  if (mode === 'radio' && radio && radio.on) {
    const rs = radio.state, it = rs && rs.stream[rs.onAir], doc = it && it.song;
    if (!doc || !Array.isArray(doc.sections)) return null;
    let at = it.start;
    for (let i = 0; i < doc.sections.length; i++) {
      const x = doc.sections[i], nx = doc.sections[i + 1];
      if (cyc < at + x.bars) return { label: x.name || x.label || '', i, n: doc.sections.length, end: at + x.bars, next: nx ? nx.name || nx.label || '' : null };
      at += x.bars;
    }
    return null;
  }
  return song && song.meta ? of(song.meta) : null;
}
// the render while a video records from the stage (not the whole tab): the video's own; else the stage's
// the Video look (stage-video): the live layer, its sources and the look drawn while it has nothing to show
// (for the checks, until a folder exists: a list of files that stand in for the stage video folders)
let svTestFiles = null;
const svFiles = () => svTestFiles || (svFolders ? svFolders.playable() : []);
// the Decode track with a video track, while the Decode track counts as the player: open in Decode, or playing (D3)
const svTrack = () => {
  if (!decodeShown()) return null;
  const f = decodeTab.videoFile;
  return f ? { key: `${f.name}|${f.size}|${f.lastModified}`, file: f, time: () => decodeTab.fileNow(), playing: decodeTab.playing } : null;
};
// the song on the stage, for one stage video per song (D5): the Decode track, the radio's song on air, the song in Compose
const svSong = () => {
  if (decodeShown()) { const f = decodeTab.file; return f ? `decode:${f.name}|${f.size}` : 'decode'; }
  if (mode === 'radio' && radio && radio.on) { const rs = radio.state, it = rs && rs.stream[rs.onAir]; return it ? `radio:${it.id}` : 'radio'; }
  // Compose: the song playing, else the song open
  const sg = isPlaying() ? song : null;
  return `compose:${(sg && sg.id) || T.id || ''}`;
};
// the next song when it is known (the radio's next item), so its file is read ahead (D9b)
const svNext = () => {
  if (mode === 'radio' && radio && radio.on) { const rs = radio.state, it = rs && rs.stream[rs.onAir + 1]; return it ? `radio:${it.id}` : null; }
  return null;
};
// the open song's own look (D2): in the radio the song on air, in Decode none
const ownLook = () => {
  if (decodeShown()) return null;
  if (mode === 'radio' && radio && radio.on) { const rs = radio.state, it = rs && rs.stream[rs.onAir]; return it && it.song ? it.song.look : null; }
  return T.look;
};
// the "Stage videos" folders (D10): their list, access and scan; a change runs the layer's rules and redraws the card
svFolders = createStageFolders({ onChange: () => { if (stageVideo) stageVideo.filesChanged(); syncSvChip(); if (settingsPage && !$('#tab-impostazioni').hidden) settingsPage.render(); } });
if (look === 'video') svFolders.need();
// a recording or the live output window draws the stage (D9, D11): the video stays needed while the page is hidden. A
// layout or view whose stage area is not drawn (code only) does not keep it; the whole tab captures the page as it is
const drawsStage = A => !!(A && A.stage && A.stage.w > 0 && A.stage.h > 0 && A.stage.a !== 0);
const svKeep = () => {
  try {
    if (video.on) { const l = video.layout; return l === 'tab' || drawsStage(TIMELINE_LAYOUTS.includes(l) ? liveAreas(l, 1920, 1080) : layoutAreas(l, 1920, 1080)); }
    if (video.live.on) { const p = video.live.preset; return drawsStage(liveAreas(p && p.view, 1920, 1080)); }
  } catch (e) { /* no recording */ }
  return false;
};
stageVideo = createStageVideo({
  look: () => look, soul: () => soulOverride, playing: () => isPlaying(), track: svTrack, files: svFiles, songKey: svSong, nextKey: svNext,
  // the layout tells "hidden" itself when the stage is at size zero (the Soul display in its place, D5 and Risks): a
  // zero-size box can still count as intersecting
  stageOff: () => soulDisplay.stageOff || pageLayout.stageHidden(),
  keep: svKeep,
  stageEl: $('#stagewrap'), codeFull: () => $('#codecol').classList.contains('full'),
  note: (kind, v) => { if (kind === 'skip') toast(t('svSkipped', v)); },
});
let svBands = { ui: null, c: '#000' };
const stageFallback = () => (stageVideo.loading && lookBeforeVideo && lookBeforeVideo !== 'video' ? lookBeforeVideo : fallbackLookOf(ownLook(), PICK_LOOKS.map(l => l[0])));
// the stage's "Allow stage videos" chip (D2): Video chosen, nothing to show because the folders wait for access
let svChip = null;
function syncSvChip() {
  const b = $('#sv-allow'); if (!b || !stageVideo) return;
  const on = look === 'video' && !soulOverride && !svTrack() && !!svFolders && svFolders.waiting();
  if (on !== svChip) { svChip = on; b.hidden = !on; }
}
$('#sv-allow').addEventListener('click', () => { svFolders.allow().then(() => { stageVideo.tick(); syncSvChip(); }); });
globalThis.codingMiskStageVideo = {
  folders: () => ({ list: svFolders.list(), playable: svFolders.playable().map(f => f.key), waiting: svFolders.waiting() }),
  layer: stageVideo, fallback: stageFallback, state: () => ({ ...stageVideo.state(), look, drawn: globalThis.codingMiskStageDrawn, fallbackLook: stageFallback(), song: svSong() }),
  testFiles: list => { svTestFiles = list; stageVideo.filesChanged(); },
};
const recRender = () => { try { return video.on && video.layout !== 'tab' ? outRender(video.opts().render) : render; } catch (e) { return render; } };
const visuals = startVisuals({
  // a video being recorded from the stage (not the whole tab) draws the video's render
  getS: () => ({ look: soulOverride ? 'soul' : look, render: recRender(), light: renderLight(), density: renderDensity() }), soul,
  // light-theme: the stage stays dark, its widgets take the neon palette in the light app theme
  stage: {
    settings: () => stageWidgets().S, options: () => stageWidgets().sw, section: stageSection, theme: () => (ui === 'hw' ? 'hw' : 'neon'),
    sectionInfo: stageSectionInfo,
    // the Video look (stage-video D2, D7): the live picture, the size mode, Fit's bands, the look without Video
    video: () => { const f = stageVideo.frame(); if (f) lookBeforeVideo = null; return f; },
    videoSize: () => svSizeOf(store.get(SV_KEY, null)),
    // the Oscilloscope look's stored settings (oscilloscope-visual D7), read each frame so a change shows at once
    oscilloscope: () => store.get(OSC_KEY, null),
    videoBands: () => { if (svBands.ui !== ui) svBands = { ui, c: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#000' }; return svBands.c; },
    fallbackLook: stageFallback,
    word: (k, vars) => { const key = `term:${k}`, v = t(key, vars); return v === key ? null : v; },
    lookName: l => { const x = LOOKS.find(([k]) => k === l); return x ? tx(x[1]) : l; },
    renderName: r => { const x = RENDERS.find(([k]) => k === r); return x ? tx(x[1]) : r; },
    seed: () => (fv ? fv.seed : (song && song.id) || ''),
    // stage-app-widgets D1: the app widgets' settings and context, as the code's app widgets have them
    app: cyc => {
      const sg = fv ? { doc: fv.doc, meta: fv.meta } : song;
      return { S: awSettingsCached(), ctx: { ...songAt(sg, cyc), songNotes: fv ? fv.songNotes || null : songNotesFor(song), lang: getLang(), font: '"JetBrains Mono", monospace' } };
    },
    label: inst => { const k = `stInst:${inst}`, v = t(k); return v === k ? inst : v; },
    // code-over-visual D7: the side of the stage away from the code drawn over it (video, live picture, fast video, page)
    free: () => {
      if (fv) return fv.overFree || null;
      const v = video.overSide(); if (v) return v;
      const S = coSettings(); return S.stage ? (S.side === 'whole' ? 'none' : S.side === 'right' ? 'left' : 'right') : null;
    },
  },
  afterFrame: (cyc, playing) => { stageVideo.tick(); syncSvChip(); video.frame(cyc, playing); drawStageOver(cyc); drawEditorWidgets(cyc); liveLink.tick(); },
  getInfo: stageInfo,
  getSteps: () => meterSteps(secFull().meter),
  // il sequencer mostra il playhead solo se la scena selezionata è quella che sta suonando
  getMode: () => (mode === 'track' && song && isPlaying() && arrSec(song.meta.sectionAt(sched().now())) === sel ? 'comp' : 'free'),
  isPlaying, sched,
  readout(cyc, step, playing) {
    if (!playing) return `${secFull().bpm} BPM  ·  ${paused ? t('resume').replace('▶ ', '') : t('rdPaused')}\n${t('rdHint')}`;
    const bar = Math.floor(cyc);
    const cur = song && mode === 'track' ? T.sections[arrSec(song.meta.sectionAt(cyc))] : null;
    const bpm = Math.round(sched().cps * 240 * (cur ? meterSteps(cur.meter || '4/4') / 16 : 1));
    let line2 = $('#src').textContent;
    if (song) {
      const i = song.meta.sectionAt(cyc), sec = song.meta.sections[i];
      line2 = `${song.title}  ·  ${sec ? sec.label : ''}`;
      const k = mode === 'track' ? arrSec(i) : -1;
      if (mode === 'track' && sec && T.sections[k]) {
        const st = { ...SECTION_DEFAULTS, ...T.sections[k] }, tr = (KEYS.find(k => k[0] === st.key) || [0, 0])[1];
        const prog = PROGS[st.chords][1], pos = (bar - sec.start) % prog.length;
        line2 += '\n' + prog.map(c => chordName(c, tr)).map((n, j) => j === pos ? `[${n}]` : ` ${n} `).join('');
      }
    }
    return `${bpm} BPM  ·  ${t('rdBar')} ${String(bar + 1).padStart(3, '0')}.${(step >> 2) + 1}\n${line2}`;
  },
});
// the video recorder (#27): its frame is drawn after each stage frame
// the timeline of the song on air (#65): the radio's song on air with its own bars, or the song playing
const tlShapes = new WeakMap();
function timelineShape(doc) {
  if (!tlShapes.has(doc)) {
    const sh = shapeOf(doc, d => absoluteClips(clone(d))), map = doc.build ? buildMap(doc, sh.bars) : {};
    sh.tracks = sh.tracks.map(tr => ({ ...tr, off: (map[tr.id] || {}).off || [], marks: (map[tr.id] || {}).marks || [] }));
    tlShapes.set(doc, sh);
  }
  return tlShapes.get(doc);
}
function timelineNow(cyc) {
  let doc = song && song.doc, bar = cyc;
  // a fast video: the song (or the session's song) being rendered
  if (fv) { if (!fv.soulSrc) return null; doc = fv.soulSrc.song; bar = fv.soulSrc.bar; }
  if (mode === 'radio' && radio && radio.on) { const rs = radio.state, it = rs && rs.stream[rs.onAir]; if (it && it.song) { doc = it.song; bar = cyc - it.start; } }
  if (!doc || !doc.sections || !doc.tracks) return null;
  try { return { shape: timelineShape(doc), bar, live: Array.isArray(doc.build) && doc.build.length > 0, sayOf: s => sayText(s, getLang()) }; } catch (e) { return null; }
}
// the code's colours and font in videos (code-themes D8): the code theme's, or the app theme's colours with
// Settings → Video → Code colours; dim: the text of muted lines
function videoCodeTheme() {
  const c = codeThemes.current, app = (store.get('coding-misk-video', {}) || {}).codeColors === 'app';
  return { id: c.id, roles: app ? null : c.roles, family: c.family, dim: c.dim };
}
// (for checks: what a video would draw with now)
codeThemes.forVideo = videoCodeTheme;
// ---------- "Code over" (code-over-visual) ----------
const coSettings = () => codeOverSettings(store.get(CO_KEY, null));
const awSettings = () => appWidgetSettings(store.get(AW_KEY, null));
// (the stage asks every frame: read again only when the stored text changes)
const awSettingsCached = (() => { let raw, cur = null; return () => { let a = null; try { a = localStorage.getItem(AW_KEY); } catch (e) {} if (!cur || a !== raw) { raw = a; cur = awSettings(); } return cur; }; })();
// the notes of the playing pattern for the app widgets, queried a cycle at a time and kept while the pattern stays
const liveCache = { pat: null, by: new Map() };
function liveNotes(c0, c1) {
  const s = sched(), p = s && s.pattern;
  if (!p || typeof p.queryArc !== 'function') return [];
  if (p !== liveCache.pat) { liveCache.pat = p; liveCache.by.clear(); }
  const out = [];
  // (nothing before the song's start: the fast video has no notes there either)
  for (let c = Math.max(0, Math.floor(c0)); c < Math.ceil(c1); c++) {
    let list = liveCache.by.get(c);
    if (!list) {
      try { list = p.queryArc(c, c + 1).filter(h => h.hasOnset() && h.whole).map(noteOfHap); } catch (e) { list = []; }
      liveCache.by.set(c, list);
      if (liveCache.by.size > 48) liveCache.by.delete(liveCache.by.keys().next().value);
    }
    for (const x of list) if (x.e > c0 && x.b < c1) out.push(x);
  }
  return out;
}
// the places of the haps sounding now ([from, to] offsets into the code evaluated)
function liveSpans() {
  const s = sched();
  if (!s || !s.pattern || !isPlaying()) return null;
  const now = s.now(), out = [];
  try {
    for (const h of s.pattern.queryArc(now, now + 1e-4)) {
      if (!h.whole || h.whole.begin.valueOf() > now || h.whole.end.valueOf() <= now) continue;
      for (const l of (h.context && h.context.locations) || []) out.push([l.start, l.end]);
    }
  } catch (e) { return null; }
  return out;
}
// the line being typed now: the app's typing (D5), else the user's own while typing by hand (CodeMirror's caret)
function liveCursor() {
  if (typing || resumeTo) return typingCursor;
  if (performance.now() - handKeyAt < 1200 && ed && ed.editor) {
    try { const st = ed.editor.state, head = st.selection.main.head, ln = st.doc.lineAt(head); return { line: ln.number - 1, col: head - ln.from, editing: true }; } catch (e) {}
  }
  return typingCursor ? { ...typingCursor, editing: false } : null;
}
// the sounds the whole song uses, for the hit grid's rows (cd1), read once from the code of its segments; null for a
// loop or a song without a plan (the grid then shows the rows it has heard)
const songNotesMemo = new WeakMap();
function songNotesFor(sg) {
  if (!sg || !sg.meta || sg.loop) return null;
  if (!songNotesMemo.has(sg)) {
    let r = null;
    try { r = songNotesOfSegments(segmentsOf(sg, codeFor)); } catch (e) { console.warn('[hit grid rows]', e); }
    songNotesMemo.set(sg, r);
  }
  return songNotesMemo.get(sg);
}
// the song's meter and key at a bar (the doc's section), for the hit grid's steps and the tone cloud's names
function songAt(sg, bar) {
  const d = sg && sg.doc, i = sg && sg.meta ? sg.meta.sectionAt(Math.max(0, Math.min(sg.meta.bars - 0.001, bar))) : -1, sec = d && d.sections && d.sections[i];
  return { meter: (sec && sec.meter) || '4/4', key: (sec && sec.key) || '' };
}
function codeOverNow(cyc) {
  const S = coSettings(), aw = awSettings(), lit = codeThemes.current.S.lit || 'outline';
  if (fv) {
    const st = globalThis.codingMiskFastStageNotes;
    return { S, aw, litForm: lit, fast: true, song: `fv:${fv.seed}`, cursor: fv.cursor || null, lit: fv.lit || null, notes: st ? notesOfStore(st, () => st.instruments) : null, songNotes: fv.songNotes || null, ...songAt({ doc: fv.doc, meta: fv.meta }, cyc), lang: getLang(), render: fv.render || 'normal' };
  }
  return { S, aw, litForm: lit, fast: false, song: song ? song.id || song.title || '' : '', cursor: S.edit ? liveCursor() : null, lit: (sp => (sp ? [{ evaluated: evaluatedCode, spans: sp }] : null))(liveSpans()), notes: isPlaying() ? liveNotes : null, songNotes: songNotesFor(song), ...songAt(song, cyc), lang: getLang(), render: recRender() };
}
const video = createVideo({
  visuals, store, t, esc,
  getCodeTheme: videoCodeTheme,
  getCodeOver: codeOverNow,
  // code-widgets D11: the widgets drawn in the page (never in a fast video, whose code is not the page's)
  getWidgets: () => { const S = cwSettings(), M = globalThis.miskWidgetCanvases; if (fv) return fv.widgets ? { dim: S.dim, canvas: (type, i, key) => fv.widgets.canvas(type, i, key, fv.cyc, fv.t, fv.master) } : null; if (!S.on || !M) return null; return { dim: S.dim, canvas: (type, i) => { const k = `_widget__${type}_${i}`; if (M.has(k)) return M.get(k); for (const [id, c] of M) if (id.endsWith(k)) return c; return null; } }; },
  soulFrame: (cyc, playing, scale) => soul.frame(cyc, playing, scale),
  soulView: () => soul.shown,
  getCode: () => (fv ? fv.code : (ed && ed.code) || ''),
  getInfo: stageInfo,
  getTimeline: cyc => timelineNow(cyc),
  getHighlights: () => !!(fv ? exportCtl && exportCtl.highlights : song && song.ctl && song.ctl.highlights),
  // the captions of a video frame (D6): the stage's, with "In videos too"; none over the "Claude" look, which draws its
  // replies itself (D4). look: the look the frame draws
  getCaptions: (cyc, lookNow) => {
    if (!fv && !(isPlaying() && resumeTo === null)) return null;
    const l = lookNow || (fv ? fv.look : look);
    if (l === 'claude' && capS.claude) return null;
    const f = stageCaptions(cyc, { video: true, hand: !fv && hand });
    return f.rows.length || f.tag ? { frame: f, S: capS, label: capLabel, hw: ui === 'hw' } : null;
  },
  // the soul panel: as the direction says ('auto': only while the Soul display is on and the stage does not show the soul)
  getSoul: () => {
    const d = video.opts().soul, panel = { canvas: (cyc, playing, scale) => soul.frame(cyc, playing, scale) };
    if (fv) return d === 'panel' || (d === 'auto' && soulDisplay.open && soulDisplay.mode === 'soul') ? panel : null;
    if (d === 'off' || soulOverride) return null;
    return d === 'panel' || (soulDisplay.open && soulDisplay.mode === 'soul') ? panel : null;
  },
});
globalThis.codingMiskVideo = video;
// (for the checks: the stage, to draw frames of a look at given times, widgets-on-stage)
globalThis.codingMiskVisuals = visuals;
// live output (#52): the broadcast window draws through this link, the control room talks to it
const liveLink = createLiveLink({
  video, visuals,
  getState: () => { const i = stageInfo(isPlaying() ? sched().now() : 0) || {}; return { title: i.title || '', artist: i.artist || '', playing: isPlaying(), radio: !!(mode === 'radio' && radio && radio.on) }; },
});
if (settingsPage && !$('#tab-impostazioni').hidden) settingsPage.render();

// last played (#67): a song counts as played after 10 seconds of playback; the radio counts the song on air
{
  let cur = null, since = 0, counted = false;
  setInterval(() => {
    let id = null;
    try {
      if (isPlaying()) {
        if (mode === 'radio' && radio && radio.on) { const rs = radio.state, it = rs && rs.stream[rs.onAir]; id = it && it.song ? it.song.id : null; }
        else id = song && song.id;
      }
    } catch (e) { id = null; }
    if (id !== cur) { cur = id; since = Date.now(); counted = false; return; }
    if (id && !counted && Date.now() - since >= 10000) {
      counted = true;
      // my phrases a song says count a use when it plays (my-phrases D4: radio on air, Compose Play)
      try {
        const caps = mode === 'radio' && radio && radio.on ? ((radio.captions() || {}).lines || []) : capsOf(song);
        phr.countPlayed(caps.filter(x => x.kind !== 'step').flatMap(x => String(x.text || '').split(' · ')));
      } catch (e) { /* no captions yet */ }
      const played = store.get('coding-misk-played', {}) || {};
      played[id] = Date.now(); store.set('coding-misk-played', played);
    }
  }, 1000);
}
