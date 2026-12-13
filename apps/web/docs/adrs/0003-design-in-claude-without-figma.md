# 0003. Design in Claude, without Figma

- Status: accepted
- Date: 2026-12-13

## Context

The web needs a visual identity, and new screens need a sketch before they are built. The focus of Xantar is the backend and how it is built: the web has to be professional, but simple, with as few tools as it can.

The usual tool is Figma. Today it can work closely with code: its MCP server gives an AI agent the design, Code Connect links its components to ours, and its variables can be synced with tokens through its API. But that is one more tool, one more account and one more copy of the design to keep in sync, with its own setup.

Here the design system already lives in the code: tokens in `theme.css`, components in Storybook. And the person who designs is the same one who builds, together with Claude, which can already sketch from those same tokens.

## Decision

We explore and sketch in Claude Design artifacts, and the code is the only source of truth:

1. One public design document holds the visual identity, with the why behind it, and the sketches of the screens, each marked with its state. New looks and screens are tried there too; a separate artifact only when an exploration needs room of its own, and that one is never kept up to date.
2. Components are never copied into the document: they live in Storybook.
3. A sketch starts from the real tokens and the components that already exist, so it looks like the web from the first draft.
4. The approved design goes to the code: tokens, then components with their stories, then the screen. From then on the sketch is frozen, and the code wins.

How to work with the document, and its link: [Design system](../design-system.md).

We do not use Figma.

## Consequences

- One tool less: nothing to set up or sync. Only the code and the document's unbuilt part are maintained, so the design and the web cannot disagree.
- The sketch already uses the values the code will use, so there is no handoff.
- Fine visual tweaks are made by asking Claude, not by dragging with the mouse: slower for pixel work.
- Artifacts belong to a Claude account and are shared from Claude, not from the repo.
- A designer who works in Figma would have to adapt to this flow, or this decision would be revisited. Coming back would not start from zero: Figma can read our tokens and components through its MCP server and Code Connect.
