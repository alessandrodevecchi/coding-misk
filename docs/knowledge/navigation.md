---
id: navigation
related: [settings, library, visuals]
code: [src/layout/nav.js, src/layout/help-pop.js, src/layout/panels.js, src/layout/compose-views.js, src/settings/settings.js, src/main.js, src/icons.js]
checks: [node tools/check-navigation.cjs, npm run check:panels, node --no-warnings tools/check-settings.cjs, node tools/check-modes.cjs]
---

# Section navigation

## What it is

One component (`src/layout/nav.js`, layouts-and-navigation D6, D7) shows the views of a section in one of two forms: a side index (208 px) or a row of tabs. The Groove Lab's nine sections, the Settings index, the Radio (Console, Program, History) and Compose (Arrangement, Growth, Voices, Song: `src/layout/compose-views.js`) use it; Decode has no views (D7: about 950 px with a file open, parts used together), only the strip ([decode.md](decode.md)). Each entry has the same parts in both forms: a drawn icon (20 × 20 grid, 1.6 stroke, `LAB_ICONS` in `src/icons.js`), the name, a grey counter (how many things the view holds), an accent counter (things changed or waiting), a live dot, and a status line (under the name in the index, in the tooltip on a tab). The chosen view has the accent colour and a line (under the tab, on the left of the entry).

## How it connects

- **The rule (Automatic, D7).** `pickForm` gives the index when the section has six views or more and its tab (`#main`'s width) is at least 760 px wide, or when the tab is at least 1200 px wide; tabs otherwise. A phone (640 px or less, the header's two-row width) always has tabs. Settings passes `fixed: 'index'`, so the setting never changes it on a desktop.
- **The setting.** `coding-misk-nav-form` (`auto`, `index`, `tabs`; in the backup), in Settings → Appearance → Section navigation, and the quick-switch icon at the end of the navigation (not in Settings, not on a phone), which cycles the three values and writes the same key. Its tooltip names the form and, for Automatic, why ("Automatic: tabs, the tab is 704 px wide"). A change is told on `window` with `NAV_EVENT`, so every navigation takes its form again.
- **Help (ui-polish-help-voices-complexity D1, D2).** `createNav({ help, helpIcon })` draws the section's help icon (`.snav-help`, `HELP_Q`) after the quick switch, in `.snav-tools` (the index's head in the index form), also on a phone and in Settings. `help()` gives the Guide card: Radio `radio`, Compose `compose`, Settings `settings`, the Groove Lab the open view's card from `virtual:guide-help`, none on the Guide view. Songs, Playlists and Decode (no views) keep a `.g-help` "?" inline at the end of their intro (`ensureHelp` in `src/main.js`) or in Decode's strip. Every `[data-g-help]` opens one popover (`src/layout/help-pop.js`, `#help-pop`): the card's title, What it does and How to use it from its `brief` (or its own texts when short; `check:guide` holds them to 240 characters), "Open in the Guide"; the Guide's module loads on the first click. Escape (focus back to the icon), a click outside, the icon again and a section change close it.
- **Memory.** `coding-misk-section-views` holds the last view per section (`lab` for the Groove Lab), out of the backup. The old `coding-misk-mode-tabs.lab` is read when nothing is stored (`viewToOpen`). Settings keeps `coding-misk-settings-sec`.
- **Keyboard and roles.** The list is a `tablist` (vertical for the index), the entries `tab`s with `aria-controls` on their panel; the panels get `role="tabpanel"` and `aria-labelledby`. Arrows move and open (Up and Down on the index, Left and Right on tabs), Home and End; the arrows across the form are swallowed so the page's own tab-row keys in `src/main.js` do not move it.
- **The form's place.** The Groove Lab's navigation is `#lab-nav`, the first child of `#main`: as an index `#main` becomes a two-column grid (`#main.lab-on[data-lab-nav="index"]`), as tabs it is a sticky row under the header. Settings mounts the same element in `.set-index`, under its search and "Only changed".
- **Phone.** One row of tabs that scrolls and stays on top; with six views or more the first key, "All", opens the whole list (entries at least 44 px). In Settings "All" is the list the page opened on before (it replaces the old "Sections" key).
- **Panels as data (D9).** `src/layout/panels.js` names every panel of Radio, Compose and Decode with its section, default view and order; `coding-misk-panels` (in the backup) holds the placement, normalised once at start (`loadPlacement`: unknown ids dropped, missing ones back in their default view after the panels that precede them, a panel never leaves its section). Nothing else writes it until phase 2 of `#96`.

## Options

- Settings → Appearance → Section navigation: Automatic (default), Always index, Always tabs.
- The Groove Lab's grey counters: artists, styles, genres, my phrases, saved patterns, Guide cards (once the Guide is loaded), lessons, references; none for zero or where the app does not know the number (Sounds).

## Example

L1 at 1440 × 900 leaves the tab 797 px wide: the Groove Lab shows the index. At 1280 × 800 the tab is 704 px: Automatic shows tabs, and the nine tabs scroll sideways in their row. Pressing the icon once gives Always index: the index at 704 px too; Settings shows Always index in Appearance and keeps its own index.

## Where to read more

- [openspec/changes/archive/2026-12-01-layouts-and-navigation/design.md](../../openspec/changes/archive/2026-12-01-layouts-and-navigation/design.md): D6, D7, D9 and owner decision 7.
- The Guide card `section-navigation` in `src/guide.js`.
- [settings.md](settings.md), [library.md](library.md).
