# tactical-round Specification

## Purpose
Show the state of the round and let users walk through a movement action in each phase.

## Requirements

### Requirement: Participant initiative

The round panel SHALL show the round number and each character's initiative, in descending initiative order. Characters with the same initiative SHALL retain their order from the mock API list.

#### Scenario: Initiative order is visible

- **WHEN** the demo round opens with a mix of distinct and tied initiative values
- **THEN** the panel displays the round number, orders participants from highest to lowest initiative, and preserves the original list order among tied participants.

### Requirement: Four-phase cycle

The round SHALL present four action phases numbered 1 through 4, starting at phase 1. The user SHALL be able to close the active phase to advance in sequence or finish the round by closing phase 4.

#### Scenario: Advance and finish the round

- **WHEN** the user closes each phase of the demo round in sequence
- **THEN** the panel displays phases 2, 3, and 4 in order and, after phase 4 closes, marks the round complete and disables action declaration and execution.

### Requirement: Declare movement

In each active phase, the system SHALL let the user declare a move with the selected token, one of that character's available paces, and a destination inside the canvas. The system SHALL show the declaration as pending and keep the token at its current position until execution.

#### Scenario: Declare a move from the board

- **WHEN** the user selects a token, an available pace, and a destination inside the board and confirms the declaration
- **THEN** the system records the character, pace, and destination for the active phase, and the token stays at its current position.

### Requirement: Execute movement

The system SHALL let the user execute a move declared in the active phase. The system SHALL update the token's position only after successful mock resolution. A destination beyond the selected pace's range SHALL resolve to the farthest reachable point along the straight line toward it. If the simulator rejects an invalid move, the system SHALL keep the current position and show the reason.

#### Scenario: Move accepted

- **WHEN** the user executes a pending declaration with a destination within the selected pace's range
- **THEN** the token moves to the destination and the panel marks the action as executed.

#### Scenario: Destination outside the simulated range

- **WHEN** the user executes a declaration whose destination exceeds the simulated range for the selected pace
- **THEN** the token moves the maximum distance allowed by that pace toward the destination and the panel marks the action as executed.

#### Scenario: Invalid movement is rejected

- **WHEN** the simulator rejects the declaration because the pace or destination is invalid
- **THEN** the token keeps its position and the panel shows the reason for rejection.

### Requirement: Close a phase with pending declarations

The system SHALL keep a phase with pending moves active until the user successfully executes or cancels them.

#### Scenario: Attempt to advance with a pending declaration

- **WHEN** the user attempts to close a phase with a pending move
- **THEN** the panel keeps the phase active and indicates that the user needs to execute or cancel the move.

#### Scenario: Start the next phase

- **WHEN** the user closes a phase before phase 4 after executing or canceling its moves
- **THEN** the next phase starts with no pending moves carried over and the tokens retain their positions.

### Requirement: Preview the selected movement range

While planning or reviewing a pending move, the board SHALL show a circle centered on the moving character. Its radius SHALL equal the selected pace's movement allowance for one phase. If the requested destination is beyond the circle, the board SHALL mark the reachable endpoint in that direction.

#### Scenario: Select a different pace

- **WHEN** the player opens movement planning and changes the selected pace
- **THEN** the board shows the current pace's range around the character and updates the radius immediately.

#### Scenario: Preview a distant destination

- **WHEN** the player chooses a destination beyond the circle on the board
- **THEN** the preview ends at the farthest reachable point toward the requested destination.

#### Scenario: Leave movement planning

- **WHEN** the player discards a draft with no pending declaration, cancels the pending move, or executes it successfully
- **THEN** the board removes that move's range circle and endpoint.
