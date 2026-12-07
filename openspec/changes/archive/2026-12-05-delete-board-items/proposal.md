# Delete Board Items

## Why

Board setup needs a way to remove unwanted scenery and tokens.

## What Changes

- Add a Delete from board action to the editor selection panel.
- Allow the Delete key to remove the selected item while editing.
- Remove a deleted character from the current round and clear that character's pending move.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-editing` gains removal of selected scenery and character tokens.

## Impact

The editor sidebar and its keyboard handler will use the same deletion action.
