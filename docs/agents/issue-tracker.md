# Issue tracker: GitHub

Issues and specs for this repo live as GitHub issues. Use the `gh` CLI for all operations.

**Use the REST forms below (`gh api repos/{owner}/{repo}/...`).** The `gh issue ...`, `gh label ...` and `gh pr ...` shortcuts call GitHub's GraphQL API, which Claude's cloud sessions block with an HTTP 403. The REST forms work in cloud sessions and everywhere else.

## Conventions

- **Create an issue**: `gh api repos/{owner}/{repo}/issues -f title="..." -f body="..." -f "labels[]=<label>"`. For a multi-line body, write it to a file and pass `-F body=@path/to/body.md`.
- **Read an issue**: `gh api repos/{owner}/{repo}/issues/<number>` for the title, body, state and labels, then `gh api repos/{owner}/{repo}/issues/<number>/comments --jq '[.[].body]'` for the comments.
- **List issues**: `gh api "repos/{owner}/{repo}/issues?state=open&per_page=100" --jq '[.[] | select(.pull_request | not) | {number, title, body, labels: [.labels[].name]}]'`. Add `&labels=<label>` to filter by label, and change `state` as needed. This endpoint also returns pull requests; the `select` drops them.
- **Comment on an issue**: `gh api repos/{owner}/{repo}/issues/<number>/comments -f body="..."`
- **Apply / remove labels**: `gh api repos/{owner}/{repo}/issues/<number>/labels -f "labels[]=..."` / `gh api -X DELETE repos/{owner}/{repo}/issues/<number>/labels/<label>`
- **Close**: comment first if there is something to say, then `gh api -X PATCH repos/{owner}/{repo}/issues/<number> -f state=closed`
- **Open a pull request**: push the branch, then `gh api repos/{owner}/{repo}/pulls -f title="..." -f head="<branch>" -f base=main -f body="..."`. Put `Closes #<number>` in the body so merging closes the ticket.

`gh` fills in `{owner}` and `{repo}` from `git remote -v` when run inside a clone.

## Pull requests as a triage surface

**PRs as a request surface: no.** _(Set to `yes` if this repo treats external PRs as feature requests; `/triage` reads this flag.)_

When set to `yes`, PRs run through the same labels and states as issues, using the REST equivalents:

- **Read a PR**: `gh api repos/{owner}/{repo}/pulls/<number>`, its comments at `gh api repos/{owner}/{repo}/issues/<number>/comments`, and the diff with `gh api repos/{owner}/{repo}/pulls/<number> -H "Accept: application/vnd.github.diff"`.
- **List external PRs for triage**: `gh api "repos/{owner}/{repo}/pulls?state=open&per_page=100"` then keep only `author_association` of `CONTRIBUTOR`, `FIRST_TIME_CONTRIBUTOR`, or `NONE` (drop `OWNER`/`MEMBER`/`COLLABORATOR`).
- **Comment / label / close**: the issue endpoints above work on a PR's number.

GitHub shares one number space across issues and PRs, so a bare `#42` may be either: `gh api repos/{owner}/{repo}/issues/42` answers for both, and the result has a `pull_request` key when it is a PR.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Run `gh api repos/{owner}/{repo}/issues/<number>`, then fetch its comments.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets.

- **Map**: a single issue labelled `wayfinder:map`, holding the Notes / Decisions-so-far / Fog body. Create it with the issue-creation form above and `-f "labels[]=wayfinder:map"`.
- **Child ticket**: an issue linked to the map as a GitHub sub-issue (`gh api` on the sub-issues endpoint). Where sub-issues aren't enabled, add the child to a task list in the map body and put `Part of #<map>` at the top of the child body. Labels: `wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`). Once claimed, the ticket is assigned to the driving dev.
- **Blocking**: GitHub's **native issue dependencies**, the canonical, UI-visible representation. Add an edge with `gh api --method POST repos/{owner}/{repo}/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`, where `<blocker-db-id>` is the blocker's numeric **database id** (`gh api repos/{owner}/{repo}/issues/<n> --jq .id`, _not_ the `#number` or `node_id`). GitHub reports `issue_dependencies_summary.blocked_by` (open blockers only, the live gate). Where dependencies aren't available, fall back to a `Blocked by: #<n>, #<n>` line at the top of the child body. A ticket is unblocked when every blocker is closed.
- **Frontier query**: list the map's open children (the list form above, scoped to the map's sub-issues / task list), drop any with an open blocker (`issue_dependencies_summary.blocked_by > 0`, or an open issue in the `Blocked by` line) or an assignee; first in map order wins.
- **Claim**: `gh api repos/{owner}/{repo}/issues/<n>/assignees -f "assignees[]=<login>"`, the session's first write.
- **Resolve**: comment with the answer, close the issue, then append a context pointer (gist + link) to the map's Decisions-so-far.
