## ADDED Requirements

### Requirement: Delete a selected board item

The editor SHALL offer a Delete from board button when scenery or a character token is selected. Pressing Delete while editing SHALL perform the same action. Deleting a character SHALL remove that character from initiative and clear any pending move for that character.

#### Scenario: Delete scenery with the button

- **WHEN** the user selects scenery and clicks Delete from board
- **THEN** the scenery disappears and its selection clears.

#### Scenario: Delete a character with the keyboard

- **WHEN** the user selects a character token in the editor and presses Delete
- **THEN** the token disappears, its selection clears, and that character's initiative row and pending movement are removed from the current round.

#### Scenario: Press Delete without an editor selection

- **WHEN** the user presses Delete during play or without an editor selection
- **THEN** all board items remain in place.

## MODIFIED Requirements

### Requirement: Enter and leave board editing

The tactical screen SHALL offer an Edit board control that opens a scenery palette and switches the canvas to editing interactions. Leaving the editor SHALL return to play with the current layout, phase, initiative order of remaining characters, and their pending actions preserved for the session.

#### Scenario: Return to play with edits

- **WHEN** the user edits the board and chooses Done editing
- **THEN** the board displays the updated scenery and token positions and the previous phase and pending actions of remaining characters remain available.
