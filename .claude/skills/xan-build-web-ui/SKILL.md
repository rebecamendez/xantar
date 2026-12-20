---
name: xan-build-web-ui
description: 'Use when building or changing a screen or component of the web for a Xantar ticket labeled `web`: the design check, the component with its story, the feature, the page and the tests, in the shape of the golden sample. Stops after each stage. Trigger words: "build screen", "build component", "implement the web", "change the web", "build the ui".'
---

# xan-build-web-ui

The `build` phase of [xan-workflow](../xan-workflow/SKILL.md) for the web. It takes the ticket's acceptance criteria and the approved design, and leaves a branch with the PR's change committed and reviewed, ready for the `pr` phase. It has two stages, `code` and `review`: the pace is the one in [xan-workflow](../xan-workflow/SKILL.md#2-the-stages-of-build-and-the-pace), so stop after each stage and ask before the next, unless the user said `auto`.

## 1. Before you start

1. Find the ticket: take its number from the branch or the user, then read it with `gh issue view <N> --json title,url,body`. Its acceptance criteria are the spec. If they are unclear, ask the user to fix the ticket first: never guess.
2. Read the rules for what you will touch: [repo-web-architecture](../../rules/repo-web-architecture.md), [repo-web-ui](../../rules/repo-web-ui.md), [repo-web-testing](../../rules/repo-web-testing.md), [repo-web-security](../../rules/repo-web-security.md), [repo-language](../../rules/repo-language.md) and [repo-code](../../rules/repo-code.md). The shape to copy is in two places: the [golden samples of the code](../../../apps/web/docs/architecture-code.md#golden-sample-book-a-table) (a feature, and a component of each kind) and the [golden samples of the tests](../../../apps/web/docs/architecture-testing.md#golden-samples). Each step below says which row to copy.
3. Find the design, the first half of [the sync point](../../../apps/web/docs/design-system.md#the-sync-point). How the design is decided, and the only link to the design document, is in [Design system](../../../apps/web/docs/design-system.md): open the document from there and find the sketch of the screen. It has to be marked `Approved ·`, have every state the ticket needs, and already show what the ticket changes. If the ticket changes how the web looks and the sketch is missing, not approved or out of date, stop and ask: the design comes first, never invented here.
4. Decide what the ticket needs, in this order: a component that [Where a new component comes from](../../../apps/web/docs/design-system.md#where-a-new-component-comes-from) says is missing, a feature or a change to one, a page or route, texts. A change has no script: start from the files that name it.
5. If you are on `main`, update it (`git pull --ff-only`) and branch off it: `feat/...` or `fix/...` ([repo-git](../../rules/repo-git.md)).
6. Ask every doubt now, in one message, before writing anything, and wait for the answers. These are the doubts to look for. With `auto` they were settled in the plan: if a new one shows up, stop and ask, never guess:

   - An architecture decision no ADR covers, such as a key new dependency ([repo-docs.adr-for-architecture](../../rules/repo-docs.md#what-goes-where)). If the user agrees, write the ADR yourself, in [apps/web/docs/adrs](../../../apps/web/docs/adrs/index.md), and link it in the PR's warning.
   - Anything new that Base UI, shadcn or a library the repo already uses provides. Use that, as [repo-web-ui.start-from-shadcn](../../rules/repo-web-ui.md) says, and no custom mapping, hardcoded value or workaround. If you think it does not fit, say why and ask first.
   - A list fed by a paginated endpoint: it loads more as the person scrolls, as [repo-web-ui.load-more](../../rules/repo-web-ui.md) says, and its design needs the states of loading more, the end of the list and a failed page.
   - A new token, or a color, size or font the design needs that the tokens do not have.
   - What the API does not offer yet: the web never edits the generated client, so the API gets its own ticket first ([repo-web-architecture.generated-is-not-ours](../../rules/repo-web-architecture.md)).
   - A change to the architecture docs ([architecture-code](../../../apps/web/docs/architecture-code.md)) or to the testing strategy ([architecture-testing](../../../apps/web/docs/architecture-testing.md)).
   - A business word the glossary does not have ([repo-language.define-new](../../rules/repo-language.md)).
   - Anything the ticket's criteria or the design do not decide and you would have to guess.

   If a doubt only shows up while writing, stop and ask it then.

## 2. Stage `code`

Build from the design down: the piece of the design system, then the feature, then the page. Done when every acceptance criterion of the ticket has a story or an e2e test and the code that satisfies it, and the screen matches its approved sketch, which is then marked built ([2.8](#28-sync-the-design)).

### 2.1 Design system

If a component is missing, add it to `shared/ui` before any screen uses it. Copy the row of its kind in the golden sample (Atom, Molecule or Piece with no logic), in the place [repo-web-ui.where](../../rules/repo-web-ui.md) says, with its stories and tokens only ([repo-web-ui](../../rules/repo-web-ui.md)). Never build it on the spot in a feature or a page.

### 2.2 Feature

The web has no scaffold script: copy the Hook, Form schema, Model and Screen rows of the golden sample. `api/` for the hook and the form schema, `model/` for plain types, `ui/` for the screen ([repo-web-architecture.feature-folders](../../rules/repo-web-architecture.md)). Call the API only through the generated hooks, and take a form's validation from the generated schema. For a paginated list, add its operation to `operations` in `orval.config.ts` to get the infinite hook, and load it as [repo-web-ui.load-more](../../rules/repo-web-ui.md) says.

### 2.3 Texts and errors

Every text and every new error `code` goes in both languages, as [repo-web-ui](../../rules/repo-web-ui.md#text-and-languages) says. Use the glossary's words.

### 2.4 Page and route

Copy the Page row, and add the page as [repo-web-architecture.thin-pages](../../rules/repo-web-architecture.md) says, and register its route in `router.tsx`.

### 2.5 Tests

Copy the rows of the golden samples of the tests ([architecture-testing](../../../apps/web/docs/architecture-testing.md#golden-samples)): component, component with the API, e2e and page object. Write a story per variant and per state of each component, with a `play` function for its behavior, and one e2e file for the page, through its page object. The names, the mocks and the data are in [repo-web-testing](../../rules/repo-web-testing.md): use the generated handlers and `tests/data/`, and no real network.

### 2.6 Commits

Atomic Conventional Commits scoped `web` ([repo-git](../../rules/repo-git.md)), on a short-lived branch off `main`, as many as the change needs. Group by responsibility, for example the design system piece, the feature with its tests and the texts. Each commit says one thing, and the working tree is clean at the end.

### 2.7 Try it

Run the checks in [CONTRIBUTING](../../../CONTRIBUTING.md#-checks): the web's component and e2e tests need Chromium. Then look at it for real, because tests do not cover how it looks:

- Start the API and the web as in the [web README](../../../apps/web/README.md), and use the screen like a person: the success case and each error of the ticket.
  - Give the session token with the `VITE_DEV_TOKEN` environment variable, not by editing `.env.local`. The e2e tests start their own web server on port 5174: stop the one you started, by its process id, before running them, or they fail with "already used".
- Compare it with the approved sketch, in **light and dark**, in **English and Spanish**, and with **reduced motion** if the design moves.
- Open the new pieces in Storybook (`pnpm storybook`): each variant and state is there.

Say what you checked and what you could not run (for example, no Docker, or no browser). The video of the change for the PR is recorded in the `pr` phase, by [xan-follow-pr](../xan-follow-pr/SKILL.md).

### 2.8 Sync the design

The second half of [the sync point](../../../apps/web/docs/design-system.md#the-sync-point). The sketch and the web must say the same thing before the PR:

- Compare each screen with its sketch at phone, tablet and desktop width, and each new piece with its story in Storybook.
- If the ticket changes a token or a `shared/ui` piece, also check the identity boards of the document against the code.
- Each difference is a decision for the person: fix the code, or update the sketch to match it. Never leave one open.
- A difference on another screen, one this ticket does not touch, is not fixed here: tell the person when you find it, and offer to settle it in its own PR or session, so this PR stays on its ticket.
- Once they match, mark the sketch `Built ·` in the design document, and say in the PR's Evidence that you did, and which differences you settled.

## 3. Stage `review`

Run [xan-review](../xan-review/SKILL.md) on the whole change and follow the loop in [xan-workflow](../xan-workflow/SKILL.md#2-the-stages-of-build-and-the-pace). The component, e2e and system tests need a browser, and the system ones the API: say so if you cannot run them.

Done when the review has no blocking findings or warnings, or the two rounds are used up.

## 4. Hand off

The skill is done when the branch has the PR's change committed and reviewed. Do not push: the next phase is `pr` in [xan-workflow](../xan-workflow/SKILL.md#1-the-phases). The launcher says which skill each phase uses.
