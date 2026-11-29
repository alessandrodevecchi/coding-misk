## Context

Read on `feat/95-header-menu` c6ca7bf (2026-11-26).

- The app theme is `data-ui` on `<html>`: `neon` (no rules), `hw` (rules in `src/style.css`), `light` (`src/theme-light.css`). `src/main.js` keeps `UIS`, `setUi` and Follow the system (LIGHT or NEON from the system); the ☰ panel (`#ui-menu`) and Settings → Appearance carry the `[data-uitheme]` / `[data-set-ui]` segments; a script in `index.html` sets `data-ui="light"` before the app starts (verified).
- LIGHT is almost only tokens: `style.css` reads `--bg`, `--panel`, `--panel2`, `--line`, `--ink`, `--muted`, `--a1`, `--a2`, `--s1..4`, `--chip-bg`, `--danger`, `--rec`, `--info`, `--charge`, `--on-accent`, `--ctl-line`, `--chip-line`. Its other rules keep the stage dark (`--dk-*`, neon's tokens of the look), the device screens dark, the stage's pop-up panel light (`--lt-*`), code outside the editor on the code theme's ground (verified).
- Videos, fragments, the live output and the Neon code theme read `--dk-*` when present (`src/video/video.js`, `src/code-themes/install.js`, verified).
- Code themes: Automatic is a table keyed by `data-ui` (`AUTO` in `src/code-themes/themes.js`).

## Decisions

### D1. Theme and variant

`UIS` gains `alu`. The variant is a second setting, `coding-misk-ui-alu`: `light` (default), `dark` or `system` (follows `prefers-color-scheme`, live). When ALU resolves dark, `<html>` gets `data-alu="dark"`; otherwise the attribute is removed. Follow the system keeps its meaning (LIGHT or NEON). The variant row (`[data-alu-tone]`) is shown under the theme row only while ALU is on, in the ☰ panel and in Settings. The no-flash script also sets `data-ui="alu"` and `data-alu`.

### D2. Tokens

All in `src/theme-alu.css`, loaded after `theme-light.css`. `:root[data-ui="alu"]` sets the light set, `:root[data-ui="alu"][data-alu="dark"]` the dark set; `:root[data-ui="alu"][data-look]` sets `--a1` and `--a2` again from `--alu-a1`, `--alu-a2`, so a look never changes the accent.

| App token | Light | Dark | Study role |
| --- | --- | --- | --- |
| `--bg` | `#e6e6e2` | `#141414` | body |
| `--panel` | `#f3f3f0` | `#1d1d1c` | module face |
| `--panel2` | `#dcdcd7` | `#282827` | recess, pressed key |
| `--line` | `#c6c6c0` | `#383836` | divider |
| `--ctl-line`, `--chip-line` | `#77776f` | `#80807a` | control edge |
| `--ink` | `#111110` | `#f0f0ea` | text |
| `--muted` | `#55554f` | `#a5a59f` | labels |
| `--a1` | `#a83405` | `#ff8a55` | the orange as text |
| `--a2` | `#1558c0` | `#6aa5ff` | the blue as text |
| `--s1`, `--s2`, `--s3`, `--s4` | `#1558c0`, `#0a6b3b`, `#3d3d3a`, `#a83405` | `#6aa5ff`, `#35cf87`, `#d9d9d3`, `#ff8a55` | the four role colours as text (the third, white, is ink-grey as text) |
| `--chip-bg` | `#fafaf7` | `#2d2d2c` | key |
| `--rec`, `--danger` | `#b8160d` | `#ff6b5e` | on air, record, delete |
| `--info` | `#1558c0` | `#6aa5ff` | |
| `--charge` | `#a83405` | `#ff8a55` | |
| `--on-accent` | `#ffffff` | `#111110` | text on an `--a1` fill |

ALU's own: `--alu-key` (`#fafaf7` / `#2d2d2c`), `--alu-keyd` (`#262625` / `#e8e8e2`, lit step), `--alu-keyg` (key thickness, `#b4b4ae` / `#050505`), `--alu-e1..e4` (the four fills: `#1f6fe0`, `#12a05c`, `#f2f2ec`, `#ff5a1f`; dark `#3d8bff`, `#22c076`, `#f2f2ec`, `#ff6a2b`), `--alu-fill` (the orange key: `#ff5a1f` with `#111110` ink and a `#a53a10` edge), screens `--alu-scr #0a0a0a`, `--alu-scr-ink #f0f0ea`, `--alu-scr-dim #8f8f89`, `--alu-scr-line #2c2c2a` (the same in both variants). `--dk-*` and `--lt-*` as in LIGHT (D5).

The red as text is darker than the study's `#e3261c` (4.1:1): `#b8160d` reaches 4.5:1 on every light ground.

### D3. Fonts

`--ui: "DM Sans"`, `--mono: "DM Mono"` (labels, numbers, keys), `Doto` only inside the screens for big digits; code stays in the code theme's font. Added to the Google Fonts stylesheet in `index.html`; a font file loads only when ALU uses it. Labels (`.lbl`, tabs, chips, keys, segments, small buttons) 11-12 px, lowercase, `DM Mono`. Titles keep their case. No text under 11 px.

### D4. Controls

Rules under `:root[data-ui="alu"]` only, from the study's kit (`tools/css.cjs`):

- **Keys** (`.btn`, `.pb-btn`, `.mode-btn`, `.step`, `.mini`): flat `--alu-key` face, 1 px `--ctl-line` edge, radius 6 (4 for steps), a 2 px `--alu-keyg` thickness under; pressed (`:active`, `aria-pressed="true"`) sinks 2 px, loses the thickness and takes `--panel2`. The main action of a panel (`.btn.primary`) is the dark key (`--alu-keyd`); Play and the radio's On air are the one orange key (`--alu-fill` with dark ink), so the orange marks what plays. A lit step and a clip are `--alu-keyd`; the chosen track's clips are orange.
- **Segments and chips**: thin edge, lowercase mono; pressed in ink with `--panel` text.
- **Sliders** (`input[type=range]`): a 2 px slot in `--ctl-line`, a 12 × 20 px rectangular cap in ink, a 3 px focus ring in ink. Knobs exist only in HW and are not added here.
- **Toggles** (`.led`, on/off switches): a dark slot whose square slider turns orange when on.
- **Menus** (`select`): a light field with a drawn triangle; the open list is the browser's.
- **Modules** (`.card`, panels): `--panel` face, 1 px `--line`, radius 8, no shadow.
- **Screens** (`.comp-lcd`, `.readout`, `pre`, the code panel's frame): black glass, `--alu-scr-*` colours, 1.5 px lines.
- **No glow**: `text-shadow` and glow `box-shadow` / `drop-shadow` are cleared outside the stage; the only shadow is the key thickness.
- **Red** only for on air and record (`--rec`); the record key keeps dark text with a red dot.

### D5. Shared rules with LIGHT

LIGHT's structural rules (stage dark with `--dk-*`, device screens, pop-up panel on the stage with `--lt-*`, `pre`, FM drawings) and its per-look `--dk-*` values are needed by ALU too. Their selectors become `:root:is([data-ui="light"], [data-ui="alu"])` (same specificity as before, so LIGHT does not change); LIGHT's base token block keeps its selector. ALU sets its own `--dk-*` base values (neon's) and `--lt-*`; the dark variant keeps them, because the stage is dark in both.

### D6. Code theme Alu

A new own code theme `alu`: ground `#0a0a0a`, text `#d9d9d3`, comment `#8f8f89`, string `#2fd083`, number `#ff6a2b`, label, keyword and variable `#4d94ff`, method `#bdbdb7`, punctuation `#a5a59f`, caret and flash orange, widget colours the four screen colours. Automatic: `alu → alu`. Every text role reaches 4.5:1 (`check:code-themes`).

### D7. Checks

- `tools/check-alu-theme.mjs` (`npm run check:alu-theme`): both variants, ink 7:1, muted, accents, `--s1..4`, `--rec`, `--danger`, `--info`, `--charge` 4.5:1 on `--bg`, `--panel`, `--panel2`; text on an `--a1` fill and on the orange key 4.5:1; control edges 3:1; screen texts on the screen ground 4.5:1; `--dk-*` equal neon's. The green and orange key caps under 3:1 on the light recess are known (study) and not used as the only signal: a dark rim and a written value.
- `tools/check-light-theme.cjs --theme alu|alu-dark`: the same text probe as LIGHT; dark patches only in the light variant.
- `check-settings`: ALU from the ☰ panel and Settings, the variant row, a reload without a flash.

### D8. Two themes instead of a variant (29 November 2026)

`UIS` is `neon, light, hw, alu, grafite`; the stored value `coding-misk-ui` holds `grafite` for the dark one. Both set `data-ui="alu"` on `<html>`; GRAFITE adds `data-alu="dark"`, so the CSS, the code theme's Automatic (`alu → alu`) and the checks keep their selectors. The Variant row, its System choice and the general «Follow the system» go. Migration, once at start (`src/theme-pick.js`, and the same in the no-flash script so the first paint is right): `coding-misk-ui-follow: true` gives LIGHT or NEON as the system shows now; ALU with the variant `dark` gives GRAFITE, with `system` ALU or GRAFITE as the system shows now; then `coding-misk-ui-follow` and `coding-misk-ui-alu` are removed. A backup from before carries the old keys: the import reloads the page, so the same migration applies.

### D9. Phase A: ALU on the new interface

All in `src/theme-alu.css` (except the handle's line, which reads a token):

- **Stage bar and frame**: black and neutral, in both themes: the bar on `--alu-scr` with `--alu-scr-ink` text and `--alu-scr-line` divider, its chips with a `#8f8f89` edge (3:1 on the black); the ring around the stage `--lt-panel2` (the page's recess, not the stage's purple). The hidden stage strip is the same black screen.
- **Resize handle**: the line in `--ctl-line` (3:1 on the page in both themes), ink when held.
- **Section tabs** (`.snav` as tabs, «All»): DM Mono, lowercase, 11 px, regular, on the header's recess when chosen, the number before the name (D10); the counter a square grey key. As an index: the number in a small square on the left, the chosen item with the black left edge.
- **Corners**: strips (`.sec-strip`, `.radio-strip`) and the code menu radius 8, like the modules; the code menu's items left-aligned.
- **On air on the phone**: under 640 px the mark is the red dot alone, as in NEON.
- **States**: the navigation switch when not on Automatic and the open «⋯» get the ink edge and the recess.
- **Neon cyan**: `--mark` is the ALU blue (`--a2`) in the page; the Soul display's cable note on the black bar in screen grey.
- **Settings search**: one frame (the outer box), the field inside without its own.
- **Chips**: radius 4 (small square keys), the «?» too. **Labels**: uppercase labels in the page (on air strip, group names, «hidden code», «included», «sections») lowercase mono. **Switches**: every pill toggle (`.led`, `.sw`, the radio's switches) the dark slot with the square slider.

### D10. Phase B: screens and numbers

- **Screens**: the stage bar, the hidden stage strip, the radio's on-air strip (`.radio-strip`) and the player's middle (`.pb-info`: title, position, bar) are black glass (`--alu-scr`), `--alu-scr-ink` text, `--alu-scr-dim` second text, the red on-air dot. Only the player's bar counter uses the dot-matrix `Doto` digits (decision 10); the others stay DM Mono.
- **Player**: only the dress, no waveform (decision 4).
- **Numbers by position** (decision 9), written only (decision 3: no keys): CSS counters, so a hidden item does not count and a moved panel takes its new number. Section items: `01`, `02`… before the name (tabs) or in a small square (index); the phone's «All» list numbered the same. Panels: each view's visible panels `01`, `02`… in a small black square in the top-left corner of the panel, in the order they appear.

### D11. Phase C: coloured knobs (29 November 2026)

- **Where** (decisions 5 and 11): the main control of each row of the compact rack (Compose, Arrangement, the open track's panel) and the radio's four knobs where they are today (Chaos, Energy, Complexity in the next songs' panel, Narrator in the Voices panel). Every other slider stays a slider.
- **Colours**: the rack's first four knobs in rack order take the four colours (blue, green, white, orange: `--alu-e1..4` for the cap, `--s1..4` for the number); devices whose row has no knob (no value, or a choice) are skipped; from the fifth knob on the knob is neutral (a grey cap) and the number keeps its colour. The radio's four: Chaos blue, Energy green, Complexity white, Narrator orange. `knobColours(rack)` in `src/song/rack.js` is the one rule; Compose's rack, the code marks (D13) and the editor's `.knob(n)` sliders read it.
- **Mechanism**: `src/hardware.js` gains a second kind of knob, `.aknob`, made for every range with `data-alu-knob` (always in the DOM, shown only in ALU and GRAFITE above 560 px). It drives the hidden range exactly as the hardware knob (vertical drag, Shift for fine, wheel, the range keeps focus and keys); its rotation is set each frame only while `data-ui="alu"`. The hardware theme's `.knob` and `.fader` code, rules and markup are untouched: in HW the rack row is still a fader and the radio's four still HW knobs.
- **Phone** (under 560 px): no knob; the range stays, its cap in the knob's colour with a dark rim, the number in the same colour.

### D12. Phase D: console keys (29 November 2026)

- **Letters in every theme** (decision 6): each console command with a shortcut shows its key in a small `<kbd class="steer-key">` inside the button, after the label (`↑`, `↓`, `[`, `]`, `X`, `⇧V`…); the button declares it in `aria-keyshortcuts`. The instruments of the Arrangement group show their digit (1-8) before the name. The letters hide where there is no keyboard: under 640 px or with a coarse pointer only. Less and More complex keep their drawn `−` and `+`.
- **Square keys only in ALU and GRAFITE**: the console's command buttons become 48 px keys, the label top left, the letter bottom right, the key's thickness under; the groups keep their order and wrap (the panels can later be hidden and reordered group by group, #96). The commands, their timing and their shortcuts do not change.

### D13. Phase E: code numbers in the knobs' colours (29 November 2026)

- **Which numbers** (owner, 29 November): in the code panel, for the open track of Compose, the number each of its coloured rack knobs writes (the main value of the device, D11) takes that knob's colour with a 2 px line under it; the `.knob(n)` slider under a line takes its knob's colour when knob n belongs to a coloured device of the open track. Every other number and slider keeps the theme's colour. The code text never changes.
- **How**: the track's block in the code (from its `// ===== name · type =====` header to the next one) is searched for each device's code as the rack writes it; the main value's place inside it comes from the device's code written with a marker value. A block written another way (functions, the hidden mixer) simply finds nothing. The marks are a CodeMirror mark decoration made with the editor's own class (as the muted lines, code-themes Q7), recomputed when the code or the open track changes.
- **Only ALU and GRAFITE with the Alu code theme** (the analysis: «solo ALU»; the colours are the screen colours of the black code ground). Other themes and other code themes show nothing.
- **Later sliders**: the marks are generic ranges with a colour index (`setKnobMarks`), so the Live coder's future `slider(...)` can take its knob's colour by giving its range and index; not done now.

### D14. Theme picker as preview tiles (29 November 2026)

- **Why** (owner, 29 November): the theme row of five text keys does not wrap, so GRAFITE is cut at the right edge of the ☰ panel (280 px). The owner chose a grid of preview tiles; the fallback decided with him is a dropdown, not built.
- **What**: one component, `themeTiles()` in `src/theme-tiles.js`, used by the ☰ "Theme and language" panel and by Settings → Appearance → Theme. A grid of three tiles per row that adds rows as themes are added (12 themes are four rows, never a sideways scroll). Each tile is a button with a small swatch of that theme's own colours (its ground, a panel, its text and its accent) and its name under it.
- **Swatch colours**: CSS custom properties hold a theme's tokens only while that theme is on `<html>`, so the swatches take fixed values from `THEME_SWATCH` in the same module: the ground, panel and ink of each theme, and its accent (NEON `--a1` of the base tokens, HW the display amber `--lcd-fg`, LIGHT `--a1`, ALU and GRAFITE the orange key `--alu-fill`). `npm run check:alu-theme` compares every value with the token it copies in `src/style.css`, `src/theme-light.css` and `src/theme-alu.css`, so a token change that forgets the swatch fails.
- **State and access**: the tiles stay `button`s with `aria-pressed` and the same attributes (`data-uitheme` in the panel, `data-set-ui` in Settings) inside a `role="group"` labelled by the row's label, as the keys were. The pressed tile has a 2 px border in the page's ink (1 px otherwise), a check mark on its swatch and a bold name, so it does not rely on colour; the focus ring is the theme's usual `:focus-visible` outline outside the border.
- **Size**: in the ☰ panel the tiles fill its width (about 80 px each at 280 px, about 110 px at 390 px); in Settings the grid is at most 360 px wide. The ☰ panel grows by about 60 px (two rows of tiles instead of one row of keys); it already scrolls inside when the window is short. Layout and Language rows unchanged.

### Risks of C, D, E

- A second knob element per coloured range: its rotation is read once a frame only in ALU, on the few ranges that carry it.
- Letters could wrap the console's rows in narrow columns: checked in NEON, LIGHT, HW at 1440, 1300 and 390 px in L1, L2, L3 (rows per group before and after).

## Risks

- Lowercase and monospace tire in long text: only labels, keys and numbers; Guide and explanations stay in `DM Sans`.
- The stage stays a big dark rectangle in a light page, as in LIGHT; a thin frame makes it read as a screen.
- Four themes to keep: every browser check gains a pass.
