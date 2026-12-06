# 0001. Trunk-based development with squash merges

- Status: accepted
- Date: 2026-12-05

## Context

One main developer, CI on every change and continuous deployment planned from `main`. We want a linear, readable history, as close as GitHub gets to the fast-forward flow we are used to, where each commit on `main` is one reviewed change.

## Decision

- `main` is the trunk and is always deployable.
- Work happens on short-lived branches (hours, a day at most) merged through a PR with green CI.
- GitHub is configured to allow only **Squash and merge**: no merge commits, no rebase merges. Head branches are deleted after merge.
- The squash commit takes the **PR title** as its message and leaves the body blank, so the PR title must be a valid Conventional Commit. GitHub appends the PR number: `feat(api): book a table over MCP (#2)`.
- Bootstrap exception: until the skeleton and CI are green, commits go straight to `main`.

## Consequences

- History is linear, with one commit per PR, and the PR number links each commit to its review.
- Small commits on the branch help while working and reviewing, but they do not survive the merge: the PR is the atomic unit on `main`, so keep each PR to one responsibility.
- While the repo is private on a free personal account, branch protection rules are not enforced: "no direct pushes to `main`" is a team habit until the repo goes public, when "require PR", "require status checks" and "require linear history" will be turned on.
