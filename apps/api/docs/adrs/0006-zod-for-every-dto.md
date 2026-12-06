# 0006. Zod for every DTO

- Status: accepted
- Date: 2026-12-06
- Supersedes: [0004](0004-validation-libraries.md)

## Context

[ADR 0004](0004-validation-libraries.md) kept class-validator for HTTP DTOs because Swagger read its decorators, and Zod for everything else. That left two DTO styles: a decorated class over HTTP, a Zod schema over MCP.

Nest 12 removes the reason. `@nestjs/common` ships a `StandardSchemaValidationPipe` that validates `@Body({ schema })`, and `@nestjs/swagger` 12 turns the same schema into the OpenAPI spec. Zod implements Standard Schema, including its JSON Schema part.

## Decision

- **Zod for every untrusted input:** HTTP and MCP DTOs, environment variables and JWT claims.
- HTTP validates with the global `StandardSchemaValidationPipe`; the spec comes from the schemas, with `.meta()` for descriptions and examples.
- HTTP responses are validated too, as MCP's already are: `@ApiSuccessResponse` attaches the schema and our `ResponseValidationInterceptor` checks it. We wrote that interceptor instead of using Nest's `StandardSchemaSerializerInterceptor`, whose error does not say which field failed. `RESPONSE_VALIDATION_ENABLED=false` turns it off. MCP response schemas are `z.strictObject`, because the SDK validates the output but does not filter it.
- class-validator and class-transformer are gone.

## Consequences

- One validation library and one DTO shape in both channels: a schema in camelCase and its type in PascalCase, in `dtos/`.
- A response that breaks its schema answers a bare `500`, logged on the server, and undeclared fields never reach the client. The response is already built when it fails: the use case has run, so a client that retries may repeat it. Each response is parsed once more: about 0.1 µs for a reservation and 6 µs for a list of 100 on a laptop, against the milliseconds a request takes.
- The spec got more precise: integer types, the real patterns and `additionalProperties: false`.
- Validation messages changed to `field: message`, such as `time: must be HH:mm`. Clients that matched the old wording must update.
- This support is new in Nest 12, younger than class-validator's. `openapi:check` and the e2e tests catch a regression in the spec or the error shape.
