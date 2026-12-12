# 0001. API client generated from the OpenAPI file

- Status: accepted
- Date: 2026-12-12

## Context

The web talks to one API whose contract already lives in a file: [openapi.yaml](../../../api/openapi.yaml), generated from the API's Zod schemas and checked byte for byte in CI. Writing the client, the form validation and the test data by hand would copy that contract three times, and each copy can drift.

## Decision

[Orval](https://orval.dev) generates from `openapi.yaml`, on every `pnpm install` and before `lint` and `build`:

- the typed TanStack Query hooks, through our own `fetch` wrapper;
- Zod schemas of the requests, which the forms reuse;
- MSW handlers, which the e2e tests and the stories reuse, giving each a complete answer typed with the generated models.

The generated code is not committed (`src/shared/api/generated/`). Only `shared/api` and the `api` segment of each feature may import it: the UI works with the feature's own model. dependency-cruiser fails the lint otherwise.

## Consequences

- A change in the API reaches the web as a type error, a failing form or a failing mock, never as a surprise in the browser.
- The web depends on a file of the API app: changing the API contract means regenerating, and an install without `apps/api/openapi.yaml` fails.
- Orval's types are not ours: the feature's `api` segment maps them, so a generator upgrade touches one folder per feature.
- Mocks follow the contract, so they prove the web handles what the API documents, not that the API does it. The system tests cover that.
