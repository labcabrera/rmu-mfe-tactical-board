# Board Visual Actions

## Why

The map said little of what each actor is doing in the round: one dot per token, and the actions of the selected actor as a list that did not show the phases they span. The view options were hidden in a menu and a permanent hint covered the map (workspace spec 114).

## What Changes

- The actions of the selected actor are laid out as the phase timeline of the combat dashboard: one column per phase, each action from the phase it was declared in to the phase it ended in.
- A rectangle opens its action in the dialog of the dashboard. Only an action that is still open can be deleted.
- Each token carries, to the right of its circle, one icon per action of its actor, in the color of its state, or a warning when it has declared none. The movement badge and its view option are removed.
- The view options are a bar of icon toggles over the upper left corner of the map, instead of the **View** menu.
- The permanent hint is gone: the scale of the grid is said over the zoom buttons, and a hint is shown only while an operation expects something.

## Capabilities

### New Capabilities

- `board-view`: the view bar, the scale label and the operation hint.

### Modified Capabilities

- `board-actions`: the stack becomes a phase timeline, opens actions and limits delete to open actions.
- `board-markers`: the action dot becomes a row of action icons.

## Impact

`ActionStack`, `action-stack.ts`, `GameBoard` (drawing of the marks, pointer tip, scale label), the new `ViewBar` and `ActionIconShapes`, `BoardSession`, and the texts of `tactical-board_{en,es}.json`. No API change.
