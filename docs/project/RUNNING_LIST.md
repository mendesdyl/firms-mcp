# Running List — information to look up and work to do

This is the project's living to-do list. It is updated in the same commit as the work it
describes. Items move from **Open** to **Done** (with the commit or evidence that closed
them); nothing is deleted. Each item has a stable ID so that commits, ADRs, and the
[work summary](WORK_SUMMARY.md) can reference it.

Legend: 🔎 needs research · 🛠 implementation · 📝 documentation · ❓ needs owner decision ·
🔑 needs a real FIRMS MAP_KEY · 🤝 needs an external party

## Open — information to look up

| ID | Item | Why it matters | Blocked by | Status |
|---|---|---|---|---|
| LU-01 | 🔑 Response format of the MAP_KEY status service (`/mapserver/mapkey_status/?MAP_KEY=…`) for a valid key | `get_map_key_status` output schema; consent-page validation | Valid MAP_KEY | Open. Invalid key → HTTP 403, plain text "MAP_KEY is invalid or your have exceeded your transaction/time limit. Please try again later." (observed 2026-10-09) |
| LU-02 | 🔑 How many transactions a multi-day or `world` area request consumes | Rate-limit budgeting, caching policy | Valid MAP_KEY | Partly answered 2026-10-09: the FIRMS area-API page computes the "Mapkey transaction amount" it displays as `ceil(ceil((east−west)/60) × ceil((north−south)/60) × (2 if VIIRS else 0.5) × DAY_RANGE)`. Confirm against the status service with a live key |
| LU-03 | 🔑 Exact CSV headers for every area-API source (VIIRS ×3, MODIS, Landsat, SP variants) | Parser and output schema | Valid MAP_KEY | Open. Expected columns taken from the FIRMS attribute page; confirm live |
| LU-04 | 🔎 When will the `country` / `countries` API endpoints return? | Country queries currently require bounding boxes | FIRMS outage page | Open. Marked "not currently available" on the API page (2026-10-09) |
| LU-05 | 🤝 Confirm the FIRMS Fire Map hash grammar is stable / acceptable to link to | Deep links depend on it | FIRMS team | Open. Grammar derived from the map's own parser and verified in a browser |
| LU-06 | 🤝 FIRMS policy on third-party services using users' MAP_KEYs, and on an operator-wide key | Auth design, terms compliance | Earthdata Support (earthdata-support@nasa.gov, subject "FIRMS") | Open |
| LU-07 | 🔎 Are geostationary (GOES / Meteosat / Himawari) detections available through the area API? | Source catalog completeness | — | Open. Not listed among area-API sources on 2026-10-09; present as map layers |
| LU-09 | 🔎 Which MCP hosts support MCP Apps, CIMD, and mid-session step-up (401 after anonymous use) | Client compatibility matrix | — | Open. Protocol side verified 2026-10-10 with the FastMCP 4.1 client: 2026-07-28 and handshake-era (2025-11-25, 2025-06-18) clients over stdio and Streamable HTTP. Real hosts still to check (WP8, WP11) |
| LU-10 | 🔎 Standard-processing (SP) lag per sensor | Explaining availability to users | — | Open. Map date service (2026-10-09): MODIS SP to 2026-07-31; VIIRS S-NPP SP and NOAA-20 SP to 2026-06-30. On 2026-11-18: MODIS SP to 2026-08-31; VIIRS S-NPP, NOAA-20, and NOAA-21 SP to 2026-07-31. The builders now read these dates live (WK-22) |
| LU-11 | 🔎 Review FIRMS API code examples at `/academy/` | Usage patterns, undocumented parameters | — | Open. Note: the area page's own script also generates `/api/area/html/…` URLs (an HTML output type besides `csv`) |
| LU-13 | 🔎 Cross-check knowledge base against the VIIRS C2 375 m user guide (June 2025) and MODIS C6/6.1 user guide | Supplement content; caveat accuracy | — | In progress: both guides downloaded; confidence semantics verified (MODIS Table 11 thresholds; VIIRS classes 7/8/9) and used by the parser |
| LU-14 | 🤝 Whether FIRMS wants a specific referral parameter on links (currently `utm_source=firms-mcp&utm_medium=mcp`, mirroring Earthdata MCP) | Referral analytics for FIRMS | FIRMS team | Open. Verified that the map loads correctly with these parameters. 2026-11-18: the owner asked whether the parameters could go at the end of the link; after the `#` they become part of the map state, which the map parses and then drops (checked in a browser: `location.search` empty), so FIRMS would never see them. They stay before the `#`, and agents are told to show links as named Markdown links |
| LU-15 | 🔎 FIRMS WMS/WFS services (MAP_KEY-based) for possible image or vector outputs | Future visualization options | — | Open |
| LU-17 | 🤝 Confirm FIRMS is content for third-party use of two undocumented keyless services: the map date service (`/api/map_dates/`) and the missing-data table (`/api/missing_data/?action=fetch_data`) | Iteration 2 chooses SP or NRT from the first and snapshots the second (ADR-0011) | FIRMS team | Open. Missing-data table took 71 s for 169 rows on 2026-11-02 and 8 s on 2026-11-18 |
| LU-18 | 🤝 Ask Earthdata support (earthdata-support@nasa.gov) whether automated, identified fetching of the FIRMS FAQ page (weekly, one request) is acceptable, and whether it can be allowed from GitHub Actions | The page answers GitHub's runners with HTTP 403 (II-28), so the weekly sync depends on the owner's Mac | Earthdata support | Open |

