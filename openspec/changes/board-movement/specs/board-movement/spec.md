## ADDED Requirements

### Requirement: Declare a movement with a destination

During an action phase of a game in progress, a user who acts in the game SHALL be able to select a token, choose a normal or a free movement and click its destination. The application SHALL declare the movement in Tactical in the current phase and store the destination on the board. The token SHALL stay where it is, and the board SHALL draw an arrow from it to the destination for every participant.

#### Scenario: Declare from the board

- **WHEN** the game master selects a token, chooses Move and clicks a point of the map
- **THEN** the movement appears as declared in the panel and in the combat dashboard, the token has not moved and an arrow points to the chosen point.

#### Scenario: Tactical rejects the declaration

- **WHEN** the user declares a movement Tactical does not allow
- **THEN** the application shows the error of Tactical and draws no arrow.

### Requirement: Resolve a movement on the board

The application SHALL resolve a declared movement with the movement form of the combat dashboard, shown in the panel of the board, including its pace, maneuver, roll, warnings and confirmations. When that form cannot be loaded, the panel SHALL say so and link to the combat dashboard.

#### Scenario: Resolve with a maneuver roll

- **WHEN** the user opens a declared movement, marks it as a maneuver, enters the roll and resolves it
- **THEN** the form shows the same result the combat dashboard shows for that action.

### Requirement: Move the token the resolved distance

When a movement with a destination is resolved, the application SHALL move its token in a straight line towards the destination by the distance Tactical gives, stopping at the destination when it is closer, and SHALL store the new position. The board SHALL then draw the trail of the movement.

#### Scenario: Destination beyond the distance

- **WHEN** a movement towards a point 100′ away is resolved with a distance of 40′
- **THEN** the token ends 40′ from where it started, on the line to that point, and another session sees it there.

#### Scenario: Destination within the distance

- **WHEN** a movement towards a point 20′ away is resolved with a distance of 40′
- **THEN** the token ends on that point.

#### Scenario: A movement without distance

- **WHEN** a movement is resolved with no distance
- **THEN** the token stays where it is and its arrow disappears.

### Requirement: Place movements resolved in the combat dashboard

The application SHALL list the movements of the round that were resolved with a distance and have not moved their token. Placing one that has no destination SHALL draw a circle of its distance around the token and take a click as the direction.

#### Scenario: Place a movement resolved in the dashboard

- **WHEN** a movement is declared and resolved in the combat dashboard and the user opens the board, selects that actor, chooses Place on the board and clicks a point
- **THEN** the token moves towards that point by the resolved distance.

### Requirement: Take a movement back

A user who acts in the game SHALL be able to take a placed movement back: its token SHALL return to where the movement started. The action in Tactical SHALL stay as it is.

#### Scenario: Take back a placed movement

- **WHEN** the user takes back a placed movement
- **THEN** the token is back where it started and the movement is listed as waiting to be placed.

### Requirement: Movement is read-only for readers

For a user who only reads the game, the board SHALL show the arrows, the trails and the movements of the selected actor, and SHALL offer no control to declare, resolve, place or take back.

#### Scenario: A reader looks at the round

- **WHEN** a user with read access selects a token with a declared movement
- **THEN** the panel shows the movement and its state without buttons.
