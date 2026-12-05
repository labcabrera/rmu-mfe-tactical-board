## ADDED Requirements

### Requirement: Board fills the available viewport

The board SHALL fill the width and height available below the app header. The round and actions sidebar SHALL be expandable and collapsible through a control that remains available in either state.

#### Scenario: Collapse and reopen the sidebar

- **GIVEN** the game is open with the round and actions sidebar expanded
- **WHEN** the player collapses the sidebar
- **THEN** the board occupies all available space below the header and the sidebar control remains visible.
- **WHEN** the player expands the sidebar again
- **THEN** the round and actions controls return with the same current phase, selected character, and pending movements.

#### Scenario: Resize the viewport

- **WHEN** the window resizes with the sidebar expanded or collapsed
- **THEN** the board uses the available space and retains its current map focus where the map boundaries permit.

### Requirement: Large demo map

The demo map SHALL span 160 by 112 meters. The initial board view SHALL focus on the starting characters at a scale suitable for selecting them. The map SHALL extend beyond that initial view and be navigable to all four edges.

#### Scenario: Open the large map

- **WHEN** the demo game opens
- **THEN** the starting characters are visible and selectable, and the map extends beyond the initial view.

### Requirement: Button-based map zoom

The board SHALL offer plus and minus zoom buttons in its bottom-left corner. Each press SHALL change the map scale by one step, preserving the map point at the center of the viewport when the map boundaries allow.

#### Scenario: Zoom with the board controls

- **WHEN** the player presses plus and then minus within the zoom limits
- **THEN** the map zooms in and then out, and both buttons remain anchored to the bottom-left of the viewport.

#### Scenario: Reach a zoom limit

- **WHEN** the map reaches its minimum or maximum zoom
- **THEN** the button for continuing in that direction is disabled and the other button remains available.

### Requirement: Drag to pan the map

The player SHALL be able to pan by pressing and dragging on the canvas, including on a token, with movement bounded by the map edges. The board SHALL distinguish dragging from clicking or tapping and SHALL use the current camera to identify tokens and destination coordinates.

#### Scenario: Drag from the background or a token

- **WHEN** the player presses on the board background or a token and drags
- **THEN** the map follows the drag within its bounds without moving or selecting a token.

#### Scenario: Pan while choosing a destination

- **GIVEN** the player is choosing a movement destination
- **WHEN** the player drags the map
- **THEN** the map pans and any existing destination stays at its current map coordinates.
- **WHEN** the player clicks or taps the map after panning
- **THEN** the chosen destination corresponds to the map point under that click or tap.

#### Scenario: Select a token after navigating

- **WHEN** the player clicks or taps a visible token after zooming or panning
- **THEN** the board selects the token at the displayed location.
