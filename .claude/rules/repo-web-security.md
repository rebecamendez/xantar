---
paths:
  - 'apps/web/src/**'
  - 'apps/web/.env.example'
  - 'apps/web/vite.config.ts'
---

# repo-web-security

## Context

The web runs in the browser of whoever opens it: everything it holds, they can read. That is the difference with the API, where a secret stays on the server. The API decides who may do what ([repo-api-auth](repo-api-auth.md)); the web only avoids leaking and avoids running what it should not.

## Rules

### What goes in the build

- [MUST] treat every `VITE_` variable as public: Vite copies it into the bundle, so it holds only public configuration (the API URL, an id), never a secret, a key or a real token. { repo-web-security.public-build }
- [MUST] read the environment only in `src/shared/config/env.ts`, which parses it with Zod and exports `env`. Checked by ESLint. { repo-web-security.env-in-one-place }
- [MUST] read a variable meant only for development behind `import.meta.env.DEV`, and each variable by name, never `import.meta.env` whole: Vite would inline all of them. The one build that may hold a token is the system tests', through `VITE_SYSTEM_TEST_TOKEN` on their command line, never from a file. { repo-web-security.dev-only-vars }
- [SHOULD] declare each variable in `vite-env.d.ts`, `env.ts` and `.env.example`, with no real value. Only `.env.example` is committed. { repo-web-security.declare-env }

### Session and URLs

- [MUST] keep the session token in memory, never in `localStorage`, `sessionStorage` or a cookie the page can read. { repo-web-security.token-in-memory }
- [MUST] never put a token, an id of a person or any personal data in a URL: URLs reach the history, the logs and other sites. { repo-web-security.no-secrets-in-urls }

### What the page renders

- [MUST] never render text as HTML: no `dangerouslySetInnerHTML`, and no API or user text built into markup. React escapes it otherwise. Checked by ESLint. { repo-web-security.no-raw-html }
