# 0002. Verify tokens, no user management yet

- Status: accepted
- Date: 2026-12-05

## Context

The API needs two kinds of callers: users (customers, staff, managers) with per-restaurant roles, and service accounts (MCP clients, voice agents). Building sign-up, login and role management now would delay the real goal: the shape of the use cases.

## Decision

- Use `@nestjs/authentication` (global guard, `@Public()`, credential providers) and `@nestjs/authorization` (global guard, `@Can`). Both guards deny by default: a handler needs `@Public()` or a `@Can()` check.
- **Users:** the API only verifies JWTs (`JwtBearerProvider`, HS256, secret from the environment, `refreshToken: false`). Per-restaurant roles and the user's customer record travel in the token: `{ sub, customerId, memberships: [{ restaurantId, role }] }`. `pnpm dev:token` and the test helpers mint tokens with the package's `JwtSigner`.
- **Service accounts:** the package's `ApiKeyProvider`. Keys look like `xan_<id>_<secret>`; configuration stores only `id:sha256:name:restaurantIds`, and the hash is compared in constant time. `pnpm dev:api-key <name> <restaurantIds>` creates one, and the key acts as an `agent` only in those restaurants. A service account acts on behalf of the customer named in the command.
- For now customers must already exist; registering them on their first reservation comes later.
- **Two kinds of checks:**
  - Role checks that do not depend on data use `@Can(RestaurantAccessPolicy, ...)` on the endpoint or tool, in `interfaces/auth/`.
  - Data-dependent checks ("a customer books and cancels only their own reservations") are domain policies. Channels pass an `Actor` in the command, built from the signed-in principal by `toActor()`.

## Consequences

- No user tables, no login flow: less code now.
- A real identity provider (e.g. Google Identity Platform) can be plugged in later by swapping the JWT provider for one that reads its JWKS.
- Roles in tokens cannot be revoked until the token expires, so tokens should be short-lived.
- Both auth packages reached 1.0.0 on 2026-12-04: expect rough edges.
