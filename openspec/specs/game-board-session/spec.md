# game-board-session Specification

## Purpose
TBD - created by archiving change integrate-with-shell. Update Purpose after archive.

## Requirements

### Requirement: Open the board of a tactical game

Inside the RMU shell, the application SHALL open the board of the tactical game named in the route for a signed-in user. It SHALL load the game and its layout from the Tactical Board API and show the game name, its round and its phase. When the request fails it SHALL show an error with a retry action and a link back to the combat dashboard.

#### Scenario: Open a stored board

- **WHEN** a participant opens the board of a game whose layout is stored
- **THEN** the board shows the stored dimensions, scenery and token positions, and the name and round of the game.

#### Scenario: Loading fails

- **WHEN** the Tactical Board API cannot be reached or denies the game
- **THEN** the application shows a loading error and offers to retry or to go back to the combat dashboard.

### Requirement: Create the board on the first visit

When the game has no stored board and the user manages a game that is not finished, the application SHALL place every actor of the game grouped by side, with the sides facing each other around the center of the board, and SHALL save that layout at once. A user who does not manage the game SHALL see a notice that the game has no board yet.

#### Scenario: Game master opens a game without board

- **WHEN** the game master opens the board of a game with two sides and no stored board
- **THEN** every actor has a token, the tokens of each side stand together on opposite halves of the board, and another session finds the same positions.

#### Scenario: Player opens a game without board

- **WHEN** a user who does not manage the game opens the board of a game with no stored board
- **THEN** the application shows that the game has no board yet and a link back to the combat dashboard, and stores nothing.

### Requirement: Tokens of the actors

The board SHALL draw one token for every actor of the game that has a position, with the initials of its name on the color of its side. Actors of the same side SHALL share a color.

#### Scenario: Two sides on the board

- **WHEN** the board of a game with two sides opens
- **THEN** the tokens of one side share a color that differs from the color of the other side.

### Requirement: Actors not placed

The application SHALL list the actors of the game without a position. While editing, choosing one and clicking the map SHALL place its token there. Removing a token from the board SHALL return its actor to the list and keep it in the game.

#### Scenario: Place an actor added after the board was created

- **WHEN** an actor joins the game after the board was created and the game master edits the board, chooses it in the list and clicks the map
- **THEN** its token appears at that point and the actor leaves the list.

#### Scenario: Remove a token

- **WHEN** the game master selects a token while editing and removes it from the board
- **THEN** the token disappears and its actor appears in the list of actors not placed.

### Requirement: Save the edited layout

A user who manages a game that is not finished SHALL be able to edit the board: scenery, token positions and the width, height and grid of the board. Save SHALL store the layout through the Tactical Board API with the version that was loaded. Cancel SHALL restore the stored layout. When another session saved first, the application SHALL reload the stored board and tell the user that the changes were not saved.

#### Scenario: Save and reload

- **WHEN** the game master moves a token, adds scenery, saves and reloads the page
- **THEN** the board shows the moved token and the added scenery.

#### Scenario: Cancel the edits

- **WHEN** the game master moves a token and cancels
- **THEN** the token is back at its stored position and nothing is saved.

#### Scenario: Another session saved first

- **WHEN** two game masters edit the same version of a board and both save
- **THEN** the second one sees a notice that the board changed, with the layout the first one saved.

#### Scenario: Shrink the board

- **WHEN** the game master makes the board smaller than the position of a token
- **THEN** the token moves to the nearest edge of the new board and the layout can be saved.

### Requirement: Read-only board

For a user who does not manage the game, or once the game is finished, the board SHALL allow moving the camera and selecting tokens and SHALL offer no editing control. The board SHALL load the stored layout again when the window gets the focus back and on request.

#### Scenario: Player looks at the board

- **WHEN** a user with read or act access opens a stored board
- **THEN** the board shows the layout without the Edit board control.

#### Scenario: Refresh after a change

- **WHEN** the game master saves a change and a player presses Refresh
- **THEN** the player sees the new layout.

### Requirement: Board measured in feet

The board SHALL be measured in feet, the unit of the rules: its width, height and grid, the positions of tokens and scenery, and every distance shown. A game without a board SHALL get one of 500′ by 350′ with a 5′ grid, and a token SHALL fill one 5′ square.

#### Scenario: New board

- **WHEN** the game master opens a game without a board
- **THEN** the board is 500′ by 350′ with a 5′ grid and the size form is labeled in feet.
