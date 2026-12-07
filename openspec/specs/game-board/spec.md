# game-board Specification

## Purpose
Let users open a demo game and select its characters on an interactive board.

## Requirements

### Requirement: Access to the demo game

The development server SHALL serve the demo game as a standalone prototype, with simulated data and without asking for credentials. The prototype SHALL NOT be part of the production bundle.

#### Scenario: Open the application directly

- **WHEN** the user opens the address of the development server
- **THEN** the board and round panel of the demo game are available from the initial screen.

### Requirement: Load the character list

The application SHALL obtain the game's characters from a mock API. Each entry SHALL include a stable identifier, a name, an image URL, and movement rates for multiple paces, expressed in a common unit.

#### Scenario: Characters with different movement rates

- **WHEN** the mock API returns multiple characters with different rates for the same pace
- **THEN** the application keeps each character's rates and shows the selected token's paces and movement rates with their unit.

#### Scenario: Empty character list

- **WHEN** the mock API returns an empty list
- **THEN** the board shows no tokens and the application indicates that the game has no characters.

#### Scenario: Character loading fails

- **WHEN** the character list request fails
- **THEN** the application displays a loading error and lets the user retry the request.

### Requirement: Circular tokens on the canvas

The board SHALL represent each character as a selectable circular token identified by name and use the associated image when available.

#### Scenario: Select a token on the board

- **WHEN** the user selects a token on the canvas
- **THEN** the board highlights the token and the application displays the corresponding character's name and paces.

#### Scenario: Token image unavailable

- **WHEN** a character's image fails to load
- **THEN** the board displays a fallback circular token that the user can still identify and select.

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

The board SHALL offer plus and minus zoom buttons in its bottom-right corner. Each press SHALL change the map scale by one step, preserving the map point at the center of the viewport when the map boundaries allow.

#### Scenario: Zoom with the board controls

- **WHEN** the player presses plus and then minus within the zoom limits
- **THEN** the map zooms in and then out, and both buttons remain anchored to the bottom-right of the viewport.

#### Scenario: Reach a zoom limit

- **WHEN** the map reaches its minimum or maximum zoom
- **THEN** the button for continuing in that direction is disabled and the other button remains available.

#### Scenario: Zoom with the sidebar expanded

- **WHEN** the player opens the sidebar on a narrow screen
- **THEN** the zoom buttons remain visible and usable in the bottom-right of the board.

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
