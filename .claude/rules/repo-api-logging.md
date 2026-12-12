---
paths:
  - 'apps/api/src/**'
---

# repo-api-logging

## Context

How the API logs: one wide event per request, with a stable message and data in fields.

- Decided in [API ADR 0007](../../apps/api/docs/adrs/0007-logging-with-wide-events.md)

## Rules

### The logger

- [MUST] log only through the typed logger, never `console` or Pino directly. It takes the message first and data in fields, and adds `requestId` and `trace_id` to every line of a request: `log.info('Reservation created', { reservationId })`. { repo-api-logging.typed-logger }
- [MUST] write the message as a fixed string, never a template literal. Ids and data go in fields. { repo-api-logging.stable-message }
- [MUST] set the minimum level with `LOG_LEVEL`, never in code. { repo-api-logging.level-from-env }

### What we log

- [MUST] write one wide event per HTTP request and per MCP tool call, when it ends, named after the action in business words, the same as the endpoint's `summary` or the tool's `title`. The only `debug` lines are the incoming one and a use case's steps. { repo-api-logging.wide-event }
- [MUST] pick the level of the wide event by outcome: `info` for 2xx and 3xx, `warn` for 4xx, `error` for 5xx and unexpected errors. { repo-api-logging.level-by-outcome }
- [MUST] put `outcome` (`ok` for 2xx and 3xx, `refused` for 4xx, `failed` for 5xx and unexpected errors), `durationMs` and, when someone is authenticated, `actorKind` (`user` or `service_account`) and `actorId` (their id only) in every wide event, plus `error.type` with the error's `code` when the request is refused with one. { repo-api-logging.wide-event-fields }
- [MUST] in a use case, log only through the `DebugLogger` port and only at `debug`, for a step worth seeing when debugging. Never `info`, `warn` or `error`: how the request ended is the wide event's job, and what is worth keeping goes there, added by the entry point. { repo-api-logging.use-cases-debug-only }
- [MUST] keep personal data out of logs: only known fields (an entity's id such as `customerId` is fine; a name, an email or a phone number is not), the request body only at `debug` and redacted, never a response body. { repo-api-logging.personal-data }
- [SHOULD] keep extra events rare and at `debug`, for a retry, a fallback or a controlled error in the middle of a request. Use `warn` or `error` in one only for a particular case worth seeing in production: they may feed an observability platform later. Otherwise put it in the wide event as a field. Outside a request, use the fitting level. { repo-api-logging.extra-logs }

### Field names

- [MUST] name a field after OpenTelemetry's convention when it has one, exactly as it writes it (`http.route`, `http.response.status_code`, `url.path`, `mcp.method.name`, `gen_ai.tool.name`, and `trace_id`). { repo-api-logging.otel-names }
- [MUST] name every other field in camelCase with no dots (`outcome`, `actorKind`, `requestId`), an id as the entity plus `Id` (`reservationId`), and the unit in the name when it has one (`durationMs`). A dot is for OpenTelemetry's names only. { repo-api-logging.own-names }
