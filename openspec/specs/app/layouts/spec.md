# app/layouts Specification

## Purpose

The three layouts of the stage, the code and the panels (stage and code at the side, on the right, or in a band on top), with resize handles and pinning.

## Requirements

### Requirement: Three layouts

The app SHALL offer three layouts: L1 (the stage on top, the code in a right column, the tab below the stage), L2 (the stage over the code in one column on the right, always in view, the tab on the left), L3 (the stage and the code side by side in a band on top, the tab below at full width). L1 SHALL be the default. L2 SHALL always have its column on the right.

#### Scenario: Choosing L2

- **WHEN** the person picks L2 in the ☰ menu
- **THEN** the stage and the code stand in one column on the right, the tab fills the left, and the music, the stage and the code go on without a stop

### Requirement: Choosing and remembering the layout

The layout SHALL be chosen in Settings, Appearance section, and in the ☰ menu, in English and Italian, and SHALL be remembered after a reload. The page SHALL show the chosen layout from its first paint, with no visible jump from another layout.

#### Scenario: Remembered without a jump

- **WHEN** the person picks L3 and reloads the page
- **THEN** the page paints in L3 from the start and its cumulative layout shift stays under 0.1

### Requirement: Stacked form on narrow windows

When the window is narrower than about 920 px, every layout SHALL show the stacked form: stage, tab and code in one column. The stored layout SHALL NOT change, and the chosen layout SHALL come back when the window is wide again.

#### Scenario: Narrowing the window

- **WHEN** L2 is chosen and the window is made 800 px wide
- **THEN** the page shows the stacked form, and at 1300 px it shows L2 again

### Requirement: Resizing with handles

Every column and row of the layout in use SHALL have a handle: in L1 the stage's height and the code's width, in L2 the column's width and the stage and code split, in L3 the band's height and the stage and code split. A handle SHALL move by dragging, by 16 px with the arrow keys when focused, and SHALL return to the layout's starting size on a double click. A handle SHALL have an accessible name and a separator role.

#### Scenario: Keyboard

- **WHEN** the code's handle in L1 has focus and the person presses the Left arrow twice
- **THEN** the code is 32 px wider and stays so after a reload

#### Scenario: Back to the start

- **WHEN** the person double-clicks the band's handle in L3
- **THEN** the band goes back to its starting height

### Requirement: Sizes stored per layout

Sizes SHALL be stored per layout, so switching layouts keeps each layout's sizes, also after a reload. The code width stored before this change SHALL become L1's code width.

#### Scenario: Sizes per layout

- **WHEN** the person widens the code in L1, switches to L2, then back to L1
- **THEN** the code in L1 has the width the person gave it

### Requirement: Size limits

The layout SHALL keep the code at least 320 px wide, the tab at least about 560 px wide and the stage at least about 160 px high, and the stage and the code at most half of the window (in width for a column, in height for a row). Limits SHALL hold while dragging, with the keys, on load and when the window is resized. When the window shrinks, the tab's minimum SHALL win over the stored sizes.

#### Scenario: Dragging past the limit

- **WHEN** the person drags the code's handle to make the code 1000 px wide on a 1440 px window
- **THEN** the code stops at 720 px

#### Scenario: Smaller window

- **WHEN** the code was stored at 700 px and the window is made 1100 px wide in L1
- **THEN** the tab keeps at least about 560 px and the code narrows, not below 320 px

### Requirement: Hiding the stage and the code

The stage and the code SHALL each be hideable; the tab SHALL NOT. A hidden stage SHALL leave a thin strip with the time, the bar, the song's title and a button to show it again. A hidden code SHALL leave a button to show it again. Hidden states SHALL be stored per layout. The music SHALL go on while either is hidden.

#### Scenario: Hiding the stage

- **WHEN** the person hides the stage in L1 while a song plays
- **THEN** a strip shows the time, the bar and the title, the tab moves up, and the song goes on

### Requirement: Pinning the stage

In L1 and L3 the stage bar SHALL have a pin that keeps the stage (L1) or the band (L3) on top while the tab scrolls. A pinned stage or band SHALL start at about 220 px high and keep its handle. L2 SHALL have no pin.

#### Scenario: Pinned while scrolling

- **WHEN** the person pins the stage in L1 and scrolls the Compose tab to the last track
- **THEN** the stage stays on top at about 220 px high and keeps drawing

### Requirement: Compact header

The header SHALL be one row with the logo, the two mode buttons Listen and Groove Lab, Listen's five tabs while Listen is chosen, the ☰ menu and the settings gear, in every layout. Choosing the Groove Lab SHALL show no tabs in the header and SHALL open its sections as views of the section navigation. Each mode SHALL keep its last tab or view. The section's strip and navigation SHALL sit under the header.

#### Scenario: First row of the tab

