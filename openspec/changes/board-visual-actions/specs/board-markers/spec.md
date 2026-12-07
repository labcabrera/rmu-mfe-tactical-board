## ADDED Requirements

### Requirement: Action icons over each token

In the action phases, with the option on, each token of an actor that can act SHALL carry above its health bar one icon per action its actor has declared in the round, the first declared first: the icon of the action type in the color of the state of the action. Free movements SHALL have no icon. With more than four actions the board SHALL show the ones not over first and count the rest as "+N". An actor without declared actions, or with free movements only, SHALL carry a warning icon instead.

#### Scenario: Declared and resolved actions

- **WHEN** an actor has a resolved movement and a declared attack
- **THEN** its token carries the movement icon in the resolved color and the attack icon in the declared color.

#### Scenario: Nothing declared

- **WHEN** an actor has declared no action in the round, or only free movements
- **THEN** its token carries the warning icon.

#### Scenario: Zoomed out

- **WHEN** the map is zoomed out so the icons would not be legible
- **THEN** the row becomes one dot in the color of the state that asks for attention first.

### Requirement: Actions of a token under the pointer

Resting the pointer on a token with action marks SHALL say its actions and the state of each.

#### Scenario: Pointer over a token

- **WHEN** the pointer rests on a token with a declared attack
- **THEN** a text names the attack and its state.
