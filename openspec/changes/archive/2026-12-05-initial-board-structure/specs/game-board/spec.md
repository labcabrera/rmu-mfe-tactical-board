## Purpose

Let users open a demo game and select its characters on an interactive board.

## ADDED Requirements

### Requirement: Access to the demo game

The prototype SHALL open the demo game as a standalone application without asking for credentials.

#### Scenario: Open the application directly

- **WHEN** the user opens the application
- **THEN** the board and round panel are available from the initial screen.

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
