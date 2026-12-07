# Observability

This document describes what rmu-mfe-tactical-board emits to observe it in operation: logs, metrics, traces and health checks. It is intended for developers and for whoever operates the project.

## Logs

The container runs nginx, which writes one access line per request and its errors to standard output and standard error. The lines are in the default nginx format, not JSON.

The application runs in the browser and sends no logs to a server. It writes to the browser console, with the prefix `[tactical-board]`, when the board, the round, the actor profiles or the members of the game cannot be loaded, and when the combat module of rmu-mfe-tactical cannot be loaded. Errors of the operations the user starts are shown in the page.

## Metrics

Not applicable. The container serves static files and exposes no metrics endpoint, and the application reports no usage or performance metrics from the browser.

## Traces

Not applicable. The application adds no trace context to its requests. The requests it sends are traced from the gateway and the APIs onwards.

## Health checks

| Endpoint | Purpose |
| --- | --- |
| `GET /env-config.js` | The container is healthy when this file exists and contains `__RMU_CONFIG__`: nginx is serving, and the runtime configuration was rendered when it started. |

The check is declared in the Compose files of rmu-platform, not in the image. The file is checked by content because it only exists once the configuration has been rendered.

In the browser, the dot of the round header shows the state of the two event streams: connecting, live, reconnecting or refused. It is a hint for the user, not a monitoring signal.

## Dashboards and alerts

Not applicable. No dashboard or alert is defined for this project.
