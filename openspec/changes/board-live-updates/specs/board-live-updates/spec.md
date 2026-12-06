## ADDED Requirements

### Requirement: The board follows the changes of other users

While the board of a game is open and its tab is visible, the board SHALL listen to the live streams of the game and of its board, and SHALL read again what a notice of another user or of another tab touches: the layout for a notice of the board, the actions and actors of the round for one of an action or an actor round, and all of them for one of the game. It SHALL ignore the notices of its own writes.

#### Scenario: Another player moves a token

- **WHEN** another player resolves a movement on the board
- **THEN** the token is shown in its new place without refreshing.

#### Scenario: Another player declares an action

- **WHEN** another player declares an action
- **THEN** the marks of the tokens, the action bar and the list of actions show it.

#### Scenario: The layout is being edited

- **WHEN** a notice arrives while the user edits the layout
- **THEN** nothing is read again and the edits are kept.

### Requirement: The user is told who did what

For each burst of notices the board SHALL show one notification with the name of the user (its RMU nick when it is a member of the strategic game, else the name of its account), what it did and, when known, the actor. Many notices at once SHALL be summed up by user.

#### Scenario: A declared attack

- **WHEN** Ana declares a melee attack with Krouthu
- **THEN** the other players read "Ana has declared Melee Attack with Krouthu".

### Requirement: State of the connection

The round header SHALL show whether the board is following the changes: live, connecting, or not following, in which case the user has to refresh. After a cut the board SHALL connect again by itself and read everything again.

#### Scenario: The connection is lost

- **WHEN** a stream is cut
- **THEN** the mark turns amber and, once it is back, the board is read again.

#### Scenario: The game is deleted

- **WHEN** the game is deleted while its board is open
- **THEN** the board is left.
