// Checks of the render styles without a browser (widget-render-styles, #79): the Render list next to the looks, the
// "Claude" look, the pixel rules of the passes (1-bit Bayer, LED, ASCII, Terminal, Lines and its dot-matrix readout) as pure functions of the frame (the
// same frame alone and inside a sequence gives the same output, no state, theme colours), the work sizes and the light
// form, and the native glyph forms of Monitor and Rullo (ASCII, Terminal) and the "Claude" look drawn with a recording
// context: the same frame twice, alone and in a sequence, gives the same drawing.
// Usage: npm run check:render-styles
import { RENDERS, NATIVE_RENDERS, RENDER_GAIN, LOOKS, PICK_LOOKS } from '../src/music.js';
import { BAYER8, BIT_COLOURS, bitPixels, ledPixels, asciiCells, ASCII_RAMP, termPixels, passSizes, liftTable, gainOf, drawTermChrome, drawAsciiRows, LINE_COLOURS, LINE_RULE, linesPixels, DOT_FONT, dotReadout, drawDotReadout } from '../src/visuals/render-styles.js';
import { DENSITIES, DENSITY_FACTOR, densityOf, RULES, BIT_CAP, LINES_CAP, TEXT_MIN, TEXT_CELL, ROWS_MIN, glyphRows } from '../src/visuals/density.js';
import { TERM_PALETTES, termPalette, termColour, gridOf, brailleWave, brailleDots } from '../src/visuals/term-grid.js';
import { drawMonitorTerm, drawRulloTerm, drawMonitorAscii, drawRulloAscii, drawClaude, drawLayerGlyph, sectionChange, promptLine, rowsFor } from '../src/visuals/glyph-looks.js';
import { noteStore, rosterOf, levelAt, flashAt, silentAt, columnCache } from '../src/visuals/stage-feed.js';
import { THEME_PALETTES } from '../src/visuals/widget-palettes.js';
import { widgetSettings } from '../src/live/widgets.js';

