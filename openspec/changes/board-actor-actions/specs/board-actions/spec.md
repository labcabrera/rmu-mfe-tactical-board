## ADDED Requirements

### Requirement: Stack of the actions of the selected actor

While an actor is selected and the board is not being edited, the board SHALL show the actions of that actor in the round stacked over the lower left corner of the map, to every user who reads the game. They SHALL be ordered by the phase they were declared in, the first phases on top. Each one SHALL show the phase, the type, the name, the action points and the state of the action, and its result once it is over. Without a selected actor the stack SHALL NOT be shown.

#### Scenario: Actor with actions

- **WHEN** the user selects an actor with actions in phases 1 and 3
- **THEN** the stack shows the one of phase 1 over the one of phase 3.

#### Scenario: Actor without actions

- **WHEN** the user selects an actor without actions in the round
- **THEN** the stack says it has no actions this round.

#### Scenario: Nothing selected

- **WHEN** no actor is selected
- **THEN** no stack is shown.

### Requirement: Delete an action from the stack

A user who acts in the game SHALL be able to delete an action from the stack, after confirming it in a dialog. Deleting a movement SHALL also remove it from the board.

#### Scenario: Confirm

- **WHEN** the user presses delete on an action and confirms
- **THEN** the action is deleted and leaves the stack.

#### Scenario: Cancel

- **WHEN** the user presses delete and cancels
- **THEN** nothing changes.
