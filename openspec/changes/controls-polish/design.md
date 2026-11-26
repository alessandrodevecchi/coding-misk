# Design

## D1. Icons

`src/icons.js` gains the missing drawn icons on the existing 16 × 16 grid: `PAUSE`, `PREV`, `NEXT`, `EXPORT`, `SCISSORS`, `LAB` (Groove Lab), `LIST`, `PADS`, `STAR`, `SHOW` (Guide "Show me"), `ARROW_UP`, `ARROW_DOWN`, `ARROW_LEFT`, `ARROW_RIGHT`, `CODE_HIDE`, `EXTERNAL`, `RECORD`, `REPLAY`, `RADIO` (continue in radio). `PLAY`, `STOP`, `GEAR`, `CARDS`, `ROWS`, `CROSS` exist. A helper `iconLabel(icon, text)` returns the icon followed by `<span>text</span>`, so a button keeps a text node to read and a short label still wraps cleanly.

Labels in `src/i18n.js` drop their leading symbol (`stop`, `pause`, `resume`, `exportWav`, `fragBtn`, `modeListen`, `modeLab`, `continueRadio`, `songPlay`, `loadPlay`, `playFromScene`, `genreRadio`, `playPlaylist`, `plPlay`, `guideShow`, `sbView_*`, `sbPlay`, `dcPlay`, `dcStop`, `vidStop`, `vidCancel`). Where a module sets `textContent` on such a button (the player's Play, the radio's Skip, the Decode Play), it sets `innerHTML` with `iconLabel` instead. Status texts with a red dot ("● REC", "● Unsaved changes", fast export progress) keep the dot: it is a status mark, not a button icon, and it never renders as emoji.

Section chips that read "Verse → Chorus" keep the arrow: it is text between two names.

## D2. Tokens

On `:root` in `src/style.css`:

- heights `--ctl-s: 28px`, `--ctl-m: 36px`, `--ctl-l: 44px`; icons `--ico-s: 14px`, `--ico-m: 16px`, `--ico-l: 18px`;
- radii `--r-ctl: 4px`, `--r-row: 8px`, `--r-card: 14px`, `--r-pill: 999px`;
- text `--fs-page: 30px`, `--fs-card: 17px`, `--fs-body: 14px`, `--fs-small: 13px`, `--fs-data: 12px`, `--fs-group: 11px`.

Radii map by size: 4 to 7 px become `--r-ctl`, 8 and 9 px `--r-row`, 10 to 14 px `--r-card`, 999 px `--r-pill`; under 4 px stays. Font sizes under 11 px become 11 px except the device imitations (Soul socket, LCD-like readouts) and SVG text inside graphs (it scales with the graph). Body text goes from 15 to 14 px; headings from 16 to 22 px go to 17 px except numeric readouts.

## D3. Heights

`.btn` gets `min-height: var(--ctl-m)`, `.btn.small` and `.chip` `var(--ctl-s)`, `.pb-btn` `var(--ctl-m)`, `.play` `var(--ctl-l)`, `.mini` `var(--ctl-s)` wide and tall. Select and number fields are already 36 px. Under 700 px the player buttons go to 44 px. Icons inside take `--ico-*` by control size.

## D4. States

One block of rules for `.btn`, `.chip`, `.pb-btn`, `.mini`, `.dev-ico`:

- hover (not disabled): accent border;
- focus: the existing `:focus-visible` ring (`--a2`, 2 px, offset 2 px);
- on (`aria-pressed="true"`): accent border and a light accent fill (`color-mix(var(--a1) 14%, transparent)`); chips keep their accent text;
- disabled: `opacity: 1`, transparent fill, `--muted` text, border at `--line`; the cursor is the default. The light and hardware themes take the same rule with their own `--muted`.

The specific "on" fills that mean something else (mute in orange, solo in yellow, Play while playing) keep their colours.

## D5. Keyboard and landmarks

- `index.html`: an `<a class="skip" href="#main">` before the header, visible only when focused; the tab column `<div>` becomes `<main id="main" tabindex="-1">`; an `<h1 class="sr-only" id="page-h1">` inside it, updated by the tab switch with the app name and the tab's label.
- One keydown handler on `document` for `[role="tablist"]` and `.modes`: Left / Right move to the previous / next visible tab and activate it, Home / End to the first / last. It does nothing when the event is already handled or the target is a text field.

## D6. Checks

Browser checks that look a button up by a symbol (`▶`, `⬇`, `■`) are changed to its id or data attribute. `check:guide` keeps passing; Guide cards that name a symbol name the icon instead.

## D7. Notes from the implementation

- The static hook is `data-ico`, not `data-icon`: the mute key already keeps its own icon in `data-icon`.
- On a phone (under 480 px) the player bar keeps its 30 px round keys: Play, five keys, the counter and the mute key do not fit 390 px at 44 px; that is the phone bar of P7. The counter drops its word there in every theme ("battuta" is longer than "bar").
- `<small>` is at least 11 px; disabled `.cfg-reset` follows the disabled rule; favourites use a drawn star, filled or outline.
- The guitar track mark ⚡ (drawn as an emoji on macOS) is ϟ. The other track marks stay text: they also appear inside `<select>` options, where an SVG cannot go.