let failed = 0;
const check = (ok, name, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

// ---------- the Render list and the "Claude" look ----------
{
  const keys = RENDERS.map(r => r[0]);
  check(same(keys, ['normal', 'bit', 'crt', 'led', 'ascii', 'terminal', 'lines']), 'renders: Normal, 1-bit, CRT, LED, ASCII, Terminal, Lines, Normal first (the default)');
  const nm = (k, l) => { const v = RENDERS.find(r => r[0] === k)[1]; return typeof v === 'string' ? v : v[l]; };
  check(nm('normal', 'it') === 'Normale' && nm('normal', 'en') === 'Normal' && nm('terminal', 'it') === 'Terminale' && nm('bit', 'it') === '1-bit' && nm('lines', 'it') === 'Linee' && nm('lines', 'en') === 'Lines', 'render names in Italian and English');
  check(same(NATIVE_RENDERS, ['ascii', 'terminal']), 'ASCII and Terminal are drawn natively by the widget looks');
  check(Object.values(RENDER_GAIN).every(v => v > 0.5 && v < 4) && gainOf('spazio') > gainOf('tramonto') && gainOf('unknown') === RENDER_GAIN.default, 'a gain per look, more for the dark ones');
  const cl = LOOKS.find(l => l[0] === 'claude');
  check(!!cl && cl[1] === 'Claude' && PICK_LOOKS.some(l => l[0] === 'claude'), 'the "Claude" look: the same name in every language, in the menus');
}

// ---------- the pixel rules ----------
// a made-up frame: a gradient, a sun, a dark sky, moving with t
function frame(w, h, t) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, sun = Math.hypot(x - w / 2, y - h * 0.55) < h * 0.3, v = y / h;
    d[i] = sun ? 255 : 40 + 160 * v; d[i + 1] = sun ? 180 + 60 * Math.sin(t) : 10 + 30 * v; d[i + 2] = sun ? 60 : 60 + 80 * (1 - v) * (0.5 + 0.5 * Math.sin(x / 7 + t)); d[i + 3] = 255;
  }
  return d;
}
{
  { const f = frame(96, 54, 1.3), o = { gain: 1.5, ...BIT_COLOURS.hw }; check(same(bitPixels(f.slice(), 96, 54, o), bitPixels(f.slice(), 96, 54, o, new Uint8ClampedArray(f.length))), '1-bit: the 32-bit path in place gives the same pixels as the byte path'); }
  check(BAYER8.length === 64 && new Set(BAYER8).size === 64 && Math.min(...BAYER8) > 0 && Math.max(...BAYER8) < 1, 'Bayer 8×8: 64 different thresholds inside (0, 1)');
  const w = 96, h = 54, run = (fn, t) => fn(frame(w, h, t).slice()), linesScratch = {};
  const passes = {
    bit: d => bitPixels(d, w, h, { gain: 1.5, ...BIT_COLOURS.neon }),
    bitHw: d => bitPixels(d, w, h, { gain: 1.5, ...BIT_COLOURS.hw }),
    led: d => ledPixels(d, w, h),
    ascii: d => { const r = asciiCells(d, w, h); return Uint8ClampedArray.from([...r.glyphs, ...r.rgb]); },
    term: d => termPixels(d, w, h, null),
    termHw: d => termPixels(d, w, h, TERM_PALETTES.hw.ramp),
    lines: d => linesPixels(d, w, h, { gain: 1.5, ...LINE_COLOURS.neon }, d, linesScratch),
    linesHw: d => linesPixels(d, w, h, { gain: 1.5, ...LINE_COLOURS.hw }, d, linesScratch),
  };
  for (const [name, fn] of Object.entries(passes)) {
    const alone = run(fn, 2.5);
    for (let t = 0; t < 5; t += 0.5) run(fn, t);
    const again = run(fn, 2.5);
    check(same(alone, again), `${name}: the same frame alone and after a sequence gives the same output`);
  }
  // 1-bit: two colours, the theme's
  const colours = (d, step = 4) => { const s = new Set(); for (let i = 0; i < d.length; i += step) s.add(`${d[i]},${d[i + 1]},${d[i + 2]}`); return s; };
  const nb = colours(run(passes.bit, 1)), hb = colours(run(passes.bitHw, 1));
  check(nb.size === 2 && nb.has('240,236,222') && nb.has('12,10,16'), '1-bit neon: paper white on near black, two colours');
  check(hb.size === 2 && hb.has('255,179,71') && hb.has('27,19,6'), '1-bit hardware: amber on the dark LCD ground');
  // Bayer is stable in time: a part of the frame that does not move keeps its dots
  const a = run(passes.bit, 0), b = run(passes.bit, Math.PI * 2);
  check(same(a, b), '1-bit: the same light gives the same dots (no shimmer from frame to frame)');
  // black stays black, white at full light (black point, gain)
  const flat = v => { const d = new Uint8ClampedArray(64 * 4).fill(v); for (let i = 3; i < d.length; i += 4) d[i] = 255; return d; };
  check(colours(bitPixels(flat(10), 8, 8, { ...BIT_COLOURS.neon })).size === 1 && colours(bitPixels(flat(250), 8, 8, { ...BIT_COLOURS.neon })).has('240,236,222'), '1-bit: below the black point stays paper, full light is ink');
  check(liftTable(0.1, 1.5) === liftTable(0.1, 1.5) && liftTable(0.1, 1.5)[0] === 0 && liftTable(0.1, 1.5)[255] === 1, 'the light table is made once per black point and gain');
  // LED: unlit dots faint, five levels
  const led = ledPixels(flat(0), 8, 8);
  check(colours(led).size === 1 && led[0] === 22, 'LED: an unlit dot stays faint');
  // ASCII: dark cells empty, bright cells the densest glyph
  const ac = asciiCells(flat(0), 8, 8), aw = asciiCells(flat(255), 8, 8);
  check(ac.glyphs.every(g => g === 0) && aw.glyphs.every(g => g === ASCII_RAMP.length - 1), `ASCII: no glyph in the dark, "${ASCII_RAMP.at(-1)}" at full light`);
  // Terminal: 8 levels per channel in neon, the amber ramp in hardware
  const tn = termPixels(frame(w, h, 1), w, h, null), levels = new Set();
  for (let i = 0; i < tn.length; i += 4) levels.add(tn[i]);
  check([...levels].every(v => [0, 1, 2, 3, 4, 5, 6, 7].some(k => Math.abs(v - (k * 255) / 7) < 1)), 'Terminal neon: truecolour stepped to 8 levels per channel', `${levels.size} levels of red`);
  const ramp = new Set(TERM_PALETTES.hw.ramp.map(c => c.join(',')));
  check([...colours(termPixels(frame(w, h, 1), w, h, TERM_PALETTES.hw.ramp))].every(c => ramp.has(c)), 'Terminal hardware: the scene mapped to the amber ramp');
}

