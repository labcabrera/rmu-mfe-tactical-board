# Initial Board Structure

## Why

We need a standalone web application to test how the board, character selection, and phase actions work together before integrating the interface into the RMU shell.

## What Changes

- Set up the prototype with React, MUI, and tooling aligned with `rmu-mfe-shell`. Users can open the board directly without signing in.
- Load the characters in a game from a mock API. Each character has a name, an image URL, and movement rates for multiple paces.
- Render the characters as selectable circular tokens on an interactive canvas.
- Show the round number, each character's initiative, and the four action phases. Users can declare and execute an action in each phase. Movement is the first example and includes selecting a pace and destination.
- The prototype covers one demo game and one round. Federated integration, authentication, live APIs, and full Rolemaster rules resolution are deferred.

## Capabilities

### New Capabilities

- `game-board` covers access to the prototype, participant loading, rendering on the canvas, and token selection.
- `tactical-round` covers initiative order, the four-phase cycle, and movement declaration and execution.

### Modified Capabilities

None.

## Impact

The change introduces the frontend structure, canvas, round panel, and local contracts for mock data and actions. The prototype runs from this repository and uses the `rmu-mfe-shell` configuration and `rmu-api-tactical` contracts as references.