- **WHEN** the page opens in L2 at 1440 × 900
- **THEN** the first row of the tab starts within about 120 px of the top

#### Scenario: Switching to the Groove Lab

- **WHEN** Listen is on Radio and the person presses the Groove Lab button
- **THEN** Listen's tabs leave the header and the Groove Lab opens on its last view, with its sections in the section navigation
- **AND** pressing Listen brings back its tabs with Radio chosen

### Requirement: Header on a narrow window and a phone

When Listen's tabs do not fit the header row, they SHALL scroll sideways while the logo, the buttons, the menu and the gear stay in place. At phone width the header SHALL take two rows: the logo, the buttons, the menu and the gear, then Listen's tabs or the Groove Lab's views in one scrolling row.

#### Scenario: Phone header

- **WHEN** the page opens at 390 × 844 with Listen chosen
- **THEN** the first row shows the logo, Listen, Groove Lab, the menu and the gear
- **AND** the second row shows Compose, Songs, Decode, Playlists and Radio, scrolling sideways

### Requirement: Stage bar above the stage

The stage's controls (look and render pickers, the Video chip, Transcript, Code over, Oscilloscope, stage widgets, full screen, the Soul controls, the readout) SHALL sit in a bar above the stage, never over the drawing, in every layout. The bar SHALL show them with labels when they fit one row, else as icons with tooltips and accessible names, else behind a "Show controls" button. The captions SHALL stay on the stage.

#### Scenario: Narrow stage

- **WHEN** the stage is 520 px wide in L2
- **THEN** the controls show as icons in one row, each with its tooltip

#### Scenario: Very narrow stage

- **WHEN** the stage is too narrow for the icons in one row
- **THEN** the bar shows "Show controls", which opens every control in a panel

### Requirement: Soul display in L2 and L3

In L1 the Soul display SHALL work as before. In L2 and L3, opening the Soul display SHALL take the stage to size zero and show the display in the stage's place at the same size; closing it SHALL bring the stage back at its stored size. There the cable plug SHALL NOT work, and the stage bar SHALL say so. The screw SHALL be in every layout. While the stage is at size zero it SHALL count as hidden for the Video look.

#### Scenario: Opening the display in L3

- **WHEN** the person opens the Soul display in L3
- **THEN** the display fills the stage's box, the stage is not drawn, and the bar says the cable plug is not available in this layout

#### Scenario: Closing it

- **WHEN** the person closes the display
- **THEN** the stage comes back at the size it had

### Requirement: Video look with a hidden stage

The Video look SHALL treat the stage as hidden when the person hides it or when the Soul display takes its place, with the same graces as a stage scrolled away. A stage in L2's column or a pinned stage SHALL count as visible.

#### Scenario: Stage hidden by the person

- **WHEN** a stage video plays and the person hides the stage
- **THEN** the video is released after the usual grace, and comes back when the stage is shown

### Requirement: Render cost on a large stage

At the largest stage the limits allow in each layout, the stage's renders SHALL stay within their per-frame budget, switching to their light form when they would not, as on slow devices. Exports, fragments and the live output SHALL keep their own sizes and SHALL NOT change.

#### Scenario: Ultra-wide L1

- **WHEN** the window is 3440 px wide in L1 with the stage at its largest and the LED render
- **THEN** the render's frame time stays within its budget or its light form is on, and a 1080p video export is identical to one made in the default layout

### Requirement: Cable note on demand

While the Soul display stands in the stage's place (L2 and L3), the stage bar SHALL keep showing the song's readout (tempo, bar, title, section). The short note «No cable here» («Qui non c'è il cavo») SHALL show only when the person tries to plug the cable (the display's override key) and SHALL go away by itself after about 2 seconds, without changing the bar's form or width.

#### Scenario: Trying the cable in L2

- **WHEN** the Soul display is open in L2 and the person presses its override key
- **THEN** the bar shows «No cable here» over the readout for about 2 seconds, then the readout again; the bar keeps its form

### Requirement: Disabled keys stay still

A key that is disabled (`disabled` or `aria-disabled="true"`) SHALL show no hover and no pressed state in any theme: its colours, border, shadow and position SHALL stay the same under the pointer and while pressed. Its tooltip SHALL still show.

#### Scenario: Original configuration off in ALU

- **WHEN** a built-in song has no trial and the person hovers and presses ↺ Original configuration in ALU, GRAFITE or HW
- **THEN** the key does not change its border, colour or shadow and does not move down

### Requirement: Hidden stage without the screw

While the stage is hidden, the Soul display's screw SHALL be hidden with it, so nothing lies over «Show the stage».

#### Scenario: Hiding the stage

- **WHEN** the person hides the stage
- **THEN** the strip shows «Show the stage» with no dot over its corner, and the screw comes back with the stage
