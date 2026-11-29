// The settings page (#31): appearance, code, stage, radio, voices, video, Decode, data and advanced options, in sections
// with an index (settings-index, #44). It is opened from the gear in the top bar; theme and language stay in the top
// bar too, for quick tests.
import { makeBackup, mergeBackup, backupParts } from './backup.js';
import { DECODES_KEY, BACKUP_RECENT } from '../decode/store.js';
import { MIXTAPES_KEY } from '../decode/mixtapes.js';
import { beatThisStatus, downloadBeatThis, removeBeatThis, beatThisChosen, setBeatThisChosen, beatThisInstalled } from '../decode/beat-this-store.js';
import { BEAT_THIS_BYTES } from '../decode/beat-this.js';
import { pickJsonFiles } from '../library/library.js';
import { TRANSITION_KINDS, HARMONY_MODES } from '../endless/artist.js';
import { OWN_IDS, STRUDEL_IDS, FONTS, SIZES, themeName, fontName } from '../code-themes/themes.js';
import { CODE_COLORS, REAL_SCOPES, LAYOUTS, QUALITIES, CARDS, VIDEO_DEFAULTS, SOULS, F_FORMATS, F_SHOWS, F_ASPECTS, F_CODE, F_FILES, fragmentOpts, fragmentSize, V_DEFAULTS } from '../video/layout.js';
import { FORMATS, MP3_RATES, formatOf } from '../export/encode.js';
import { VIEWS as SOUL_VIEWS, VIEW_NAMES as SOUL_VIEW_NAMES } from '../soul/data.js';
import { nextTagline } from '../video/fragments.js';
import { DICE, REVERT, VIDEO_FILE, BIN, PLUS, LOCK, SET_ICONS, SEARCH, CHANGED, BACK, LAYOUT_ICONS } from '../icons.js';
import { LANG_EVENT } from '../i18n.js';
import { createNav, NAV_FORM_KEY, NAV_FORMS, navFormOf, NAV_EVENT } from '../layout/nav.js';
import { NAV_ALL, HELP_Q } from '../icons.js';
import { SECTIONS, SECTION_KEY, CARD_SECTION, AW_PARAMS, settingOptions, resetSection } from './sections.js';
import { SV_KEY, SIZE_MODES, sizeOf as svSizeOf } from '../visuals/stage-video-rules.js';
import { OSC_KEY, oscSettings } from '../visuals/oscilloscope-rules.js';
import { oscRows, oscHandle, oscSync, OSC_EVENT } from '../visuals/osc-controls.js';
import { confirmInline } from '../library/songs-view.js';
import { SHAPE_CAP, SHAPE_CAP_MIN, SHAPE_CAP_MAX, shapeCapOf, SHAPE_KEEPS, shapeKeepOf, LONG_SONG, LONG_SONG_MIN, LONG_SONG_MAX, longSongOf } from '../song/crescendo.js';
import { shapeCounts } from '../song/shapes.js';
import { AIR_CHOOSERS, AIR_CHOOSER, chooserOf, chooserName } from '../endless/waypoints.js';
import { RENDERS } from '../music.js';
import { DENSITIES, DENSITY_KEY, densityOf } from '../visuals/density.js';
import { CW_KEY, CW_DEFAULTS, CW_INSTRUMENTS, CW_WINDOWS, CW_PARAMS, CW_SIZE_LIMITS, WIDGETS, widgetSettings } from '../live/widgets.js';
import { CAPTIONS_KEY, captionSettings, WHERES, STEP_FORMS } from '../captions/captions.js';
import { SPEAKER_KINDS, MARKS } from '../song/speakers.js';
import { SAVE, TEMP, SHARE_LEVELS, SETTINGS_DEFAULT } from '../voices/phrases.js';
import { SW_KEY, SW_OPEN, SW_LAYERS, SW_MAPPINGS, SW_COLOURS, SW_SILENT, SW_LIMITS, stageSettings } from '../visuals/stage-settings.js';
import { CO_KEY, CO_DEFAULTS, CO_SIDES, CO_WIDTHS, CO_LITS, CO_LONG, codeOverSettings } from '../video/code-over.js';
import { AW_KEY, APP_WIDGETS, APP_WIDGET_NAMES, appWidgetSettings, widgetFrame, widgetSize, paintWidget, widgetPalette } from '../widgets/app-widgets.js';
import { overRoles } from '../code-themes/themes.js';
import { AREAS, areaSettings, setArea, engineFor } from '../ai/areas.js';
import { initialPrompts } from '../ai/generate.js';

// the app widgets' previews (code-over-visual D13): a few bars of drums, bass and pad chords, the same every time
const DEMO = (() => {
  const out = [], drum = (inst, p, steps, n) => { for (let b = 0; b < 8; b++) for (const k of steps) out.push({ inst, b: b + k / 16, e: b + k / 16 + 0.06, p, lv: 0.9, n }); };
  drum('kick', 'bd', [0, 4, 8, 12]); drum('snare', 'sd', [4, 12]); drum('hats', 'hh', [2, 6, 10, 14]); drum('hats', 'hh', [3, 11], 3);
  const chords = [[57, 60, 64], [58, 62, 65], [55, 59, 62], [57, 60, 64]];
  for (let b = 0; b < 8; b++) { for (const p of chords[b % 4]) out.push({ inst: 'pad', b, e: b + 0.9, p, lv: 0.7 }); for (const k of [0, 6, 10]) out.push({ inst: 'bass', b: b + k / 16, e: b + k / 16 + 0.2, p: chords[b % 4][0] - 24, lv: 0.8 }); }
  return out;
})();

// the code widgets card (code-widgets D2): the sections left open, remembered in this browser
const CW_OPEN = 'coding-misk-cw-open';
const ARROW = d => `<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d === 'up' ? 'M4 10l4-4 4 4' : 'M4 6l4 4 4-4'}"/></svg>`;


