## ADDED Requirements

### Requirement: Action mark

In an action phase of a game in progress, the board SHALL draw over each token a dot that says where its actor stands in the phase: able to act, acting, or done in it with action points left in the round. It SHALL draw none for an actor that cannot act or has no action points left in the round.

#### Scenario: An actor declares an action

- **WHEN** an actor with the green dot declares an action that takes the phase
- **THEN** its dot turns amber after the round is read again.

#### Scenario: Nothing left

- **WHEN** the actions of an actor are over and it has no action points left in the round
- **THEN** its token has no dot.

### Requirement: Movement mark

In an action phase the board SHALL draw on each token a badge that is green while its actor has not declared a movement in the phase and grey once it has, normal or free.

#### Scenario: Next phase

- **WHEN** the phase changes
- **THEN** the badge of an actor whose movement is over is green again.

### Requirement: Marks are optional

The View menu SHALL show and hide each mark, on by default, and keep the choice in the browser.

#### Scenario: Hide the action marks

- **WHEN** the user unchecks Action status
- **THEN** no token has a dot.
