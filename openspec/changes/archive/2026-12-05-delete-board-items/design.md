# Design

## Decisions

- Route the selection panel button and editor-scoped Delete key through one action in the tactical session.
- Remove the selected item from the scene or the current participant list and clear the editor selection. When removing a character, clear that character's movement state and keep the current phase and other characters' actions.
- Respect text input handling and leave the Delete shortcut inactive during play.
