## ADDED Requirements

### Requirement: View bar

The board SHALL offer its view options as a bar of icon toggle buttons over the upper left corner of the map, one per option, also while the board is edited. Each button SHALL say whether it is pressed, name its option and explain it in a tooltip. The state of each option SHALL be kept in the browser. On a narrow screen the bar SHALL fold into one button that unfolds it.

#### Scenario: Toggle an option

- **WHEN** the user presses the button of the health bars
- **THEN** the health bars are hidden, the button is no longer pressed and the choice is kept for the next visit.

#### Scenario: Narrow screen

- **WHEN** the map is shown on a narrow screen
- **THEN** one button stands for the bar and unfolds its options.

### Requirement: Scale of the map

The board SHALL say the size of the grid in a label over the zoom buttons.

#### Scenario: Grid of five feet

- **WHEN** the board has a grid of 5 feet
- **THEN** the label over the zoom buttons says so.

### Requirement: Hint only during an operation

The board SHALL show a hint under the view bar only while an operation expects something from the user: placing a token or scenery, editing, choosing a point or a target, or dragging a movement.

#### Scenario: Nothing under way

- **WHEN** no operation is under way
- **THEN** no hint is shown.

#### Scenario: Choosing a destination

- **WHEN** the user declares a movement and the board waits for its destination
- **THEN** the hint says what to click.

### Requirement: Names of the tokens

The view bar SHALL offer an option that shows or hides the label with the name of each token. The label SHALL be drawn against the token, under it.

#### Scenario: Names off

- **WHEN** the user turns the names option off
- **THEN** the tokens are drawn without their name labels.
