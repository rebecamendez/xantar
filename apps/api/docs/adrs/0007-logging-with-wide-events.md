# 0007. Logging with one wide event per request

- Status: accepted
- Date: 2026-12-07

## Context

Logs exist to answer what happened to a request, for whom and how it ended. The traditional way, a line for each step, spreads one request over many lines that interleave with other requests, and every interpolated id makes a message unique, so log tools cannot group, count or alert by it. The API serves two channels, HTTP and MCP, and will run on Cloud Run with Cloud Logging.

## Decision

- **Pino**, through `nestjs-pino`: JSON to stdout, `pino-pretty` locally, and Google's `pino-logging-gcp-config` for the Cloud Logging fields. `LOG_LEVEL` sets the minimum level, `debug` for now.
- **One wide event per request**, HTTP or MCP tool call: one line written when it ends, with everything known by then. The incoming line is `debug`. Use cases log nothing: they return what is worth logging, and the entry point adds it to the event.
- **A stable message, data in fields:** the message is a fixed string, the action in business words (`Book a table`, as the endpoint's `summary` or the tool's `title`). Ids and data go in fields.
- **OpenTelemetry names first** for the fields it defines (`http.route`, `http.response.status_code`, `url.path`, `trace_id`, `mcp.method.name`, `gen_ai.tool.name`), ours for the rest (`outcome`, `actor`, business ids).
- **Level by outcome:** 2xx and 3xx `info`, 4xx `warn`, 5xx and unexpected errors `error`.
- **Bodies and personal data:** the request body only at `debug` and redacted, never the response body. The typed logger accepts only known, non-personal fields, and `redact` hides auth headers, cookies and personal fields as a safety net.
- **Request context:** a request context (AsyncLocalStorage) carries `requestId` and `trace_id`, and the typed logger adds them to every line of the request.
- **Sentry is optional**: it turns `error` logs into issues only when `SENTRY_DSN` is set.

## Consequences

- One line per request is read and queried like a table, and it cuts volume.
- A process that dies mid-request leaves no line. The platform's request log still shows the failed request, an uncaught-error handler logs before exit, and a request timeout ends a hung request with an error line.
- The wide event shows how a request ended, not the order of its steps. Traces (OpenTelemetry) will cover that later.
- A field nobody adds is a field nobody sees: the rule and the golden sample keep it repeatable.
- The OpenTelemetry names for MCP are still in Development and may change.

## Alternatives

- A log line for each step: easy to write, hard to read, and no grouping.
- Both arrows at `debug` plus a separate wide event: two lines saying the same, and no record of the request when `debug` is off.