// ---------- Lines (render-lines, #95) ----------
{
  const w = 96, h = 54, rgb = c => c.join(','), colours = d => { const s = new Set(); for (let i = 0; i < d.length; i += 4) s.add(`${d[i]},${d[i + 1]},${d[i + 2]}`); return s; };
  const pic = fill => { const d = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < d.length; i += 4) { const [r, g, b] = fill((i / 4) % w, Math.floor(i / 4 / w)); d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; } return d; };
  for (const theme of ['neon', 'hw']) {
    const C = LINE_COLOURS[theme], allowed = new Set([C.ground, C.ink, C.faint, C.accent].map(rgb));
    const out = linesPixels(frame(w, h, 1.7), w, h, { gain: 1.5, ...C });
    const used = colours(out);
    check([...used].every(c => allowed.has(c)) && used.has(rgb(C.ground)) && used.size >= 3, `Lines ${theme}: only the theme's ground, ink, faint and accent`, [...used].join(' '));
    // (a stroke and a byte path: the same pixels in place and into another buffer)
    const f = frame(w, h, 0.4);
    check(same(linesPixels(f.slice(), w, h, { ...C }), linesPixels(f.slice(), w, h, { ...C }, new Uint8ClampedArray(f.length))), `Lines ${theme}: the 32-bit path in place gives the same pixels as another buffer`);
  }
  const N = LINE_COLOURS.neon, G = rgb(N.ground);
  // a flat frame is all ground: dark, mid grey or white
  check([0, 120, 255].every(v => { const s = colours(linesPixels(pic(() => [v, v, v]), w, h, { ...N })); return s.size === 1 && s.has(G); }), 'Lines: a flat frame stays the ground (no lines without a stroke)');
  // a one-pixel grey stroke on black: one line in ink, one pixel wide, no halo beside it
  const one = linesPixels(pic((x, y) => (y === 27 ? [150, 150, 150] : [0, 0, 0])), w, h, { gain: 1.5, ...N });
  const rowOf = y => { const s = new Set(); for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; s.add(`${one[i]},${one[i + 1]},${one[i + 2]}`); } return s; };
  check(rowOf(27).size === 1 && rowOf(27).has(rgb(N.ink)) && [25, 26, 28, 29].every(y => rowOf(y).size === 1 && rowOf(y).has(G)), 'Lines: a thin stroke stays one line in ink, with no halo beside it');
  // the accent only where the frame itself is near white; a large bright shape keeps an outline and a dark inside
  const hot = linesPixels(pic((x, y) => (y === 27 ? [255, 250, 240] : [0, 0, 0])), w, h, { gain: 1.5, ...N }), i27 = (27 * w + 40) * 4;
  check(rgb([hot[i27], hot[i27 + 1], hot[i27 + 2]]) === rgb(N.accent) && LINE_RULE.hot > 200, 'Lines: a near-white stroke takes the accent colour');
  const box = linesPixels(pic((x, y) => (x >= 20 && x < 76 && y >= 10 && y < 44 ? [200, 200, 200] : [0, 0, 0])), w, h, { gain: 1.5, ...N }), at = (x, y) => { const i = (y * w + x) * 4; return rgb([box[i], box[i + 1], box[i + 2]]); };
  check(at(20, 27) === rgb(N.ink) && at(48, 27) === G && at(5, 27) === G, 'Lines: a bright shape keeps its outline, its inside and the outside stay dark');
  // the dot-matrix readout
  check(Object.values(DOT_FONT).every(g => g.length === 35 && /^[01]+$/.test(g)) && [...'0123456789/'].every(c => DOT_FONT[c]), 'dot font: 5×7 glyphs for the digits and "/"');
  const R = dotReadout({ bar: 32.6, bars: 64, bpm: 124 }), acc = R.dots.filter(d => d[2] === 2);
  check(R.cols === 57 && acc.length === 1 && R.dots.filter(d => d[1] === 6 && d[2] !== 0 && d[0] >= 30 && d[0] < 38).length === 4, 'readout: "33/64", four beat dots with the third in the accent, "124"', `${R.cols} columns, ${R.dots.length} dots`);
  check(dotReadout({ bar: 70, bars: 64 }).dots.length === dotReadout({ bar: 63.2, bars: 64 }).dots.length && dotReadout({}).dots.length === 0 && dotReadout(null).cols === 0, 'readout: the bar kept within the song, nothing without a bar');
  const g = recorder(); const box2 = drawDotReadout(g, 1920, 1080, { bar: 3.2, bars: 8, bpm: 90 }, N), left = drawDotReadout(recorder(), 1920, 1080, { bar: 3.2 }, N, 'left');
  check(box2 && box2.x + box2.w <= 1920 && box2.y + box2.h <= 1080 && box2.x > 1500 && left.x < 100 && box2.pitch === 8, 'readout: the bottom right corner (bottom left beside Code over), the dot from the short side', JSON.stringify(box2));
}

