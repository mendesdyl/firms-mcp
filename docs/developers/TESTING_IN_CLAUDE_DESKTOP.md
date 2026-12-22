# Testing in Claude Desktop

How to run this server in Claude Desktop, switch between versions of it, and what to ask.
Automated tests are described in [Testing](TESTING.md).

## Switch versions

Run one of these in the repository's folder, then **quit Claude Desktop completely (⌘Q) and
open it again**.

| To run | Command |
|---|---|
| The latest release (highest `vX.Y.Z` tag) | `npm run desktop -- latest` |
| The newest release candidate (`v0.5.0-rc1`) | `npm run desktop -- rc` |
| `main` as it is on GitHub | `npm run desktop -- main` |
| Any branch, tag, or commit | `npm run desktop -- feature/my-branch` |
| Nothing new: show what is selected | `npm run desktop` |

- Only committed work is built. After new commits on a branch, or a merge to `main`, run the
  command again.
- The checkout and its branch are never touched. Builds go in `firms-mcp-desktop/` beside the
  repository, and the last four are kept, so switching back is instant.
- A version that does not build or start is never selected; the current one stays.

To make a release candidate from the current commit (it works without pushing the tag):

```bash
git tag -s v0.5.0-rc1 -m "v0.5.0-rc1"
```

Real releases are tagged on `main` only: see [Releasing](RELEASING.md).

## Set up once

1. Select a version, for example `npm run desktop -- main`.
2. Run `npm run desktop`. It prints the settings with the right paths for your computer.
3. In Claude Desktop, open Settings > Developer > Edit Config and add the `mcpServers` part to
   what is already in the file:

   ```json
   {
     "mcpServers": {
       "firms": {
         "command": "/opt/homebrew/bin/node",
         "args": ["/path/to/firms-mcp-desktop/current/dist/index.js"]
       }
     }
   }
   ```

4. Quit Claude Desktop completely and open it again.

The entry never changes after that: switching moves `current` to another build.

### The Map Widget

The Map Widget is developed on its own branch in its own folder (a git worktree), so it has
its own entry, which runs that folder's build directly:

```json
"firms-map-widget": {
  "command": "/opt/homebrew/bin/node",
  "args": ["/path/to/firms-mcp-map-widget/dist/index.js"]
}
```

`npm run desktop` does not change it. After a change there, run `npm run build` in that folder
and reopen Claude Desktop, which also caches the widget's page.

**Turn on only one of the two in a chat** (the tools menu under the message box). Both offer
tools with the same names, and the widget's branch still has the older Fire Map link tool.

## What to ask

Start a new chat for each question. Every answer about the map should give links the tool
returned, unchanged, and no link should contain `i:` (the gray box).

### `firms`: guided Fire Map links (0.5.0 and later)

| Ask | What should come back |
|---|---|
| I live in south west Papua New Guinea. How have the fire detections been affecting smoke over the past week? | Smoke / Aerosols mode (`m:smoke`) with the Aerosol Index on; one link for the week, then one per day |
| Why were there no VIIRS detections near Jasper, BC on July 24, 2024, when the fire was burning? | Advanced mode; July 23, 24 and 25, one link each, with that day's satellite imagery and time-since-detection colors; clouds and overpass times explained from the FIRMS FAQ |
| Show me the fires in Maryland in July 2026. | Basic mode, not Advanced; the month in one link, and a second one colored by age |
| When does a satellite next pass over Los Angeles? | Advanced mode; today's orbit tracks |
| Show me how the Palisades fire grew from January 7 to January 20, 2025. | The whole period first, then day by day |
| When was each part of the Palisades fire detected, January 7 to 9, 2025? | Time-since-detection colors over the three days |

For each: Is the answering link clearly the main one? Do the steps say what to look for, in
words a beginner follows? Is it too much?

### `firms-map-widget`: the map in the chat

| Ask | What should come back |
|---|---|
| Show me a map of today's fires around Los Angeles. | A map in the chat with today's detections |
| Show me a map of fires near Jasper, BC, July 22 to 28, 2025. | A past week; ◀ ▶ steps through it |
| Show me a map of smoke over Papua New Guinea for the past week. | The smoke view with the Aerosol Index |

On each map: pan, zoom, step with ◀ ▶, change the basemap, and use *Open in FIRMS*, which should
open the same view on the Fire Map.

## If something is wrong

- **The server is missing or shows an error:** Settings > Developer shows its state. Its log is
  `~/Library/Logs/Claude/mcp-server-firms.log` (or `mcp-server-firms-map-widget.log`) and names
  the version that started.
- **Answers look like the old version:** run `npm run desktop` to see what is selected, then
  quit with ⌘Q. Closing the window is not enough.
