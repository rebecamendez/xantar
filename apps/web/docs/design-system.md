# Design system

Every screen of the web is built from one set of tokens and components, so Xantar looks like one product and a new screen does not start from scratch. This page is how we work on it.

Xantar's design lives in two places:

- **Storybook is the source of truth** for what is built: the tokens and the components, read from the real code. Run `pnpm storybook` and open [localhost:6006](http://localhost:6006).
- **[Xantar: design](https://claude.ai/artifact/Xbrp77LfvAkNEkzeUWdEc8) is where design is decided.** It is a public Claude Design document with the visual identity and its why (values, voice, color, type, illustration) and the sketches of the screens, each marked with its state. New ideas are tried there too. A separate artifact only when an exploration needs room of its own.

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

- **A sketch moves through three states** in the design document: in design, approved, built.
- **The approved design goes to the code:** a missing component is added to Storybook with its story before a screen uses it.
- **Once built, the sketch is frozen** and the code wins. Only the identity and the unbuilt screens are kept up to date.
- **Not every gap needs a sketch.** A small missing component goes straight from shadcn into Storybook.

Why Claude Design and not Figma: [Web ADR 0003: Design in Claude, without Figma](adrs/0003-design-in-claude-without-figma.md).

## Sketching a new screen

A sketch has to look like the web from the first draft. Before drawing it:

1. Read the identity in the design document and the tokens in [theme.css](../src/shared/ui/theme.css), so the sketch uses the real colors, type and shapes.
2. Read the components in `shared/ui` and their stories, and build the sketch with them.
3. Mark anything the design system lacks as a new component. It is added to Storybook first, before the screen uses it.
4. Draw it in the design document, and mark it approved once it is agreed.
