# 0005. MCP channel with `@nestjs/mcp`

- Status: accepted
- Date: 2026-12-06

## Context

AI assistants and voice agents should book tables the same way the customer app does: through the same use cases, with the same auth and the same error codes. MCP is the protocol they speak. We need a server that fits Nest, so guards, policies and filters keep working, and that we can test in memory like the HTTP channel.

The options:

- **The bare SDK** (`@modelcontextprotocol/server`): full control, but tools would live outside Nest's request pipeline, so `@Authenticate`, `@Can` and our filters would need glue.
- **A community Nest wrapper**: works, but is maintained outside the Nest team, and auth would still need our own glue.
- **`@nestjs/mcp`**: the official Nest package, on SDK v2. Tools are provider methods with `@Tool`, and guards, pipes and filters run around each call. `@nestjs/authentication` and `@nestjs/authorization` already understand its context, and `@nestjs/mcp/testing` gives an in-memory client.

## Decision

- Use **`@nestjs/mcp`**, serving stateless Streamable HTTP at `/mcp`, with the same providers as the controllers.
- Tool inputs and outputs are Zod schemas ([ADR 0004](0004-validation-libraries.md)); errors go through `ToolErrorFilter`, with the same `code` as HTTP.
- `/mcp` stays out of `openapi.yaml`: an MCP client discovers the tools through `tools/list`.
- **Exception to the 7-day cooldown**: version 1.0.0 was installed before the cooldown had passed, so the channel is built once on the official package instead of on a stopgap. Dependabot and the audit still watch it.

## Consequences

- A new tool is a provider method next to its schemas, guarded like an endpoint, and tested with `callTool`.
- A 1.0.0 may still change: if it breaks, the fix is in `interfaces/mcp/` only, since use cases do not know about MCP.
