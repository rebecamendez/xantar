---
paths:
  - 'apps/web/src/**'
  - 'apps/web/.dependency-cruiser.cjs'
  - 'apps/web/orval.config.ts'
---

# repo-web-architecture

## Context

See [architecture-code.md](../../apps/web/docs/architecture-code.md). dependency-cruiser and ESLint check what they can, locally and in CI ([how it is marked](index.md#rules-a-tool-checks)).

- Decided in [Web ADR 0001](../../apps/web/docs/adrs/0001-api-client-generated-from-openapi.md)

## Rules

### Layers

- [MUST] use four layers in `src/` and import only from the ones below: `app` > `pages` > `features` > `shared`. Checked by dependency-cruiser. { repo-web-architecture.layers-point-down }
- [MUST] never import a page or `app` from a feature. Checked by dependency-cruiser. { repo-web-architecture.features-do-not-know-pages }
- [MUST] never import `app` from a page. Checked by dependency-cruiser. { repo-web-architecture.pages-do-not-know-app }
- [MUST] keep atoms below molecules: a molecule is built from atoms, and an atom never imports a molecule. Checked by dependency-cruiser. { repo-web-architecture.atoms-do-not-know-molecules }
- [MUST] keep the design system, `shared/ui`, free of the rest of the app: it imports only packages and itself, never `shared/i18n`, `shared/config`, `shared/api` or any layer above. Checked by dependency-cruiser. { repo-web-architecture.design-system-knows-nothing-of-the-app }
- [MUST] keep features independent: never import another feature. Compose them in a page, or move what they share to `shared`. Checked by dependency-cruiser. { repo-web-architecture.features-are-independent }
- [MUST] keep pages independent: a page never imports another page. Checked by dependency-cruiser. { repo-web-architecture.pages-are-independent }
- [MUST] give each feature only `api/` (talks to the API), `model/` (plain types) and `ui/` (screens). { repo-web-architecture.feature-folders }
- [MUST] keep a page to routing: read the URL and the session, compose features, no business logic. It exports `Component` for lazy loading. { repo-web-architecture.thin-pages }

- [MUST] put a hook next to what it serves: the one that calls the API in its feature's `api/`, one of a single screen in `ui/`, one shared by several features in `shared/`. No `hooks/` folder. { repo-web-architecture.hooks-where }

### The API client

- [MUST] never edit or commit `src/shared/api/generated/`: change `openapi.yaml` in the API and run `pnpm gen:api`. { repo-web-architecture.generated-is-not-ours }
- [MUST] import the generated client only in `shared/api` and in a feature's `api/` folder. The UI works with the feature's `model/`, never with a generated type. Checked by dependency-cruiser. { repo-web-architecture.generated-client-only-in-api }
- [MUST] make every call to the API through the generated hooks and the `httpClient`: no `fetch` anywhere else. Checked by ESLint. { repo-web-architecture.one-client }
- [MUST] take a form's validation from the generated Zod schema of the request, omitting what the session provides. { repo-web-architecture.form-schema-from-contract }

### Code

- [MUST] type the boundaries explicitly and never use `any`: parse what comes from outside (the API's errors, a token's claims) with Zod. { repo-web-architecture.parse-at-the-edge }
- [MUST] use `@/` to reach another layer, and relative paths inside the same feature or inside `shared`. Checked by ESLint. { repo-web-architecture.imports }
- [SHOULD] not write `useMemo`, `useCallback` or `memo` by hand: the React Compiler does it. { repo-web-architecture.no-manual-memo }
