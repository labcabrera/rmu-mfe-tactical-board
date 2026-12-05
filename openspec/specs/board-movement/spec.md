# board-movement Specification

## Purpose
TBD - created by archiving change board-movement. Update Purpose after archive.

## Requirements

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

### Requirement: One movement in progress per actor

The application SHALL NOT offer to declare a movement for an actor that has a movement waiting to be resolved or placed. In one phase an actor SHALL be able to declare one movement and one free movement at most.

#### Scenario: A movement is waiting

- **WHEN** the user selects a token with a declared movement that is not resolved
- **THEN** Move and Free movement are disabled and the panel says to finish the movement in progress first.

#### Scenario: Second movement in the same phase

- **WHEN** the user selects a token whose movement of this phase is resolved and placed
- **THEN** Move is disabled and Free movement is available.

### Requirement: Reach of the selected token by pace

When a token is selected outside the editor, the board SHALL draw around it one circle for each pace (creep, walk, jog, run, sprint and dash) at the distance its actor covers in one phase at that pace, labeled with the pace and the distance in feet.

#### Scenario: Select a token

- **WHEN** the user selects the token of an actor with a base movement rate of 22′
- **THEN** the board draws circles at 2.8′, 5.5′, 11′, 16.5′, 22′ and 27.5′ around it, labeled from Creep to Dash.

### Requirement: Round of the game on the board

The list of actors on the board SHALL show for each one its initiative once rolled, and its level, profession and race (category and level for an NPC; the faction when the user cannot read them). The user SHALL be able to sort the list by name or by initiative. During a phase each actor able to act SHALL show whether it has an action in it, and the one with the highest initiative among those without one SHALL stand out in the list and on its token.

#### Scenario: Sort by initiative

- **WHEN** the user chooses the order by initiative
- **THEN** the actors are listed from the highest initiative to the lowest, those without one last.

### Requirement: Step of the round from the board

Whoever manages a game in progress SHALL be able to roll the initiatives and to start the next phase, the upkeep or the next round from the board. The first phase SHALL wait for the initiatives, and leaving a phase with actors without an action or movements not resolved or placed SHALL ask for confirmation.

#### Scenario: Start the next phase

- **WHEN** the manager starts the next phase with every actor declared
- **THEN** Tactical moves the game on and the board shows the new phase.

### Requirement: Engagement range of the actors

The board SHALL shade around each token the zone its actor reaches with its melee attacks: the longest reach Tactical gives for them, or 5′ when it gives none. An actor with a usable ranged weapon, without attacks or out of the fight SHALL have no zone. A View menu SHALL let the user hide and show the zones and, apart from them, the pace circles of the selected token and the arrows and trails of the movements; each choice SHALL be kept in the browser.

#### Scenario: An archer among fighters

- **WHEN** the board shows a fighter with a sword and an archer with a bow
- **THEN** only the fighter has a shaded zone around its token.

#### Scenario: Hide the zones

- **WHEN** the user unchecks Engagement range in the View menu
- **THEN** no zone is drawn, also after loading the board again.
