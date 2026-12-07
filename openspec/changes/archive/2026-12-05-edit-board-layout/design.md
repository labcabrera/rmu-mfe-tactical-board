# Design

## Context

The canvas currently draws the demo scenery as part of the background. The camera already maps the viewport to board coordinates, and character positions belong to the tactical session.

## Decisions

- Represent placed scenery with a stable identifier, catalog type, position, scale, and rotation. Convert the demo building, trees, and road into placed objects, and keep the ground and grid fixed.
- Use the existing camera for placement, selection, and dragging. In edit mode, a drag starting on an object or token moves that entity, and a drag starting on empty ground pans the map. Token hit testing takes priority over overlapping scenery.
- Use a drag-and-drop palette for mouse input and offer choose-and-place for touch and keyboard access. Display scale and rotation controls for selected scenery. The sidebar can collapse while editing to expose the full board.
- Keep scene edits in the tactical session. Returning to play retains the current round and uses the updated token positions when resolving later movement. The editor can open after an in-progress movement finishes.

## Risks / Trade-offs

- Scenery transforms are local to the current session. Reloading starts the demo from its original layout.
