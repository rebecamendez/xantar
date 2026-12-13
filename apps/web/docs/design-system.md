# Design system

Every screen of the web is built from one set of tokens and components, so Xantar looks like one product and a new screen does not start from scratch. This page is how we work on it.

How Xantar looks is not here: our **brand guidelines** (what other teams call a brand guide or style guide) are in Storybook, read from the real code. Run `pnpm storybook` and open [localhost:6006](http://localhost:6006). Its pages show each color, type size and shape with what it is for, and the components with their variants.

Where the tokens and components live, and what keeps them independent: [Architecture: Code](architecture-code.md#design-system). The rules: [repo-web-ui](../../../.claude/rules/repo-web-ui.md).

## How we work

```mermaid
flowchart LR
    subgraph design["Claude Design: try freely"]
        explore["Explore and pick<br/>directions, mockups"]
    end
    subgraph code["The code: source of truth"]
        tokens["Tokens<br/>theme.css"] --> components["Components<br/>Storybook"] --> screens["Screens<br/>web"]
    end
    explore -- "the chosen one" --> tokens
    screens -. "needs a new look" .-> explore
```

- **Explore in a Claude Design artifact.** Trying and throwing away costs nothing there. It starts private: share it from Claude when someone else should give their opinion.
- **The chosen design goes to the code**, the way the diagram shows: a component is added with its story before a screen uses it.
- **From then on, the code wins.** The artifact stays as a sketchbook, linked from the ADR or PR that used it, and nobody keeps it up to date.
- **Not every gap needs a sketch.** A small missing component goes straight from shadcn into Storybook. Only something that needs a new look goes back to Claude Design.

Why Claude Design and not Figma: [Web ADR 0003: Design in Claude, without Figma](adrs/0003-design-in-claude-without-figma.md).

## Sketching a new screen

A sketch has to look like the web from the first draft. Before drawing it:

1. Read the tokens in [theme.css](../src/shared/ui/theme.css) and copy the file into the artifact, so the sketch uses the real colors, type and shapes.
2. Read the components in `shared/ui` and their stories, and build the sketch with them.
3. Mark anything the design system lacks as a new component. It is added to Storybook first, before the screen uses it.
