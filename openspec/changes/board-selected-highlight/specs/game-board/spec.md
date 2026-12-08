## ADDED Requirements

### Requirement: Selected token stands out

While a token is selected and the layout is not being edited, the board SHALL draw the portraits of the other tokens in gray. Their edges, in the color of their side, their names, health bars and action icons SHALL be dimmed, and the rings of the targets and of the turn SHALL keep their color.

#### Scenario: A token is selected

- **WHEN** the user selects a token
- **THEN** it keeps its colors and the portraits of the others turn gray.

#### Scenario: The selection is cleared

- **WHEN** the user clicks on empty ground
- **THEN** every token is drawn in its colors again.
