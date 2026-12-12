# 0002. Error messages live in the web, by code

- Status: accepted
- Date: 2026-12-12

## Context

Every API refusal carries a stable `code` (`reservation.no_table_available`) and a `detail` meant for logs and developers. The API serves several clients, and an AI assistant reads the MCP message itself. A customer of the web needs a sentence in their own language, and the API does not know which one they read.

## Decision

The web writes every message a person sees, and picks it by `code`:

1. The message of the `code`, if the web has one.
2. Else the message of the HTTP status.
3. Else a generic one.

Messages are in English and Spanish, chosen from the browser's language. `detail` is never shown. A unit test fails if any language has different keys from English.

## Consequences

- The API stays free of translations, and a new language is a new file in the web.
- A new error `code` in the API shows the status message until someone adds its sentence: safe, but generic. Nothing fails the build when a code has no message yet.
- The codes are part of the contract: renaming one in the API silently turns its message into the status one.