## Open — work to do

| ID | Item | Work package | Status |
|---|---|---|---|
| WK-01 | 📝 Baseline research documents: data products, references | WP1 | In progress |
| WK-02 | 📝 Decision-making characterization and evaluation plan | WP2 | Open |
| WK-03 | 🛠 Knowledge base: verbatim FAQ ingestion, supplements, loader, search, refresh script, completeness test | WP3 | Done on `feature/knowledge-base` (see Done) |
| WK-04 | 🛠 FIRMS API client, source catalog, CSV normalizer, caching, rate-limit guard | WP4 | Done on `feature/firms-api-client` (see Done) |
| WK-05 | 🛠 Map link builder and layer catalog snapshot with refresh/verification script | WP5 | Done on `feature/map-links` (see Done) |
| WK-06 | 📝 Viability case | WP6 | Done (see Done) |
| WK-07 | 🛠 MCP server: tools, resources, prompts, instructions, health, `server.json`, `ard.json` | WP7 | Done on `feature/mcp-server` (snapshot queued for signing; see Done) |
| WK-08 | 🛠 Auth: env var, OAuth 2.1 MAP_KEY connect flow (CIMD + DCR), encrypted tokens, step-up | WP8 | Done on `feature/oauth-map-key` (snapshot queued for signing; see Done) |
| WK-09 | 📝 Operations & governance; integration issues log | WP9 | Done (snapshot queued for signing; see Done) |
| WK-10 | 🛠 Container image, GitHub Actions CI, MCP Registry metadata | WP10 | Done on `feature/packaging-ci` (snapshot queued for signing; see Done) |
| WK-11 | 🛠 Evaluation harness and live validation | WP11 | Open; continues in iteration 2 against the TypeScript server (`feature/evaluation`, Python). Since WK-30 removed `pyproject.toml`, the harness needs its own project file (for example `evaluation/pyproject.toml`) |
| WK-12 | 🛠 MCP Apps in-client map with time animation | WP12 | Wish list; depends on option C ([design](../design/EXTENDING_TO_KEYED_DATA.md)) |
| WK-13 | 📝 Consumer user guide for Claude.ai, ChatGPT, Claude Code, Cursor, VS Code | WP7/WP8 | Open |
| WK-14 | 🛠 Bring WP3–WP5 modules in line with `ruff` 0.17 (4 files to reformat, 9 lint findings) and anchor the `knowledge` lint exclusion, which also hides `src/firms_mcp/knowledge` (integration issue II-08) | WP10 | Done (II-08 resolved) |
| WK-15 | 🛠 Per-tool step-up must parse the JSON-RPC body for handshake-era requests, which carry no `Mcp-Name` header (integration issue II-06) | WP8 | Done (II-06 resolved) |
| WK-18 | 📝 Iteration 2 documents: iteration 1 retrospective, ADR-0011, extending to keyed data (option C), ARL guide, ARL reassessment L-8 | Iteration 2 | Done: PR #12, merged 2026-11-18 (`4ba88bc`) |
| WK-19 | 🛠 TypeScript project setup: Node LTS, MCP TS SDK v2, vitest with `[REQ-…]` traceability, requirements reclassified (`deferred`), CI; ADR on the per-tool manifest layout | Iteration 2 | Done: PR #22, merged 2026-11-18 (`36da379`) |
| WK-20 | 🛠 Knowledge loader and search in TypeScript, with the line-by-line FAQ completeness test | Iteration 2 | Done: PR #26, merged 2026-11-18 (`12fb50f`) |
| WK-21 | 🛠 FAQ sync ported to TypeScript; weekly sync pull request with change report; missing-data snapshot; deploy-time check; documented off switch | Iteration 2 | Done: PR #27 (`2fa2a98`) and fix PR #28 (`ea74802`), merged 2026-11-18; first sync pull request #29 |
| WK-22 | 🛠 URL builders: Fire Map (SP layers first), FIRMS API (SP-first selection, `[MAP_KEY]` placeholder, limitations), KML | Iteration 2 | Done: PR #31, merged 2026-11-18 (`5a30924`) |
| WK-29 | 🛠 Port the Fire Map catalog check to TypeScript (`scripts/check_map_catalog.py` reads the Python catalog, and the page no longer names the bundle in a quoted attribute) so layer renames such as II-29 are caught | Iteration 2 | Done on `feature/remove-python` (WK-30): `npm run map-catalog`; run 2026-11-18, nothing added or missing |
| WK-23 | 🛠 Seven `firms_` tools, resources, and server instructions (inform-don't-conclude, SP-first, KML gating, key reminder) | Iteration 2 | Done: PR #32, merged 2026-11-18 (`8354556`) |
| WK-30 | 🛠 Remove the Python server, its tests, and its CI jobs now that the TypeScript server covers the keyless scope (ADR-0012 §6); keep the Python `evaluation/` harness (ADR-0011 §8) | Iteration 2 | Done: PR #33, merged 2026-11-18 (`6b92d47`): Python package, tests, CI jobs, `pyproject.toml`, `uv.lock`, `server.json` removed; Node container; developer docs rewritten |
| WK-31 | 🛠 Owner feedback on Fire Map links (2026-11-18): no gray area-of-interest box, smoke questions get the Smoke / Aerosols view with the OMPS Aerosol Index, links match the map's own hash (layer order, precision, Dark Gray basemap) | Iteration 2 | Built on `feature/map-link-feedback` (FR-MAP-008 … 010, II-33); pull request pending owner review |
| WK-32 | 🛠 Guided Fire Map link sets (owner feedback 2026-12-20): required `question` kind, mode follows the question, the map's own top-of-list layers, Time Based coloring, imagery and perimeters, day-by-day sets, 31-day split, ADR-0014, glossary (`CONTEXT.md`) | Iteration 2 | Done: PR #44 (FR-MAP-011 … 017; FR-MAP-007 superseded; tool 2.0.0, server 0.5.0) |
| WK-24 | 📝 Self-hosting guide: Claude Desktop and Claude Code in full; Codex, opencode, and other agents in outline; what public use would need | Iteration 2 | Open |
| WK-25 | 📝 Revise operations and governance for the keyless scope (ARL4-M2) | Iteration 2 | Open |
| WK-33 | 🛠 Release process (owner request 2026-12-20): protect `main` (pull requests only, CI required, no admin bypass), the latest-tag rule (only the highest exact `vX.Y.Z` is latest; suffixed tags are prereleases), and a first version tag | Iteration 2 | `main` protected and signed tag `v0.4.0` pushed at `0f7c5da` on 2026-12-20 (the owner chose it over `v0.1.0`: the code there is 0.4.0). Release workflow and ADR-0010 §5 (PRJ-003) merged in PR #43 on 2026-12-22 |
| WK-34 | 🛠 Switch the version Claude Desktop runs for testing (owner request 2026-12-22): latest release, release candidate, `main`, or any branch (`npm run desktop`) | Iteration 2 | Done: PR #44, with a [guide](../developers/TESTING_IN_CLAUDE_DESKTOP.md) |

## Decisions needed from the owner

| ID | Decision | Current default | Status |
|---|---|---|---|
| OD-01 | ❓ License | Apache-2.0 (provisional) | Open |
| OD-02 | ❓ Hosting target for the public remote endpoint | Container image, host-agnostic; options documented | Open |
| OD-03 | ❓ Create a public GitHub repository, and its name | Public repository `github.com/mendesdyl/firms-mcp`. `server.json` uses the registry name `io.github.mendesdyl/firms-mcp`; the registry requires the name's namespace to match the publishing account | Decided 2026-10-12: the owner created the public repository `mendesdyl/firms-mcp`, and `main` was pushed to it |
| OD-04 | ❓ Allow an operator-wide MAP_KEY for anonymous users on a public deployment | Disabled by default | Open |
| OD-05 | 🔑 Provide a FIRMS MAP_KEY locally (in `.env`, never in chat) to run live validation | Live tests skip without it | Open |
| OD-06 | ❓ Allow GitHub Actions to open pull requests (Settings → Actions → General → Workflow permissions → "Allow GitHub Actions to create and approve pull requests") so the weekly knowledge sync can open its review pull request | Off (checked 2026-11-18) | Decided 2026-11-18: the owner turned it on. Since II-28 the weekly sync runs from the owner's Mac; the setting still lets the manual workflow open its pull request |
| OD-07 | ❓ Default sensors once Suomi NPP data stopped (2026-11-02) | — | Decided 2026-11-18: keep Suomi NPP as a default sensor only for the dates FIRMS has its data; otherwise NOAA-20 (with the other defaults) covers them (FR-URL-005) |

## Pending signed commits

Commits are signed through the owner's 1Password SSH key. While the owner is away, each
finished feature is snapshotted as a git tree (`git write-tree`, pinned at
`refs/snapshots/<NN>-<wp>`) with its commit and merge messages, and replayed as signed
commits and `--no-ff` merges when the owner is back to approve (owner decision,
2026-10-10).

| Order | Branch | Snapshot ref | Status |
|---|---|---|---|
| 01 | `feature/firms-api-client` (WP4) | `refs/snapshots/01-wp4` | Done 2026-10-10: signed `c227ee3`, merged `951aa26` |
| 02 | `feature/map-links` (WP5) | `refs/snapshots/02-wp5` | Done 2026-10-10: signed `bf810b1`, merged `b4bf2b6`; `main` tree equals the snapshot tree |
| 03 | `feature/mcp-server` (WP7) | `refs/snapshots/03-wp7` | Done 2026-10-12: signed `569ca42`, merged `5a502fb` |
| 04 | `feature/oauth-map-key` (WP8) | `refs/snapshots/04-wp8` | Done 2026-10-12: signed `e5f3223`, merged `109c1ae` |
| 05 | `main` (WP9, documentation) | `refs/snapshots/05-wp9` | Done 2026-10-12: signed `0f42412` |
| 06 | `feature/packaging-ci` (WP10) | `refs/snapshots/06-wp10` | Done 2026-10-12: signed `f1f5c9f`, merged `d126779`; `main` tree equals the snapshot tree |

The owner stepped away on 2026-10-10 and asked for later work to be batched; entries from
03 on follow the snapshot procedure above. The queue is empty as of 2026-10-12.

## Done

| ID | Item | Closed by |
|---|---|---|
| LU-00a | Read the ARL metric document in full | Transcribed in [ARL reference](../arl/ARL_METRIC_REFERENCE.md) |
| LU-00b | Study NASA Earthdata MCP (`nasa/earthdata-mcp` @ `b071caf`) | [References § Earthdata MCP](../research/REFERENCES.md#nasa-earthdata-mcp) |
| LU-00c | Identify the current MCP specification and SDK versions | MCP 2026-07-28; `mcp` 2.3.0; `fastmcp` 4.1.0 — [ADR-0003](../decisions/0003-target-mcp-2026-07-28-with-backward-compatibility.md) |
| LU-00d | Determine the FIRMS Fire Map URL grammar | Derived from the map's parser (bundle `firms_map.927094f8.js`) and verified in a browser — [ADR-0006](../decisions/0006-firms-fire-map-deep-links.md) |
| LU-00e | Current FIRMS API endpoints, sources, and limits | API v4.1.16; `DAY_RANGE` 1–5; 5,000 transactions / 10 min — [Data products](../science/DATA_PRODUCTS.md) |
| LU-12 | Full text of the LANCE disclaimer | Imported verbatim as `supplement.disclaimers.lance-disclaimer` (and acknowledgments) |
| LU-16 | MAP_KEY format | FIRMS pages validate a MAP_KEY as 32 alphanumeric characters (`/api/map_key/` checks `^[0-9a-z]+$`, the area page checks case-insensitively) and check status at `/mapserver/mapkey_status/?MAP_KEY=…` |
| WK-03 | Knowledge base (WP3) | 150 entries (142 FAQ + 8 supplements); completeness 0 missing lines; 52 tests — merge of `feature/knowledge-base` |
| LU-08 | US/Canada map hash compatibility | Verified 2026-10-10: `/usfs/map/` honours the same grammar and layer IDs (270 layers; minimum zoom 4) |
| WK-05 | Fire Map link builder (WP5) | `firms_mcp.maplinks` + catalog snapshot + `scripts/check_map_catalog.py`; generated links verified in the real map; 149 tests |
| WK-04 | FIRMS API client (WP4) | `firms_mcp.firms`: catalog, client, parser, summaries, cache, budget, KML links, redaction; 125 tests — merge of `feature/firms-api-client` |
| WK-06 | Viability case (WP6) | [Viability case](../plan/VIABILITY_CASE.md); ARL3-M3 recorded in L-3, owner review pending |
| WK-07 | MCP server (WP7) | `firms_mcp.server` + nine manifest-defined tools, resources, prompts, instructions, `/health`, `/.well-known/ard.json`, `server.json`; [tool catalog](../design/TOOLS.md), [architecture](../design/ARCHITECTURE.md), [integration issues](INTEGRATION_ISSUES.md); 217 tests — `feature/mcp-server` |
| WK-08 | Authentication (WP8) | `firms_mcp.auth`: MAP_KEY connect flow (CIMD + DCR, PKCE, `iss`, JWE tokens, refresh rotation with replay detection, revocation), step-up middleware, `firms-mcp keygen`; [Authentication](../design/AUTHENTICATION.md); 251 tests — `feature/oauth-map-key` |
| WK-09 | Operations and governance (WP9) | [Operations and governance](OPERATIONS_AND_GOVERNANCE.md) (ARL4-M2, owner review pending); [integration issues log](INTEGRATION_ISSUES.md) started in WP7 |
| WK-10 | Packaging and CI (WP10) | `Dockerfile`, `.github/workflows/` (CI on Python 3.12–3.14, release to PyPI, MCP Registry publication), PR template, Dependabot, `mcp-name` marker; [Testing](../developers/TESTING.md), [Versioning and releasing](../developers/RELEASING.md); 252 tests pass on CPython 3.12.15, 3.13.16, 3.14.6 — `feature/packaging-ci` |
| WK-14 | Lint and format clean across the repository (II-08) | `feature/packaging-ci` |
| WK-16 | Build and run the container image | 2026-10-12, Docker 29.8.2, built from `refs/snapshots/06-wp10`: image builds; runs as user `firms`; `/health` reports 9 tools and 150 knowledge entries; `/.well-known/ard.json` and the protected-resource metadata are served; an MCP client over Streamable HTTP lists the nine tools and calls `search_knowledge` and `build_fire_map_link` successfully |
| WK-17 | Security dependency updates (2026-11-02): `pip-audit` found 13 advisories in authlib, certifi, fastmcp, joserfc; all fixed, plus Dependabot PRs #2, #5–#8 folded in | `chore/security-updates`; 252 tests pass, ruff clean, `pip-audit` reports no known vulnerabilities |
| WK-26 | Iteration 1 preserved: branch `archive/iteration-1` and signed tag `v0-iteration-1` at `d41a57d`, pushed 2026-11-02; seven merged local branches deleted | 2026-11-02 |
| WK-27 | 🛠 Weekly FAQ sync from the owner's Mac (LaunchAgent + runner script); manual-only GitHub workflow; generated review description | Iteration 2 | Done (PR #30). Not installed: the owner will install it on their work Mac ([setup](OPERATIONS_AND_GOVERNANCE.md#setting-up-the-weekly-sync-on-a-mac)) |
| WK-28 | 🔧 Owner: install the weekly FAQ sync on the work Mac and run it once (`scripts/mac/install-knowledge-sync.sh`) | Iteration 2 | Open |
