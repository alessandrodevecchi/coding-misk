// Settings with an index (settings-index, #44): the sections, which card goes in which, and every option with the test
// that says whether it differs from its default and the way back to the defaults, section by section (D1, D2, D4, D6).
// An option is one stored value set by one control; its `sel` finds the control in the page, whose row gets the mark.
import { CT_DEFAULTS } from '../code-themes/themes.js';
import { VIDEO_DEFAULTS, fragmentOpts } from '../video/layout.js';
import { formatOf } from '../export/encode.js';
import { SV_KEY, sizeOf as svSizeOf } from '../visuals/stage-video-rules.js';
import { OSC_KEY, oscSettings, PARAMS as OSC_PARAMS } from '../visuals/oscilloscope-rules.js';
import { OSC_EVENT } from '../visuals/osc-controls.js';
import { SHAPE_CAP, shapeCapOf, shapeKeepOf, LONG_SONG, longSongOf } from '../song/crescendo.js';
import { AIR_CHOOSER, chooserOf } from '../endless/waypoints.js';
import { DENSITY_KEY, densityOf } from '../visuals/density.js';
import { CW_KEY, CW_INSTRUMENTS, widgetSettings } from '../live/widgets.js';
import { CAPTIONS_KEY, captionSettings } from '../captions/captions.js';
import { SETTINGS_DEFAULT as PH_DEFAULT } from '../voices/phrases.js';
import { SW_KEY, stageSettings } from '../visuals/stage-settings.js';
import { CO_KEY, codeOverSettings } from '../video/code-over.js';
import { AW_KEY, appWidgetSettings } from '../widgets/app-widgets.js';
import { HG_LIMITS } from '../widgets/hitgrid.js';
import { TC_LIMITS } from '../widgets/tonecloud.js';
import { AREAS, areaSettings, setArea } from '../ai/areas.js';
import { NAV_FORM_KEY, NAV_EVENT, navFormOf } from '../layout/nav.js';
import { beatThisChosen, BEAT_THIS_DEFAULT_ON, BEAT_THIS_OPT } from '../decode/beat-this-store.js';

// the sections in the index's order (D1)
export const SECTIONS = ['look', 'code', 'stage', 'listen', 'voices', 'video', 'decode', 'data', 'advanced'];
// the section open the first time
export const SECTION_KEY = 'coding-misk-settings-sec';
// every card by id → its section (D2)
export const CARD_SECTION = {
  'set-look': 'look',
  'set-code': 'code', 'set-widgets': 'code',
  'set-stage-render': 'stage', 'set-captions': 'stage', 'set-stage-widgets': 'stage', 'set-code-over': 'stage', 'set-oscilloscope': 'stage', 'set-stage-videos': 'stage',
  'set-listen': 'listen', 'set-radio': 'listen', 'set-ai': 'listen',
  'set-phrases': 'voices',
  'set-audio': 'video', 'set-video': 'video', 'set-fragments': 'video', 'set-live': 'video',
  'set-beat-tracker': 'decode',
  'set-data': 'data', 'set-library': 'data',
  'set-advanced': 'advanced',
};

