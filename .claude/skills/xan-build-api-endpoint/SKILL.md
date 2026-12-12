---
name: xan-build-api-endpoint
description: 'Use when building or changing an API endpoint for a Xantar ticket labeled `api`: the use case, its HTTP controller and MCP tool, their DTOs and their tests, in the shape of the golden sample. Stops after each stage. Trigger words: "build endpoint", "add endpoint", "change endpoint", "implement use case".'
---

# xan-build-api-endpoint

The `build` phase of [xan-workflow](../xan-workflow/SKILL.md) for the API. It takes the ticket's acceptance criteria and leaves a branch with the change committed and the checks passing, ready for the `review` phase. It has three stages, `code`, `commit` and `check`: the pace is the one in [xan-workflow](../xan-workflow/SKILL.md#2-the-stages-of-build-and-the-pace), so stop after each stage and ask before the next, unless the user said `auto`.

## 1. Before you start

1. Find the ticket: take its number from the branch or the user, then read it with `gh issue view <N> --json title,url,body`. Its acceptance criteria are the spec. If they are unclear, ask the user to fix the ticket first: never guess.
2. Read the rules for what you will touch: [repo-api-architecture](../../rules/repo-api-architecture.md), [repo-api-testing](../../rules/repo-api-testing.md), [repo-api-logging](../../rules/repo-api-logging.md) and [repo-code](../../rules/repo-code.md). The shape to copy is the golden sample in [architecture-code](../../../apps/api/docs/architecture-code.md#golden-samples-layer-by-layer).
3. Decide whether the ticket adds an endpoint or changes one. A change has no script: start from the files that name it (`grep` its use case, its tool name and its route), change them in the same order as below, and update the `.md`, its table of checks and `openapi.yaml`.
4. If you are on `main`, update it (`git pull --ff-only`) and branch off it: `feat/...` or `fix/...` ([repo-git](../../rules/repo-git.md)).
5. Ask every doubt now, in one message, before writing anything, and wait for the answers. Unless the user said `auto`, these are the doubts to look for:

   - A decision no ADR covers, such as a new dependency, a pattern or a boundary between modules. If the user agrees, write the ADR yourself, in [docs/adrs](../../../docs/adrs/index.md) or [apps/api/docs/adrs](../../../apps/api/docs/adrs/index.md), and link it in the PR's warning.
   - Anything new that NestJS or a library the repo already uses provides. Use the standard feature, as the golden sample does, and no custom mapping, hardcoded value or workaround. If you think the standard one does not fit, say why and ask first.
   - Which channels a use case has, when the ticket does not say. Not every use case is an endpoint or a tool, and a tool puts the operation within reach of any model with a token.
   - Who may call it, when no method of the access policy fits, and opening a route or tool to anonymous callers.
   - What a refusal reveals: whether a caller who is refused learns that the thing exists (a 403 does, a 404 does not).
   - Anything the ticket's criteria do not decide and you would have to guess.
   - A change to the architecture docs ([architecture-system](../../../docs/architecture-system.md), [architecture-code](../../../apps/api/docs/architecture-code.md)) or to the testing strategy ([architecture-testing](../../../apps/api/docs/architecture-testing.md)).

   If a doubt only shows up while writing, stop and ask it then.

## 2. Stage `code`

Build the use case, its HTTP controller and MCP tool, their DTOs and their tests. Write from the outside in, even though the design goes from the domain out, so each layer is written knowing how it will be used.

Done when every acceptance criterion of the ticket has a test and the code that satisfies it.

### 2.1 Scaffold

Run `pnpm dev:new-endpoint --module <module> --name <kebab-name> --kind <kind> --channels <channels>` in `apps/api`, adding `--method <METHOD> --path <path>` when the channels include `http`. The kind is `query` for a use case that only reads and `command` for one that changes state. The channels are `http`, `mcp`, `http,mcp`, or `internal` for a use case only other modules call. They come from the ticket, and the script fails without them. It writes the new files from templates, refuses to overwrite one, and prints the e2e blocks to paste into the tests of each channel.

### 2.2 Docs

Complete the use case's `.md` and add its row to [modules.md](../../../apps/api/docs/context/modules.md). The `.md` has who may call it, its entry points and what it changes. Add a sequence diagram when it calls more than one port, and, when it can refuse, a table of what it checks in order with each error `code`, status and a link to where it is checked ([use-case-folder](../../rules/repo-api-architecture.md)). The model is [create-reservation.use-case.md](../../../apps/api/src/modules/reservations/application/create-reservation/create-reservation.use-case.md).

### 2.3 Interfaces

The controller method and the tool method, for the channels the use case has. Copy them from the golden sample ([controller](../../../apps/api/src/interfaces/http/endpoints/reservations/reservations.controller.ts), [tool](../../../apps/api/src/interfaces/mcp/tools/reservations/reservations.tool.ts)): they are real, tested code, so they have no template. Add a new controller or tool to its interface module only if the module has none yet. The [interfaces tables](../../../apps/api/docs/architecture-code.md#interfaces-the-entry-point) say what to look for in each piece. Then:

- Declare who may call it with the access policy that fits, as the golden sample does. If no method of the policy fits, stop and ask before adding one. Roles are checked in the interface and rules that depend on data go in the domain ([repo-api-auth](../../rules/repo-api-auth.md)). Nothing for an `internal` use case.
- Every response DTO exports a `toResponse`: when the controller or tool already imports one, alias the new one (`toResponse as toPingResponse`).
- A DTO never imports the domain: if a response needs one of its values, such as the reservation statuses, re-export it from the `.command.ts` or `.query.ts`, as [create-reservation.command.ts](../../../apps/api/src/modules/reservations/application/create-reservation/create-reservation.command.ts) does. A read has no request DTO over HTTP, so the script does not write one.
- Fill in the DTOs the script wrote: the HTTP ones carry `.meta()`, the MCP ones `.describe()` on every field.
- Paste the e2e blocks the script printed and replace their placeholder assertions with the ticket's scenarios ([repo-api-testing](../../rules/repo-api-testing.md) sets the naming).

### 2.4 Application

Replace the placeholder use case and its test with the real ones. The use case only orchestrates (load, policies, save, result): see [Application](../../../apps/api/docs/architecture-code.md#application-one-folder-per-use-case). One `it` per acceptance criterion, with the `acceptance` tag. Register the use case in the module's `providers` and `exports`, as [reservations.module.ts](../../../apps/api/src/modules/reservations/reservations.module.ts) does.

### 2.5 Domain

The entities, policies, ports and errors the use case needs, as in [Domain](../../../apps/api/docs/architecture-code.md#domain-the-business-rules). It is pure TypeScript: no Nest, no Prisma. Every refusal is a domain error with a stable `code`, and it goes in the use case's table of checks. Its message never reveals data the caller cannot already see. Each piece gets a unit test next to it.

### 2.6 Infrastructure

The adapters for the new ports, as in [Infrastructure](../../../apps/api/docs/architecture-code.md#infrastructure-how-the-ports-are-met), with an integration test each, and bind them in the module. If the schema changes, follow [Changing the schema](../../../apps/api/docs/architecture-code.md#changing-the-schema) and [repo-api-persistence](../../rules/repo-api-persistence.md).

## 3. Stage `commit`

Atomic Conventional Commits scoped `api` ([repo-git](../../rules/repo-git.md)), on a short-lived branch off `main`. Group by responsibility, for example the docs, the interfaces and the use case with its domain.

Done when the working tree is clean and each commit says one thing.

## 4. Stage `check`

Run the checks in [CONTRIBUTING](../../../CONTRIBUTING.md) from `apps/api` (`pnpm lint` and `pnpm test`, which needs Docker), and fix what fails. Run `pnpm openapi:export` and commit `openapi.yaml` with the interfaces. Add `pnpm docs:diagrams:check` at the root if the architecture docs or the C4 model changed, and `pnpm arch:fitness` if you touched the structure. If a fix changes code, commit it with the commit it belongs to.

Then review the diff against the rules, which the commands do not fully cover:

1. The repo rules in [.claude/rules](../../rules/index.md): read the ones whose `paths` match what you changed, and check each `[MUST]`.
2. Optional: if you have [ai-principles](https://github.com/rebecamendez/ai-principles) loaded, also check its `aip-global-*` rules and the `aip-scoped-*` ones for TypeScript and bash. The repo does not depend on it, so skip it if it is not there.
3. Fix every `[MUST]` that is broken, and the `[SHOULD]` ones unless there is a good reason. Name that reason in the report. Rules win in the order `repo > scoped > global`.

Finally, try the endpoint for real, as in the [API README](../../../apps/api/README.md), because tests do not cover everything:

- Start the API (`pnpm dev:setup`, then `pnpm dev`) and call the route with a token from `pnpm dev:token`: the success case and each refusal from the use case's table of checks.
- Call the MCP tool the same way, and check that the same `code` comes back in both channels.
- Look at the wide event the request logged: it should carry the fields the controller declares.

Done when all the commands pass, no `[MUST]` is broken and the endpoint answers as the ticket says. Say what you tried and what came back, and what you could not run (for example, no Docker).

## 5. Hand off

The skill is done when the branch has the change committed and the checks pass. Do not push: the next phase is `review` in [xan-workflow](../xan-workflow/SKILL.md#1-the-phases), then `ship`. The launcher says which skill each one uses.
