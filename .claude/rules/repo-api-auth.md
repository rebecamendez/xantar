---
paths:
  - 'apps/api/src/interfaces/**'
---

# repo-api-auth

## Context

Who may call what. Authentication answers "who are you" and authorization "may you do this here". Both guards are global and deny by default; the decorators below narrow or open them. See the "Authentication and authorization" section of [architecture-code.md](../../apps/api/docs/architecture-code.md) and [API ADR 0002](../../apps/api/docs/adrs/0002-verify-tokens-no-user-management.md).

## Rules

- [MUST] declare on every controller class who may authenticate: `@Authenticate({ providers: [...] })` with the accepted providers, or `@Public()` for operational endpoints such as `/health`. Declare it even when it matches the global default, so a controller can be read without knowing the defaults. { repo-api-auth.explicit-authentication }
- [MUST] list every public route in `PUBLIC_ROUTES` of `src/interfaces/auth/authentication/authenticated-routes.e2e.test.ts`. That fitness function calls every route the app serves without credentials and fails on any route outside the list that does not answer 401. { repo-api-auth.public-routes-listed }
- [MUST] put a `@Can(Policy, 'ability', args)` on every handler that is not `@Public()`. A handler without one is denied. { repo-api-auth.can-everywhere }
- [MUST] keep `@Can` policies to role checks that need no data, in `interfaces/auth/authorization/`; data checks ("only your own reservations") are domain policies fed by the `Actor` from `toActor()`. { repo-api-auth.role-vs-data }
- [MUST] narrow a single endpoint with a method-level `@Authenticate` or `@Can`, never by branching on the caller inside the handler. { repo-api-auth.override-with-decorators }
- [SHOULD] give service accounts scopes and restaurant ids, checked in the policies, as soon as one must reach some endpoints or restaurants and not others. Until then, every service account may call any endpoint its controller accepts, for any restaurant. { repo-api-auth.service-account-scopes }
