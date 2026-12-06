# 0004. class-validator for HTTP DTOs, Zod for everything else

- Status: superseded by [0006](0006-zod-for-every-dto.md)
- Date: 2026-12-06

## Context

The API validates untrusted data in three places: HTTP request bodies, the environment at startup, and the claims inside a user's JWT. MCP tool inputs are the fourth. Nest's docs use class-validator for DTOs. For the environment, [its configuration page](https://docs.nestjs.com/techniques/configuration) uses Zod in its schema validation example and recommends "a modern Standard Schema library such as Zod" for new projects; a class-validator `validate` function is shown as the alternative.

Using one library everywhere would be simpler to learn. But each place has a different need: DTOs feed Swagger, which reads class-validator decorators; the environment and the claims are plain objects that need defaults and conversions, where a schema is shorter. And the MCP server SDK (`@modelcontextprotocol/server`) already depends on Zod.

## Decision

- **class-validator** for HTTP request DTOs: it works with `ValidationPipe` and generates the OpenAPI spec from the same decorators.
- **Zod** for every other untrusted input: environment variables (`app-config.ts`), JWT claims (`jwt-user.provider.ts`) and MCP tool DTOs (`interfaces/mcp/tools/*/dtos/`).

We considered moving the environment and claims to class-validator, as Nest's custom `validate` function allows. It would remove a direct dependency for a short time only, since MCP brings Zod back, and the conversions would need more code.

## Consequences

- Two validation styles, each in a fixed place: a decorated class means an HTTP DTO, a Zod schema means any other boundary, MCP DTOs included.
- The MCP channel reuses a library we already know instead of adding one.
