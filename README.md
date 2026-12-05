# RMU UX Prototype

A standalone tactical board for exploring how to declare and execute actions in a Rolemaster-based miniatures game.

## Run locally

Use Node.js 24 and pnpm 10.32.1.

```sh
nvm use
pnpm install
pnpm start
```

Open [the local prototype](http://127.0.0.1:8080). Use `pnpm typecheck` to check types and `pnpm build` to produce the static application in `dist/`.

Drag anywhere on the board to pan the map. Use **+** and **−** in the bottom-left to zoom. Use **Hide sidebar** to give the board all the available space and **Show sidebar** to reopen the round and actions panel.

Click a token or select a character in the initiative list. Choose **Plan movement**, select a pace and a destination, then declare and execute the move. Resolve or cancel pending moves before closing the current phase. The demo ends after phase 4.

The standalone app injects the mock game client from `src/app/`. The importable tactical screen and its data contract live in `src/features/tactical/`. Demo portraits are sourced from the RMU assets repository. See `openspec/` for the specification and design.

## Commits and releases

Use Conventional Commits on `develop`. Run `pnpm commitlint --last` to validate the latest commit.

Semantic Release runs on `master` and uses `origin` as the release repository. From a checkout that can push to that remote, run `pnpm release --dry-run` to preview the next version. Releases create a version tag and update `package.json` and `CHANGELOG.md`. The prototype stays private on npm.
