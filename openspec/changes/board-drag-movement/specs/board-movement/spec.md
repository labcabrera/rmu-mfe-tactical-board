## MODIFIED Requirements

### Requirement: Declare a movement with a destination

During an action phase of a game in progress, a user who acts in the game SHALL be able to select a token and declare a normal or a free movement. The application SHALL declare the movement in Tactical in the current phase, without any destination, and the token SHALL stay where it is.

#### Scenario: Declare a movement

- **WHEN** the user presses the move button of the selected actor
- **THEN** the movement is declared and nothing is asked on the map.

## ADDED Requirements

### Requirement: Drag the token of a resolved movement

When a movement is resolved with a distance and its token has not moved, the board SHALL draw a circle of that distance around the token and SHALL let a user who acts in the game drag the token. While it is dragged, the centre of the token SHALL stay inside the circle and on the board: beyond the circle it stays on it, towards the pointer. Dropping the token SHALL end the movement there, store the new position and face the token the way it went.

#### Scenario: Drop inside the circle

- **WHEN** the user drops the token inside the circle
- **THEN** the token stays there and the trail of the movement is drawn.

#### Scenario: Drag beyond the circle

- **WHEN** the user drags the token further than the distance
- **THEN** the token stays on the circle and is dropped there.

#### Scenario: Stay in place

- **WHEN** the user chooses to stay in place
- **THEN** the movement ends where the token is.

#### Scenario: Take back

- **WHEN** the user takes back a placed movement
- **THEN** the token returns to where it started and can be dragged again.
