# ADR-0010: Branching, commits, and versioning

- **Status:** Accepted
- **Date:** 2026-10-09; amended 2026-12-20 (WK-33: protected `main`, tags, releases)
- **ARL linkage:** ARL4-M2 (process), ARL8-M3 (maintenance documentation).

## Context

The owner asked for a git repository from the start, incremental commits "when there is
enough to document", and branches for bigger changes. The Earthdata MCP uses decoupled
server and tool versioning.

## Decision

1. **Branches.** `main` is always releasable: tests pass, docs build. Work that adds a
   component or spans several commits is done on `feature/<name>` (or `fix/<name>`,
   `docs/<name>`) and merged with `git merge --no-ff` so the feature remains visible as a
   unit in history.
   *Amended 2026-12-20:* every change, documentation included, reaches `main` through a pull
   request, merged by the owner. GitHub's branch protection enforces it, for the owner too
   (no admin bypass): a pull request is required (no approvals, as the owner works alone);
   the CI checks `TypeScript (Node 24)`, `TypeScript (Node 26)` and `Container image` must
   pass, though the branch need not be up to date with `main`; force pushes and deleting
   `main` are blocked. The FAQ sync is unaffected: it pushes its own `knowledge-sync` branch
   and opens a pull request, and when the *Knowledge sync* workflow opens it, the workflow
   starts CI on that branch, which reports the same checks.
2. **Commits.** [Conventional Commits](https://www.conventionalcommits.org/) (`feat`, `fix`,
   `docs`, `test`, `refactor`, `chore`, `ci`, `build`), imperative subject ≤ 72
   characters, a body explaining *why*, and references to running-list item IDs, ADRs, and
   requirement IDs where relevant. Commits and tags are signed (SSH key held in 1Password);
   signing is never turned off.
3. **Every merge** to `main` updates the [work summary](../project/WORK_SUMMARY.md), the
   [running list](../project/RUNNING_LIST.md), the [changelog](../../CHANGELOG.md), and,
   when milestones change, the [ARL log](../arl/ARL_ASSESSMENT_LOG.md).
4. **Versioning** (as the Earthdata MCP):
   - Server version in `package.json` and `src/version.ts` (SemVer): major for breaking protocol or framework
     changes, minor for new tools or features, patch for internal changes.
   - Tool version in each tool's definition, published in `contracts/tools.json` (SemVer): major for breaking interface changes
     (removed or renamed parameters or output fields), minor for additive changes, patch
     for internal fixes.
   - Knowledge base: each entry carries `retrieved` and `content_sha256`; refreshes are
     noted in the changelog.
5. **Tags and releases.** Releases are tagged on `main` with signed, annotated tags.
   - A **release** tag has exactly the form `vMAJOR.MINOR.PATCH`: three numbers without
     leading zeros and nothing after the last one (`v0.4.0`). It must match the server
     version in `package.json` at that commit.
   - The **latest** version is the highest release tag, compared number by number
     (`v0.10.0` is above `v0.9.9`). Tagging a lower version later (a fix to an older line)
     does not make it latest.
   - A tag that starts like a version but has anything after the last number (`v0.5.0-rc1`,
     `v0.5.0-test`, `v0.5.0.1`) is a **prerelease** and never counts as latest.
   - Other tags (`v0-iteration-1`, which marks the iteration-1 Python server) are bookmarks:
     not versions, never latest.
   - The *Release* workflow (`.github/workflows/release.yml`) applies this rule when a tag
     is pushed: it creates a GitHub Release, marked latest only for the highest release tag,
     marked as a prerelease for suffixed tags, and none for other tags. It refuses a release
     tag that is not on `main` or does not match `package.json`. `scripts/ts/release.ts`
     holds the rule and `test/unit/release.test.ts` tests it (PRJ-003). It can be run by
     hand for a tag pushed before the workflow existed.
   - `v0.4.0` (2026-12-20, `0f7c5da`) is the first release tag. The owner chose it over
     `v0.1.0`, because the code at that commit reports version 0.4.0, while 0.1.0 was the
     iteration-1 Python server's version.

## Consequences

- History reads as a sequence of reviewed features.
- Version numbers tell clients what changed.
- GitHub's "latest release", and tools that follow it, never point at a test or
  candidate build.
- A change to `main` waits for CI, even a one-line documentation fix.
