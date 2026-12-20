---
name: xan-follow-pr
description: 'Use when a Xantar PR is open and has to get to the merge: proves it (the Evidence section, with a video if the web changes), checks the ticket''s acceptance criteria on the PR that closes it, marks it ready, handles a red CI and reviewer comments, and cleans up after the merge. Never merges. Trigger words: "follow the pr", "prove the pr", "mark ready", "evidence", "after the merge".'
---

# xan-follow-pr

The `pr` phase of [xan-workflow](../xan-workflow/SKILL.md), after [xan-create-pr](../xan-create-pr/SKILL.md) opens the PR. It takes the PR to the merge. The person merges: this skill never does, and never turns on auto-merge unless asked for that PR ([repo-git](../../rules/repo-git.md)).

## 1. Before you start

1. Find the PR: `gh pr view --json number,title,body,isDraft,labels,headRefOid`. If there is none, open it first with `xan-create-pr`. The ticket is the number at the end of the title: `(refs #N)` or `(closes #N)`.
2. Keep the draft in `.tmp/prs/<branch>.md` as the source of the description: change it there and send it with `sed '1,/^$/d' .tmp/prs/<branch>.md | gh pr edit <N> --body-file -`.
3. By default stop after each step below and ask. With `auto` of [xan-workflow](../xan-workflow/SKILL.md#3-auto-the-unattended-mode), run steps 2 to 4 without stopping.

## 2. Evidence

The ticket holds the criteria and the PR holds the proof of each one: read the Evidence section of the description and, for each check, run it. With the person if it needs their eyes (🧑), or yourself if you can (🤖), and write the proof beside it: output, response or screenshot. Say what you could not check.

If the PR changes how the web looks or behaves ([repo-web-ui.video-evidence](../../rules/repo-web-ui.md)), it needs a video of the change working:

1. Open the PR as a draft first: the description editor needs the PR to exist.
2. Record it for a person to watch, not for a machine: a test run is too fast to follow. Record the real app, driving it with Playwright's `recordVideo` and slowing it down:
   - A viewport tall enough to show the whole change, such as 1100 by 1000, so no button falls below the fold.
   - A visible cursor (a red dot that follows `mousemove`), moved in steps of about 30 before each click, with a pause of 0.7 s before it.
   - A pause of 2 to 3 s after every step, and 3 s at the start and 5 s at the end, so a person can read each state. Aim for 20 to 30 s.
   - Use a reservation or data created for the recording, and look at a few frames (`ffmpeg ... -vf fps=1/3,tile=3x3`) before uploading.

   `EVIDENCE=1` ([Evidence](../../../apps/web/docs/architecture-testing.md#evidence)) is for CI and for debugging, not the video of the PR.

3. Check that the recording shows no token or personal data: the repo is public.
   Then compress it so it fits the upload (10 MB at most, and a raw recording of a minute is often as big): `ffmpeg -i in.webm -c:v libvpx-vp9 -crf 38 -b:v 0 -an out.webm`.
4. `gh` cannot upload attachments, so the browser does it, through the description editor of the PR. With the Chrome tools:
   1. Open the PR, click "Edit description" and find the "Paste, drop, or click to add files" button. It is not a file input, and the real one only exists after a click.
   2. With `javascript_tool`, patch `HTMLInputElement.prototype.click` so that a file input is kept in the page with the id `xan-file-input` instead of opening the picker. Then click the button and `find` that id: it gives a ref that `file_upload` accepts.
   3. Upload the file, wait a few seconds, and read the link GitHub put in the editor's textarea (`https://github.com/user-attachments/assets/...`).
   4. Press "Cancel": the link is already in your hands, and the description is saved from the draft in `.tmp/prs/`, not from the editor.
5. Put the link in the Evidence on its own paragraph, with a blank line before and after, and the text before it ending in `Video:`. GitHub shows a link alone on its line as a video player; inside a sentence or a list line it is only a link.

   ```markdown
   1. 🤖 Used the page against the running API and web
      ✅ What you saw, and what you could not check. Video:

      https://github.com/user-attachments/assets/...
   ```

Uploading is publishing on a public PR: do it when the person asks, or in `auto`.

## 3. Criteria check, only on the PR that closes the ticket

Only if the title ends in `(closes #N)`. Read the criteria (`gh issue view <N> --json body`) and add one last item to the Evidence, restoring the section from the template if it was deleted: each criterion marked ✅ met (with where its proof is), ❌ not met, or ⚠️ changed on the way.

If any is ❌ or ⚠️, warn the person, add the label `needs-attention` and do not mark the PR ready. The person decides: fix the code, or change the criterion in the ticket. Never edit the ticket from here. Once it is settled, remove the label (`gh pr edit <N> --remove-label needs-attention`).

## 4. Mark it ready

Before it, read the description and make sure no `⏳` is left in it (`gh pr view <N> --json body -q .body | grep '⏳'` must print nothing): a check with no proof is not done, and a PR that is merged that way stays unproven. When the Evidence is done, CI is green and no criterion is ❌ or ⚠️, run `gh pr ready`. A PR that is still a draft because the two rounds of the review were used up stays so until its final review is clean ([xan-create-pr](../xan-create-pr/SKILL.md#5-send-it-only-when-asked)) or the person says.

## 5. CI and comments

- **A red CI:** read it with `gh run view <id> --log-failed` and say whether it is the code or the runner (a package that did not download, a job that hung). Fix the code with a new commit. Rerun only what is not the code, and say so: `gh run rerun <id> --failed`.
- **Reviewer comments:** read the threads (`gh pr view <N> --comments`) and fix only what the person says, each fix as its own commit. The person resolves the threads.

## 6. After the merge

The person squashes and merges. Then clean up, and list what you delete first:

1. `git switch main && git pull --ff-only`, and delete the local branch of the PR.
2. Delete the drafts of this work in `.tmp`: the ticket's in `.tmp/issues` and the PR's in `.tmp/prs`.
3. Keep the build log in `.tmp/builds/<branch>.md` and the reports in `.tmp/reviews/<branch>-<round>.md` until the person says to delete them.
4. If the title said `(closes #N)`, check that the ticket is closed.

## 7. Hand off

Done when the PR is merged, its CI is green and its threads are resolved. If the plan has more PRs, the next phase is `build`, from an updated `main`.
