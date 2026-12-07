# Board Drag Movement

## Why

A movement was declared with its destination, before knowing how far the actor would get: the token then went in a straight line towards a point chosen blind. The player wants to decide where to go once the distance is known.

## What Changes

- A movement is declared like any other action, without a destination.
- Once it is resolved with a distance, the board draws a circle of that distance around the token, and the token is dragged to where the movement ends.
- The centre of the token never leaves the circle: dragged further, it stays on the circle towards the pointer.
- Dropping the token ends the movement there. "Stay in place" ends it without moving, and "Take back" returns the token so it can be dragged again.
- The destination picked on the map, its arrow and "Change destination" are gone.

Out of scope: obstacles and paths that are not a straight line, checking the distance in the API.

## Capabilities

### Modified Capabilities

- `board-movement`: the token is dragged inside the circle of the resolved distance instead of following a destination.
