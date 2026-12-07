# Board Actor Actions

## Why

The actions of an actor in the round were spread over the marks of the action bar and a list in the side panel. Neither shows the round of the actor at a glance as the combat dashboard does (workspace spec 112).

## What Changes

- With an actor selected, its actions of the round are stacked over the lower left corner of the map, the first phases on top.
- Each one is the rectangle of the dashboard timeline: color and icon of its type, name, action points and state, with the result once it is over, and a short label of its phase.
- The stack only informs. An action can be deleted from it after confirming, by whoever acts in the game.
- An actor without actions shows "No actions this round".
- The side panel no longer lists the actions; it keeps the movement rate and the movements.

## Capabilities

### Added Capabilities

- `board-actions`: the stack of actions of the selected actor.