// ---------- work sizes, density and the light form (denser-renders) ----------
{
  // the outputs of the design: [W, H logical, dpr]
  const OUT = { window: [1100, 460, 2], fs2: [1920, 1080, 2], fs1: [1920, 1080, 1], video: [1280, 720, 1.5], frag: [405, 720, 1920 / 720], small: [640, 360, 2] };
  const ps = (render, k, o = {}) => { const [W, H, d] = OUT[k]; return passSizes(render, W * d, H * d, { dpr: d, ...o }); };
  const log = (S, k) => S.pitch / OUT[k][2];
  // LED (D2): rows grow with the screen, the pitch stays near 3 to 6 logical pixels; fragment dots as the video's
  const lw = ps('led', 'window'), lf = ps('led', 'fs2'), lf1 = ps('led', 'fs1'), lv = ps('led', 'video'), lg = ps('led', 'frag');
  check(lf.h >= 150 && log(lf, 'fs2') <= 7.2 && lw.h >= 150, 'LED: at least 150 rows at full screen (80 before), pitch at most 7.2 logical px', `full screen ${lf.h} rows, ${log(lf, 'fs2').toFixed(2)} px; window ${lw.h} rows, ${log(lw, 'window').toFixed(2)} px`);
  check(lf.h === lf1.h && lf.w === lf1.w, 'LED: the same rows and columns at ratio 1 and 2 (logical pixels)', `${lf1.h}×${lf1.w}`);
  check(Math.abs(lv.pitch - lg.pitch) < 0.2 && lg.pitch >= 4, 'LED: a 9:16 fragment has the dots of a 1080p video (device pixels)', `${lv.pitch.toFixed(2)} / ${lg.pitch.toFixed(2)}`);
  // ASCII (D3)
  const af = ps('ascii', 'fs2'), as = ps('ascii', 'small');
  check(af.h >= 75 && as.h >= 40 && Math.abs(af.cellW * 1.9 - af.cellH) < 1e-9, 'ASCII: at least 75 rows at full screen (40 before), 40 on a stage 360 px high, cells 1:1.9', `${af.h} and ${as.h} rows`);
  // 1-bit (D4): dots of 2 device pixels, larger only past 1.2 million work pixels
  const bv = ps('bit', 'video'), bf = ps('bit', 'fs2'), b1 = ps('bit', 'fs1');
  check(bv.dot === 2 && bv.w === 960 && b1.dot === 2 && bf.w * bf.h <= BIT_CAP && bf.dot > 2 && bf.dot < 3, '1-bit: 2 device px dots (3 before), the work picture within 1.2 M px', `video ${bv.w}×${bv.h}, ratio 2 full screen dot ${bf.dot.toFixed(2)}`);
  // Terminal and the glyph forms (D5): more rows on big screens, text at least 12 logical px
  const tf = ps('terminal', 'fs2').rows, tv = ps('terminal', 'video').rows, tw = ps('terminal', 'window').rows;
  check(tf > 45 && tv === 45 && tw === 30 && 1080 / tf / TEXT_CELL >= TEXT_MIN, 'Terminal: more rows than 45 at full screen, 45 in a 720 video, 30 in the window, text at least 12 px', `${tf}, ${tv}, ${tw}`);
  check(glyphRows(1280, 720) === 45 && glyphRows(1920, 1080) === 64 && glyphRows(640, 200) === ROWS_MIN && rowsFor(1280, 720) === glyphRows(1280, 720), 'glyph Monitor and Roll: rows from the short side (45 at 720, 64 at 1080, at least 18)', `${glyphRows(1280, 720)}, ${glyphRows(1920, 1080)}, ${glyphRows(640, 200)}`);
  // CRT (D6): the same number of scanlines over the picture at ratio 1, 2 and in a 1080p video
  const lines = k => { const [, H, d] = OUT[k]; return (H * d) / ps('crt', k).scan; };
  check(Math.abs(lines('fs1') - lines('fs2')) <= 1 && Math.abs(lines('video') - 360) <= 1 && ps('crt', 'fs2').col === 1, 'CRT: scanlines every 2 logical px at ratio 1, 2 and in a 1080p video', `${lines('fs1')}, ${lines('fs2')}, ${lines('video')}`);
  // Lines (render-lines D3): a work pixel of about 1.6 logical px at every output, the picture within 0.6 M px
  const nv = ps('lines', 'video'), nf = ps('lines', 'frag'), nw = ps('lines', 'window'), nf2 = ps('lines', 'fs2'), nl = ps('lines', 'video', { light: true });
  check(Math.abs(nv.dot / 1.5 - 1.6) < 0.01 && Math.abs(nf.dot / (1920 / 720) - 1.6) < 0.01 && nv.w === 800 && nf.h === 450 && nw.w * nw.h <= LINES_CAP && nf2.w * nf2.h <= LINES_CAP * 1.01, 'Lines: a work pixel of 1.6 logical px in a 1080p video and a 9:16 fragment, the work picture within 0.6 M px', `video ${nv.w}×${nv.h}, fragment ${nf.w}×${nf.h}, window ${nw.w}×${nw.h}, full screen ${nf2.w}×${nf2.h}`);
  check(Math.abs(nl.dot / nv.dot - 1.5) < 0.01 && ps('lines', 'video', { density: 'fine' }).w > nv.w && ps('lines', 'video', { density: 'coarse' }).w < nv.w, 'Lines: the light form 1.5 times larger, Fine finer and Coarse coarser', `${nl.w}×${nl.h}`);
  check(['w', 'h'].every(k => passSizes('lines', 2560, 1440, { dpr: 2 })[k] === passSizes('lines', 1920, 1080, { dpr: 1.5 })[k]), 'Lines: the stage at 1280×720 and a 1080p video work at the same size');
  check(passSizes('normal', 1920, 1080) === null, 'Normal has no work size');
  // the Density setting (D8): Coarse 1.4, Fine 0.7 of the Normal cell, one rule for every output
  check(same(DENSITIES, ['coarse', 'normal', 'fine']) && densityOf('x') === 'normal' && DENSITY_FACTOR.coarse === 1.4 && DENSITY_FACTOR.fine === 0.7, 'Density: Coarse, Normal, Fine; anything else is Normal');
  const lc = ps('led', 'fs2', { density: 'coarse' }), ln = ps('led', 'fs2', { density: 'fine' });
  check(Math.abs(lc.pitch / lf.pitch - 1.4) < 0.05 && Math.abs(ln.pitch / lf.pitch - 0.7) < 0.05, 'Density at full screen: the LED pitch 1.4 and 0.7 times Normal\'s', `${log(lc, 'fs2').toFixed(2)} / ${log(lf, 'fs2').toFixed(2)} / ${log(ln, 'fs2').toFixed(2)} logical px`);
  const ac = ps('ascii', 'fs2', { density: 'coarse' }), an = ps('ascii', 'fs2', { density: 'fine' });
  check(ac.h < af.h && an.h > af.h && Math.abs(af.cellH / an.cellH - 1 / 0.7) < 0.05, 'Density: ASCII rows fewer with Coarse, more with Fine', `${ac.h} / ${af.h} / ${an.h}`);
  let floors = 0;
  for (const k of Object.keys(OUT)) for (const density of DENSITIES) for (const light of [false, true]) {
    const [W, H, d] = OUT[k], L = ps('led', k, { density, light }), A = ps('ascii', k, { density, light }), B = ps('bit', k, { density, light }), T = ps('terminal', k, { density, light }).rows, G = glyphRows(W, H, density);
    const ok = L.pitch >= 4 && A.cellH / d >= 5 - 1e-9 && B.dot >= 1 && B.w * B.h <= BIT_CAP * 1.001 && H / T / TEXT_CELL >= TEXT_MIN - 1e-9 && T >= ROWS_MIN && G >= ROWS_MIN && H / G / TEXT_CELL >= TEXT_MIN - 1e-9;
    floors++;
    if (!ok) check(false, `floors kept: ${k}, ${density}${light ? ', light form' : ''}`, `LED ${L.pitch.toFixed(2)}, ASCII ${(A.cellH / d).toFixed(2)}, Terminal ${T}, glyph ${G}`);
  }
  check(floors === 36, 'floors kept for every output, density and light form (LED at least 4 device px, ASCII 5 px, text 12 px, 18 rows, 1-bit within 1.2 M px)', `${floors} cases`);
  check(ps('terminal', 'window', { density: 'fine' }).rows === Math.floor(460 / (TEXT_MIN * TEXT_CELL)), 'Density Fine on a 460 px stage: Terminal stops at the 12-pixel text floor', `${ps('terminal', 'window', { density: 'fine' }).rows} rows`);
  // the same picture size gives the same cells on the stage and in a fast video, at every density
  for (const density of DENSITIES) {
    const st = passSizes('ascii', 1280 * 2, 720 * 2, { dpr: 2, density }), vd = passSizes('ascii', 1920, 1080, { dpr: 1.5, density });
    const sl = passSizes('led', 1280 * 2, 720 * 2, { dpr: 2, density }), vl = passSizes('led', 1920, 1080, { dpr: 1.5, density });
    check(st.h === vd.h && st.w === vd.w && sl.h === vl.h && sl.w === vl.w && passSizes('terminal', 2560, 1440, { dpr: 2, density }).rows === passSizes('terminal', 1920, 1080, { dpr: 1.5, density }).rows, `the stage at 1280×720 and a 1080p video: the same rows and columns (${density})`, `ASCII ${st.h}×${st.w}, LED ${sl.h}×${sl.w}`);
  }
  // the light form (D6): cells at most 1.5 times larger, never past the render's max at the density
  const lwl = ps('led', 'window', { light: true }), bvl = ps('bit', 'video', { light: true }), afl = ps('ascii', 'fs2', { light: true });
  check(Math.abs(lwl.pitch / lw.pitch - 1.5) < 0.05 && bvl.dot === 3 && afl.cellH / 2 <= RULES.ascii.max * 1.03 && ps('led', 'fs2', { light: true }).pitch / 2 <= RULES.led.max + 1e-9, 'light form: cells 1.5 times larger (1-bit 3 device px, 6 before), never past the max', `LED window ${(lwl.pitch / 2).toFixed(2)} px, ASCII full screen ${(afl.cellH / 2).toFixed(2)} px`);
  check(ps('terminal', 'video', { light: true }).rows === 30 && ps('terminal', 'window', { light: true }).rows === 30, 'light form: Terminal 30 rows in a 720 video, never below the smallest count in the window');
  check(passSizes('bit', 1920, 1080, true).dot === 3 && passSizes('led', 1920, 1080).h === passSizes('led', 1920, 1080, { dpr: 1 }).h, 'passSizes keeps its old call (light as the fourth argument, ratio 1)');
  // ASCII drawn a row at a time (D3): one fillText per row, the font's advance one cell
  const g = recorder(), glyphs = Uint8Array.from({ length: 40 * 12 }, (_, i) => i % ASCII_RAMP.length);
  drawAsciiRows(g, glyphs, 40, 12, 7, 13.3, 3);
  const calls = g.log.filter(x => x[0] === 'fillText'), font = g.log.find(x => x[0] === '=' && x[1] === 'font');
  check(calls.length === 12 && calls.every(c => [...c[1]].length === 40) && calls[0][2] === 3 && font && /^600 11\.67px/.test(font[2]), 'ASCII: one fillText per row, the font sized so its advance is the cell width', `${calls.length} calls, ${font && font[2]}`);
}

