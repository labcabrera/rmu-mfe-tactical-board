# Board Action Bar

## Why

Actions were declared with text buttons in the side panel and a list palette, and an attack asked for its target as soon as it was declared, though the target is only fixed when the attack is resolved (workspace spec 110).

## What Changes

- A bar of buttons with icons over the lower edge of the map for the selected actor: move, free movement, melee and ranged attack, dodge, draw or load, maneuver, perception, spell, face, and "More" for the palette of the combat dashboard.
- A button that cannot be used is grey and its tooltip says why; the rules mirror the palette of the dashboard.
- A button carries the state of the actions declared with it, marked as in the dashboard; while one of them is not over, pressing the button opens it.
- Declaring opens nothing. An attack is declared without a target, which is asked for on the map when the attack is opened.
- The side panel keeps the list of the actions of the actor and loses its buttons to declare, move and face.

Out of scope: keyboard shortcuts, flank and rear modifiers.

## Capabilities

### New Capabilities

- `board-action-bar`: the action bar of the selected actor.

### Modified Capabilities

- `board-combat`: an attack takes its target when it is resolved; nothing opens on declaring.
