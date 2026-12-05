# 0001. Trunk-based development with rebase-only merges

- Status: accepted
- Date: 2026-12-05

## Context

One main developer, CI on every change and continuous deployment planned from `main`. We want a linear, readable history and small, atomic commits.

## Decision

- `main` is the trunk and is always deployable.
- Work happens on short-lived branches (hours, a day at most) merged through a PR with green CI.
- GitHub is configured to allow only **Rebase and merge**: no merge commits, no squash, so atomic commits survive. Head branches are deleted after merge.
- Bootstrap exception: until the skeleton and CI are green, commits go straight to `main`.

## Consequences

- History is linear and every commit on `main` is meaningful.
- GitHub's rebase merge rewrites commit SHAs, so it is not a true fast-forward. A true fast-forward is only possible locally (`git merge --ff-only`).
- While the repo is private on a free personal account, branch protection rules are not enforced: "no direct pushes to `main`" is a team habit until the repo goes public, when "require PR", "require status checks" and "require linear history" will be turned on.
