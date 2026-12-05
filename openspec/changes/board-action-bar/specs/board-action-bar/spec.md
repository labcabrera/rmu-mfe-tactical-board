## ADDED Requirements

### Requirement: Action bar of the selected actor

While an actor is selected, the layout is not being edited and the user acts in the game, the board SHALL show over the lower edge of the map a bar with one icon button for each of: move, free movement, melee attack, ranged attack, dodge, draw or load, maneuver, perception, spell, face and "More", which opens the whole action palette of the combat dashboard.

#### Scenario: Select a token

- **WHEN** the user selects a token in an action phase
- **THEN** the bar shows the name of its actor and the buttons.

#### Scenario: Outside the action phases

- **WHEN** the game is in the initiative or the upkeep
- **THEN** only the button to face can be pressed.

### Requirement: Unavailable buttons

A button whose action cannot be declared now SHALL be disabled and grey, and its tooltip SHALL give the reason, by the rules of the palette of the combat dashboard.

#### Scenario: No ranged weapon

- **WHEN** the actor has no ranged attack
- **THEN** the ranged attack button is grey and says so.

### Requirement: State of the declared actions

A button SHALL carry a mark for each action of the round declared with it, with the state the combat dashboard gives it. While one of them is not over, pressing the button SHALL open that action instead of declaring another.

#### Scenario: Press a button with an open action

- **WHEN** the actor has a declared melee attack and the user presses the melee button
- **THEN** that attack is opened.

### Requirement: Declaring opens nothing

Declaring an action from the bar SHALL only declare it: no resolution dialog opens and no target is asked for.

#### Scenario: Declare an attack

- **WHEN** the user presses the ranged attack button of an actor without one
- **THEN** the attack is declared and the button shows its mark.

### Requirement: Target when the attack is opened

Opening an attack that is not over and has no target SHALL ask for the target with a click on a token, and then open the dialog of the dashboard with that target and the distances measured at that moment. The user SHALL be able to choose it in the dialog instead. An attack that already has a target SHALL open at once.

#### Scenario: Choose the target on the map

- **WHEN** the user opens a declared attack and clicks the token of another actor
- **THEN** the dialog opens with that actor as the target and its distance.
