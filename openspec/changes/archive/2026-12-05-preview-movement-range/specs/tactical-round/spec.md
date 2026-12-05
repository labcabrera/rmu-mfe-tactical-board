## ADDED Requirements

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

## MODIFIED Requirements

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
