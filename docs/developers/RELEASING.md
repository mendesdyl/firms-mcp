# Versioning and Releasing

> **Nothing is published in iteration 2** ([ADR-0011 §9](../decisions/0011-keyless-scope-typescript-rewrite-standard-data-first.md)):
> no npm package, container registry image, or MCP Registry entry until the owner has spoken
> with FIRMS. The iteration-1 PyPI and MCP Registry workflows and `server.json` remain at tag
> `v0-iteration-1`.

Versioning follows the NASA Earthdata MCP's methodology
([ADR-0010](../decisions/0010-branching-commits-and-versioning.md)): the server and each
tool have their own semantic versions.

## Versions

| What | Where | Major | Minor | Patch |
|---|---|---|---|---|
| Server | `package.json` `version` and `src/version.ts` (a test keeps them equal) | Breaking protocol or framework change, removed tool | New tool, resource, prompt, or feature | Internal change |
| Tool | `version` in its `defineTool(...)` | Removed or renamed parameter or output field | Added parameter or output field | Fix without interface change |
| Knowledge base | Each entry's `retrieved` and `content_sha256` | — | — | Refreshes noted in the changelog |

When a tool's version changes, run `npm run contracts` and update its heading in the
[tool catalog](../design/TOOLS.md) (a test checks it).

## Tags and GitHub Releases

`main` is protected: every change reaches it through a pull request with green CI, the
owner's too ([ADR-0010 §1](../decisions/0010-branching-commits-and-versioning.md)). Version
tags follow ADR-0010 §5:

| Tag | What it is | GitHub Release |
|---|---|---|
| `v0.4.0` (exactly `vMAJOR.MINOR.PATCH`) | A release | Created; marked **latest** only if no higher release tag exists |
| `v0.5.0-rc1`, `v0.5.0-test` (text after the last number) | A prerelease | Created as a prerelease; never latest |
| `v0-iteration-1` | A bookmark, not a version | None |

The *Release* workflow (`.github/workflows/release.yml`) does this when a tag is pushed. It
fails for a release tag that is not on `main`, or whose `package.json` says another version.
The Release holds GitHub's generated notes and source archives; nothing is published
elsewhere (see the note above). For a tag pushed before the workflow existed, start the
workflow by hand from the Actions tab with the tag's name.

## Releasing

1. In a pull request, with the changelog's *Unreleased* section complete: set the version
   (`package.json`, `src/version.ts`, then `npm run contracts`), move *Unreleased* to the
   new version with the date, and commit (signed). The owner merges it.
2. Tag the merge commit on `main` with a signed, annotated tag, and push only that tag:

   ```bash
   git fetch origin && git tag -s vX.Y.Z origin/main -m "vX.Y.Z: <summary>" && git push origin refs/tags/vX.Y.Z
   ```

3. Check the Release the workflow created (latest or prerelease, as the table says).
4. Record the release in the work summary and, if it changes a milestone (for example a
   public endpoint for ARL 5–7), in the ARL log.

Publication needs owner decisions first: the license (OD-01) and, for a remote endpoint,
hosting (OD-02). How the image is built and run: [Configuration](CONFIGURATION.md#container).