// the app widgets' parameters (code-over-visual D13): [key, kind, limits or values, step]
export const AW_PARAMS = {
  hitgrid: [['rowsFrom', 'seg', ['song', 'playing']], ['steps', 'num', HG_LIMITS.steps, 1], ['bars', 'num', HG_LIMITS.bars, 1], ['names', 'seg', ['short', 'long']], ['variants', 'bool'], ['extra', 'list'], ['style', 'seg', ['auto', 'blocks', 'text']], ['trail', 'num', HG_LIMITS.trail, 1], ['size', 'num', HG_LIMITS.size, 0.05]],
  tonecloud: [['cols', 'num', TC_LIMITS.cols, 2], ['bars', 'num', TC_LIMITS.bars, 1], ['ramp', 'text'], ['order', 'seg', ['high', 'low']], ['norm', 'seg', ['column', 'window']], ['decay', 'num', TC_LIMITS.decay, 0.05], ['spread', 'num', TC_LIMITS.spread, 0.05], ['labels', 'bool'], ['chord', 'bool'], ['from', 'list'], ['size', 'num', TC_LIMITS.size, 0.05]],
};
export const RADIO_DEFAULTS = { transition: 'artist', harmony: 'artist', profile: 'artist', scope: 'song', material: 'mix' };

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// → every option: { id, sec, sel, mod() } (cond: the control shows only in some states)
export function settingOptions({ store, app }) {
  const out = [], add = (sec, id, sel, mod, cond = false) => out.push({ sec, id, sel, mod, cond });
  const got = (k, d) => store.get(k, d);
  // an object stored whole: each field against the same normaliser's defaults
  const field = (key, norm, f) => () => !same(norm(got(key, null))[f], norm(null)[f]);

  // Appearance: the language is a choice, never "changed"
  add('look', 'theme', '[data-set-ui]', () => app.ui() !== 'neon');
  add('look', 'follow', '[data-set-ui-follow]', () => !!app.uiFollow());
  // the layout (layouts-and-navigation D1): L1 is the default
  if (app.layout) add('look', 'layout', '[data-layout-pick]', () => app.layout() !== 'l1');
  // the section navigation (layouts-and-navigation D7): Automatic is the default
  add('look', 'navForm', '[data-set-nav-form]', () => navFormOf(got(NAV_FORM_KEY, 'auto')) !== 'auto');
  add('look', 'lang', '[data-set-lang]', () => false);
  // hw-checks D5: shown only in the hardware theme
  add('look', 'hw-checks', '[data-set-hw-checks]', () => !!app.hwChecks && app.hwChecks() !== 'keys', true);
  add('look', 'hw-amber', '[data-set-hw-amber]', () => !!app.hwAmber && app.hwAmber(), true);

  // Code: the code panel, its typing, the code widgets and the app widgets
  const ct = k => () => !!app.codeTheme && app.codeTheme.settings()[k] !== CT_DEFAULTS[k];
  add('code', 'code-theme', '#set-code-theme', ct('theme'));
  add('code', 'code-font', '#set-code-font', ct('font'));
  add('code', 'code-size', '[data-set-code-size]', ct('size'));
  add('code', 'code-dim', '[data-set-code-dim]', ct('dim'));
  add('code', 'code-lit', '[data-set-code-lit]', ct('lit'));
  add('code', 'typing', '#set-typing', () => got('coding-misk-typing', 'normal') !== 'normal');
  const cw = f => field(CW_KEY, widgetSettings, f);
  for (const [f, sel] of [['on', '[data-cw-on]'], ['max', '[data-cw-num="max"]'], ['roll', '[data-cw-roll]'], ['order', '.cw-order'], ['share', '[data-cw-num="share"]'], ['notes', '[data-cw-notes]'], ['rollEqual', '[data-cw-roll-equal]'], ['rollVaried', '[data-cw-roll-varied]'], ['window', '[data-cw-window]'], ['dim', '[data-cw-dim]'], ['widgets', '[data-cw-widget]'], ['params', '[data-cw-param]'], ['sizes', '[data-cw-size]']]) add('code', `cw-${f}`, `#set-widgets ${sel}`, cw(f));
  for (const k of CW_INSTRUMENTS) add('code', `cw-inst-${k}`, `[data-cw-inst="${k}"]`, () => !same(widgetSettings(got(CW_KEY, null)).instruments[k], widgetSettings(null).instruments[k]));
  for (const w of Object.keys(AW_PARAMS)) {
    const aw = k => () => !same(appWidgetSettings(got(AW_KEY, null))[w][k], appWidgetSettings(null)[w][k]);
    add('code', `aw-${w}-on`, `[data-aw-on="${w}"]`, aw('on'));
    for (const [k] of AW_PARAMS[w]) add('code', `aw-${w}-${k}`, ['num', 'bool', 'seg', 'list', 'text'].map(x => `[data-aw-${x}="${w}:${k}"]`).join(','), aw(k));
  }

  // Stage: the render, texts on stage, stage widgets, Code over, the oscilloscope, the stage videos' size
  add('stage', 'render', '#set-render', () => got('coding-misk-render', 'normal') !== 'normal');
  add('stage', 'render-light', '#set-render-light', () => got('coding-misk-render-light', 'auto') !== 'auto');
  add('stage', 'render-density', '#set-render-density', () => densityOf(got(DENSITY_KEY, 'normal')) !== 'normal');
  const cap = f => field(CAPTIONS_KEY, captionSettings, f);
  add('stage', 'cap-on', '[data-cap-on]', cap('on'));
  for (const f of ['narrator', 'voice', 'typed', 'steps', 'claude']) add('stage', `cap-${f}`, `[data-cap-show="${f}"]`, cap(f));
  add('stage', 'cap-stepForm', '[data-cap-opt="stepForm"]', cap('stepForm'));
  add('stage', 'cap-marks', '[data-cap-mark]', cap('marks'));
  add('stage', 'cap-where', '[data-cap-opt="where"]', cap('where'));
  add('stage', 'cap-videos', '[data-cap-videos]', cap('videos'));
  const sw = f => field(SW_KEY, stageSettings, f);
  for (const [f, sel] of [['layer', '[data-sw-layer]'], ['monitor', '[data-sw-num="monitor"]'], ['strip', '[data-sw-num="strip"]'], ['mapping', '[data-sw-mapping]'], ['colours', '[data-sw-colours]'], ['silent', '[data-sw-silent]'], ['widgets', '[data-sw-widget]']]) add('stage', `sw-${f}`, sel, sw(f));
  for (const k of CW_INSTRUMENTS) add('stage', `sw-inst-${k}`, `[data-sw-inst="${k}"]`, () => !same(stageSettings(got(SW_KEY, null)).instruments[k], stageSettings(null).instruments[k]), true);
  const co = f => field(CO_KEY, codeOverSettings, f);
  for (const [f, sel] of [['stage', '[data-co-stage]'], ['side', '[data-co-side]'], ['width', '#set-co-width'], ['opacity', '[data-co-opacity]'], ['edit', '[data-co-edit]'], ['lit', '[data-co-lit]'], ['long', '[data-co-long]']]) add('stage', `co-${f}`, sel, co(f));
  const osc = () => oscSettings(got(OSC_KEY, null)), osc0 = oscSettings(null);
  add('stage', 'osc-overlay', '#set-oscilloscope [data-osc-opt="overlay"]', () => osc().overlay !== osc0.overlay);
  add('stage', 'osc-mode', '#set-oscilloscope [data-osc-mode]', () => osc().mode !== osc0.mode);
  add('stage', 'osc-oversample', '#set-oscilloscope [data-osc-over]', () => osc().oversample !== osc0.oversample);
  for (const [k] of OSC_PARAMS) add('stage', `osc-${k}`, `#set-oscilloscope [data-osc-val="${k}"]`, () => { const S = osc(); return S.values[k] !== osc0.values[k] || S.links[k] !== osc0.links[k]; });
  add('stage', 'sv-size', '[data-sv-size]', () => svSizeOf(got(SV_KEY, null)) !== 'fill');

  // Listening and radio
  add('listen', 'volume', '#set-volume', () => app.volume() !== 100);
  add('listen', 'radio-look', '#set-radio-look', () => got('coding-misk-radio-look', 'palco') !== 'palco');
  for (const k of Object.keys(RADIO_DEFAULTS)) add('listen', `radio-${k}`, `[data-radio-opt="${k}"]`, () => (app.radioSettings()[k] || RADIO_DEFAULTS[k]) !== RADIO_DEFAULTS[k]);
  add('listen', 'ai-engine', '[data-ai-engine="radio"]', () => areaSettings(store, 'radio').engine !== AREAS.radio.defaults.engine);
  add('listen', 'ai-apply', '[data-ai-apply="radio"]', () => areaSettings(store, 'radio').apply !== AREAS.radio.defaults.apply);

  // Voices
  for (const [k, sel] of [['save', '[data-ph-set-save]'], ['temp', '[data-ph-set-temp]'], ['share', '[data-ph-set-share]']]) add('voices', `ph-${k}`, sel, () => !!app.phrases && app.phrases.settings()[k] !== PH_DEFAULT[k]);

  // Video and export
  add('video', 'format', '#set-format', () => formatOf(got('coding-misk-export-format', 'wav')) !== 'wav');
  add('video', 'mp3', '[data-set-mp3]', () => +got('coding-misk-export-mp3', 320) !== 320, true);
  add('video', 'speed', '#set-speed', () => got('coding-misk-export-speed', 'fast') !== 'fast');
  const vid = () => ({ ...VIDEO_DEFAULTS, ...(got('coding-misk-video', {}) || {}) });
  for (const k of ['layout', 'quality', 'card', 'codeColors', 'realScope', 'visual', 'render', 'soul']) add('video', `vid-${k}`, `[data-vid-opt="${k}"]`, () => vid()[k] !== VIDEO_DEFAULTS[k]);
  add('video', 'vid-soulPanel', '[data-vid-soul]', () => vid().soulPanel !== VIDEO_DEFAULTS.soulPanel, true);
  const fr = () => fragmentOpts(got('coding-misk-fragments', {}) || {}), fr0 = fragmentOpts({});
  const frSel = { files: '[data-frag-file]', bandTop: '[data-fb-bandtop]', bandBottom: '[data-fb-bandbottom]', bleed: '[data-fb-bleed]', rotate: '[data-fb-rotate]', vTitle: '[data-fb-vtitle]', label: '[data-fb-label]', glitch: '[data-fb-glitch]' };
  for (const k of ['format', 'show', 'aspect', 'look', 'render', 'soulView', 'files', 'bandTop', 'bandBottom', 'bleed', 'rotate', 'codeMode', 'tagline', 'fullLine', 'vTitle', 'label', 'glitch', 'vLength']) add('video', `frag-${k}`, frSel[k] || `[data-frag-opt="${k}"]`, () => !same(fr()[k], fr0[k]));

  // Decode
  add('decode', 'beat-tracker', '[data-bt-use]', () => beatThisChosen() !== BEAT_THIS_DEFAULT_ON);

  // Advanced (their defaults are never stored)
  add('advanced', 'shape-cap', '#set-shape-cap', () => shapeCapOf(got('coding-misk-shape-cap', null)) !== SHAPE_CAP);
  add('advanced', 'shape-all', '#set-shape-all', () => got('coding-misk-shape-all', null) === true);
  add('advanced', 'shape-keep', '#set-shape-keep', () => shapeKeepOf(got('coding-misk-shape-keep', null)) !== 'first');
  add('advanced', 'shape-random', '#set-shape-random', () => got('coding-misk-shape-random', null) === false);
  add('advanced', 'long-song', '#set-long-song', () => longSongOf(got('coding-misk-long-song', null)) !== LONG_SONG);
  add('advanced', 'air-chooser', '#set-air-chooser', () => chooserOf(got('coding-misk-air-chooser', null)) !== AIR_CHOOSER);
  return out;
}

