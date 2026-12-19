# 0007. Logging with one wide event per request

- Status: accepted
- Date: 2026-12-07

## Context

Logs exist to answer what happened to a request, for whom and how it ended. The traditional way, a line for each step, spreads one request over many lines that interleave with other requests, and every interpolated id makes a message unique, so log tools cannot group, count or alert by it. The API serves two channels, HTTP and [MCP](0005-mcp-with-nestjs-mcp.md), and is planned to run on [Cloud Run](https://cloud.google.com/run/docs), not wired yet.

## Decision

### Tooling

- **[Pino](https://getpino.io)**: JSON to stdout, [`pino-pretty`](https://github.com/pinojs/pino-pretty) locally. Used directly, not through [`nestjs-pino`](https://github.com/iamolegga/nestjs-pino): the request context and the wide event are ours, so it would add two dependencies and a per-request line we would switch off.
- **Our own typed logger, the only door to Pino.** Pino takes the fields first and the message after (`log.info({ reservationId }, 'Book a table')`), which reads backwards and lets any field in. Ours takes the message first (`log.info('Book a table', { reservationId })`), accepts only known, non-personal fields, and adds the request context to every line. Nobody imports Pino outside it, so swapping it later touches one file.

### What we log

- **One wide event per request**, HTTP or MCP tool call: one line written when it ends, with everything known by then. Its level comes from the outcome (below), never `debug`. A request also writes `debug` lines: the one when it arrives, and the steps a use case chooses to log through a port that only writes `debug`. What is worth keeping after the request ends, a use case returns and the entry point adds it to the event.
- **Level by outcome** for the wide event: 2xx and 3xx `info`, 4xx `warn`, 5xx and unexpected errors `error`.
- **What the wide event carries**, besides the message and the level:
  - `outcome`: `ok` for 2xx and 3xx, `refused` for 4xx, `failed` for 5xx and unexpected errors. The same split as the level, readable without knowing status codes.
  - `actorKind` and `actorId`: who called, a `user` or a `service_account`, and their id, nothing else about them. Both are left out when nobody is authenticated.
  - `durationMs`: how long the request took.
  - `error.type`: the `code` of the refusal (`reservation.party_too_large`), so a business rejection says which rule, or `validation` when the body breaks its schema. A domain error may carry `logFields` that explain it (`maxCapacity`), copied to the event by the entry point.
  - The route or tool, the status, what the caller asked that explains the outcome (`partySize`) and the business ids the use case returns, named as in "Field names" below.

  ```json
  {
    "level": "info",
    "msg": "Book a table",
    "outcome": "ok",
    "actorKind": "user",
    "actorId": "usr_123",
    "durationMs": 42,
    "http.route": "/restaurants/:restaurantId/reservations",
    "http.response.status_code": 201,
    "requestId": "req_abc",
    "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
    "reservationId": "res_456"
  }
  ```

  The ids in the example are made up.

- **No logs besides the wide event, as a rule.** When we want to look into something more, an extra event in the middle of a request is `debug`, with a stable message like any other and the request context. Few and on purpose.
- **`warn` or `error` in an extra event only for a particular case** we really want to see in production, such as something that needs someone to act. Think twice: in the future `warn` and `error` may be sent to an observability platform (Sentry, Datadog or similar), so each one is a possible alert or issue. Anything that only needs to be seen goes in the wide event as a field (`retries`, `fallback`), and the outcome sets its level.
- **Outside a request** (startup, shutdown, a scheduled job), a line at the level that fits.
- **What each level means:**

  | Level   | Use it for                                                                        | Example                                                      |
  | ------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------ |
  | `error` | Something we did not expect broke. Someone should look.                           | a 5xx, a bug, the database down                              |
  | `warn`  | Something odd or the client's fault, and the system carries on.                   | a 4xx, something odd outside a request that does not stop it |
  | `info`  | The normal end of a request, or a milestone outside one.                          | a 201 on `Book a table`, the app started                     |
  | `debug` | Everything of a request except its final line. Never needed to know how it ended. | the incoming line, a retry, a fallback, the redacted body    |

  `trace` and `fatal` are not used.

- **`LOG_LEVEL` sets the minimum level**, `info` by default, so `debug` stays off in production. Set `debug` locally to see each request come in.
- **Bodies and personal data:** the request body only at `debug` and redacted, never the response body. `redact` hides auth headers, cookies and personal fields as a safety net.

### How we log

- **A stable message, data in fields:** the message is a fixed string, the action in business words (`Book a table`, as the endpoint's `summary` or the tool's `title`). Ids and data go in fields.
- **Field names, in this order:**
  1. If [OpenTelemetry](https://opentelemetry.io/docs/specs/semconv/) defines the attribute, use its exact name: lowercase with dots (`http.route`, `http.response.status_code`, `url.path`, `mcp.method.name`, `gen_ai.tool.name`). The one exception is `trace_id`, with an underscore and no dot.
  2. If it does not, use our own in camelCase with no dots, the same as the TypeScript field: `outcome`, `actorKind`, `requestId`, and an id as the entity plus `Id` (`reservationId`). Put the unit in the name when it has one (`durationMs`).

  A dot means "OpenTelemetry's", so ours never collide with a name it may define later. The MCP ones moved to OpenTelemetry's GenAI conventions and may change.

- **Request context:** a request context (AsyncLocalStorage) carries `requestId` and `trace_id`, and the typed logger adds them to every line of the request.

### How we check it

A rule nobody checks drifts, so the implementation brings checks like the ones we already have for auth and responses ([architecture-testing.md](../architecture-testing.md)):

- **A [fitness function](../../src/shared/infrastructure/logging/wide-event.fitness.e2e.test.ts) in e2e** (`*.fitness.e2e.test.ts`, run locally with `pnpm arch:fitness`): it walks every HTTP route and MCP tool, calls it, and fails unless it writes exactly one wide event with its action as the message and the fields every event carries. A new endpoint is checked without editing the test.
- **Lint and dependency rules:** ESLint forbids `console` and importing Pino outside the typed logger. dependency-cruiser (`lint:arch`) fails when the domain or application layers import the typed logger or Pino: they log only through the `DebugLogger` port, which writes `debug` and nothing else.

How all of these fit together is in [Keeping the architecture true](../architecture-code.md#keeping-the-architecture-true).

### Not now

Nothing of this is built, and this ADR does not decide it. It is here so we know where logs are going.

- **[Cloud Logging](https://cloud.google.com/logging/docs) fields**, once we deploy to Cloud Run: Google's `pino-logging-gcp-config` maps Pino's output to them. Until then the JSON goes to stdout as it is.
- **An observability platform** such as [Sentry](https://docs.sentry.io) or Datadog, fed by the `warn` and `error` logs, to turn them into issues or alerts. Not chosen yet. With Sentry, the idea is that it is only active when `SENTRY_DSN` is set.
- **[OpenTelemetry](https://opentelemetry.io/docs/concepts/signals/traces/) traces**, for the order of a request's steps, which the wide event does not show.

## Consequences

- One line per request is read and queried like a table, and it cuts volume.
- A process that dies mid-request leaves no line. The platform's request log still shows the failed request. An uncaught-error handler that logs before exit, and a request timeout that ends a hung request with an error line, are not built yet.
- The wide event shows how a request ended, not the order of its steps. Traces ([OpenTelemetry](https://opentelemetry.io/docs/concepts/signals/traces/)) will cover that later.
- A field nobody adds is a field nobody sees: [the rule](../../../../.claude/rules/repo-api-logging.md), the golden sample and the checks above keep it repeatable.
- The MCP names (`mcp.method.name`, `gen_ai.tool.name`) moved to OpenTelemetry's [GenAI conventions](https://opentelemetry.io/docs/specs/semconv/registry/attributes/mcp/) and may change. We do not send telemetry to OpenTelemetry yet, so a rename costs one line in the typed logger's fields, not a change in every caller.

## Alternatives

- Only the wide event, nothing else ever: too strict to start with. There would be no way to look into a request while debugging.
- Use Pino directly, with its fields-first signature: fewer files, but the message order reads backwards, any field gets in, and the context depends on each caller remembering it.
- A log line for each step: easy to write, hard to read, and no grouping.
- Both the incoming and the outgoing line at `debug`, plus a separate wide event: two lines saying the same, and no record of the request when `debug` is off.
