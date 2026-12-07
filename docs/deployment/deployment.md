# Deployment

This document describes how rmu-mfe-tactical-board is built, released and deployed. It is intended for developers and for whoever operates the project.

## Deployable unit

A container image, `labcabrera/rmu-mfe-tactical-board`. It is nginx serving the production bundle: `tactical-board-app.js`, its chunks and `env-config.js`. It listens on port 80 and publishes no port of its own: the gateway of rmu-platform serves it under `/mfe/tactical-board/`. A path that does not exist is answered `404`: the image has no page of its own.

`make docker-build` builds the image with the tag `local`, for the platform of the machine that builds it.

The shared library is compiled into the bundle. The image build takes it from a sibling checkout, passed as the named build context `shared-lib`, so the version of the library an image carries is the one of that checkout when it was built.

The prototype is not in the image: the production build leaves it out.

The board needs three other deployments to work: the shell, which mounts it; rmu-mfe-tactical, which serves the combat module it loads; and rmu-api-tactical-board, behind a gateway that does not buffer its event stream.

## Pipeline

| Stage | Trigger | Purpose |
| --- | --- | --- |
| Check | Push to `develop` or `master`, and pull requests | Builds the shared library from its `develop` branch, installs, lints, type-checks, runs the unit tests and builds the bundle. |
| Release | `make create-release`, run by hand from a clean `develop` | Merges into `master`, computes the version from the commits, tags it, updates `CHANGELOG.md` and moves `develop` to the next `-SNAPSHOT`. `RELEASE_BUMP=patch|minor|major` forces the bump. |
| Publish | `make docker-push IMAGE_TAG=<version>`, run by hand | Builds the image and pushes it to Docker Hub. |

## Environments

| Environment | Purpose | Promotion trigger |
| --- | --- | --- |
| Local | Development, with the stack of rmu-platform. | `make build-local p=rmu-mfe-tactical-board` or `make up-local p=rmu-mfe-tactical-board` in rmu-platform, or `make docker-build` here. |
| Production | The public deployment, with the Compose files of rmu-platform. | The version of the image is set by hand in the environment file of rmu-platform, as `RMU_MFE_TACTICAL_BOARD_VERSION`. |

The Compose file of rmu-platform uses the tag `local` when `RMU_MFE_TACTICAL_BOARD_VERSION` is not set, so the local stack expects an image built from a checkout.

## Configuration per environment

The image is the same in every environment. Inside the shell the runtime configuration of the shell applies, so this container needs no setting of its own to work. The shell must have `RMU_API_TACTICAL_BOARD_URI`, `RMU_MFE_TACTICAL_BOARD_PUBLIC_PATH` and `RMU_MFE_TACTICAL_PUBLIC_PATH` in its configuration. See [Configuration](../architecture/configuration.md).

## Release and rollback

Versions follow Semantic Versioning and are computed by semantic-release from Conventional Commits. Tags have no `v` prefix. A release is deployed by setting its version in rmu-platform and starting the container again.

No version has been released yet: `package.json` is at `0.1.0-SNAPSHOT`, and the repository has no tag and no `CHANGELOG.md`.

The entry file `tactical-board-app.js` is always revalidated by the browser, and the chunks carry the hash of their content in their name and are cached for good, so a new version is picked up on the next load of the page. To roll back, set the previous version in rmu-platform and start the container again.

The remote must stay compatible with what it runs with:

- The shell that loads it: the libraries they share as singletons and the route it is mounted under. A change in either is released together with the shell.
- rmu-mfe-tactical: the props of `tactical/BoardCombat`, and the rules of the action bar and of the action timeline, which mirror its combat dashboard. A change in that module is released together with the board.
- rmu-api-tactical-board and rmu-api-tactical: the operations and the event streams described in [Integrations](../architecture/integrations.md).
