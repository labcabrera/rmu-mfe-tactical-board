## ADDED Requirements

### Requirement: Phase timeline of the selected actor

While an actor is selected and the board is not being edited, the board SHALL show the actions of that actor in the round over the lower left corner of the map as a timeline with one column per phase of the round. Each action SHALL span from the phase it was declared in to the phase it ended in, and an open action up to the phase in course. Actions that share a phase SHALL go in different rows. The column of the phase in course SHALL be highlighted. Free movements SHALL be shown.

#### Scenario: Action over several phases

- **WHEN** the selected actor has an attack declared in phase 1 and resolved in phase 3
- **THEN** its rectangle spans the columns of phases 1 to 3.

#### Scenario: Open action

- **WHEN** an action declared in phase 2 is still open in phase 4
- **THEN** its rectangle spans the columns of phases 2 to 4.

#### Scenario: Actions in the same phase

- **WHEN** the actor has a movement and an attack that share phase 1
- **THEN** each one is drawn in its own row.

### Requirement: Open an action from the timeline

Pressing the rectangle of an action SHALL open that action in the dialog of the combat dashboard, whatever its state.

#### Scenario: Resolved action

- **WHEN** the user presses the rectangle of a resolved action
- **THEN** the dialog shows the action and its result.

### Requirement: Delete only open actions

The delete button SHALL be shown only on actions that are not over, to a user who acts in the game, and SHALL ask for confirmation.

#### Scenario: Resolved action

- **WHEN** an action is resolved
- **THEN** its rectangle has no delete button.

#### Scenario: Declared action

- **WHEN** an action is declared and the user acts in the game
- **THEN** its rectangle has a delete button, which deletes it after confirming.
