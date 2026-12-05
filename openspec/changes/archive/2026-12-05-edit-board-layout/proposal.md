# Edit Board Layout

## Why

The demo needs a board setup mode so players can arrange the scenery and starting positions for different encounters.

## What Changes

- Add an Edit board mode with a scenery palette and a way to return to play.
- Make the existing scenery selectable and movable. Allow adding buildings, trees, barrels, crates, rocks, and roads.
- Let users drag scenery and character tokens, and change the scale and rotation of selected scenery.
- Retain the edited layout for the current session when returning to play.

## Capabilities

### New Capabilities

- `board-editing` covers the editor mode, scenery placement and transforms, and free token repositioning.

### Modified Capabilities

None.

## Impact

The tactical screen adds an editor sidebar. The canvas draws editable scenery separately from the map background and uses its camera for editor gestures.
