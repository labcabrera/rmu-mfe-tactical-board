## MODIFIED Requirements

### Requirement: Button-based map zoom

The board SHALL offer plus and minus zoom buttons in its bottom-right corner. Each press SHALL change the map scale by one step, preserving the map point at the center of the viewport when the map boundaries allow.

#### Scenario: Zoom with the board controls

- **WHEN** the player presses plus and then minus within the zoom limits
- **THEN** the map zooms in and then out, and both buttons remain anchored to the bottom-right of the viewport.

#### Scenario: Reach a zoom limit

- **WHEN** the map reaches its minimum or maximum zoom
- **THEN** the button for continuing in that direction is disabled and the other button remains available.

#### Scenario: Zoom with the sidebar expanded

- **WHEN** the player opens the sidebar on a narrow screen
- **THEN** the zoom buttons remain visible and usable in the bottom-right of the board.
