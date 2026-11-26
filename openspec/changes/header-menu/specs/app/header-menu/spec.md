## ADDED Requirements

### Requirement: Theme and language menu
The top bar SHALL show a menu button with a drawn three-line icon (never an emoji) before the Settings gear, and SHALL NOT show the theme and language segments. The button SHALL open a small panel titled "Theme and language" ("Tema e lingua") with a Theme row (NEON, HW, LIGHT / CHIARO) and a Language row (IT, EN). A choice SHALL be stored and applied at once, as before, and a reload SHALL show the stored theme without a flash of another theme.

#### Scenario: Picking the light theme
- **WHEN** the listener opens the menu and presses LIGHT
- **THEN** the app turns light at once, LIGHT is shown pressed, and after a reload the page starts light

### Requirement: Menu panel behaviour
The menu panel SHALL be built like the Oscilloscope panel: a title, a Close button, closed by the menu button, Close, Escape or a click outside. The button SHALL expose `aria-expanded`. Everything SHALL work with the keyboard, with the app's focus ring, in the neon, hardware and light themes, on a desktop and at 390 px.

#### Scenario: Keyboard
- **WHEN** the listener tabs to the menu button, presses Enter, then Escape
- **THEN** the panel opens with focus inside it, closes on Escape, and focus returns to the menu button

### Requirement: Oscilloscope panel follows the theme
The stage's Oscilloscope panel SHALL use the app theme. In hardware its sliders SHALL be horizontal faders and its pressed buttons SHALL be amber (controls of one single visual are amber; what the whole app shares follows the visual's accent). In light it SHALL have the light ground, ink and accents, although the stage stays dark. Neon SHALL be unchanged.

#### Scenario: Hardware
- **WHEN** the theme is HW and the listener opens the Oscilloscope panel
- **THEN** each parameter shows a fader with its value, and Sweep and On are lit amber

#### Scenario: Light
- **WHEN** the theme is LIGHT and the listener opens the Oscilloscope panel
- **THEN** the panel is light with dark text on the dark stage
