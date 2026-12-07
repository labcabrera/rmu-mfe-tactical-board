# Preview Movement Range

## Why

Players need to see how far a selected pace can take a character before declaring a move. A distant destination should give the character a direction to travel and use the movement available in the phase.

## What Changes

- Draw a circular range overlay centered on the selected character while a movement pace is active.
- Show where the character will stop if the requested destination is beyond the available range.
- Resolve an out-of-range destination as a successful move up to the pace limit.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `tactical-round` gains a movement range preview and partial movement toward a distant destination.

## Impact

The tactical movement panel, canvas overlay, and mock movement resolver will use a common range calculation in board coordinates.
