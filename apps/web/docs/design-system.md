# Design system

Every screen of the web is built from one set of tokens and components, so Xantar looks like one product and a new screen does not start from scratch. This page is how we work on it.

Xantar's design lives in two places:

- **Storybook is the source of truth** for what is built: the tokens and the components, read from the real code. How to open it: [the web's README](../README.md).
- **[Xantar: design](https://claude.ai/artifact/4Cjkn9J4J1tRemZz7medNG) is where design is decided.** It is a public Claude Design document with the visual identity and its why (values, voice, color, type, illustration) and the sketches of the screens, each marked with its state. New ideas are tried there too. A separate artifact only when an exploration needs room of its own.

This is the only link to the design document in the repo: link to this page instead. Where the tokens and components live in the code: [Architecture: Code](architecture-code.md#design-system). The rules: [repo-web-ui](../../../.claude/rules/repo-web-ui.md).

## How we work

```mermaid
flowchart LR
    doc["Xantar: design<br/>try, sketch, approve"] -- "approved" --> tokens
    subgraph code["The code: source of truth"]
        tokens["Tokens<br/>theme.css"] --> components["Components<br/>Storybook"] --> screens["Screens<br/>web"]
    end
    screens -. "needs a new look" .-> doc
```

- **A sketch moves through three states** in the design document, written at the start of its title: `In design ·`, `Approved ·` and `Built ·`.
- **The approved design goes to the code:** a missing component is added to Storybook with its story before a screen uses it.
- **Once built, the sketch is frozen** and the code wins. Only the identity and the unbuilt screens are kept up to date. A later ticket that changes a built screen gets a new sketch next to it, `In design ·`, and the old one stays as it was built.
- **Not every gap needs a sketch.** A small missing component goes straight into Storybook, as the next section shows.

## The sync point

The document lives outside the repo, so nothing but us notices when it and the web drift apart. A ticket that changes how the web looks or behaves checks it before and after building, in [xan-build-web-ui](../../../.claude/skills/xan-build-web-ui/SKILL.md), and now and then the whole document is audited:

| When                             | Check                                                                                                                                           | If it fails                                                                       |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Before the first line            | The screen has a sketch marked `Approved ·`, with every state the ticket needs, and it already shows what the ticket changes                    | Stop. Sketch it, or bring it up to date, and get it approved before building      |
| Before the PR, after code        | The built screen matches the sketch at phone, tablet and desktop width, and each new piece is in Storybook. The sketch is then marked `Built ·` | Fix the code or the sketch, whichever is wrong, in the same PR, and say which one |
| Tokens or `shared/ui` change     | The identity boards (color, type, logo, illustration, motion) still say what [theme.css](../src/shared/ui/theme.css) and Storybook say          | Update the board in the same PR                                                   |
| Every few tickets, or on request | Each `Built ·` sketch against the running web, and the identity boards against the code: a full audit of the document                           | List the differences, then settle each one as above                               |

A difference found on a screen the ticket does not touch is only reported, never fixed in the same PR: the person decides whether it gets its own PR or session.

A difference found while building is a decision, not a detail: if the code is the better answer, the sketch is updated to match it before it is marked `Built ·`, so the document never describes a screen that does not exist.

Why Claude Design and not Figma: [Web ADR 0003: Design in Claude, without Figma](adrs/0003-design-in-claude-without-figma.md).

## Where a new component comes from

```mermaid
flowchart LR
    need["A new piece"] --> brand{"Brand?"}
    brand -- yes --> doc["Design document"]
    brand -- no --> ready{"shadcn ready<br/>to use?"}
    ready -- yes --> shadcn["shadcn,<br/>fitted to our tokens"]
    ready -- no --> base["Base UI,<br/>with our look"]
    doc & shadcn & base --> sb["Storybook,<br/>with its story"]
```

- **A brand piece** (the logo, a drawing, a pattern) exists in no library: it is drawn from the design document.
- **shadcn ready to use** means it has the piece and the piece works on its own, without each screen adding the wiring, such as `aria-invalid` or the link to an error.
- **A piece with no behavior**, only an element and its look, needs neither library: `ErrorText` is a paragraph with an icon, written as it is.

The two libraries are layers of the same piece:

- **[Base UI](https://base-ui.com)** is the behavior with no look: focus, keyboard, ARIA and state, accessible by default. It is a package, updated with `pnpm`.
- **[shadcn](https://ui.shadcn.com)** is a look on top of Base UI, in Tailwind. It is not a package: its command copies the source into `shared/ui`, so the file is ours to fit and to keep.
- **So both paths end on Base UI.** shadcn saves writing the look; when its look or its parts do not fit, we skip that layer and write ours on Base UI. `Field` is built that way, because shadcn's version left `aria-invalid` and the link to the error to each screen.

## Sketching a new screen

A sketch has to look like the web from the first draft. Before drawing it:

1. Read the identity in the design document and the tokens in [theme.css](../src/shared/ui/theme.css), so the sketch uses the real colors, type and shapes.
2. Read the components in `shared/ui` and their stories, and build the sketch with them.
3. Mark anything the design system lacks as a new component. It is added to Storybook first, before the screen uses it.
4. Draw it once in the design document: a single mobile-first, responsive sketch, shown at desktop width, with no separate mobile version.
5. Render each change locally before publishing it, and show an illustration or an animation first.
6. Mark it approved once it is agreed.