// every option of a section back to its default, through the paths the controls use (D6): never the language, never data
export function resetSection(sec, { store, app }) {
  const rm = (...keys) => keys.forEach(k => store.remove(k));
  if (sec === 'look') { if (app.uiFollow()) app.setUiFollow(false); if (app.ui() !== 'neon') app.setUi('neon'); if (app.setHwChecks && app.hwChecks() !== 'keys') app.setHwChecks('keys'); if (app.setHwAmber && app.hwAmber()) app.setHwAmber(false); if (app.setLayout && app.layout() !== 'l1') app.setLayout('l1'); if (navFormOf(store.get(NAV_FORM_KEY, 'auto')) !== 'auto') { rm(NAV_FORM_KEY); if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(NAV_EVENT)); } }
  if (sec === 'code') {
    if (app.codeTheme) app.codeTheme.set({ ...CT_DEFAULTS });
    rm('coding-misk-typing', CW_KEY, AW_KEY);
    if (app.widgetsChanged) app.widgetsChanged();
  }
  if (sec === 'stage') {
    if (app.setRender) app.setRender('normal'); else rm('coding-misk-render');
    rm('coding-misk-render-light', DENSITY_KEY, SV_KEY, SW_KEY, CO_KEY, OSC_KEY);
    const D = captionSettings(null);
    if (app.setCaptions) app.setCaptions(S => Object.assign(S, D)); else rm(CAPTIONS_KEY);
    if (app.stageWidgetsChanged) app.stageWidgetsChanged();
    if (app.codeOverChanged) app.codeOverChanged();
    try { document.dispatchEvent(new CustomEvent(OSC_EVENT, { detail: { from: 'reset' } })); } catch (e) { /* no DOM */ }
  }
  if (sec === 'listen') {
    if (app.volume() !== 100) app.setVolume(100);
    rm('coding-misk-radio-look');
    const R = app.radioSettings();
    for (const [k, v] of Object.entries(RADIO_DEFAULTS)) if (R[k] !== v) app.setRadio(k, v);
    const A = AREAS.radio.defaults;
    setArea(store, 'radio', { engine: A.engine, apply: A.apply });
  }
  if (sec === 'voices' && app.phrases) app.phrases.set({ ...PH_DEFAULT });
  if (sec === 'video') rm('coding-misk-export-format', 'coding-misk-export-mp3', 'coding-misk-export-speed', 'coding-misk-video', 'coding-misk-fragments');
  if (sec === 'decode') rm(BEAT_THIS_OPT);
  if (sec === 'advanced') rm('coding-misk-shape-cap', 'coding-misk-shape-all', 'coding-misk-shape-keep', 'coding-misk-shape-random', 'coding-misk-long-song', 'coding-misk-air-chooser');
}
