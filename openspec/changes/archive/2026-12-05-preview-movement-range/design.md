# Design

## Context

Characters already have movement rates in meters per phase. The canvas draws previews using the camera transform, and the mock API currently rejects requests beyond the selected pace's range.

## Goals / Non-Goals

- Show the selected character's reach and the endpoint implied by a requested destination.
- Keep the requested destination in the declaration and use the position returned by the mock API when applying the move.
- Use the prototype's straight-line movement model.

## Decisions

- Draw the circle in board coordinates behind the tokens and clip it to the map. Show it as soon as the movement form has an active pace, and retain it while that declaration is pending for the selected character.
- For a destination outside the range, scale the displacement vector by the ratio of the movement allowance to the requested distance. Share that calculation between the preview and mock resolver. Use the requested point directly when it is within range, including when it equals the origin.
- Show the reachable endpoint in the movement preview. Report successful execution in either case and explain when the character stopped short.

## Risks / Trade-offs

- The preview represents the demo's distance allowance. A future live adapter may need different reach or path data from the game API.
