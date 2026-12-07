---
paths:
  - 'apps/api/src/**'
---

# repo-api-logging

## Context

How the API logs: one wide event per request, with a stable message and data in fields.

- Decided in [API ADR 0007](../../apps/api/docs/adrs/0007-logging-with-wide-events.md)

## Rules

- [MUST] log through the typed logger, message first and data in fields: `log.info('Reservation created', { reservationId })`. The message is a fixed string, never a template literal. { repo-api-logging.stable-message }
- [MUST] write one wide event per HTTP request and per MCP tool call, when it ends, named after the action in business words, the same as the endpoint's `summary` or the tool's `title`. The incoming line is `debug`. { repo-api-logging.wide-event }
- [MUST] name a field after OpenTelemetry's convention when it has one (`http.route`, `http.response.status_code`, `url.path`, `trace_id`, `mcp.method.name`, `gen_ai.tool.name`), and in camelCase otherwise (`outcome`, `actor`, business ids). { repo-api-logging.field-names }
- [MUST] pick the level of the wide event by outcome: `info` for 2xx and 3xx, `warn` for 4xx, `error` for 5xx and unexpected errors. { repo-api-logging.level-by-outcome }
- [MUST] log nothing inside a use case: it returns what is worth logging, and the entry point adds it to the wide event. { repo-api-logging.use-cases-silent }
- [SHOULD] keep extra logs rare: `debug` in the middle of a request, `warn` for something odd that does not end it (a retry, a fallback), the fitting level outside a request. { repo-api-logging.extra-logs }
- [MUST] keep personal data out of logs: only known, non-personal fields in the typed logger, the request body only at `debug` and redacted, never a response body. { repo-api-logging.personal-data }
- [MUST] carry `requestId` and `trace_id` on every line written during a request, through the request context. { repo-api-logging.request-context }
- [MUST] set the minimum level with `LOG_LEVEL`, never in code. { repo-api-logging.level-from-env }
