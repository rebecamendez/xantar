---
name: xan-create-ticket
description: 'Use when opening a ticket for Xantar: a feature, a bug or a chore. Interviews the user briefly, fills the repo''s issue template and opens the issue with `gh`. Trigger words: "create ticket", "new ticket", "create issue", "new issue", "open a ticket", "report a bug".'
---

# xan-create-ticket

Turn an idea or a bug into a ticket that follows the repo's issue template. The backlog lives in the GitHub Project and each ticket is an issue (see [CONTRIBUTING](../../../CONTRIBUTING.md#-tickets)).

## 1. Before you start

1. Check that `gh` is available and logged in (`gh auth status`). If it is not, draft the issue anyway and hand the text to the user to paste.
2. Find out whether the ticket comes from a draft card on the board: the user links it or names it, or a draft in `gh project item-list 3 --owner rebecamendez --format json` (content `type` `DraftIssue`) is about the same work. If one may be, ask which. Keep its item id (`PVTI_...`) for step 5 and use its title and body as the starting point of step 2.
3. Read `.github/issue_template.md` now. It is the source of truth for the sections, their order and their placeholders: never rely on a copy in memory, and never copy its structure into this skill.

## 2. Gather what the template asks for

Ask only for what is missing, in the user's words, a couple of questions at a time:

1. What is needed or what fails, and why it matters (who is affected, what improves).
2. If it is a bug: how to reproduce it, what was expected and what happens instead.
3. Acceptance criteria. Prefer Given/When/Then; for tasks with no user-facing behavior, a plain sentence is fine.
4. Only if it adds something: functional rules, technical design, or what is out of scope.

Never invent details. If something is unknown, ask, or leave the optional block out.

## 3. Fill the template

1. Write the title in plain language, a few words, not as a Conventional Commit (that is the PR's title), and without the `feat:` or `tech:` prefix: that is only for a draft card parked in the Backlog, as [CONTRIBUTING](../../../CONTRIBUTING.md#-tickets) says.
2. Replace every `_placeholder_` with real content. For the `AI assistance` line at the end, after a `---` separator, use the model running this session and its version.
3. Uncomment only the optional blocks that have content, and delete the comments that are left.
4. Write the title and the body in English, whatever language the user speaks. Follow the issue and PR rules in [repo-docs](../../rules/repo-docs.md): extremely concise, business language, bullets, no technical detail unless strictly needed.
5. Pick the type (`Feature`, `Bug` or `Task`) and the labels that fit, as [CONTRIBUTING](../../../CONTRIBUTING.md) explains: the type is the kind of work, the labels the topic or area. No label if none fits.

## 4. Draft it

1. Save the draft to `.tmp/issues/<title-in-kebab-case>.md` (git-ignored, so create the folder if it is not there): the title as `# <title>` on the first line, `Labels: <labels>` on the second, `Type: <type>` on the third, a blank line, then the body. If the file already exists, ask before overwriting it.
2. Tell the user the path so they can preview it as Markdown, and stop. Do not create the issue.

## 5. Send it, only when asked

The repo is public, so an issue is visible to everyone. Create it only if the user says so explicitly, e.g. "create it now" or "send it". A plain "create an issue" means write the draft.

1. **From a draft card:** convert the card, never create a second issue next to it. The card keeps its place on the board, and there is nothing left to delete.
   1. Convert it: `gh api graphql -f query='mutation($item:ID!,$repo:ID!){ convertProjectV2DraftIssueItemToIssue(input:{itemId:$item, repositoryId:$repo}){ item{ content{ ... on Issue { number url } } } } }' -f item=<item id> -f repo="$(gh repo view rebecamendez/xantar --json id -q .id)"`. It returns the new issue's number.
   2. Fill it from the draft file: `sed '1,/^$/d' .tmp/issues/<title-in-kebab-case>.md | gh issue edit <N> --title "<title>" --add-label "<labels>" --add-assignee @me --body-file -`, then `gh issue edit <N> --type "<type>"`.
2. **With no draft:** create it from the draft file: `sed '1,/^$/d' .tmp/issues/<title-in-kebab-case>.md | gh issue create --title "<title>" --label "<labels>" --type "<type>" --assignee @me --body-file - --project "Xantar"`, taking the title, labels and type from the header lines. The `sed` drops the header, up to the first blank line, so the body is sent as is. It lands in the Kanban, assigned to whoever creates it. If `--project` fails, add it afterwards with `gh project item-add 3 --owner rebecamendez --url <issue URL>`.
3. If the work starts now, move the card to `In progress`, as [CONTRIBUTING](../../../CONTRIBUTING.md#-tickets) says: `gh project item-edit` with the item id, the project id (`gh project view 3 --owner rebecamendez --format json -q .id`) and the `Status` field and option ids (`gh project field-list 3 --owner rebecamendez --format json`).
4. Report the issue URL and number, and remind that the PR title will carry `(refs #N)` or `(closes #N)`.
