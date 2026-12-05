## MODIFIED Requirements

### Requirement: Place scenery from the palette

The editor SHALL group scenery previews into Buildings, Nature, and Props. It SHALL offer distinct house and rock variants alongside trees, barrels, and other props. The user SHALL be able to drag a palette item onto the board or choose it and then select a position on the board.

#### Scenario: Drop a scenery item

- **WHEN** the user drops a palette item onto a point inside the map
- **THEN** the editor adds and selects an instance of that item at the corresponding map position.

#### Scenario: Place a scenery item by tapping

- **WHEN** the user chooses a palette item and taps inside the map
- **THEN** the editor adds and selects that scenery item at the tapped map position.

#### Scenario: Browse and place model variants

- **WHEN** the user browses the categories and chooses a house, rock, or other prop
- **THEN** the palette shows the models in the selected category and the placed item matches the chosen preview.
