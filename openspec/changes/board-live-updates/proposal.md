# Board Live Updates

## Why

Two players with the board of the same game open only saw each other's changes when the window got the focus back (workspace spec 111).

## What Changes

- The board listens to the live stream of the game (Tactical) and to the one of its board (Tactical Board) while it is open and visible.
- A notice of another user or tab makes the board read again what it touches: the layout, the round, or the game.
- Each burst of notices is told in a notification: who did what.
- The round header shows the state of the connection.
- Nothing is read again while the layout is being edited.

Out of scope: presence (who is connected), cursors of other users, replaying what happened while the tab was hidden.

## Capabilities

### New Capabilities

- `board-live-updates`: the board follows the changes of other users.