export function createSettings({ root, t, tx, esc, store, looks, app, toast, confirmTwice }) {
  const opt = (v, cur, label) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(label)}</option>`;
  const seg = (attr, items, cur) => `<div class="langs" role="group">${items.map(([v, l]) => `<button ${attr}="${esc(v)}" aria-pressed="${v === cur}">${esc(l)}</button>`).join('')}</div>`;
  const row = (label, html, hint = '') => `<div class="set-row"><span class="lbl"${hint ? ` title="${esc(hint)}"` : ''}>${esc(label)}</span><div class="set-ctrl">${html}${hint ? `<p class="hint muted">${esc(hint)}</p>` : ''}</div></div>`;

  // settings-index (#44): the page is an index of sections, one shown at a time (D3); search and "Only changed" show
  // results from every section (D5). The state lives here; the open section is remembered
  const S0 = { sec: SECTIONS.includes(store.get(SECTION_KEY, 'look')) ? store.get(SECTION_KEY, 'look') : 'look', view: 'index', q: '', onlyMod: false, lang: null, missing: [] };
  const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  function shell() {
    if (S0.lang === app.lang() && root.querySelector(':scope > .set-shell')) return;
    S0.lang = app.lang();
    root.innerHTML = `<p class="intro">${esc(t('setIntro'))}</p>
      <div class="set-shell" data-view="${S0.view}">
        <nav class="set-index" aria-label="${esc(t('setSecs'))}">
          <div class="set-tools">
            <label class="set-search">${SEARCH}<input type="search" id="set-q" placeholder="${esc(t('setSearchPh'))}" aria-label="${esc(t('setSearch'))}" autocomplete="off" spellcheck="false" data-no-knob></label>
            <button class="chip set-only" id="set-only-mod" aria-pressed="${S0.onlyMod}" title="${esc(t('setOnlyModTip'))}">${CHANGED}<span>${esc(t('setOnlyMod'))}</span><b class="set-only-n"></b></button>
            <p class="set-found muted small" id="set-found" aria-live="polite"></p>
          </div>
          <div class="set-nav-slot"></div>
        </nav>
        <div class="set-main">
          <div class="set-head">
            <button class="btn small set-back" id="set-back">${BACK}<span>${esc(t('setBack'))}</span></button>
            <div class="set-head-name"><h2 id="set-title" tabindex="-1"></h2><span class="set-count" id="set-count"></span></div>
            <button class="btn small set-reset-sec" id="set-reset-sec" title="${esc(t('setResetSecTip'))}">${REVERT}<span>${esc(t('setResetSec'))}</span></button>
          </div>
          <p class="hint muted set-sec-hint" id="set-sec-hint"></p>
          <div class="set-body" id="set-body"></div>
          <p class="set-empty muted" id="set-empty" hidden>${esc(t('setNoResults'))}</p>
        </div>
      </div>`;
    root.querySelector('#set-q').value = S0.q;
    root.style.setProperty('--set-mod-text', JSON.stringify(t('setChanged')));
    root.querySelector('.set-nav-slot').replaceWith(navHost);
    nav.render(true);
  }
  // the index on the shared navigation (layouts-and-navigation D6, D7, task 2.3): always the index form on a desktop,
  // a row of tabs with "All" first on a phone; a grey counter of the options in each section, an accent counter of the
  // changed ones; arrows open the section as the focus moves, a click also moves the focus to its heading
  const navHost = document.createElement('nav');
  navHost.className = 'set-nav'; navHost.id = 'set-nav';
  const filteringNow = () => !!(fold(S0.q).trim() || S0.onlyMod);
  const nav = createNav({
    host: navHost, section: 'settings', label: () => t('setSecs'), store, t, fixed: 'index', allIcon: NAV_ALL, helpIcon: HELP_Q, help: () => 'settings',
    measure: () => root,
    views: () => SECTIONS.map(id => {
      const c = tally[id] || { n: 0, m: 0 }, cur = !filteringNow() && id === S0.sec;
      return { id, name: t(`setSec:${id}`), icon: SET_ICONS[id], panel: `set-sec-${id}`, tip: t(`setSecHint:${id}`),
        count: c.n || null, countTip: c.n ? t('setCount:sec', { n: c.n }) : '', changed: c.m || null, changedTip: c.m ? t('setNavChanged', { m: c.m }) : '',
        attrs: { 'data-set-nav': id, 'data-count': c.n, 'data-changed': c.m, ...(cur ? { 'aria-current': 'true' } : {}) } };
    }),
    current: () => (filteringNow() ? null : S0.sec),
    onSelect: (id, how) => openSection(id, how === 'click'),
    all: { open: () => S0.view === 'index', set: v => { S0.view = v ? 'index' : 'section'; apply(); } },
  });

  function render() {
    if (root.hidden) return;
    shell();
    const fmt = formatOf(store.get('coding-misk-export-format', 'wav')), r = app.radioSettings(), vid = { ...VIDEO_DEFAULTS, ...(store.get('coding-misk-video', {}) || {}) }, presets = store.get('coding-misk-video-presets', {}) || {}, fr = fragmentOpts(store.get('coding-misk-fragments', {}) || {}), shapeAll = store.get('coding-misk-shape-all', null) === true, counts = shapeCounts();
    // the cards in the sections' order (D2); a card's section comes from its id
    const cards = [
      `<div class="card set-card" id="set-look"><h3>${esc(t('setLook'))}</h3>
          ${row(t('setTheme'), seg('data-set-ui', [['neon', 'NEON'], ['hw', 'HW'], ['light', t('uiLight')], ['alu', 'ALU']], app.ui()), t('setThemeHint'))}
          ${app.ui() === 'alu' ? row(t('uiAluTone'), seg('data-set-alu-tone', [['light', t('uiAluLight')], ['dark', t('uiAluDark')], ['system', t('uiAluSystem')]], app.aluTone()), t('uiAluToneHint')) : ''}
          ${app.ui() === 'hw' ? row(t('hwChecks'), seg('data-set-hw-checks', [['keys', t('hwChecksKeys')], ['levers', t('hwChecksLevers')]], app.hwChecks()), t('hwChecksHint')) : ''}
          ${app.ui() === 'hw' ? row(t('hwAmber'), seg('data-set-hw-amber', [['1', t('hwAmberYes')], ['0', t('hwAmberNo')]], app.hwAmber() ? '1' : '0'), t('hwAmberHint')) : ''}
          ${app.layout ? row(t('setLayout'), `<div class="langs lay-pick" role="group">${['l1', 'l2', 'l3'].map(l => `<button data-layout-pick="${l}" aria-pressed="${app.layout() === l}" title="${esc(t(`layoutTip:${l}`))}">${LAYOUT_ICONS[l]}<span>${esc(t(`layoutName:${l}`))}</span></button>`).join('')}</div>`, t('setLayoutHint')) : ''}
          ${row(t('setNavForm'), seg('data-set-nav-form', NAV_FORMS.map(k => [k, t(`navFormName:${k}`)]), navFormOf(store.get(NAV_FORM_KEY, 'auto'))), t('setNavFormHint'))}
          ${row(t('setUiFollow'), seg('data-set-ui-follow', [['1', t('cwYes')], ['0', t('cwNo')]], app.uiFollow() ? '1' : '0'), t('setUiFollowHint'))}
          ${row(t('setLang'), seg('data-set-lang', [['it', 'IT'], ['en', 'EN']], app.lang()), t('helpLang'))}
        </div>`,
      `<div class="card set-card" id="set-code"><h3>${esc(t('setCodeCard'))}</h3>
          ${codeRows()}
          ${row(t('setTyping'), `<select id="set-typing" data-no-knob>${['slow', 'normal', 'fast'].map(k => opt(k, store.get('coding-misk-typing', 'normal'), t(`setTyping:${k}`))).join('')}</select>`, t('setTypingHint'))}
        </div>`,
      widgetsCard(),
      `<div class="card set-card" id="set-stage-render"><h3>${esc(t('setStageRender'))}</h3>
          ${row(t('setRender'), `<select id="set-render" data-no-knob>${RENDERS.map(([k, l]) => opt(k, store.get('coding-misk-render', 'normal'), tx(l))).join('')}</select>`, t('setRenderHint'))}
          ${row(t('setRenderLight'), `<select id="set-render-light" data-no-knob>${['auto', 'on', 'off'].map(k => opt(k, store.get('coding-misk-render-light', 'auto'), t(`setRenderLight:${k}`))).join('')}</select>`, t('setRenderLightHint'))}
          ${row(t('setRenderDensity'), `<select id="set-render-density" data-no-knob>${DENSITIES.map(k => opt(k, densityOf(store.get(DENSITY_KEY, 'normal')), t(`setRenderDensity:${k}`))).join('')}</select>`, t('setRenderDensityHint'))}
        </div>`,
      captionsCard(),
      stageCard(),
      codeOverCard(),
      oscilloscopeCard(),
      stageVideosCard(),
      `<div class="card set-card" id="set-listen"><h3>${esc(t('setListen'))}</h3>
          ${row(t('setVolume'), `<span class="set-vol"><input type="range" id="set-volume" min="0" max="100" step="1" value="${app.volume()}" data-no-knob><output>${app.volume()}%</output></span>`, t('helpVolume'))}
        </div>`,
      `<div class="card set-card" id="set-radio"><h3>${esc(t('setRadio'))}</h3>
          ${row(t('setRadioLook'), `<select id="set-radio-look" data-no-knob>${looks.map(([k, l]) => opt(k, store.get('coding-misk-radio-look', 'palco'), tx(l))).join('')}</select>`, t('setRadioLookHint'))}
          ${row(t('radioTransition'), `<select data-radio-opt="transition" data-no-knob>${['artist', ...TRANSITION_KINDS].map(k => opt(k, r.transition, t(k === 'artist' ? 'byArtist' : `tx:${k}`))).join('')}</select>`, t('helpRadioTransition'))}
          ${row(t('radioHarmony'), `<select data-radio-opt="harmony" data-no-knob>${['artist', ...HARMONY_MODES].map(k => opt(k, r.harmony, t(k === 'artist' ? 'byArtist' : `harmony:${k}`))).join('')}</select>`, t('helpRadioHarmony'))}
          ${row(t('radioProfile'), `<select data-radio-opt="profile" data-no-knob>${['artist', 'classic', 'crescendo', 'switch'].map(k => opt(k, r.profile || 'artist', t(k === 'artist' ? 'byArtistStyle' : `profile:${k}`))).join('')}</select>`, t('radioProfileTip'))}
          ${row(t('setScope'), `<select data-radio-opt="scope" data-no-knob>${opt('song', r.scope, t('steerScopeSong'))}${opt('session', r.scope, t('steerScopeSession'))}</select>`, t('helpRadioScope'))}
          ${row(t('matDefault'), `<select data-radio-opt="material" data-no-knob>${['mix', 'patterns', 'varied', 'composed'].map(k => opt(k, r.material || 'mix', t(`mat:${k}`))).join('')}</select>`, t('helpRadioMaterial'))}
        </div>`,
      aiCard(),
      phrasesCard(),
      `<div class="card set-card" id="set-audio"><h3>${esc(t('setAudioExport'))}</h3>
          ${row(t('setFormat'), `<select id="set-format" data-no-knob>${FORMATS.map(f => opt(f, fmt, t(`set${f[0].toUpperCase()}${f.slice(1)}`))).join('')}</select>`, t('setFormatHint'))}
          ${fmt === 'mp3' ? row(t('setMp3Rate'), seg('data-set-mp3', MP3_RATES.map(r => [String(r), `${r} kbps`]), String(store.get('coding-misk-export-mp3', 320))), t('helpMp3')) : ''}
          ${row(t('setSpeed'), `<select id="set-speed" data-no-knob>${opt('fast', store.get('coding-misk-export-speed', 'fast'), t('setSpeedFast'))}${opt('real', store.get('coding-misk-export-speed', 'fast'), t('setSpeedReal'))}</select>`, t('setSpeedHint'))}
        </div>`,
      `<div class="card set-card" id="set-video"><h3>${esc(t('setVideo'))}</h3>
          <figure class="vid-preview"><canvas id="set-vid-preview" width="480" height="270" aria-label="${esc(t('vidPreview'))}"></canvas><figcaption class="hint muted">${esc(t('vidPreviewHint'))}</figcaption></figure>
          ${row(t('setVidLayout'), `<select data-vid-opt="layout" data-no-knob>${LAYOUTS.map(k => opt(k, vid.layout, t(`vidLayout:${k}`))).join('')}</select>`, t(`vidLayoutHint:${vid.layout}`))}
          ${row(t('setVidQuality'), `<select data-vid-opt="quality" data-no-knob>${Object.keys(QUALITIES).map(k => opt(k, vid.quality, t(`vidQuality:${k}`))).join('')}</select>`, t('setVidQualityHint'))}
          ${row(t('setVidCard'), `<select data-vid-opt="card" data-no-knob>${CARDS.map(k => opt(k, vid.card, t(`vidCard:${k}`))).join('')}</select>`, t('helpVidCard'))}
          ${row(t('setVidCodeColors'), `<select data-vid-opt="codeColors" data-no-knob>${CODE_COLORS.map(k => opt(k, vid.codeColors, t(`vidCodeColors:${k}`))).join('')}</select>`, t('setVidCodeColorsHint'))}
          ${row(t('setVidRealScope'), `<select data-vid-opt="realScope" data-no-knob>${REAL_SCOPES.map(k => opt(k, vid.realScope, t(`vidRealScope:${k}`))).join('')}</select>`, t('setVidRealScopeHint'))}
          ${row(t('setVidVisual'), `<select data-vid-opt="visual" data-no-knob>${opt('stage', vid.visual, t('vidVisual:stage'))}${opt('song', vid.visual, t('vidVisual:song'))}${looks.map(([k, l]) => opt(`fixed:${k}`, vid.visual, t('vidVisual:fixed', { look: tx(l) }))).join('')}${opt('song-cycle', vid.visual, t('vidVisual:song-cycle'))}${opt('section-cycle', vid.visual, t('vidVisual:section-cycle'))}</select>`, t('setVidVisualHint'))}
          ${row(t('setRender'), `<select data-vid-opt="render" data-no-knob>${opt('stage', vid.render, t('renderStage'))}${RENDERS.map(([k, l]) => opt(k, vid.render, tx(l))).join('')}</select>`, t('helpVidRender'))}
          ${row(t('setVidSoulMode'), `<select data-vid-opt="soul" data-no-knob>${SOULS.map(k => opt(k, vid.soul, t(`vidSoul:${k}`))).join('')}</select>`, t(`vidSoulHint:${vid.soul}`))}
          ${vid.layout === 'code' && vid.soul !== 'off' && vid.soul !== 'full' ? row(t('setVidSoul'), seg('data-vid-soul', [['1', t('vidSoulShown')], ['0', t('vidSoulFolded')]], vid.soulPanel ? '1' : '0'), t('setVidSoulHint')) : ''}
          ${row(t('setCap'), `<span class="muted">${esc(t(captionSettings(store.get(CAPTIONS_KEY, null)).on && captionSettings(store.get(CAPTIONS_KEY, null)).videos ? 'capExportOn' : 'capExportOff'))} · <a href="#set-captions" data-cap-link>${esc(t('capExportLink'))}</a></span>${app.capsSkipNext ? ` <label class="rx-opt"><input type="checkbox" data-cap-skip${app.capsSkipNext() ? ' checked' : ''} data-no-knob> <span>${esc(t('capExportNone'))}</span></label>` : ''}`, t('helpVidTexts'))}
          ${row(t('setVidPreset'), `<span class="vid-presets"><select id="set-vid-preset" data-no-knob><option value="">${esc(t('vidPresetPick'))}</option>${Object.keys(presets).sort().map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select><input id="set-vid-preset-name" type="text" maxlength="40" placeholder="${esc(t('vidPresetName'))}" aria-label="${esc(t('vidPresetName'))}"><button class="btn small" id="set-vid-preset-save">${esc(t('vidPresetSave'))}</button>${Object.keys(presets).length ? `<button class="btn small danger" id="set-vid-preset-del">${esc(t('vidPresetDel'))}</button>` : ''}</span>`, t('setVidPresetHint'))}
        </div>`,
      `<div class="card set-card" id="set-fragments"><h3>${esc(t('setVertical'))}</h3>
          <p class="muted">${esc(t('setVerticalIntro'))}</p>
          <figure class="vid-preview v"><canvas id="set-frag-preview" width="270" height="270" aria-label="${esc(t('vidPreview'))}"></canvas></figure>
          ${row(t('fragFormat'), `<select data-frag-opt="format" data-no-knob>${Object.keys(F_FORMATS).map(k => opt(k, fr.format, t(`fragFormat:${k}`))).join('')}</select>`, t('helpFragFormat'))}
          ${row(t('fragShow'), `<select data-frag-opt="show" data-no-knob>${F_SHOWS.map(k => opt(k, fr.show, t(`fragShow:${k}`))).join('')}</select>`, t('helpFragShow'))}
          ${row(t('fragAspect'), `<select data-frag-opt="aspect" data-no-knob>${F_ASPECTS.map(k => opt(k, fr.aspect, t(`fragAspect:${k}`))).join('')}</select>`, t('fragAspectHint'))}
          ${row(t('fragLook'), `<select data-frag-opt="look" data-no-knob>${opt('song', fr.look, t('fragPick:song'))}${opt('random', fr.look, t('fragPick:random'))}${looks.map(([k, l]) => opt(k, fr.look, tx(l))).join('')}</select>`, t('helpFragVisual'))}
          ${row(t('setRender'), `<select data-frag-opt="render" data-no-knob>${opt('stage', fr.render, t('renderStage'))}${RENDERS.map(([k, l]) => opt(k, fr.render, tx(l))).join('')}</select>`, t('helpFragRender'))}
          ${row(t('fragSoulView'), `<select data-frag-opt="soulView" data-no-knob>${opt('song', fr.soulView, t('fragPick:song'))}${opt('random', fr.soulView, t('fragPick:random'))}${SOUL_VIEWS.map(k => opt(k, fr.soulView, `${k.toUpperCase()} · ${SOUL_VIEW_NAMES[k]}`)).join('')}</select>`, t('helpFragSoul'))}
          ${row(t('fragFiles'), `<span class="chips" role="group">${F_FILES.map(k => `<button class="chip" data-frag-file="${k}" aria-pressed="${fr.files.includes(k)}">${esc(t(`fragFile:${k}`))}</button>`).join('')}</span>`, t('fragFilesHint'))}
          ${row(t('fragBandTop'), seg('data-fb-bandtop', [['1', t('fragOn')], ['0', t('fragOff')]], fr.bandTop ? '1' : '0'), t('helpFragBandTop'))}
          ${row(t('fragBandBottom'), seg('data-fb-bandbottom', [['1', t('fragOn')], ['0', t('fragOff')]], fr.bandBottom ? '1' : '0'), t('helpFragBandBottom'))}
          ${row(t('fragBleed'), seg('data-fb-bleed', [['1', t('fragOn')], ['0', t('fragOff')]], fr.bleed ? '1' : '0'), t('fragBleedHint'))}
          ${row(t('fragRotate'), seg('data-fb-rotate', [['1', t('fragOn')], ['0', t('fragOff')]], fr.rotate ? '1' : '0'), t('fragRotateHint'))}
          ${row(t('fragCode'), `<select data-frag-opt="codeMode" data-no-knob>${F_CODE.map(k => opt(k, fr.codeMode, t(`fragCode:${k}`))).join('')}</select>`, t(`fragCodeHint:${fr.codeMode}`))}
          ${row(t('setFragTagline'), `<span class="die-row"><input type="text" data-frag-opt="tagline" value="${esc(fr.tagline)}" maxlength="60" data-no-knob><button class="dice" data-frag-die title="${esc(t('fragDie'))}" aria-label="${esc(t('fragDie'))}">${DICE}</button>${fr.tagline !== V_DEFAULTS.tagline ? `<button class="dice" data-frag-revert title="${esc(t('fragRevert'))}" aria-label="${esc(t('fragRevert'))}">${REVERT}</button>` : ''}</span>`, t('helpFragTagline'))}
          ${row(t('setFragFull'), `<input type="text" data-frag-opt="fullLine" value="${esc(fr.fullLine)}" maxlength="60" placeholder="${esc(t('setFragFullHint'))}" data-no-knob>`, t('helpFragFull'))}
          ${row(t('setFragTitle'), seg('data-fb-vtitle', [['1', t('fragOn')], ['0', t('fragOff')]], fr.vTitle ? '1' : '0'), t('setFragTitleHint'))}
          ${row(t('setFragLabel'), seg('data-fb-label', [['1', t('fragOn')], ['0', t('fragOff')]], fr.label ? '1' : '0'), t('helpFragLabel'))}
          ${row(t('setFragNext'), `<input type="number" id="set-frag-n" min="1" max="9999" value="${Math.max(1, +store.get('coding-misk-fragment-n', 1) || 1)}" data-no-knob>`, t('setFragNextHint'))}
          ${row(t('setFragGlitch'), seg('data-fb-glitch', [['1', t('fragOn')], ['0', t('fragOff')]], fr.glitch ? '1' : '0'), t('helpFragGlitch'))}
          ${row(t('setFragLength'), `<input type="number" data-frag-opt="vLength" min="5" max="180" value="${fr.vLength}" data-no-knob> s`, t('helpFragLength'))}
          <div class="actions"><button class="btn" id="set-frag-recipe">${esc(t('setFragRecipe'))}</button></div>
        </div>`,
      `<div class="card set-card" id="set-live"><h3>${esc(t('setLive'))}</h3>
          <p class="muted">${esc(t('setLiveIntro'))}</p>
          <div class="actions"><button class="btn primary" id="set-live-window">${esc(t('setLiveWindow'))}</button><button class="btn" id="set-live-room">${esc(t('setLiveRoom'))}</button></div>
          <p class="hint muted">${esc(t(app.liveOn && app.liveOn() ? 'setLiveOn' : 'setLiveHint'))}</p>
        </div>`,
      beatTrackerCard(),
      `<div class="card set-card" id="set-data"><h3>${esc(t('setData'))}</h3>
          <p class="muted">${esc(t('setDataIntro'))}</p>
          <div class="actions"><button class="btn primary" id="set-export">${esc(t('setExport'))}</button><button class="btn" id="set-import">${esc(t('setImport'))}</button><button class="btn danger" id="set-reset">${esc(t('setReset'))}</button></div>
          <label class="rx-opt set-dc-all" title="${esc(t('setDecodeAllTip'))}"><input type="checkbox" id="set-decode-all" aria-describedby="set-decode-all-tip" data-no-knob> <span>${esc(t('setDecodeAll'))}</span></label>
          <p class="muted small" id="set-decode-all-tip" role="tooltip">${esc(t('setDecodeAllTip'))}</p>
        </div>`,
      `<div class="card set-card" id="set-library"><h3>${esc(t('setLibrary'))}</h3>
          <p class="muted">${esc(t('setLibraryIntro'))}</p>
          <div class="actions">${app.hiddenSongs && app.hiddenSongs() ? `<button class="btn" id="set-show-hidden">${esc(t('setShowHidden', { n: app.hiddenSongs() }))}</button>` : `<span class="muted">${esc(t('setHiddenNone'))}</span>`}</div>
        </div>`,
      `<div class="card set-card" id="set-advanced"><h3>${esc(t('setAdvanced'))}</h3>
          <p class="muted">${esc(t('setAdvancedIntro'))}</p>
          <p class="muted" id="set-shape-count" data-shapes="${counts.shapes}">${esc(t('setShapeCount', counts))}</p>
          ${row(t('setShapeCap'), `<input type="number" id="set-shape-cap" min="${SHAPE_CAP_MIN}" max="${SHAPE_CAP_MAX}" step="1" value="${shapeCapOf(store.get('coding-misk-shape-cap', null))}"${shapeAll ? ' disabled' : ''} data-no-knob>`, t('setShapeCapHint'))}
          ${row(t('setShapeAll'), `<label class="rx-opt"><input type="checkbox" id="set-shape-all"${shapeAll ? ' checked' : ''} data-no-knob> <span>${esc(t('setShapeAllOn'))}</span></label>`, t('setShapeAllHint', counts))}
          ${row(t('setShapeKeep'), `<select id="set-shape-keep"${shapeAll ? '' : ' disabled'} data-no-knob>${SHAPE_KEEPS.map(k => opt(k, shapeKeepOf(store.get('coding-misk-shape-keep', null)), t(`setShapeKeep:${k}`))).join('')}</select>`, t('setShapeKeepHint'))}
          ${row(t('setShapeRandom'), `<label class="rx-opt"><input type="checkbox" id="set-shape-random"${store.get('coding-misk-shape-random', null) === false ? '' : ' checked'} data-no-knob> <span>${esc(t('setShapeRandomOn'))}</span></label>`, t('setShapeRandomHint'))}
          ${row(t('setLongSong'), `<input type="number" id="set-long-song" min="${LONG_SONG_MIN / 60}" max="${LONG_SONG_MAX / 60}" step="1" value="${longSongOf(store.get('coding-misk-long-song', null)) / 60}" data-no-knob> min`, t('setLongSongHint'))}
          ${row(t('setAirChooser'), `<select id="set-air-chooser" data-no-knob>${Object.keys(AIR_CHOOSERS).map(id => opt(id, chooserOf(store.get('coding-misk-air-chooser', null)), chooserName(id, app.lang()))).join('')}</select>`, t('setAirChooserHint'))}
        </div>`,
    ].filter(Boolean);
    const bySec = Object.fromEntries(SECTIONS.map(id => [id, []]));
    for (const html of cards) { const m = /id="([^"]+)"/.exec(html); bySec[(m && CARD_SECTION[m[1]]) || 'advanced'].push(html); }
    root.querySelector('#set-body').innerHTML = SECTIONS.map(id => `<section class="set-sec" id="set-sec-${id}" data-set-sec="${id}" aria-labelledby="set-sec-h-${id}"><h2 class="set-sec-h" id="set-sec-h-${id}">${SET_ICONS[id]}<span>${esc(t(`setSec:${id}`))}</span></h2><div class="set-grid">${bySec[id].join('')}</div></section>`).join('');
    if (app.videoPreview) app.videoPreview(root.querySelector('#set-vid-preview'));
    if (app.coPreview) app.coPreview(root.querySelector('#set-co-preview'));
    drawAwPreviews(); if (!awTimer) awTimer = setInterval(drawAwPreviews, 100);
    if (app.fragPreview) app.fragPreview(root.querySelector('#set-frag-preview'), () => { const x = { ...fragmentOpts(store.get('coding-misk-fragments', {}) || {}), stageRatio: app.stageRatio ? app.stageRatio() : 2.4 }; return { ...x, size: fragmentSize(x), next: store.get('coding-misk-fragment-n', 1) }; });
    mark();
    apply();
  }

  // the changed options (D4): every option's control marks its row (or its group) with data-opt, and data-mod when it
  // differs from its default; the counts per section go to the index and the header
  const UNIT = '.set-row, .cw-inst, .cw-checks';
  const unitOf = el => el.closest('.cw-inst') || el.closest('.set-row') || el.closest('.cw-checks') || el;
  let tally = {};
  function mark() {
    tally = Object.fromEntries(SECTIONS.map(id => [id, { n: 0, m: 0 }]));
    for (const u of root.querySelectorAll('[data-opt]')) { delete u.dataset.opt; delete u.dataset.mod; }
    const missing = [];
    for (const o of settingOptions({ store, app })) {
      const box = root.querySelector(`[data-set-sec="${o.sec}"]`), els = box ? box.querySelectorAll(o.sel) : [];
      let m = false; try { m = !!o.mod(); } catch (e) { m = false; }
      tally[o.sec].n++; if (m) tally[o.sec].m++;
      if (!els.length && !o.cond) missing.push(o.id);
      for (const el of els) { const u = unitOf(el); u.dataset.opt = u.dataset.opt ? `${u.dataset.opt} ${o.id}` : o.id; if (m) u.dataset.mod = '1'; }
    }
    S0.missing = missing;
    // a card named like its section does not repeat the name above its rows (it shows again among results)
    for (const sec of root.querySelectorAll('[data-set-sec]')) for (const h of sec.querySelectorAll('.set-card > h3')) h.classList.toggle('set-same', fold(h.textContent) === fold(t(`setSec:${sec.dataset.setSec}`)));
    root.querySelector('.set-shell').dataset.missing = missing.join(' ');
    let all = 0;
    for (const id of SECTIONS) all += tally[id].m;
    nav.render();
    const n = root.querySelector('.set-only-n'); n.textContent = all ? String(all) : ''; n.hidden = !all;
  }

  // which section, which rows show (D3, D5, D7)
  function apply() {
    const sh = root.querySelector('.set-shell'); if (!sh) return;
    const words = fold(S0.q).split(/\s+/).filter(Boolean), filtering = !!words.length || S0.onlyMod;
    sh.dataset.view = filtering ? 'results' : S0.view;
    sh.classList.toggle('filtering', filtering);
    for (const x of root.querySelectorAll('.set-out')) x.classList.remove('set-out');
    for (const d of root.querySelectorAll('details[data-search-open]')) { delete d.dataset.searchOpen; d.open = false; }
    nav.render();
    root.querySelector('#set-only-mod').setAttribute('aria-pressed', String(S0.onlyMod));
    let found = 0;
    for (const s of root.querySelectorAll('[data-set-sec]')) {
      s.hidden = !filtering && s.dataset.setSec !== S0.sec;
      if (!filtering) continue;
      let shown = 0;
      for (const card of s.querySelectorAll('.set-card')) {
        const head = card.querySelector('h3'), title = fold(head ? head.textContent : '');
        const whole = !!words.length && words.every(w => title.includes(w));
        let any = 0;
        const units = [...card.querySelectorAll(UNIT)].filter(u => !u.parentElement.closest(UNIT));
        for (const u of units) {
          const l = u.querySelector(':scope > .lbl'), sum = u.closest('details') ? u.closest('details').querySelector('summary').textContent : '';
          // the label, its help text, the folded part's name and the choices of its control ("opus", "LED", "VT323")
          const choices = [...u.querySelectorAll('option, button')].map(x => x.textContent).join(' ');
          const text = fold(`${l ? `${l.textContent} ${l.title}` : u.textContent} ${sum} ${(u.querySelector('.hint') || {}).textContent || ''} ${choices}`);
          const modOk = !S0.onlyMod || !!(u.dataset.mod || u.querySelector('[data-mod]'));
          const ok = modOk && (whole || words.every(w => text.includes(w)));
          if (ok) { any++; const d = u.closest('details'); if (d && !d.open) { d.dataset.searchOpen = '1'; d.open = true; } }
          else u.classList.add('set-out');
        }
        for (const d of card.querySelectorAll('details')) if (d.querySelector(UNIT) && !d.querySelector(`${UNIT.split(', ').map(x => `${x}:not(.set-out)`).join(', ')}`)) d.classList.add('set-out');
        if (!any && !(whole && !S0.onlyMod)) card.classList.add('set-out'); else shown++;
        found += any;
      }
      s.hidden = !shown;
    }
    const sec = S0.sec, c = tally[sec] || { n: 0, m: 0 };
    root.querySelector('#set-title').textContent = filtering ? t('setResults') : t(`setSec:${sec}`);
    root.querySelector('#set-count').textContent = filtering ? t('setFound', { n: found }) : t('setSecCount', { n: c.n, m: c.m });
    root.querySelector('#set-sec-hint').textContent = filtering ? '' : t(`setSecHint:${sec}`);
    root.querySelector('#set-found').textContent = filtering ? t('setFound', { n: found }) : '';
    root.querySelector('#set-empty').hidden = !filtering || !!found;
    const rs = root.querySelector('#set-reset-sec');
    rs.hidden = filtering || !c.n; rs.disabled = !c.m;
  }

  // a section opened from the index: the search and the filter cleared, the focus on its heading (D8)
  function openSection(id, focus = true) {
    S0.sec = id; S0.view = 'section'; S0.q = ''; S0.onlyMod = false;
    store.set(SECTION_KEY, id);
    const q = root.querySelector('#set-q'); if (q) q.value = '';
    apply();
    if (focus) { const h = root.querySelector('#set-title'); if (h) h.focus({ preventScroll: true }); }
    const top = root.querySelector('.set-shell'); if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: 'start' });
  }
  // the language changed while Settings show (top bar, this page or a menu): every text again, in place: the section,
  // the search, the focus in the search field and the scroll stay
  document.addEventListener(LANG_EVENT, () => {
    if (root.hidden) return;
    const y = window.scrollY, inQ = document.activeElement && document.activeElement.id === 'set-q', q = root.querySelector('#set-q'), at = q ? q.selectionStart : null;
    render();
    window.scrollTo(0, y);
    if (inQ) { const n = root.querySelector('#set-q'); if (n) { n.focus({ preventScroll: true }); if (at !== null) n.setSelectionRange(at, at); } }
  });
  // a link to a control or a card (D9): its section opens; → the element, or null
  function reveal(sel) {
    if (root.hidden) return null;
    render();
    const el = root.querySelector(sel); if (!el) return null;
    const s = el.closest('[data-set-sec]');
    if (s) openSection(s.dataset.setSec, false);
    return el;
  }

  // the AI card (ai-assistant D2, D4): per area the engine, the model and the mode; only the built-in engine for now
  function aiCard() {
    const r = areaSettings(store, 'radio');
    const engines = `<select data-ai-engine="radio" data-no-knob>${AREAS.radio.engines.map(id => opt(id, r.engine, t(`aiEngine:${id}`))).join('')}${AREAS.radio.coming.map(id => `<option value="${id}" disabled>${esc(t(`aiEngine:${id}`))} · ${esc(t('aiComing'))}</option>`).join('')}</select>`;
    const mode = `<select data-ai-apply="radio" data-no-knob>${['now', 'ask'].map(m => opt(m, r.apply, t(`aiMode:${m}`))).join('')}</select>`;
    setTimeout(aiStatus, 0);
    return `<div class="card set-card" id="set-ai"><h3>${esc(t('setAi'))}</h3>
          <p class="muted">${esc(t('setAiIntro'))}</p>
          <h4>${esc(t('setAiRadio'))}</h4>
          ${row(t('aiEngineLbl'), engines, t('setAiEngineHint'))}
          ${row(t('aiModelLbl'), `<span>${esc(t('aiModel:built-in'))}</span>`, t('setAiModelHint'))}
          ${row(t('aiStatusLbl'), '<span id="set-ai-status" class="muted">…</span>', t('setAiStatusHint'))}
          ${row(t('aiMode'), mode, t('aiModeHint'))}
          <h4>${esc(t('setAiCompose'))}</h4>
          <p class="hint muted">${esc(t('setAiComposeSoon'))}</p>
        </div>`;
  }
  async function aiStatus() {
    const box = root.querySelector('#set-ai-status'), e = engineFor(store, 'radio');
    if (!box) return;
    const s = e ? await e.status() : { state: 'unavailable', detail: 'none' };
    if (!root.contains(box)) return;
    box.innerHTML = s.state === 'download' ? `${esc(t('aiState:download'))} <button class="btn small" id="set-ai-download">${esc(t('aiDownload'))}</button>`
      : s.state === 'unavailable' ? esc(t(`aiUnavailable:${s.detail || 'device'}`)) : esc(t(`aiState:${s.state}`, { p: e && e.progress != null ? e.progress : 0 }));
  }

  // code themes (code-themes D6): theme, font, size and the dimmed muted lines, in the Appearance card
  function codeRows() {
    if (!app.codeTheme) return '';
    const C = app.codeTheme.settings(), L = app.lang();
    const themes = `${opt('auto', C.theme, t('codeTheme:auto'))}<optgroup label="${esc(t('setCodeThemeOwn'))}">${OWN_IDS.map(id => opt(id, C.theme, themeName(id, L))).join('')}</optgroup><optgroup label="${esc(t('setCodeThemeStrudel'))}">${STRUDEL_IDS.map(id => opt(id, C.theme, themeName(id, L))).join('')}</optgroup>`;
    return `${row(t('setCodeTheme'), `<select id="set-code-theme" data-no-knob>${themes}</select>`, C.theme === 'auto' ? t('setCodeThemeAuto', { name: app.codeTheme.autoName(L) }) : t('setCodeThemeChosen'))}
          ${row(t('setCodeFont'), `<select id="set-code-font" data-no-knob>${Object.keys(FONTS).map(k => opt(k, C.font, fontName(k, L))).join('')}</select>`, t('helpCodeFont'))}
          ${row(t('setCodeSize'), seg('data-set-code-size', Object.keys(SIZES).map(k => [k, t(`codeSize:${k}`)]), C.size), t('setCodeSizeHint'))}
          ${row(t('setCodeDim'), seg('data-set-code-dim', [['1', t('cwYes')], ['0', t('cwNo')]], C.dim ? '1' : '0'), t('setCodeDimHint'))}
          ${row(t('setCodeLit'), seg('data-set-code-lit', [['outline', t('codeLit:outline')], ['fill', t('codeLit:fill')], ['underline', t('codeLit:underline')]], C.lit || 'outline'), t('setCodeLitHint'))}`;
  }

  // the "Deep beat analysis" card (decode-beat-tracker, decode round 12): the option, off by default (on with the local
  // build flag, beat-this-store.js), its disclaimer, and while it is on the download with its progress, Cancel and
  // Remove. Off, the cache is not even opened; on, it is read once per page (status null: not read yet)
  const bt = { status: null, pct: null, ctrl: null, msg: '' };
  const mb = n => Math.round(n / 1e6);
  function beatTrackerCard() {
    const on = beatThisChosen(), busy = bt.pct !== null;
    if (on && bt.status === null) { bt.status = { reading: true }; beatThisStatus().then(x => { bt.status = x; render(); }); }
    const S = on ? bt.status : null;
    let state = '', actions = '';
    if (busy) { state = t('btDownloading', { pct: bt.pct }); actions = `<button class="btn" id="bt-cancel">${esc(t('dcCancel'))}</button>`; }
    else if (!on) {
      const kept = beatThisInstalled();
      state = kept ? t('btOffKept', { mb: mb(BEAT_THIS_BYTES) }) : '';
      if (kept) actions = `<button class="btn danger" id="bt-remove">${BIN}<span>${esc(t('btRemove'))}</span></button>`;
    } else if (!S.reading) {
      if (S.supported === false) state = t('btNoCache');
      else if (S.installed) { state = t('btInstalled', { mb: mb(S.bytes) }); actions = `<button class="btn danger" id="bt-remove">${BIN}<span>${esc(t('btRemove'))}</span></button>`; }
      else { state = t('btMissing'); actions = `<button class="btn primary" id="bt-download">${esc(t('btDownload', { mb: mb(BEAT_THIS_BYTES) }))}</button>`; }
    }
    return `<div class="card set-card" id="set-beat-tracker"><h3>${esc(t('setBt'))}</h3>
      <p class="muted">${esc(t('btIntro'))}</p>
      <p class="hint muted bt-third">${esc(t('btThirdParty'))}</p>
      <p class="hint muted">${esc(t('btSize', { mb: mb(BEAT_THIS_BYTES) }))}</p>
      ${row(t('btUse'), seg('data-bt-use', [['off', t('btOff')], ['on', t('btOn')]], on ? 'on' : 'off'), t('btUseHint'))}
      <p class="bt-state" id="bt-state" aria-live="polite">${esc(state)}${busy ? ` <progress max="100" value="${bt.pct}"></progress>` : ''}</p>
      ${bt.msg ? `<p class="hint bt-msg" id="bt-msg">${esc(bt.msg)}</p>` : ''}
      ${actions ? `<div class="actions">${actions}</div>` : ''}</div>`;
  }

  // the "Stage videos" card (stage-video D7, D10): the folders of the Video look, their access and the size mode
  let svMsg = '';
  function stageVideosCard() {
    const V = app.stageVideos;
    if (!V) return '';
    const size = svSizeOf(store.get(SV_KEY, null)), rows = V.list();
    const state = f => (f.scanning ? t('svScanning') : f.state === 'granted' ? t(f.capped ? 'svCountCapped' : 'svCount', { n: f.count }) : `${t(f.capped ? 'svCountCapped' : 'svCount', { n: f.count })} · ${t('svWaiting')}`);
    const list = !V.supported ? `<p class="hint muted sv-unsupported">${esc(t('svNoFolders'))}</p>` : `<ul class="sv-list">${rows.length ? rows.map(f => `<li class="sv-row${f.state === 'granted' ? '' : ' waiting'}" data-sv-row="${esc(f.id)}">
        <span class="sv-ico" aria-hidden="true">${VIDEO_FILE}</span><span class="sv-name">${esc(f.name)}</span><span class="sv-count muted">${esc(state(f))}</span>
        ${f.state === 'granted' ? '' : `<button class="btn small sv-allow-one" data-sv-allow="${esc(f.id)}">${LOCK}<span>${esc(t('svAllowOne'))}</span></button>`}
        <button class="btn icon small sv-remove" data-sv-remove="${esc(f.id)}" aria-label="${esc(t('svRemove', { name: f.name }))}" title="${esc(t('svRemove', { name: f.name }))}">${BIN}</button>
        ${f.note ? `<span class="hint sv-note">${esc(t(`svNote:${f.note}`))}</span>` : ''}</li>`).join('') : `<li class="sv-empty muted">${esc(t('svEmpty'))}</li>`}</ul>
      <div class="actions"><button class="btn" id="sv-add">${PLUS}<span>${esc(t('svAdd'))}</span></button></div>`;
    return `<div class="card set-card" id="set-stage-videos"><h3>${esc(t('setSv'))}</h3>
      <p class="muted">${esc(t('setSvIntro'))}</p>
      ${list}
      ${row(t('svSize'), seg('data-sv-size', SIZE_MODES.map(k => [k, t(`svSize:${k}`)]), size), t('svSizeHint'))}
      <p class="hint muted sv-msg" role="status">${esc(svMsg)}</p>
    </div>`;
  }

  // the Oscilloscope look's card (oscilloscope-visual D7): the rows shared with the stage panel (osc-controls.js,
  // oscilloscope-smudge D8): overlay, mode, Oversample and every parameter with its link to the song
  function oscilloscopeCard() {
    const S = oscSettings(store.get(OSC_KEY, null));
    return `<div class="card set-card" id="set-oscilloscope"><h3>${esc(t('setOsc'))}</h3>
      <p class="muted">${esc(t('setOscIntro'))}</p>
      ${oscRows(S, t)}
    </div>`;
  }
  // a change made on the stage panel shows in the card without drawing the page again
  document.addEventListener(OSC_EVENT, e => { if (e.detail && e.detail.from !== 'card') oscSync(root.querySelector('#set-oscilloscope'), store); });

  // "Code over" (code-over-visual D13): the stage mode, side, width, opacity, the edited line, lit tokens, long lines
  function codeOverCard() {
    const S = codeOverSettings(store.get(CO_KEY, null)), yn = (attr, v) => seg(attr, [['1', t('cwYes')], ['0', t('cwNo')]], v ? '1' : '0');
    return `<div class="card set-card" id="set-code-over"><h3>${esc(t('setCo'))}</h3>
      <p class="muted">${esc(t('setCoIntro'))}</p>
      <figure class="vid-preview"><canvas id="set-co-preview" width="480" height="270" aria-label="${esc(t('vidPreview'))}"></canvas><figcaption class="hint muted">${esc(t('coPreviewHint'))}</figcaption></figure>
      ${row(t('coStage'), yn('data-co-stage', S.stage), t('coStageHint'))}
      ${row(t('coSide'), seg('data-co-side', CO_SIDES.map(k => [k, t(`coSide:${k}`)]), S.side), t('helpCoSide'))}
      ${row(t('coWidth'), `<span class="cw-unit"><input type="number" id="set-co-width" min="${CO_WIDTHS[0]}" max="${CO_WIDTHS[1]}" step="2" value="${S.width}" data-no-knob> %</span>`, t('coWidthHint'))}
      ${row(t('coOpacity'), seg('data-co-opacity', ['low', 'medium', 'high'].map(k => [k, t(`coOpacity:${k}`)]), S.opacity), t('coOpacityHint'))}
      ${row(t('coEdit'), yn('data-co-edit', S.edit), t('coEditHint'))}
      ${row(t('coLit'), seg('data-co-lit', CO_LITS.map(k => [k, t(`coLit:${k}`)]), S.lit), t('coLitHint'))}
      ${row(t('coLong'), seg('data-co-long', CO_LONG.map(k => [k, t(`coLong:${k}`)]), S.long), t('helpCoLong'))}
      <div class="actions"><button class="btn" id="set-co-defaults">${esc(t('cwDefaults'))}</button></div>
    </div>`;
  }
  // the app widgets (code-over-visual D13): each on or off, its parameters, a live preview in the code theme
  function appWidgetsSection() {
    const A = appWidgetSettings(store.get(AW_KEY, null));
    const ctl = (w, [k, kind, lim, step]) => {
      const v = A[w][k], hk = [`awp:${w}:${k}Hint`, `awp:${k}Hint`].find(x => t(x) !== x), hint = hk ? t(hk) : '';
      if (kind === 'num') return row(t(`awp:${k}`), `<input type="number" class="aw-num" data-aw-num="${w}:${k}" min="${lim[0]}" max="${lim[1]}" step="${step}" value="${v}" data-no-knob>`, hint);
      if (kind === 'bool') return row(t(`awp:${k}`), seg(`data-aw-bool="${w}:${k}" data-v`, [['1', t('cwYes')], ['0', t('cwNo')]], v ? '1' : '0'), hint);
      if (kind === 'seg') return row(t(`awp:${k}`), seg(`data-aw-seg="${w}:${k}" data-v`, lim.map(x => [x, t(`awp:${k}:${x}`)]), v), hint);
      if (kind === 'list') return row(t(`awp:${k}`), `<input type="text" data-aw-list="${w}:${k}" value="${esc(Array.isArray(v) ? v.join(', ') : '')}" data-no-knob>`, hint);
      return row(t(`awp:${k}`), `<input type="text" class="mono" data-aw-text="${w}:${k}" value="${esc(v)}" data-no-knob>`, hint);
    };
    return `<p class="hint muted">${esc(t('awHint'))}</p>${APP_WIDGET_NAMES.map(w => `<div class="aw-widget" data-aw="${w}"><h4>${esc(t(`aw:${w}`))} <code>._${w}()</code></h4>
      ${row(t('awOn'), seg(`data-aw-on="${w}" data-v`, [['1', t('cwYes')], ['0', t('cwNo')]], A[w].on ? '1' : '0'), t('helpAwOn'))}
      <canvas class="aw-preview" data-aw-preview="${w}" width="520" height="${w === 'hitgrid' ? 220 : 380}" aria-label="${esc(`${t('awPreview')}: ${t(`aw:${w}`)}`)}"></canvas>
      ${AW_PARAMS[w].map(p => ctl(w, p)).join('')}</div>`).join('')}
      <div class="actions"><button class="btn" id="set-aw-defaults">${esc(t('cwDefaults'))}</button></div>`;
  }
  // the previews: the demo notes at a moving cycle, in the code theme's colours (redrawn while the card shows)
  let awTimer = null;
  function drawAwPreviews() {
    const cs = root.querySelectorAll('[data-aw-preview]');
    if (!cs.length || !cs[0].isConnected) { clearInterval(awTimer); awTimer = null; return; }
    if (!cs[0].offsetParent) return;
    const A = appWidgetSettings(store.get(AW_KEY, null)), cur = app.codeTheme && app.codeTheme.current, R = cur && cur.roles;
    if (!R) return;
    const O = overRoles(R), P = widgetPalette(R, O), cyc = 2 + ((performance.now() / 2000) % 4);
    const notes = (c0, c1) => DEMO.filter(x => x.e > c0 && x.b < c1);
    for (const c of cs) {
      const w = c.dataset.awPreview, g = c.getContext('2d'), F = widgetFrame(w, {}, A, notes, cyc, { lang: app.lang() });
      const fs = 16, sz = widgetSize(F, fs), k = Math.min((c.width - 16) / sz.w, (c.height - 8) / sz.h);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.fillStyle = R.bg; g.fillRect(0, 0, c.width, c.height);
      g.setTransform(k, 0, 0, k, 8, 4); paintWidget(g, fs * 0.3, 0, F, P, fs); g.setTransform(1, 0, 0, 1, 0, 0);
    }
  }

  // code widgets (code-widgets D2): one card, sections that open and close
  function widgetsCard() {
    const S = widgetSettings(store.get(CW_KEY, null)), open = new Set(store.get(CW_OPEN, ['general']) || []);
    const sec = (id, body) => `<details class="cw-sec" data-cw-sec="${id}"${open.has(id) ? ' open' : ''}><summary>${esc(t(`cwSec:${id}`))}</summary>${body}</details>`;
    const check = (attr, on, label) => `<label class="rx-opt"><input type="checkbox" ${attr}${on ? ' checked' : ''} data-no-knob> <span>${esc(label)}</span></label>`;
    const order = `<ol class="cw-order">${S.order.map((k, i) => `<li><span>${esc(t(`cwInst:${k}`))}</span><button class="icon-btn" data-cw-move="${k}" data-dir="-1" title="${esc(t('cwUp'))}" aria-label="${esc(`${t('cwUp')}: ${t(`cwInst:${k}`)}`)}"${i === 0 ? ' disabled' : ''}>${ARROW('up')}</button><button class="icon-btn" data-cw-move="${k}" data-dir="1" title="${esc(t('cwDown'))}" aria-label="${esc(`${t('cwDown')}: ${t(`cwInst:${k}`)}`)}"${i === S.order.length - 1 ? ' disabled' : ''}>${ARROW('down')}</button></li>`).join('')}</ol>`;
    const inst = CW_INSTRUMENTS.map(k => { const I = S.instruments[k]; return `<div class="cw-inst" data-cw-inst="${k}">
      ${check(`data-cw-inst-on="${k}"`, I.on, t(`cwInst:${k}`))}
      <label class="cw-prim"><span class="muted">${esc(t('cwPrimary'))}</span> <select data-cw-prim="${k}" data-no-knob>${WIDGETS.map(w => opt(w, I.primary, w)).join('')}</select></label>
      <span class="chips" role="group" aria-label="${esc(t('cwSecondary'))}"><span class="muted">${esc(t('cwSecondary'))}</span> ${WIDGETS.filter(w => w !== I.primary).map(w => `<button class="chip" data-cw-sec2="${k}" data-w="${w}" aria-pressed="${I.secondary.includes(w)}">${w}</button>`).join('')}</span>
    </div>`; }).join('');
    return `<div class="card set-card" id="set-widgets"><h3>${esc(t('setCw'))}</h3>
      <p class="muted">${esc(t('setCwIntro'))}</p>
      ${row(t('cwOn'), seg('data-cw-on', [['1', t('cwYes')], ['0', t('cwNo')]], S.on ? '1' : '0'), t('cwOnHint'))}
      ${sec('general', `${row(t('cwMax'), `<input type="number" data-cw-num="max" min="1" max="8" step="1" value="${S.max}" data-no-knob>`, t('cwMaxHint'))}
        ${row(t('cwRoll'), seg('data-cw-roll', [['pianoroll', 'pianoroll'], ['punchcard', 'punchcard']], S.roll), t('helpCwRoll'))}
        ${row(t('cwOrder'), order, t('cwOrderHint'))}
        ${row(t('cwShare'), `<span class="cw-unit"><input type="number" data-cw-num="share" min="0" max="100" step="5" value="${S.share}" data-no-knob> %</span>`, t('cwShareHint'))}
        ${row(t('cwNotes'), seg('data-cw-notes', [['volume', t('cwNotes:volume')], ['full', t('cwNotes:full')]], S.notes), t('cwNotesHint'))}
        ${row(t('cwRollEqual'), seg('data-cw-roll-equal', [['thin', t('cwRollEqual:thin')], ['full', t('cwRollEqual:full')]], S.rollEqual), t('cwRollEqualHint'))}
        ${row(t('cwRollVaried'), seg('data-cw-roll-varied', [['height', t('cwRollVaried:height')], ['alpha', t('cwRollVaried:alpha')], ['both', t('cwRollVaried:both')], ['random', t('cwRollVaried:random')]], S.rollVaried), t('cwRollVariedHint'))}`)}
      ${sec('muted', `${row(t('cwWindow'), `<select data-cw-window data-no-knob>${CW_WINDOWS.map(w => opt(String(w), String(S.window), w === 'always' ? t('cwWindow:always') : t('cwWindow:n', { n: w }))).join('')}</select>`, t('cwWindowHint'))}
        ${row(t('cwDim'), seg('data-cw-dim', [['1', t('cwYes')], ['0', t('cwNo')]], S.dim ? '1' : '0'), t('cwDimHint'))}`)}
      ${sec('widgets', `<p class="hint muted">${esc(t('cwWidgetsHint'))}</p><div class="cw-checks">${WIDGETS.map(w => check(`data-cw-widget="${w}"`, S.widgets[w], w)).join('')}</div>`)}
      ${sec('instruments', `<p class="hint muted">${esc(t('cwInstHint'))}</p>${inst}`)}
      ${sec('params', `<p class="hint muted">${esc(t('cwParamsHint'))}</p><div class="cw-checks">${CW_PARAMS.map(k => check(`data-cw-param="${k}"`, S.params[k], k)).join('')}</div>`)}
      ${sec('app', appWidgetsSection())}
      ${sec('sizes', `<p class="hint muted">${esc(t('cwSizesHint'))}</p>${Object.keys(CW_DEFAULTS.sizes).map(k => row(t(`cwSize:${k}`), `<span class="cw-unit"><input type="number" data-cw-size="${k}" min="${CW_SIZE_LIMITS[k][0]}" max="${CW_SIZE_LIMITS[k][1]}" step="2" value="${S.sizes[k]}" data-no-knob> px</span>`, t('helpCwSize'))).join('')}`)}
      <div class="actions"><button class="btn" id="set-cw-defaults">${esc(t('cwDefaults'))}</button></div>
    </div>`;
  }
  // stage widgets (widgets-on-stage D9): the layer over the scene, then sections that open and close, like the code
  // widgets card
  // texts on stage (spoken-text-on-stage D7): one switch, the choices under it folded while it is off and kept
  // voices and phrases (my-phrases D3, D4, D6): the save policy, the lifetime of unsaved samples, how often the director
  // uses my phrases, the space of the samples with a link to the Voci tab
  let phSpace = null;
  // (five levels do not fit a narrow card as one segmented row: chips that wrap)
  const chipSeg = (attr, items, cur) => `<div class="chips" role="group">${items.map(([v, l]) => `<button class="chip small" ${attr}="${esc(v)}" aria-pressed="${v === cur}">${esc(l)}</button>`).join('')}</div>`;
  function phrasesCard() {
    const P = app.phrases;
    if (!P) return '';
    const S = P.settings();
    if (phSpace === null) { phSpace = ''; P.space().then(x => { phSpace = x; const el = root.querySelector('#set-ph-space'); if (el) el.textContent = x; }); }
    return `<div class="card set-card" id="set-phrases"><h3>${esc(t('setPh'))}</h3>
      <p class="muted">${esc(t('setPhIntro', { n: P.count() }))}</p>
      ${row(t('setPhSave'), chipSeg('data-ph-set-save', SAVE.map(k => [k, t(`phSave:${k}`)]), S.save), t(`phSaveHint:${S.save}`))}
      ${row(t('setPhTemp'), `<select data-ph-set-temp data-no-knob>${TEMP.map(k => opt(k, S.temp, t(`phTemp:${k}`))).join('')}</select>`, t('setPhTempHint'))}
      ${row(t('phShareLbl'), chipSeg('data-ph-set-share', SHARE_LEVELS.map(k => [k, t(`phShare:${k}`)]), S.share), t(`phShareHint:${S.share}`))}
      ${row(t('phSpace'), `<span id="set-ph-space" class="vt-lcd">${esc(phSpace || '…')}</span> <button class="btn small" data-ph-set-open>${esc(t('setPhOpen'))}</button>`, t('helpPhSpace'))}
      <div class="actions"><button class="btn small" data-ph-set-reset>${esc(t('setPhReset'))}</button></div>
    </div>`;
  }
  function captionsCard() {
    const S = captionSettings(store.get(CAPTIONS_KEY, null));
    const check = (k, label, hint = '') => `<label class="rx-opt"${hint ? ` title="${esc(hint)}"` : ''}><input type="checkbox" data-cap-show="${k}"${S[k] ? ' checked' : ''} data-no-knob> <span>${esc(label)}</span></label>`;
    const kinds = Object.keys(SPEAKER_KINDS).filter(k => !SPEAKER_KINDS[k].future);
    return `<div class="card set-card" id="set-captions"><h3>${esc(t('setCap'))}</h3>
      <p class="muted">${esc(t('setCapIntro'))}</p>
      ${row(t('capOn'), seg('data-cap-on', [['1', t('cwYes')], ['0', t('cwNo')]], S.on ? '1' : '0'), t('capOnHint'))}
      <div class="cap-choices"${S.on ? '' : ' hidden'}>
        ${row(t('capShow'), `<div class="cw-checks">${check('narrator', t('capNarrator'))}${check('voice', t('capVoice'))}${check('typed', t('capTyped'))}${check('steps', t('capSteps'))}${check('claude', t('capClaude'), t('capClaudeHint'))}</div>`, t('helpCapShow'))}
        ${row(t('capStepForm'), `<select data-cap-opt="stepForm" data-no-knob${S.steps ? '' : ' disabled'}>${STEP_FORMS.map(k => opt(k, S.stepForm, t(`capStepForm:${k}`))).join('')}</select>`, t('helpCapStep'))}
        ${row(t('capMarks'), kinds.map(k => `<label class="cap-mark"><span class="muted">${esc(t(`capKind:${k}`))}</span> <select data-cap-mark="${k}" data-no-knob>${MARKS.map(m => opt(m, S.marks[k], t(`capMark:${m}`))).join('')}</select></label>`).join(''), t('capMarksHint'))}
        ${row(t('capWhere'), `<select data-cap-opt="where" data-no-knob>${WHERES.map(k => opt(k, S.where, t(`capWhere:${k}`))).join('')}</select>`, t('helpCapWhere'))}
        ${row(t('capVideos'), seg('data-cap-videos', [['1', t('cwYes')], ['0', t('cwNo')]], S.videos ? '1' : '0'), t('capVideosHint'))}
      </div>
    </div>`;
  }
  const setCap = f => { if (app.setCaptions) app.setCaptions(f); else { const S = captionSettings(store.get(CAPTIONS_KEY, null)); f(S); store.set(CAPTIONS_KEY, captionSettings(S)); } };
  function stageCard() {
    const W = stageSettings(store.get(SW_KEY, null)), open = new Set(store.get(SW_OPEN, ['general']) || []), vid = { ...VIDEO_DEFAULTS, ...(store.get('coding-misk-video', {}) || {}) };
    const sec = (id, body) => `<details class="cw-sec" data-sw-sec="${id}"${open.has(id) ? ' open' : ''}><summary>${esc(t(`swSec:${id}`))}</summary>${body}</details>`;
    const check = (attr, on, label) => `<label class="rx-opt"><input type="checkbox" ${attr}${on ? ' checked' : ''} data-no-knob> <span>${esc(label)}</span></label>`;
    const inst = W.mapping === 'own' ? CW_INSTRUMENTS.map(k => { const I = W.instruments[k]; return `<div class="cw-inst" data-sw-inst="${k}">
      ${check(`data-sw-inst-on="${k}"`, I.on, t(`cwInst:${k}`))}
      <label class="cw-prim"><span class="muted">${esc(t('cwPrimary'))}</span> <select data-sw-prim="${k}" data-no-knob>${WIDGETS.map(w => opt(w, I.primary, w)).join('')}</select></label>
      <span class="chips" role="group" aria-label="${esc(t('cwSecondary'))}"><span class="muted">${esc(t('cwSecondary'))}</span> ${WIDGETS.filter(w => w !== I.primary).map(w => `<button class="chip" data-sw-sec2="${k}" data-w="${w}" aria-pressed="${I.secondary.includes(w)}">${w}</button>`).join('')}</span>
    </div>`; }).join('') : '';
    return `<div class="card set-card" id="set-stage-widgets"><h3>${esc(t('setSw'))}</h3>
      <p class="muted">${esc(t('setSwIntro'))}</p>
      ${row(t('swLayer'), seg('data-sw-layer', SW_LAYERS.map(k => [k, t(`swLayer:${k}`)]), W.layer), t(`swLayerHint:${W.layer}`))}
      ${sec('general', `${row(t('swMonitor'), `<input type="number" data-sw-num="monitor" min="${SW_LIMITS.monitor[0]}" max="${SW_LIMITS.monitor[1]}" step="1" value="${W.monitor}" data-no-knob>`, t('swMonitorHint'))}
        ${row(t('swStrip'), `<input type="number" data-sw-num="strip" min="${SW_LIMITS.strip[0]}" max="${SW_LIMITS.strip[1]}" step="1" value="${W.strip}" data-no-knob>`, t('swStripHint'))}
        ${row(t('swMapping'), seg('data-sw-mapping', SW_MAPPINGS.map(k => [k, t(`swMapping:${k}`)]), W.mapping), t('swMappingHint'))}
        ${row(t('swColours'), `<select data-sw-colours data-no-knob>${SW_COLOURS.map(k => opt(k, W.colours, t(`swColours:${k}`))).join('')}</select>`, t('swColoursHint'))}
        ${row(t('swSilent'), seg('data-sw-silent', SW_SILENT.map(k => [k, t(`swSilent:${k}`)]), W.silent), t('swSilentHint'))}`)}
      ${sec('widgets', `<p class="hint muted">${esc(t('swWidgetsHint'))}</p><div class="cw-checks">${WIDGETS.map(w => check(`data-sw-widget="${w}"`, W.widgets[w], w)).join('')}</div>`)}
      ${sec('instruments', W.mapping === 'own' ? `<p class="hint muted">${esc(t('swInstHint'))}</p>${inst}` : `<p class="hint muted" data-sw-same>${esc(t('swInstSame'))}</p>`)}
      ${sec('video', `<p class="hint muted">${esc(t('swVideoHint', { value: t(`vidRealScope:${vid.realScope}`) }))}</p>`)}
      <div class="actions"><button class="btn" id="set-sw-defaults">${esc(t('cwDefaults'))}</button></div>
    </div>`;
  }
  // a change of the stage widgets' settings, stored whole (the defaults filled in)
  const setSw = f => { const W = stageSettings(store.get(SW_KEY, null)); f(W); store.set(SW_KEY, stageSettings(W)); if (app.stageWidgetsChanged) app.stageWidgetsChanged(); };
  // a change of the code widgets' settings, stored whole (the defaults filled in)
  // Code over and the app widgets, stored whole (the defaults filled in)
  const setCo = f => { const S = codeOverSettings(store.get(CO_KEY, null)); f(S); store.set(CO_KEY, codeOverSettings(S)); if (app.codeOverChanged) app.codeOverChanged(); };
  const setAw = f => { const A = appWidgetSettings(store.get(AW_KEY, null)); f(A); store.set(AW_KEY, appWidgetSettings(A)); if (app.widgetsChanged) app.widgetsChanged(); };
  const setCw = f => { const S = widgetSettings(store.get(CW_KEY, null)); f(S); store.set(CW_KEY, widgetSettings(S)); if (app.widgetsChanged) app.widgetsChanged(); };
  const setFrag = (k, v) => store.set('coding-misk-fragments', { ...fragmentOpts(store.get('coding-misk-fragments', {}) || {}), [k]: v });
  const setVid = (k, v) => store.set('coding-misk-video', { ...VIDEO_DEFAULTS, ...(store.get('coding-misk-video', {}) || {}), [k]: v });
  const entries = () => { const out = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); out.push([k, store.get(k, null)]); } return out; };
  // Export everything (decode-library D14): the 100 Decode analyses used last; with "Include all Decode analyses" every
  // one, read in batches and written as parts of the file; the mixtapes without their files' handles (D11)
  async function exportBackup() {
    const d = new Date().toISOString().slice(0, 10), all = !!(root.querySelector('#set-decode-all') || {}).checked;
    const mix = app.decodes ? await app.decodes.mixtapes().catch(() => null) : null;
    if (!all || !app.decodes) {
      const list = app.decodes ? await app.decodes.recent(BACKUP_RECENT).catch(() => []) : [];
      // compact like the file in parts, so the checkbox alone sets the size
      downloadBlob(`coding-misk-backup-${d}.json`, new Blob([JSON.stringify(makeBackup(entries(), new Date(), list, mix)), '\n'], { type: 'application/json' }));
    } else {
      const out = backupParts(makeBackup(entries(), new Date(), null, mix));
      await app.decodes.each(recs => out.add(recs), 50).catch(() => 0);
      downloadBlob(`coding-misk-backup-${d}.json`, new Blob(out.end(), { type: 'application/json' }));
    }
    toast(t('setExported'));
  }
  const downloadBlob = (name, blob) => { const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    // the index (settings-index D3, D5, D6, D7)
    // (the index's entries and "All" are the navigation's own buttons: src/layout/nav.js)
    if (b.dataset.setNav || b.hasAttribute('data-nav-all')) return;
    if (b.id === 'set-back') { S0.view = 'index'; apply(); const n = root.querySelector(`[data-set-nav="${S0.sec}"]`); if (n) n.focus(); return; }
    if (b.dataset.setNavForm) { store.set(NAV_FORM_KEY, navFormOf(b.dataset.setNavForm)); window.dispatchEvent(new CustomEvent(NAV_EVENT)); return render(); }
    if (b.id === 'set-only-mod') { S0.onlyMod = !S0.onlyMod; return apply(); }
    if (b.id === 'set-reset-sec') {
      const n = (tally[S0.sec] || {}).m || 0; if (!n) return;
      if (!confirmTwice(`set-reset-sec-${S0.sec}`, t('setResetSecConfirm', { name: t(`setSec:${S0.sec}`), n }))) return;
      resetSection(S0.sec, { store, app }); bt.status = null; render(); toast(t('setResetSecDone', { n }));
      return;
    }
    if (b.dataset.setUi) { app.setUi(b.dataset.setUi); return render(); }
    // the built-in model's download starts from this click (the API needs a user activation)
    if (b.id === 'set-ai-download') { const en = engineFor(store, 'radio'); if (!en) return; const off = en.onProgress(() => aiStatus()); b.disabled = true; en.download(initialPrompts()).catch(() => {}).then(() => { off(); aiStatus(); }); return; }
    if (b.dataset.setHwChecks) { app.setHwChecks(b.dataset.setHwChecks); return render(); }
    if (b.dataset.setHwAmber) { app.setHwAmber(b.dataset.setHwAmber === '1'); return render(); }
    if (b.dataset.setAluTone) { app.setAluTone(b.dataset.setAluTone); return render(); }
    if (b.dataset.setUiFollow) { app.setUiFollow(b.dataset.setUiFollow === '1'); return render(); }
    if (b.dataset.setLang) { app.setLang(b.dataset.setLang); return render(); }
    // the "Stage videos" card: the picker and the permission only inside this click
    if (b.id === 'sv-add') {
      app.stageVideos.add().then(r => { svMsg = r.kind === 'dup' ? t('svDup', { name: r.name }) : r.kind === 'added' ? t('svAdded', { name: r.name, n: r.count }) : r.kind === 'error' ? t('svAddError') : ''; render(); });
      return;
    }
    if (b.dataset.btUse) {
      if (bt.pct !== null) return;
      setBeatThisChosen(b.dataset.btUse === 'on'); bt.status = null; bt.msg = ''; return render();
    }
    if (b.id === 'bt-download') {
      bt.ctrl = new AbortController(); bt.pct = 0; bt.msg = ''; render();
      let shown = 0;
      downloadBeatThis({ signal: bt.ctrl.signal, onProgress: (got, all) => { const p = Math.floor((got / all) * 100); if (p !== shown) { shown = p; bt.pct = p; const el = root.querySelector('#bt-state'); if (el) el.innerHTML = `${esc(t('btDownloading', { pct: p }))} <progress max="100" value="${p}"></progress>`; } } })
        .then(() => { bt.msg = t('btDone'); }, e => { bt.msg = e && e.name === 'AbortError' ? t('btCancelled') : t('btFailed', { why: String((e && e.message) || e) }); })
        .finally(() => { bt.pct = null; bt.ctrl = null; bt.status = null; render(); });
      return;
    }
    if (b.id === 'bt-cancel') { if (bt.ctrl) bt.ctrl.abort(); return; }
    if (b.id === 'bt-remove') { if (!confirmTwice('bt-remove', t('btRemoveConfirm'))) return; removeBeatThis().then(() => { bt.status = null; bt.msg = t('btRemoved'); render(); }); return; }
    if (b.dataset.svAllow) { svMsg = ''; app.stageVideos.allow(b.dataset.svAllow).then(() => render()); return; }
    if (b.dataset.svRemove) {
      const f = app.stageVideos.list().find(x => x.id === b.dataset.svRemove);
      if (!f || !confirmTwice(`sv-remove-${f.id}`, t('svRemoveConfirm', { name: f.name }))) return;
      svMsg = ''; app.stageVideos.remove(f.id).then(() => render()); return;
    }
    if (oscHandle(e, store, 'card')) { oscSync(root.querySelector('#set-oscilloscope'), store); return; }
    if (b.dataset.svSize) { if (b.dataset.svSize === 'fill') store.remove(SV_KEY); else store.set(SV_KEY, { size: b.dataset.svSize }); return render(); }
    if (b.dataset.phSetSave) { app.phrases.set({ save: b.dataset.phSetSave }); return render(); }
    if (b.dataset.phSetShare) { app.phrases.set({ share: b.dataset.phSetShare }); return render(); }
    if (b.dataset.phSetOpen !== undefined) return app.phrases.open('samples');
    if (b.dataset.phSetReset !== undefined) { app.phrases.set({ ...SETTINGS_DEFAULT }); toast(t('setPhResetDone')); return render(); }
    if (b.dataset.capOn) { setCap(S => { S.on = b.dataset.capOn === '1'; }); return render(); }
    if (b.dataset.capVideos) { setCap(S => { S.videos = b.dataset.capVideos === '1'; }); return render(); }
    if (b.dataset.setCodeSize) { app.codeTheme.set({ size: b.dataset.setCodeSize }); return render(); }
    if (b.dataset.setCodeDim) { app.codeTheme.set({ dim: b.dataset.setCodeDim === '1' }); return render(); }
    if (b.dataset.setCodeLit) { app.codeTheme.set({ lit: b.dataset.setCodeLit }); return render(); }
    // Code over and the app widgets (code-over-visual D13)
    if (b.dataset.coStage) { setCo(S => { S.stage = b.dataset.coStage === '1'; }); return render(); }
    if (b.dataset.coSide) { setCo(S => { S.side = b.dataset.coSide; }); return render(); }
    if (b.dataset.coOpacity) { setCo(S => { S.opacity = b.dataset.coOpacity; }); return render(); }
    if (b.dataset.coEdit) { setCo(S => { S.edit = b.dataset.coEdit === '1'; }); return render(); }
    if (b.dataset.coLit) { setCo(S => { S.lit = b.dataset.coLit; }); return render(); }
    if (b.dataset.coLong) { setCo(S => { S.long = b.dataset.coLong; }); return render(); }
    if (b.id === 'set-co-defaults') { store.set(CO_KEY, { ...CO_DEFAULTS, stage: codeOverSettings(store.get(CO_KEY, null)).stage }); if (app.codeOverChanged) app.codeOverChanged(); return render(); }
    if (b.dataset.awOn) { setAw(A => { A[b.dataset.awOn].on = b.dataset.v === '1'; }); return render(); }
    if (b.dataset.awBool) { const [w, k] = b.dataset.awBool.split(':'); setAw(A => { A[w][k] = b.dataset.v === '1'; }); return render(); }
    if (b.dataset.awSeg) { const [w, k] = b.dataset.awSeg.split(':'); setAw(A => { A[w][k] = b.dataset.v; }); return render(); }
    if (b.id === 'set-aw-defaults') { store.remove(AW_KEY); if (app.widgetsChanged) app.widgetsChanged(); return render(); }
    // code widgets (code-widgets D2)
    if (b.dataset.cwOn) { setCw(S => { S.on = b.dataset.cwOn === '1'; }); return render(); }
    if (b.dataset.cwRoll) { setCw(S => { S.roll = b.dataset.cwRoll; }); return render(); }
    if (b.dataset.cwNotes) { setCw(S => { S.notes = b.dataset.cwNotes; }); return render(); }
    if (b.dataset.cwRollEqual) { setCw(S => { S.rollEqual = b.dataset.cwRollEqual; }); return render(); }
    if (b.dataset.cwRollVaried) { setCw(S => { S.rollVaried = b.dataset.cwRollVaried; }); return render(); }
    if (b.dataset.cwDim) { setCw(S => { S.dim = b.dataset.cwDim === '1'; }); return render(); }
    if (b.dataset.cwMove) { const k = b.dataset.cwMove, d = +b.dataset.dir; setCw(S => { const i = S.order.indexOf(k), j = i + d; if (i >= 0 && j >= 0 && j < S.order.length) [S.order[i], S.order[j]] = [S.order[j], S.order[i]]; }); render(); const f = root.querySelector(`[data-cw-move="${k}"][data-dir="${d}"]:not([disabled])`) || root.querySelector(`[data-cw-move="${k}"]:not([disabled])`); if (f) f.focus(); return; }
    if (b.dataset.cwSec2) { const k = b.dataset.cwSec2, w = b.dataset.w; setCw(S => { const I = S.instruments[k], has = I.secondary.includes(w); I.secondary = has ? I.secondary.filter(x => x !== w) : [...I.secondary, w]; }); return render(); }
    if (b.id === 'set-cw-defaults') { const on = widgetSettings(store.get(CW_KEY, null)).on; store.set(CW_KEY, { ...widgetSettings(null), on }); if (app.widgetsChanged) app.widgetsChanged(); toast(t('cwDefaultsDone')); return render(); }
    // stage widgets (widgets-on-stage D9)
    if (b.dataset.swLayer) { setSw(W => { W.layer = b.dataset.swLayer; }); return render(); }
    if (b.dataset.swSilent) { setSw(W => { W.silent = b.dataset.swSilent; }); return render(); }
    // the stage's own instruments start as a copy of the code widgets' ones (unless the stage's copy was already edited)
    if (b.dataset.swMapping) { setSw(W => { W.mapping = b.dataset.swMapping; if (W.mapping === 'own' && JSON.stringify(W.instruments) === JSON.stringify(stageSettings(null).instruments)) W.instruments = widgetSettings(store.get(CW_KEY, null)).instruments; }); return render(); }
    if (b.dataset.swSec2) { const k = b.dataset.swSec2, w = b.dataset.w; setSw(W => { const I = W.instruments[k], has = I.secondary.includes(w); I.secondary = has ? I.secondary.filter(x => x !== w) : [...I.secondary, w]; }); return render(); }
    if (b.id === 'set-sw-defaults') { store.set(SW_KEY, stageSettings(null)); if (app.stageWidgetsChanged) app.stageWidgetsChanged(); toast(t('swDefaultsDone')); return render(); }
    if (b.dataset.setMp3) { store.set('coding-misk-export-mp3', +b.dataset.setMp3); return render(); }
    // direction presets (#53): the whole video setting under a name
    if (b.id === 'set-vid-preset-save') {
      const name = root.querySelector('#set-vid-preset-name').value.trim(); if (!name) { toast(t('vidPresetNameFirst')); return; }
      store.set('coding-misk-video-presets', { ...(store.get('coding-misk-video-presets', {}) || {}), [name]: { ...VIDEO_DEFAULTS, ...(store.get('coding-misk-video', {}) || {}) } });
      toast(t('vidPresetSaved', { name })); return render();
    }
    if (b.id === 'set-vid-preset-del') {
      const name = root.querySelector('#set-vid-preset').value; if (!name) { toast(t('vidPresetPickFirst')); return; }
      const all = { ...(store.get('coding-misk-video-presets', {}) || {}) }; delete all[name]; store.set('coding-misk-video-presets', all); return render();
    }
    { const fb = { fbVtitle: 'vTitle', fbLabel: 'label', fbGlitch: 'glitch', fbBandtop: 'bandTop', fbBandbottom: 'bandBottom', fbRotate: 'rotate', fbBleed: 'bleed' }, k = Object.keys(fb).find(x => b.dataset[x] !== undefined); if (k) { setFrag(fb[k], b.dataset[k] === '1'); if (fb[k] === 'bandTop' || fb[k] === 'bandBottom') { const x = fragmentOpts(store.get('coding-misk-fragments', {}) || {}); setFrag('bands', x.bandTop || x.bandBottom); } return render(); } }
    // the die puts another phrase in the tagline, the arrow brings the default back
    if (b.dataset.fragFile) { const cur = fragmentOpts(store.get('coding-misk-fragments', {}) || {}).files, k = b.dataset.fragFile, next = cur.includes(k) ? cur.filter(x => x !== k) : [...cur, k]; if (!next.length) { toast(t('fragFilesOne')); return; } setFrag('files', next); return render(); }
    if (b.dataset.fragDie !== undefined) { setFrag('tagline', nextTagline(fragmentOpts(store.get('coding-misk-fragments', {}) || {}).tagline)); setFrag('taglineMode', 'fixed'); return render(); }
    if (b.dataset.fragRevert !== undefined) { setFrag('tagline', V_DEFAULTS.tagline); return render(); }
    if (b.id === 'set-frag-recipe') { pickJsonFiles(data => { if (data && data.seed && app.fragmentsFromRecipe) app.fragmentsFromRecipe(data, b); else toast(t('fragErr:source')); }); return; }
    if (b.id === 'set-live-window') { if (!app.liveOpenWindow()) toast(t('setLiveBlocked')); else setTimeout(render, 1500); return; }
    if (b.id === 'set-live-room') { app.liveOpenRoom(); return; }
    if (b.dataset.vidSoul) { setVid('soulPanel', b.dataset.vidSoul === '1'); return render(); }
    // hidden built-in songs (#68, D3b): all of them back in the list, after a confirmation in the card
    if (b.id === 'set-show-hidden') { confirmInline({ anchor: b.closest('.actions'), trigger: b, key: 'show-hidden', msg: t('setShowHiddenAsk'), ok: t('setShowHiddenOk'), t, esc, onConfirm: () => { toast(t('setShowHiddenDone', { n: app.showHiddenSongs() })); render(); } }); return; }
    if (b.id === 'set-export') { exportBackup(); return; }
    if (b.id === 'set-import') {
      return pickJsonFiles(async data => {
        // the analyses are compared with the decode store's light index there (decode-library D14), not read here; the
        // mixtapes merge with the ones in IndexedDB (D11)
        const mix = app.decodes ? await app.decodes.mixtapes().catch(() => null) : null;
        const r = mergeBackup(data, k => (k === DECODES_KEY ? [] : k === MIXTAPES_KEY ? mix : store.get(k, null)));
        if (r.error) { toast(t('setImportBad')); return; }
        for (const [k, v] of Object.entries(r.values)) {
          if (k === DECODES_KEY) { if (app.decodes) await app.decodes.import(v).catch(() => 0); continue; }
          if (k === MIXTAPES_KEY) { if (app.decodes) await app.decodes.importMixtapes(v).catch(() => 0); continue; }
          store.set(k, v);
        }
        toast(t('setImported', r.counts));
        setTimeout(() => location.reload(), 900);
      });
    }
    if (b.id === 'set-reset') {
      if (!confirmTwice('set-reset', t('setResetConfirm'))) return;
      const keys = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('coding-misk-')) keys.push(k); }
      keys.forEach(k => { try { localStorage.removeItem(k); } catch (err) {} });
      // the stage video folders go too (stage-video D10: a reset clears the folders and the size mode)
      // and the beat tracker's files (decode-beat-tracker)
      Promise.all([Promise.resolve(app.stageVideos ? app.stageVideos.clear() : null).catch(() => {}), removeBeatThis().catch(() => {})]).finally(() => location.reload());
    }
  });
  // the oscilloscope's sliders: the stage follows while dragging, the card is not drawn again
  root.addEventListener('input', e => { oscHandle(e, store, 'card'); });
  root.addEventListener('input', e => { if (e.target.id === 'set-q') { S0.q = e.target.value; apply(); } else remarkSoon(250); });
  // a control that stores without drawing the page again still moves the marks and the counters (D4)
  let remarkTimer = null;
  function remarkSoon(ms = 0) { clearTimeout(remarkTimer); remarkTimer = setTimeout(() => { if (!root.hidden && root.querySelector('.set-shell')) { mark(); apply(); } }, ms); }
  root.addEventListener('change', e => { if (e.target.id !== 'set-q') remarkSoon(); });
  root.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.dataset.setNav && !b.hasAttribute('data-nav-all') && !['set-back', 'set-only-mod', 'set-reset-sec'].includes(b.id)) remarkSoon(); });
  // Escape clears the search (the index's arrows, Home and End are the navigation's: src/layout/nav.js)
  root.addEventListener('keydown', e => {
    if (e.target.id === 'set-q' && e.key === 'Escape' && (S0.q || S0.onlyMod)) { e.preventDefault(); e.stopPropagation(); S0.q = ''; e.target.value = ''; S0.onlyMod = false; apply(); return; }
  });
  root.addEventListener('input', e => { if (e.target.id === 'set-volume') { app.setVolume(+e.target.value); e.target.nextElementSibling.textContent = `${e.target.value}%`; } });
  // the sections of the code widgets card left open
  root.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.searchOpen) return; if (d.dataset && d.dataset.swSec) { const open = new Set(store.get(SW_OPEN, ['general']) || []); if (d.open) open.add(d.dataset.swSec); else open.delete(d.dataset.swSec); store.set(SW_OPEN, [...open]); return; } if (!d.dataset || !d.dataset.cwSec) return; const open = new Set(store.get(CW_OPEN, ['general']) || []); if (d.open) open.add(d.dataset.cwSec); else open.delete(d.dataset.cwSec); store.set(CW_OPEN, [...open]); }, true);
  root.addEventListener('change', e => {
    if (oscHandle(e, store, 'card')) return;
    if (e.target.dataset && e.target.dataset.aiApply) { setArea(store, e.target.dataset.aiApply, { apply: e.target.value }); return; }
    if (e.target.dataset && e.target.dataset.aiEngine) { setArea(store, e.target.dataset.aiEngine, { engine: e.target.value }); return render(); }
    if (e.target.matches && e.target.matches('[data-ph-set-temp]')) { app.phrases.set({ temp: e.target.value }); return render(); }
    { const x = e.target, d = x.dataset || {};
      if (d.capSkip !== undefined && app.capsSkipNext) { app.capsSkipNext(x.checked); return; }
      if (d.capShow) { setCap(S => { S[d.capShow] = x.checked; }); return render(); }
      if (d.capOpt) { setCap(S => { S[d.capOpt] = x.value; }); return; }
      if (d.capMark) { setCap(S => { S.marks[d.capMark] = x.value; }); return; }
      if (e.target.id === 'set-co-width') { setCo(S => { S.width = +x.value; }); x.value = codeOverSettings(store.get(CO_KEY, null)).width; return; }
      if (d.awNum) { const [w, k] = d.awNum.split(':'); setAw(A => { A[w][k] = +x.value; }); x.value = appWidgetSettings(store.get(AW_KEY, null))[w][k]; return; }
      if (d.awList) { const [w, k] = d.awList.split(':'), v = x.value.split(/[\s,]+/).filter(Boolean); setAw(A => { A[w][k] = k === 'from' && !v.length ? 'melodic' : v; }); return; }
      if (d.awText) { const [w, k] = d.awText.split(':'); setAw(A => { A[w][k] = x.value; }); x.value = appWidgetSettings(store.get(AW_KEY, null))[w][k]; return; }
      if (d.cwNum) { setCw(S => { S[d.cwNum] = +x.value; }); x.value = widgetSettings(store.get(CW_KEY, null))[d.cwNum]; return; }
      if (d.cwWindow !== undefined) { setCw(S => { S.window = x.value === 'always' ? 'always' : +x.value; }); return; }
      if (d.cwWidget) { setCw(S => { S.widgets[d.cwWidget] = x.checked; }); return; }
      if (d.cwParam) { setCw(S => { S.params[d.cwParam] = x.checked; }); return; }
      if (d.cwSize) { setCw(S => { S.sizes[d.cwSize] = +x.value; }); x.value = widgetSettings(store.get(CW_KEY, null)).sizes[d.cwSize]; return; }
      if (d.cwInstOn) { setCw(S => { S.instruments[d.cwInstOn].on = x.checked; }); return; }
      if (d.swNum) { setSw(W => { W[d.swNum] = +x.value; }); x.value = stageSettings(store.get(SW_KEY, null))[d.swNum]; return; }
      if (d.swColours !== undefined) { setSw(W => { W.colours = x.value; }); return; }
      if (d.swWidget) { setSw(W => { W.widgets[d.swWidget] = x.checked; }); return; }
      if (d.swInstOn) { setSw(W => { W.instruments[d.swInstOn].on = x.checked; }); return; }
      if (d.swPrim) { setSw(W => { const I = W.instruments[d.swPrim], old = I.primary; I.primary = x.value; I.secondary = [...I.secondary.filter(w => w !== x.value), ...(old !== x.value && !I.secondary.includes(old) ? [old] : [])]; }); return render(); }
      if (d.cwPrim) { setCw(S => { const I = S.instruments[d.cwPrim], old = I.primary; I.primary = x.value; I.secondary = [...I.secondary.filter(w => w !== x.value), ...(old !== x.value && !I.secondary.includes(old) ? [old] : [])]; }); return render(); }
    }
    if (e.target.id === 'set-radio-look') store.set('coding-misk-radio-look', e.target.value);
    // the stage's render and its light form on slow devices (widget-render-styles D8)
    if (e.target.id === 'set-render') { if (app.setRender) app.setRender(e.target.value); else store.set('coding-misk-render', e.target.value); }
    if (e.target.id === 'set-render-density') { if (e.target.value === 'normal') store.remove(DENSITY_KEY); else store.set(DENSITY_KEY, densityOf(e.target.value)); }
    if (e.target.id === 'set-render-light') { if (e.target.value === 'auto') store.remove('coding-misk-render-light'); else store.set('coding-misk-render-light', e.target.value); }
    if (e.target.id === 'set-code-theme') { app.codeTheme.set({ theme: e.target.value }); render(); }
    if (e.target.id === 'set-code-font') { app.codeTheme.set({ font: e.target.value }); render(); }
    if (e.target.id === 'set-format') { store.set('coding-misk-export-format', e.target.value); render(); }
    if (e.target.id === 'set-speed') store.set('coding-misk-export-speed', e.target.value);
    if (e.target.id === 'set-typing') store.set('coding-misk-typing', e.target.value);
    if (e.target.dataset.radioOpt) app.setRadio(e.target.dataset.radioOpt, e.target.value);
    if (e.target.dataset.vidOpt) { setVid(e.target.dataset.vidOpt, e.target.value); render(); }
    if (e.target.dataset.fragOpt) { setFrag(e.target.dataset.fragOpt, e.target.type === 'number' ? Math.max(5, Math.min(180, +e.target.value || 30)) : e.target.value); if (e.target.tagName === 'SELECT') render(); }
    // the shapes a Compose growth tries (shape-search D3): kept within 4 and 32, the default not stored
    if (e.target.id === 'set-shape-cap') { const v = shapeCapOf(e.target.value); e.target.value = v; if (v === SHAPE_CAP) store.remove('coding-misk-shape-cap'); else store.set('coding-misk-shape-cap', v); }
    // shape-search D6, D7: Try all, what it keeps, the order and the long-song threshold (minutes, stored in seconds),
    // the defaults not stored
    if (e.target.id === 'set-shape-all') { if (e.target.checked) store.set('coding-misk-shape-all', true); else store.remove('coding-misk-shape-all'); render(); }
    if (e.target.id === 'set-shape-keep') { const v = shapeKeepOf(e.target.value); if (v === 'first') store.remove('coding-misk-shape-keep'); else store.set('coding-misk-shape-keep', v); }
    if (e.target.id === 'set-shape-random') { if (e.target.checked) store.remove('coding-misk-shape-random'); else store.set('coding-misk-shape-random', false); }
    if (e.target.id === 'set-long-song') { const v = longSongOf(60 * Math.round(+e.target.value || 0) || null); e.target.value = v / 60; if (v === LONG_SONG) store.remove('coding-misk-long-song'); else store.set('coding-misk-long-song', v); }
    // the chooser on air (radio-chooser-versions D3): the default not stored, an unknown id read as the default
    if (e.target.id === 'set-air-chooser') { const v = chooserOf(e.target.value); if (v === AIR_CHOOSER) store.remove('coding-misk-air-chooser'); else store.set('coding-misk-air-chooser', v); }
    if (e.target.id === 'set-frag-n') store.set('coding-misk-fragment-n', Math.max(1, Math.round(+e.target.value || 1)));
    if (e.target.id === 'set-vid-preset' && e.target.value) { const p = (store.get('coding-misk-video-presets', {}) || {})[e.target.value]; if (p) { store.set('coding-misk-video', { ...VIDEO_DEFAULTS, ...p }); toast(t('vidPresetLoaded', { name: e.target.value })); render(); } }
  });
  return { render, reveal, refresh: () => { phSpace = null; render(); } };
}
