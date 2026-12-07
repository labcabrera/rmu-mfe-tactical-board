## Purpose

Let players arrange scenery and reposition characters to configure the board for a demo encounter.

## ADDED Requirements

### Requirement: Enter and leave board editing

The tactical screen SHALL offer an Edit board control that opens a scenery palette and switches the canvas to editing interactions. Leaving the editor SHALL return to play with the current layout, initiative order, phase, and pending actions preserved for the session.

#### Scenario: Return to play with edits

- **WHEN** the user edits the board and chooses Done editing
- **THEN** the board displays the updated scenery and token positions and the previous phase and pending actions remain available.

### Requirement: Place scenery from the palette

The editor SHALL offer buildings, trees, barrels, and additional scenery. The user SHALL be able to drag a palette item onto the board or choose it and then select a position on the board.

#### Scenario: Drop a scenery item

- **WHEN** the user drops a palette item onto a point inside the map
- **THEN** the editor adds and selects an instance of that item at the corresponding map position.

#### Scenario: Place a scenery item by tapping

- **WHEN** the user chooses a palette item and taps inside the map
- **THEN** the editor adds and selects that scenery item at the tapped map position.

### Requirement: Transform scenery

The editor SHALL let the user select and drag both existing and newly added scenery. The user SHALL be able to scale and rotate the selected item around its center. Editor gestures SHALL use board coordinates and allow placement between grid lines.

#### Scenario: Rearrange a prop after navigating the map

- **WHEN** the user zooms or pans, then drags, scales, and rotates an existing prop
- **THEN** that prop changes position, size, and orientation without moving other props or tokens.

### Requirement: Freely reposition character tokens

While editing, the user SHALL be able to drag a character token to any position within the map without spending movement, changing initiative, or advancing the phase.

#### Scenario: Move a character outside its play range

- **WHEN** the user drags a token farther than its available movement in play mode
- **THEN** the token stays at the editor position and the turn state is unchanged.
