---
paths:
  - 'apps/web/src/**/*.tsx'
  - 'apps/web/src/**/*.mdx'
  - 'apps/web/src/index.css'
  - 'apps/web/src/shared/ui/theme.css'
  - 'apps/web/src/shared/i18n/**'
  - 'apps/web/.storybook/**'
---

# repo-web-ui

## Context

The design system lives in Storybook: see [its welcome page](../../apps/web/src/shared/ui/docs/welcome.mdx), [how we design](../../apps/web/docs/design-system.md) and [Architecture: Code](../../apps/web/docs/architecture-code.md#design-system).

- Decided in [Web ADR 0002](../../apps/web/docs/adrs/0002-error-messages-live-in-the-web.md)
- Decided in [ADR 0005 Paginate lists that can grow](../../docs/adrs/0005-paginate-lists-that-can-grow.md)

## Rules

### Components and styles

- [MUST] build every screen only with the components of the design system (`shared/ui`) and its tokens. Something missing is added to the design system first, with its story, never made on the spot in a feature, a page or `app/`. ESLint rejects a raw `<button>`, `<input>`, `<select>` or `<textarea>` outside the atoms. Checked by ESLint. { repo-web-ui.only-the-design-system }
- [MUST] style with tokens (`bg-primary`, `text-muted-foreground`), never a raw color, size or font. A new token goes in `src/shared/ui/theme.css` with a light and a dark value, or in `illustration.css` next to it if only a drawing uses it. { repo-web-ui.tokens }
- [MUST] put a component in the first of these that fits: a feature's `ui/` if it knows the business, a page if it is a whole route, `app/` if only the shell uses it (the layout and its navigation), `shared/ui/molecules/` if it is built from other components, else `shared/ui/atoms/`. { repo-web-ui.where }
- [MUST] start a new atom from shadcn (`pnpm dlx shadcn@latest add <name>`), then fit it to the repo: explicit return types, our own `cn`, tokens only. Build it on Base UI directly when shadcn's version leaves to each screen what Base UI already does, such as linking a field's error. A piece with no behavior, only an element and its look such as `ErrorText`, is written as it is. Check what the command adds to `package.json` before keeping it. A brand piece (the logo, a drawing, a pattern) has no shadcn version: it comes from the design document instead. { repo-web-ui.start-from-shadcn }
- [MUST] take plain props in a component (`{ value, label }`), never a type from the API. { repo-web-ui.own-props }
- [MUST] give every shared component a story titled `Components/<Group>/<Name>`, with one story per variant. { repo-web-ui.stories }
- [SHOULD] add a component to `shared/ui` only when a feature needs it twice. A brand piece lives there even when one screen uses it, so Storybook shows the whole identity. { repo-web-ui.few-and-small }

### Text and languages

- [MUST] write every text a person reads as a key in the locale files, in every language, never in a component. Checked by ESLint. { repo-web-ui.no-hardcoded-text }
- [MUST] show an API error only through `errorMessage`, and never show its `detail`. Add the sentence of a new error `code` in both languages in the same change that the API adds it. { repo-web-ui.error-by-code }
- [MUST] keep the two locale files with the same keys: `es.ts` is typed against `en.ts`. Checked by `tsc` and a unit test. { repo-web-ui.same-keys }

### Accessibility

- [MUST] use semantic elements and labels: a field has a visible label, an error has `role="alert"`, a result has `role="status"`. { repo-web-ui.semantics }

### Lists

- [MUST] load the next page of a paginated list when its end comes into view, and always offer a "Show more" button as well, so a keyboard or screen reader user can ask for it. { repo-web-ui.load-more }
- [MUST] announce what a page adds with `aria-live`, and let a failed page be retried without losing what is shown. { repo-web-ui.load-more-feedback }

### Evidence

- [MUST] give every PR that changes how the web looks or behaves for a person a video in its Evidence section, showing the change working: the one `EVIDENCE=1` records for a test is enough ([Evidence](../../apps/web/docs/architecture-testing.md#evidence)). Say in the Evidence what could not be checked. { repo-web-ui.video-evidence }
