## ADDED Requirements

### Requirement: Declare actions on the board

A user who acts in a game in progress SHALL be able to open, for the selected actor during an action phase, the action palette of the combat dashboard, and declare with it any action Tactical allows.

#### Scenario: Declare an attack

- **WHEN** the user chooses Melee Attack in the palette of the selected actor
- **THEN** the attack is declared in Tactical and the board asks for its target.

### Requirement: Target by a click

After an attack is declared the board SHALL wait for a click on the token of the target, ignore clicks on anything else, and let the user choose the target in the dialog instead.

#### Scenario: Click the target

- **WHEN** the user clicks the token of another actor
- **THEN** the resolution dialog opens with that actor as the target of the first weapon.

### Requirement: Resolve in the dialog of the dashboard

Every action of the round, movement included, SHALL be resolved in the resolution dialog of the combat dashboard, opened from the list of actions of the selected actor.

#### Scenario: A movement resolved in the dialog

- **WHEN** a movement with a destination is resolved in the dialog
- **THEN** its token covers the resolved distance towards the destination.

### Requirement: Distances for an attack

The board SHALL give the dialog the distance in feet from the attacker to every other actor on the board, measured between the edges of their tokens.

#### Scenario: Target out of reach

- **WHEN** the target of a melee attack is further than the reach of the weapon
- **THEN** the dialog warns of it and the attack can still be declared.

### Requirement: Attacks drawn on the board

The board SHALL draw a line from each attacker to each target of its attacks of the round, dashed until the attack is over, fade the tokens of the actors out of the fight, and ring the targets of the open attacks of the selected actor. The View menu SHALL hide and show the lines.

#### Scenario: Hide the attacks

- **WHEN** the user unchecks Attacks in the View menu
- **THEN** no attack line is drawn.

### Requirement: Steps of the round from the dashboard

Whoever manages the game SHALL get in the header of the board the step buttons of the combat dashboard, with its confirmation of the actions and actors a step leaves behind.

#### Scenario: Open actions

- **WHEN** the manager starts the next phase with actions still open
- **THEN** the confirmation lists them with what happens to each.
