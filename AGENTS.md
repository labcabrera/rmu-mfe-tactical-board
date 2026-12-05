# RMU UX Prototype

This repository contains a web interface prototype for a Rolemaster-based miniatures game. Its goal is to explore how players discover, configure, and resolve actions from the board in a complex game system.

## Prototype Scope

- Render the board on an interactive canvas. Miniatures are circular tokens with images that players can select and move.
- Explore how action menus work with the board. Show actions relevant to the selected miniature and the game state, and guide players when an action requires targets, parameters, or multiple steps.
- When designing a flow, consider how players select board elements from the menu, what information they need to confirm an action, and how the interface shows the result or an error.
- Consult the available game API contracts before assuming which actions exist or how they resolve. Keep rule resolution in the APIs. Use simulated data when needed to test an interaction and document assumptions that affect the flow.
- Record interface and technology decisions in the OpenSpec proposal that needs them.
- Use English for project documentation, specifications, code identifiers, comments, and user-facing text.

## OpenSpec Workflow

1. Consult the current specifications in `openspec/specs/` before changing behavior.
2. Before adding or changing a capability, prepare its proposal, requirements and scenarios, design where applicable, and tasks in `openspec/changes/<change>/`.
3. Implement the tasks and verify the scenarios in the relevant board and menu flows.
4. Validate the change with `openspec validate <change> --strict`. When the change is complete, archive it with OpenSpec to incorporate the updates into the current specifications.
