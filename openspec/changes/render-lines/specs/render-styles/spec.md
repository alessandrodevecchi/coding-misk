## ADDED Requirements

### Requirement: Lines render

The Render choice SHALL include "Lines" (Italian "Linee"), drawn as a pass over the finished frame of every look. The pass SHALL turn the frame into thin lines on a dark screen: strokes brighter than their surroundings as lines in the theme's ink colour, the hottest strokes in one accent colour, faint differences as dim lines, flat areas as the screen's ground. The pass SHALL hold no state between frames and use no random numbers. The line width SHALL be about the same in logical pixels at every output, and its work picture SHALL depend only on the picture's size, the ratio, the Density and the light form.

#### Scenario: Any look in Lines

- **WHEN** the user picks the Tramonto look and the Lines render
- **THEN** the stage shows the sunset as thin light lines on a black screen, with at most four colours (ground, ink, faint, accent)

#### Scenario: Same frame, same lines

- **WHEN** the same frame is passed through Lines alone and inside a sequence
- **THEN** both outputs are identical

#### Scenario: Hardware theme

- **WHEN** the app is in the hardware theme and the render is Lines
- **THEN** the lines are amber on the dark LCD ground

### Requirement: Dot-matrix readout in Lines

With the Lines render, the frame SHALL show the bar counter and the tempo in a dot-matrix font with four beat dots, the current beat in the accent colour, in a bottom corner away from Code over, in every output that draws the stage.

#### Scenario: A video fragment

- **WHEN** a 9:16 fragment is exported with the Lines render
- **THEN** its frames show the lines and the dot-matrix bar counter
