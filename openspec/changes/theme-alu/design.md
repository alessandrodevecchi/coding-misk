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

## Risks

- Lowercase and monospace tire in long text: only labels, keys and numbers; Guide and explanations stay in `DM Sans`.
- The stage stays a big dark rectangle in a light page, as in LIGHT; a thin frame makes it read as a screen.
- Four themes to keep: every browser check gains a pass.