// ---------- the text interface ----------
{
  const N = TERM_PALETTES.neon, Hw = TERM_PALETTES.hw;
  check(termPalette('hw') === Hw && termPalette('neon') === N && termPalette('x') === N, 'Terminal: the theme picks the palette');
  check(N.bg === '#0d0b14' && Hw.bg === '#120e08' && !N.ramp && Hw.ramp.length === 6, 'Terminal palettes of the design (D6)');
  check(['kick', 'snare', 'hats', 'bass', 'guitar', 'arp', 'pad', 'hook', 'fx', 'riser', 'mystery'].every(i => /^#[0-9a-f]{6}$/i.test(termColour(N, i))) && termColour(N, 'mystery') === termColour(N, 'mystery'), 'Terminal: a named colour per instrument, stable for an unknown one');
  const G = gridOf(1280, 720, 36);
  check(G.rows === 36 && G.cols === 128 && G.ch === 20 && G.cw === 10, 'a grid of 128 × 36 cells at 1280 × 720 (cells twice as tall as wide)');
  const B = brailleWave(10, 4, Float32Array.from({ length: 64 }, (_, i) => 0.4 * Math.sin(i / 5)));
  check(B.bits.some(b => b) && B.bits.every(b => b < 256), 'braille: a wave sets dots in its cells');
  const flat = brailleWave(10, 4, null);
  check(flat.bits.filter(Boolean).length >= 10, 'braille: no wave draws a flat line');
  const D = brailleDots(2, 1); D.set(0, 0); D.set(3, 3);
  check(D.bits[0] === 0x1 && D.bits[1] === 0x80, 'braille dots in Unicode order');
}

// ---------- native glyph forms and the "Claude" look ----------
function recorder() {
  const log = [];
  const grad = () => ({ addColorStop: (...a) => log.push(['stop', ...a]) });
  const target = { createLinearGradient: (...a) => { log.push(['lg', ...a]); return grad(); }, createRadialGradient: (...a) => { log.push(['rg', ...a]); return grad(); }, measureText: s => ({ width: String(s).length * 7 }) };
  return new Proxy(target, {
    get(t, k) { if (k in t) return t[k]; if (k === 'log') return log; return (...a) => { log.push([k, ...a.map(x => (typeof x === 'number' ? +x.toFixed(3) : x))]); }; },
    set(t, k, v) { log.push(['=', k, typeof v === 'number' ? +v.toFixed(3) : typeof v === 'object' ? 'obj' : v]); return true; },
  });
}
const S0 = widgetSettings({ share: 0 });
function song() {
  const st = noteStore();
  for (let c = 0; c < 32; c++) {
    for (let k = 0; k < 4; k++) { st.add('bass', [c + k / 4, c + k / 4 + 0.2, 36 + (k % 2) * 7, 0.8]); st.add('kick', [c + k / 4, c + k / 4 + 0.05, 'bd', 1]); }
    for (let k = 0; k < 8; k++) { st.add('hats', [c + k / 8, c + k / 8 + 0.05, 'hh', 0.5]); if (c >= 16) st.add('arp', [c + k / 8, c + k / 8 + 0.1, 60 + (k % 4) * 3, 0.6]); }
    st.add('hook', [c + 0.5, c + 0.9, 67 + (c % 3), 0.7]);
    if (c < 4) st.add('pad', [c, c + 1, 48, 0.6]);
  }
  return st;
}
function frameOf(st, cyc, cache) {
  const at = c => ({ start: Math.floor(c / 16) * 16, end: Math.floor(c / 16) * 16 + 16 }), sec = at(cyc);
  const roster = rosterOf(st, sec, { S: S0 }), prev = sec.start ? rosterOf(st, at(sec.start - 1), { S: S0 }) : [];
  const waveAt = (inst, t) => { const out = new Float32Array(128); for (let i = 0; i < 128; i++) out[i] = 0.4 * Math.sin((t * 12000 - 128 + i) / (inst.length + 3)); return out; };
  return {
    cyc, pal: THEME_PALETTES.neon, roster, prev, fade: 1, dim: 'dimmed', full: false, lanes: ['kick', 'hats'], melodic: ['bass', 'hook', 'arp'],
    notes: (i, a, b) => st.around(i, a, b), level: i => levelAt(st.around(i, cyc - 2, cyc + 0.01), cyc, i), flash: i => flashAt(st.around(i, cyc - 2, cyc + 0.01), cyc),
    silent: i => silentAt(st.around(i, cyc - 2, cyc + 0.01), cyc), wave: i => waveAt(i, cyc / 2), columns: i => cache.columns(i, cyc / 2, waveAt),
    pitches: i => [...new Set(st.around(i, sec.start, sec.end).map(n => n[2]))], range: () => ({ lo: 35, hi: 72 }), label: i => i,
  };
}
const infoOf = cyc => ({ title: 'Luci Rosse', section: cyc < 16 ? 'Intro' : 'Drop', sectionNo: cyc < 16 ? 1 : 2, sections: 2, next: cyc < 16 ? 'Drop' : null, nextIn: 16 - (cyc % 16), bar: cyc, bars: 32, bpm: 124, playing: true, renderName: 'Terminal', secBar: cyc % 16, say: '', sayBar: NaN });
const FORMS = {
  'Monitor Terminal': (g, W, H, F, i) => drawMonitorTerm(g, W, H, F, TERM_PALETTES.neon, i), 'Monitor Terminal hardware': (g, W, H, F, i) => drawMonitorTerm(g, W, H, F, TERM_PALETTES.hw, i),
  'Rullo Terminal': (g, W, H, F, i) => drawRulloTerm(g, W, H, F, TERM_PALETTES.neon, i), 'Monitor ASCII': drawMonitorAscii, 'Rullo ASCII': drawRulloAscii,
  Claude: (g, W, H, F, i) => drawClaude(g, W, H, F, TERM_PALETTES.neon, i),
  'layer strip Terminal': (g, W, H, F, i) => drawLayerGlyph(g, W, H, F, 'strip', 'terminal', TERM_PALETTES.neon, i), 'layer strip ASCII': (g, W, H, F, i) => drawLayerGlyph(g, W, H, F, 'strip', 'ascii', TERM_PALETTES.neon, i),
  'layer screen Terminal': (g, W, H, F, i) => drawLayerGlyph(g, W, H, F, 'screen', 'terminal', TERM_PALETTES.hw, i), 'Claude hardware': (g, W, H, F, i) => drawClaude(g, W, H, F, TERM_PALETTES.hw, i),
};
const st = song();
for (const [name, draw] of Object.entries(FORMS)) for (const [W, H] of [[1280, 720], [405, 720]]) {
  const cyc0 = 17.5, alone = () => { const g = recorder(); draw(g, W, H, frameOf(st, cyc0, columnCache()), infoOf(cyc0)); return JSON.stringify(g.log); };
  const cache = columnCache();
  let mid = '';
  for (let f = 0; f < 60; f++) { const cyc = 16.5 + f / 30; const g = recorder(); draw(g, W, H, frameOf(st, cyc, cache), infoOf(cyc)); if (f === 30) mid = JSON.stringify(g.log); }
  const a = alone(), b = alone();
  check(a === b && a === mid && a.length > 2000, `${name} ${W}×${H}: the same frame twice, alone and in a sequence, gives the same drawing`, `${a.length} characters of calls`);
}
{
  // Terminal: the scope as braille dots (arcs), the panels with rounded corners, the title in the instrument's colour
  const g = recorder(); drawMonitorTerm(g, 1280, 720, frameOf(st, 17.5, columnCache()), TERM_PALETTES.neon, infoOf(17.5));
  const L = g.log, texts = L.filter(x => x[0] === 'fillText').map(x => x[1]);
  check(L.filter(x => x[0] === 'arc').length > 50, 'Monitor Terminal: scopes drawn as braille dots');
  check(texts.some(s => s.startsWith('╭') && s.endsWith('╮')) && texts.includes(' bass '), 'Monitor Terminal: rounded panels titled with the instrument');
  check(texts.some(s => /━/.test(s)) && texts.some(s => s.includes('%')), 'Monitor Terminal: a level line with a percentage');
  const ga = recorder(); drawMonitorAscii(ga, 1280, 720, frameOf(st, 17.5, columnCache()), infoOf(17.5));
  const ta = ga.log.filter(x => x[0] === 'fillText').map(x => x[1]);
  check(ta.some(s => /^\+-+\+$/.test(s)) && ta.some(s => /^\[#*\.*\]$/.test(s)) && ta.some(s => s === '/' || s === '\\' || s === '-'), 'Monitor ASCII: +-| frames, a [####....] level, slope glyphs for the scope');
}
{
  // the layer over a scene in glyph forms (task 4.3): the strip's panels, one per instrument, no more than the strip holds
  const F = frameOf(st, 17.5, columnCache()), g = recorder(), drawn = drawLayerGlyph(g, 1280, 720, F, 'strip', 'terminal', TERM_PALETTES.neon, infoOf(17.5));
  const texts = g.log.filter(x => x[0] === 'fillText').map(x => x[1]);
  check(drawn.length > 0 && drawn.length <= 4 && texts.filter(s => s.startsWith('╭')).length === drawn.length, 'layer in Terminal: rounded panels in the strip, up to 4', `${drawn.length} panels`);
  const ga = recorder(), da = drawLayerGlyph(ga, 1280, 720, F, 'screen', 'ascii', TERM_PALETTES.neon, infoOf(17.5));
  check(da.length > 0 && ga.log.some(x => x[0] === 'fillText' && /^\+-+\+$/.test(x[1])), 'layer in ASCII: +-| panels in the Palco screen', `${da.length} panels`);
}
{
  // "Claude": what enters, what comes next, the typed line
  const F = frameOf(st, 16.2, columnCache()), ch = sectionChange(F);
  check(ch.enter.includes('arp') && ch.left.includes('pad'), 'Claude: the arp enters in the second section, the pad left', `enter ${ch.enter.join(',')} left ${ch.left.join(',')}`);
  const p0 = promptLine(F, { ...infoOf(16.2), secBar: 0.2 }), p1 = promptLine(F, { ...infoOf(17.2), secBar: 1.2 });
  check(p0.text.includes('arp') && p0.shown > 0 && p0.shown < p0.text.length && p1.shown === p1.text.length, 'Claude: the line of the section change typed over its first bar', `"${p0.text}" ${p0.shown}/${p0.text.length}`);
  const ps = promptLine(F, { ...infoOf(16.2), say: 'the bass drops', sayBar: 0.5 });
  check(ps.text === 'the bass drops' && ps.shown === 7, 'Claude: a narrator line typed out first');
  const g = recorder(); drawClaude(g, 1280, 720, F, TERM_PALETTES.neon, { ...infoOf(16.2), next: 'Outro', nextIn: 5.8, word: (k, v) => (k === 'enter' ? 'entra' : null) });
  const texts = g.log.filter(x => x[0] === 'fillText').map(x => x[1]);
  check(texts.some(s => s.startsWith('entra: ') && s.includes('arp')) && texts.some(s => s === 'next: outro in 6 bars'), 'Claude: what enters (in the words given) and what comes next');
  check(texts.includes('✻') && texts.some(s => s.includes('render: terminal')), 'Claude: the mark and the status line');
}
{
  // the chrome of the Terminal pass over a scene
  const g = recorder(), G = gridOf(1280, 720, 45);
  drawTermChrome(g, G, TERM_PALETTES.neon, { lookName: 'Tramonto', title: 'Luci Rosse', section: 'Drop', bar: 12.3, bars: 58, bpm: 124, playing: true, renderName: 'Terminal', wave: Float32Array.from({ length: 256 }, (_, i) => 0.3 * Math.sin(i / 8)) });
  const texts = g.log.filter(x => x[0] === 'fillText').map(x => x[1]);
  check(texts.some(s => s.includes('tramonto')) && texts.includes(' NORMAL ') && texts.includes('124 bpm') && texts.includes(' Drop '), 'Terminal over a scene: tab bar, status bar with the mode, the song, the section and the tempo');
  check(g.log.filter(x => x[0] === 'arc').length > 40, 'Terminal over a scene: a braille scope of the song\'s wave');
}

console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
