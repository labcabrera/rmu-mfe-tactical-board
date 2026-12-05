# RMU Tactical Board

This repository holds the visual board of a tactical game of RMU Engine, a Rolemaster-based system. It has two parts:

- **The remote** (`src/`): a Module Federation remote (`tacticalBoard`) mounted by the RMU shell under `/tactical-board/games/:gameId`. It loads and saves the layout of a real game through `rmu-api-tactical-board` (workspace specs 104 and 105, in the `specs/` folder of the workspace).
- **The prototype** (`prototype/`): a standalone demo with simulated data, served only by the dev server. Its goal is to explore how players discover, configure, and resolve actions from the board.

## Working in this repository

- It follows the template of the other RMU micro-frontends (`rmu-mfe-tactical` is the reference): pnpm 10, `make link-shared-lib` before starting or building, runtime configuration through `public/env-config.template.js`, and the shared `eslint.config.mjs` (keep it identical to the other MFEs).
- `pnpm exec eslint src` must report 0 errors. Visible text of the remote goes through `t()` (`useBoardText`), with keys in `rmu-mfe-assets/locales/tactical-board_{en,es}.json`. The prototype's own panel is outside `src/` and keeps literal English text.
- `src/board/` is shared by the remote and the prototype: keep it free of demo data and of API calls.
- The board is measured in feet, the unit of the rules.
- Do not copy screens of `rmu-mfe-tactical`: load what it exposes through Module Federation (`tactical/BoardCombat`, declared in `src/types/remotes.d.ts`; one module, because each exposed module loads the combat on its own) and ask for a new exposed module when one is missing.
- Keep rule resolution in the APIs. Consult the API contracts before assuming which actions exist or how they resolve. In the prototype, use simulated data when needed to test an interaction and document assumptions that affect the flow.
- Record interface and technology decisions in the OpenSpec proposal that needs them.
- Use English for project documentation, specifications, code identifiers and comments.

## OpenSpec Workflow

1. Consult the current specifications in `openspec/specs/` before changing behavior.
2. Before adding or changing a capability, prepare its proposal, requirements and scenarios, design where applicable, and tasks in `openspec/changes/<change>/`.
3. Implement the tasks and verify the scenarios in the relevant board and menu flows.
4. Validate the change with `openspec validate <change> --strict`. When the change is complete, archive it with OpenSpec to incorporate the updates into the current specifications.
