# Work Summary

A task-by-task account of the work done, what it produced, and which ARL milestones and
requirements it supports. It is updated with every merge to `main`
([ADR-0010](../decisions/0010-branching-commits-and-versioning.md)). For open items see the
[running list](RUNNING_LIST.md); for readiness status see the
[ARL assessment log](../arl/ARL_ASSESSMENT_LOG.md).

## Task index

| # | Task (from the owner's request) | Where it is accomplished | Status |
|---|---|---|---|
| T1 | Build an MCP layer on top of the existing FIRMS API | WP4 ([FIRMS API client](../design/FIRMS_API_CLIENT.md)), WP7 — `src/firms_mcp/` | In progress (client done) |
| T2 | Keep the FIRMS auth model (MAP_KEY) but make connecting easy from a public chatbot | [ADR-0004](../decisions/0004-authentication-bring-your-own-map-key.md), WP8 | Designed |
| T3 | Use the most current MCP standard and enterprise practice | [ADR-0003](../decisions/0003-target-mcp-2026-07-28-with-backward-compatibility.md) | Designed |
| T4 | Plan the orchestration of the project | [Project plan](../plan/PROJECT_PLAN.md) | Done (v1.0) |
| T5 | Follow the NASA ARL metric 100 % and document it | [ARL reference](../arl/ARL_METRIC_REFERENCE.md), [ARL log](../arl/ARL_ASSESSMENT_LOG.md), plan §8 | Ongoing |
| T6 | Traditional README linking to project info and to scientific and design documentation | [README](../../README.md) | Ongoing |
| T7 | Git repository from the start; incremental commits; branches for bigger changes | [ADR-0010](../decisions/0010-branching-commits-and-versioning.md) | Ongoing |
| T8 | Running list of information to look up and work on | [Running list](RUNNING_LIST.md) | Ongoing |
| T9 | Summary of work per task | This document | Ongoing |
| T10 | Tests checking every functionality from the design | [ADR-0008](../decisions/0008-testing-and-verification-strategy.md), [Traceability](TRACEABILITY.md) | Designed |
| T11 | Documentation for the owner, the agent, and others | [Docs index](../README.md) | Ongoing |
| T12 | Follow the Earthdata MCP design | [ADR-0002](../decisions/0002-follow-nasa-earthdata-mcp-conventions.md), [References §2](../research/REFERENCES.md#nasa-earthdata-mcp) | Designed |
| T13 | Include all FIRMS FAQs, not boiled down, with a mechanism to add more | [ADR-0005](../decisions/0005-knowledge-base-verbatim-and-extensible.md), [knowledge/](../../knowledge/README.md), [Adding knowledge](../developers/ADDING_KNOWLEDGE.md) | Done (verified: 0 missing lines) |
| T14 | Provide information to the answering agent rather than answer science questions | Plan §4 guiding principle; ADR-0007 | Designed |
| T15 | Link to the FIRMS Fire Map with self-building URLs | [ADR-0006](../decisions/0006-firms-fire-map-deep-links.md), [Map links design](../design/MAP_LINKS.md), `src/firms_mcp/maplinks/` | Done (links verified in the real map) |
| T16 | Later: map in the client, with animation | [ADR-0009](../decisions/0009-interactive-map-via-mcp-apps.md), WP12 | Proposed |

## Log

### 2026-10-09 — WP0/WP1: research, plan, and decision records (`main`)

**What was done**

- Read the NASA ARL metric in full and transcribed its levels and milestones.
- Studied NASA's Earthdata MCP repository (`b071caf`) and recorded which practices are
  adopted, adapted, or not adopted.
- Established the current MCP revision (2026-07-28) and SDK versions (`mcp` 2.3.0,
  `fastmcp` 4.1.0).
- Surveyed the FIRMS API (v4.1.16): endpoints, sources, `DAY_RANGE` 1–5, the 5,000
  transactions / 10 min limit, error responses for invalid keys, the public map date
  service, and KML footprint downloads.
- Derived the FIRMS Fire Map URL grammar from the map application's own parser and
  verified it with cold page loads, including per-satellite layers (which require
  `m:advanced`), historical date ranges, area-of-interest boxes, and referral parameters.
- Captured the Fire Map disclaimer text and the layer catalog (267 layers).
- Wrote the project plan, ARL reference and assessment log, ten ADRs, the data-products
  baseline, references, and this summary.

**Outputs:** `docs/plan/`, `docs/arl/`, `docs/decisions/`, `docs/science/DATA_PRODUCTS.md`,
`docs/research/REFERENCES.md`, `docs/project/`.

**ARL milestones supported:** ARL1-M1, ARL1-M2.

### 2026-10-09 — WP2: decision-making characterization and traceability (`main`)

**What was done:** characterized the decision-making activity (agent- and person-level),
six personas, four pre-application mechanisms, and eleven baseline failure modes mapped to
FIRMS guidance and to features; wrote the evaluation plan; created 61 machine-readable
requirements, a network guard for tests, and a traceability meta-test and generator.

**Outputs:** [Decision context](../science/DECISION_CONTEXT.md),
[Evaluation plan](../design/EVALUATION.md), [requirements.yaml](requirements.yaml),
[TRACEABILITY.md](TRACEABILITY.md), `tests/conftest.py`, `tests/test_traceability.py`.

**ARL milestones supported:** ARL2-M2, ARL2-M3, ARL3-M2.

### 2026-10-09 — WP3: knowledge base (`feature/knowledge-base`)

**What was done**

- Built `firms_mcp.knowledge`: entry and source models with content hashing, front-matter
  I/O, a strict loader that reports every problem at once, deterministic BM25 search with
  a small synonym table, and maintenance commands (`validate`, `rehash`, `sync`,
  `import-page`).
- Wrote an HTML→Markdown converter that changes form but never wording (links made
  absolute, tables, lists, figures with captions, footnote markers) and used it to
  generate **142 FAQ entries** (137 questions in 15 sections, the preamble, 4 section
  introductions) from the live FAQ page.
- Saved the owner-provided FAQ text verbatim as the reference snapshot and verified the
  knowledge base against it line by line: **0 missing lines**. The one discrepancy found
  along the way was two invisible zero-width spaces in the live HTML; they are now
  removed during conversion and documented.
- Imported 8 supplements verbatim with provenance: the Fire Map disclaimer dialog, the
  LANCE disclaimer and acknowledgments, the MODIS/VIIRS attribute definitions, and the
  FIRMS API pages for `area`, `data_availability`, `map_key`, and `kml_fire_footprints`.
- Found in FIRMS's own page scripts: the MAP_KEY format (32 alphanumerics), the status
  URL, and the transaction-weight formula FIRMS displays (running list LU-02, LU-16).
- Packaged the knowledge base into the wheel.

**Outputs:** `src/firms_mcp/knowledge/`, `knowledge/`, `tests/unit/knowledge/`,
`tests/contract/test_faq_completeness.py`, [Knowledge base design](../design/KNOWLEDGE_BASE.md),
[Adding knowledge](../developers/ADDING_KNOWLEDGE.md).

**Requirements implemented:** FR-KB-001 … FR-KB-009 (FR-KB-010, resources, comes with the
server). **Tests:** 52 passing.

**ARL milestones supported:** ARL2-M1 and ARL3-M1 (knowledge-base component).

### 2026-10-09 — WP4: FIRMS API client (`feature/firms-api-client`)

**What was done**

- `firms_mcp.firms`: the eight-source catalog (with Fire Map layers, map-date keys, KML
  sensors, and the knowledge entries that explain each source); validated bounding boxes;
  an async client for `area`, `data_availability`, MAP_KEY status, and the public map date
  service; a CSV parser for every sensor family with UTC timestamps, documented confidence
  classes, processing level (URT/RT/NRT/SP), and preservation of unknown columns;
  per-source summaries; a TTL/LRU cache with single-flight coalescing; a transaction budget
  using FIRMS's own displayed weight formula; KML footprint links; stable error codes with
  remediation text.
- Verified the MODIS confidence thresholds against the MODIS C6/C6.1 user guide (Table 11)
  and the VIIRS classes against the VIIRS C2 user guide.
- Found and fixed, through tests, that `httpx` logs full request URLs (which contain the
  MAP_KEY) at INFO level: the client now installs log redaction and quiets those loggers.
- Configuration via `pydantic-settings` with `SecretStr`; `.env.example`.

**Outputs:** `src/firms_mcp/firms/`, `src/firms_mcp/config.py`, `src/firms_mcp/redaction.py`,
`tests/unit/firms/`, [FIRMS API client design](../design/FIRMS_API_CLIENT.md),
[Configuration](../developers/CONFIGURATION.md).

**Requirements implemented:** FR-DATA-001 … 004, 007 … 013, SEC-001, FR-AUTH-001.
**Tests:** 125 passing.

**ARL milestones supported:** ARL2-M1 and ARL3-M1 (API client component).

### 2026-10-10 — WP5: FIRMS Fire Map links (`feature/map-links`)

**What was done**

- `firms_mcp.maplinks`: a pure builder for the Fire Map's URL-hash grammar (mode, dates,
  layers, area of interest or center/zoom) on the global and US/Canada maps, with referral
  parameters and a plain-language description of what each link shows.
- A catalog snapshot of the map's configuration (267 layers, 9 modes, 37 modules) drives
  validation: every layer must exist and be available in the chosen mode; per-satellite
  layers switch the link to Advanced mode; a basemap is always included.
- Verified in the browser: builder output loads exactly as described; the US/Canada map
  shares the grammar (minimum zoom 4); global zoom range 1–16.
- `scripts/check_map_catalog.py` detects drift against the live map bundle (no drift on
  2026-10-10).

**Outputs:** `src/firms_mcp/maplinks/`, `scripts/check_map_catalog.py`,
`tests/unit/maplinks/`, [Map links design](../design/MAP_LINKS.md).

**Requirements implemented:** FR-MAP-001 … FR-MAP-006. **Tests:** 149 passing.

**ARL milestones supported:** ARL2-M1 and ARL3-M1 (map-link component).

### 2026-10-10 — Signed replay of WP4 and WP5 (`main`)

**What was done:** with the owner present to approve 1Password signing, the two features
held as tree snapshots were replayed as signed commits and `--no-ff` merges
(`feature/firms-api-client` → `951aa26`, `feature/map-links` → `b4bf2b6`). `main`'s tree
equals the final snapshot tree; 149 tests pass. ARL LifeCycle entry L-2 recorded.

### 2026-10-10 — WP6: viability case (`main`)

**What was done**

- Wrote the [viability case](../plan/VIABILITY_CASE.md) against nine criteria fixed in
  advance (components, integration, FIRMS capacity, credential handling, value,
  alternatives, user effort, organizational constraints, keeping current), each rated
  demonstrated, supported, or open, with the conditions under which the concept would not
  be viable.
- Ran a feasibility spike with the locked FastMCP 4.1.0 / `mcp` 2.3.0: tools with
  structured output, resources, resource templates, prompts, and a custom route work for
  handshake-era (2025-11-25) and 2026-07-28 clients, in memory and over Streamable HTTP;
  2026-07-28 requests carry `Mcp-Method` / `Mcp-Name` headers (used by WP8's step-up).
- Computed query costs with FIRMS's displayed transaction-weight formula and measured
  response sizes (about 400 bytes per detection, 470 bytes per source summary).
- Surveyed comparable MCP servers in the MCP Registry and on the web
  ([References §8](../research/REFERENCES.md#8-comparable-mcp-servers)).

**ARL milestones supported:** ARL3-M3 (recorded in L-3; owner review pending).

### 2026-10-10 — WP7: MCP server (`feature/mcp-server`)

**What was done**

- `firms_mcp.server` assembles a FastMCP 4 server from the three components: nine tools
  registered from per-tool `manifest.json` files (Earthdata MCP layout: manifest,
  Pydantic models, entry function), resources `firms://knowledge/index`,
  `firms://knowledge/{entry_id}`, and `firms://sources`, prompts
  `investigate_fire_activity` and `explain_detection`, server instructions defining
  *Orient → Retrieve → Contextualize → Link*, `/health`, `/.well-known/ard.json`, and
  `server.json` for the MCP Registry. CLI: `firms-mcp` (stdio) and `firms-mcp http`.
- `get_fire_detections` returns per-source summaries, paged records (limit, tool- and
  query-scoped cursor, field selection, sort), an explicit-only confidence filter with
  removed counts, FIRMS caveat references, the Fire Map disclaimer and FIRMS citation
  verbatim from the knowledge base, a map link reproducing the area, UTC days, and
  satellites, and provenance with the key redacted. One failed source does not fail the
  call.
- Tools validate arguments with their own models and return every outcome as structured
  content (`status`, `error_code`, `remediation`), flagged `isError` for errors.
- Credentials: local (stdio) use reads `FIRMS_MAP_KEY`; remote (HTTP) use ignores the
  operator's key unless `FIRMS_MCP_ALLOW_OPERATOR_KEY=true`; malformed keys are rejected
  before any FIRMS call. `FIRMS_MCP_KNOWLEDGE_DIRS` moved into the settings so `.env`
  values apply.
- Tested in both protocol eras, in memory, over Streamable HTTP (in-process ASGI), and
  over stdio with the real process; a raw 2025-06-18 `initialize` is accepted.
- Started the integration issues log (II-01 … II-08).

**Outputs:** `src/firms_mcp/server.py`, `src/firms_mcp/tools/`, `src/firms_mcp/services.py`,
`src/firms_mcp/credentials.py`, `src/firms_mcp/instructions.py`, `src/firms_mcp/prompts.py`,
`src/firms_mcp/resources.py`, `src/firms_mcp/discovery/ard.json`, `server.json`,
[Tool catalog](../design/TOOLS.md), [Architecture](../design/ARCHITECTURE.md),
[Adding a tool](../developers/ADDING_A_TOOL.md),
[Integration issues](INTEGRATION_ISSUES.md).

**Requirements implemented:** FR-KB-010, FR-DATA-005, FR-DATA-006, FR-DATA-014,
FR-MCP-001 … FR-MCP-008, FR-AUTH-002, SEC-002, NFR-001 … NFR-004, DOC-002.
**Tests:** 217 passing (68 new).

**ARL milestones supported:** ARL4-M1 (in progress until authentication is integrated).

### 2026-10-10 — WP8: MAP_KEY connect flow (`feature/oauth-map-key`)

**What was done**

- `firms_mcp.auth.provider.FirmsOAuthProvider` (a FastMCP `OAuthProvider`): clients by
  Client ID Metadata Document (FastMCP's `CIMDClientManager`) or Dynamic Client
  Registration with safe redirect URIs; `/authorize` → a pending authorization and the
  connect page; the key checked with FIRMS's MAP_KEY status service; a single-use code
  returned with `state` and `iss`; PKCE S256 at `/token`; JWE access tokens (`dir` +
  A256GCM, one hour, audience-bound) and rotating refresh tokens with replay detection
  that revokes the family; RFC 7009 revocation for public clients; RFC 8707 resource
  checks.
- The connect page: no scripts, CSP pinned by hash, framing denied, a browser-binding
  cookie and a CSRF token, five attempts, clear messages for malformed, rejected, or
  unverifiable keys, a cancel button, and the "not operated or endorsed by NASA" label.
- `firms_mcp.auth.stepup.StepUpAuth`: 401/403 challenges for tools whose manifest sets
  `require_auth`, from the `Mcp-Name` header on 2026-07-28 requests and the JSON-RPC body
  otherwise; anonymous tools pass through.
- Remote credential resolution reads the connected key from the verified token; the
  operator key applies only to anonymous calls and only when allowed.
- `firms-mcp keygen`; settings for the public URL, token keys, lifetimes, and client
  registration methods.
- Running the command and the tests found eight integration issues (II-09 … II-16), all
  worked out, including two defects in this work package.

**Outputs:** `src/firms_mcp/auth/`, `src/firms_mcp/credentials.py`,
`tests/integration/test_oauth_flow.py`, `tests/unit/test_stepup.py`,
`tests/unit/test_tokens.py`, [Authentication](../design/AUTHENTICATION.md).

**Requirements implemented:** FR-AUTH-003 … FR-AUTH-010, SEC-003, SEC-004.
**Tests:** 251 passing (34 new).

**ARL milestones supported:** ARL2-M1 and ARL3-M1 complete (all four components); phase
gate G1 — computed ARL 3 (L-5), pending the owner's review of the viability case.

### 2026-10-10 — WP9: operations and governance (`main`)

**What was done:** wrote [Operations and governance](OPERATIONS_AND_GOVERNANCE.md): roles
(owner, maintainer, operator, user, NASA FIRMS); a register of 18 organizational and
human-process issues, each with an owner and a mitigation (eight await an owner decision
or an external answer: OD-01 … OD-04, LU-05, LU-06, LU-14, partnership); the data the
server handles and its retention; procedures for deploying, refreshing the FAQ, checking
the map catalog, rotating token keys, handling incidents, and responding to FIRMS changes;
and a review cadence. The technical counterpart, the
[integration issues log](INTEGRATION_ISSUES.md), has been kept since WP7.

**ARL milestones supported:** ARL4-M2 (recorded in L-6; owner review pending).

### 2026-10-10 — WP10: packaging and quality gates (`feature/packaging-ci`)

**What was done**

- Resolved integration issue II-08: anchored the lint exclusion to the `knowledge/`
  content directory (whose Markdown must never be reformatted) so it no longer matches the
  `src/firms_mcp/knowledge` package, and fixed what it had hidden; `ruff check .` and
  `ruff format --check .` pass on the whole repository.
- `Dockerfile` (two stages: uv installs the project as a wheel; slim runtime as an
  unprivileged user; `firms-mcp http` on port 8000 with a health check) and
  `.dockerignore`. Not yet built locally: the Docker daemon was not running (WK-16).
- GitHub Actions: CI (lint, format, knowledge validation, tests with coverage on Python
  3.12, 3.13, and 3.14, traceability, wheel contents, container smoke test including the
  401 challenge), release to PyPI with trusted publishing on `v*` tags, and MCP Registry
  publication by hand (as the Earthdata MCP does); a pull-request checklist; Dependabot.
- `mcp-name` marker in the README for registry verification of the PyPI package, with a
  test that it matches `server.json`.
- Ran the full suite on CPython 3.12.15, 3.13.16, and 3.14.6: 252 tests pass on each
  (NFR-005).
- Developer guides: [Testing](../developers/TESTING.md) and
  [Versioning and releasing](../developers/RELEASING.md).

**ARL milestones supported:** ARL4-M1 complete; phase gate G2 — computed ARL 4 (L-7),
pending the owner's reviews of ARL3-M3 and ARL4-M2.

### 2026-11-02 — Iteration 2 begins: design review, security updates, documents (`feature/iteration-2-docs`)

**What was done**

- Preserved iteration 1 at branch `archive/iteration-1` and signed tag `v0-iteration-1`
  (`d41a57d`).
- Held a design review with the owner that settled iteration 2: a keyless TypeScript
  server (knowledge, URL building, keyless checks), standard data preferred over NRT, a
  reviewed weekly FAQ sync, no registry publishing
  ([ADR-0011](../decisions/0011-keyless-scope-typescript-rewrite-standard-data-first.md)).
- Fixed 13 published dependency advisories found by `pip-audit` (authlib, certifi,
  fastmcp, joserfc) and folded in the open Dependabot updates (#9, merged as `c113feb`).
- Wrote the [iteration 1 retrospective](ITERATION_1_RETROSPECTIVE.md), the design for
  [extending to keyed data](../design/EXTENDING_TO_KEYED_DATA.md), and the
  [ARL guide](../arl/ARL_GUIDE.md); recorded LifeCycle entry L-8 (ARL 4 → 3).

**ARL milestones affected:** ARL4-M1 and ARL4-M2 reopened (L-8).

### 2026-11-18 — WK-19: TypeScript project setup (`feature/ts-setup`)

**What was done**

- Merged the iteration-2 documents (PR #12).
- Set up the TypeScript server beside the Python one
  ([ADR-0012](../decisions/0012-typescript-project-layout-and-tool-contracts.md)): MCP
  TypeScript SDK 2.4, Zod 4, TypeScript 7 (strict), Biome, vitest, Node 24 and 26. A
  server factory with instructions, stdio and stateless Streamable HTTP (localhost by
  default; a public bind requires allowed host names), `/health`, and a `defineTool`
  convention whose Zod schemas generate `contracts/tools.json`. No tools yet; they arrive
  in WK-20 … WK-23.
- Ported requirements traceability to `[REQ-<ID>]` tags in vitest test names; reset
  requirement statuses to describe the TypeScript server (4 implemented, 47 planned, 21
  deferred) and added the 11 iteration-2 requirements from ADR-0011.
- CI: a TypeScript job on Node 24 and 26 (runtime dependency audit, lint, types, tests,
  contracts, traceability, build, stdio smoke test) beside the Python jobs. Dependabot:
  npm with a one-week cooldown.
- Integration issues II-18 … II-21 (one accepted development-only advisory, three
  resolved).

**Requirements implemented (TypeScript):** NFR-001, FR-MCP-001, FR-MCP-006, FR-MCP-007.
**Tests:** 16 TypeScript tests; the 252 Python tests still pass.

**ARL milestones supported:** ARL4-M1 (in progress).

### 2026-11-18 — WK-20: knowledge base in TypeScript (`feature/ts-knowledge`)

**What was done**

- Ported the knowledge base to `src/knowledge/`: entry and source schemas, the content hash
  (identical to Python's: all 150 stored hashes match), front matter, a strict loader that
  lists every problem, the table of contents, ID suggestions, BM25 search with the same
  synonyms and snippets, and the line-by-line completeness check.
- Search parity: iteration 1's results for 26 queries are kept in
  `test/fixtures/search-parity.json`; the TypeScript search returns identical IDs, scores,
  and snippets for all of them.
- `npm run knowledge -- validate | rehash`, and a CI step that validates the knowledge base.
- The loader skips a `knowledge/reference/` directory, reserved for the missing-data
  snapshot (WK-21).

**Requirements implemented (TypeScript):** FR-KB-001 … FR-KB-007, FR-KB-009.
**Tests:** 57 TypeScript tests; the 252 Python tests still pass.

**ARL milestones supported:** ARL4-M1 (in progress); component evidence for ARL3-M1 under
the stricter reading in the ARL guide §5.

### 2026-11-18 — WK-21: FAQ sync in TypeScript and the weekly review pull request (`feature/ts-sync`)

**What was done**

- Ported the FAQ sync (HTML → Markdown converter, page walk, entry writer, change report,
  `import-page`) to `scripts/ts/faq-sync/`, using htmlparser2 in place of BeautifulSoup.
  On the 2026-11-18 page it writes files byte-identical to the Python sync's (fixture:
  hashes of all 143 files and the report); the new front-matter writer reproduces all 150
  existing entry files byte for byte.
- Found that NASA has edited the FAQ since 2026-10-09 (1 question added, 8 answers
  changed, including the URT/RT/NRT vs Standard answer, and a notice about Suomi NPP). The
  changes are not in this pull request; they arrive through the first sync pull request.
- Completeness after NASA's edits: the reference becomes the saved page, read from the DOM
  without the converter ([ADR-0013](../decisions/0013-faq-completeness-reference-follows-the-synced-page.md)).
- Safety: `sync` refuses an implausible parse and writes nothing (FR-KB-012); writes only
  when entries changed.
- Missing-data table: parsed, validated, and saved to `knowledge/reference/missing-data.json`
  (FR-KB-013); unchanged tables keep the earlier copy.
- `check`: a dry run against the live page for deployment.
- The *Knowledge sync* workflow: weekly and on demand, `npm run check`, one rolling review
  pull request, CI dispatched on the branch; how to turn it off is in Operations §4.2.
- Removed the PyPI and MCP Registry publication workflows (II-25).

**Requirements implemented (TypeScript):** FR-KB-008, FR-KB-012, FR-KB-013.
**Tests:** 80 TypeScript tests (2 switch on after the first sync); Python 251 passed, 1
skipped by design.

**ARL milestones supported:** ARL4-M1 (in progress); ARL4-M2 (the review duty and its off
switch are part of the revised operations).

### 2026-11-18 — First FAQ sync and the weekly job on the Mac (`knowledge-sync`, `feature/local-knowledge-sync`)

**What was done**

- First sync run on GitHub: synced correctly but stopped on a test that compared search
  scores with the October content (II-27; fixed in PR #28 with a frozen corpus).
- Second and third runs: the FAQ page answered GitHub's runners with HTTP 403 (II-28).
  Ran the identical sync from the owner's Mac and opened the review pull request #29: 1
  question added, 8 answers changed (including the URT/RT/NRT vs Standard answer and a
  notice that Suomi NPP data production ceased on 2026-11-02), the saved page, and the
  missing-data table.
- Owner decision: run the weekly sync from the Mac. `scripts/mac/knowledge-sync.sh` does
  the workflow's steps in its own worktree of `origin/main`, with a signed commit and a
  macOS notification; `scripts/mac/install-knowledge-sync.sh` schedules it (Mondays 09:00)
  and removes it. The GitHub workflow became manual only. A `pr-body` command writes the
  review description, listing the files whose wording changed.

**ARL milestones supported:** ARL4-M2 (the review duty and how to switch it off).

### 2026-11-18 — WK-22: URL builders, standard data first (`feature/url-builders`)

**What was done**

- Source catalog as language-neutral JSON (`src/sources/sources.json`): five sensors, nine
  API sources with SP first and marked preferred, map layers, map-date keys, KML sensor
  names, knowledge entries, and the 2026-11-18 coverage snapshot.
- Coverage from the keyless map date service with a 10-second timeout; any failure falls
  back to the snapshot and says coverage could not be checked.
- One selection rule shared by every builder: per sensor and day, SP if it covers the day,
  else NRT, else a "no data" note. Area API URLs (five-day chunks, `[MAP_KEY]`, labelled SP
  and NRT stretches, at most 31 days), `data_availability` and MAP_KEY status URLs, related
  FIRMS pages, KML footprint links, and Fire Map links that split where the SP/NRT choice
  changes. Every result carries the fixed limitations statement.
- Live checks on 2026-11-18 found FIRMS had added a VIIRS NOAA-21 standard product (II-30;
  ADR-0011 §4 amended) and renamed the Basic-mode map layer `fires_all` to
  `fire_layers_basic` (II-29). The TypeScript map catalog was refreshed from the live map
  bundle; porting the catalog check is WK-29.
- [URL builders design](../design/URL_BUILDERS.md); [map links design](../design/MAP_LINKS.md)
  updated.

**Requirements implemented (TypeScript):** FR-DATA-002, 008, 010, 011, 015; FR-MAP-001 …
007; FR-URL-001 … 004 (at the builder level; the tools that expose them are WK-23).

**ARL milestones supported:** ARL4-M1 (in progress: components re-verified in TypeScript;
II-29 and II-30 logged).

### 2026-11-18 — WK-23: the seven tools, resources, and server instructions (`feature/tools`)

**What was done**

- Owner decision (OD-07): the default sensors include Suomi NPP only for the dates FIRMS has
  its data (its data stopped on 2026-11-02); NOAA-20 and the other defaults cover the rest.
  Both builders apply it (FR-URL-005); ADR-0011 §4 amended.
- Seven read-only `firms_` tools on the MCP TypeScript SDK: `firms_search_knowledge`,
  `firms_get_knowledge_entry`, `firms_list_knowledge_topics`, `firms_build_fire_map_url`,
  `firms_build_api_url` (area CSV, data_availability, MAP_KEY status, missing data),
  `firms_build_kml_footprint_url`, `firms_list_data_sources`. The three that ask FIRMS's map
  date service are marked open-world. Area requests note days FIRMS lists as missing.
- Resources `firms://knowledge/index`, `firms://knowledge/{entry_id}`, `firms://sources`.
- Full server instructions: safety, workflow, standard data first (FAQ entry cited by ID),
  `[MAP_KEY]` and the transcript reminder, no estimates of unseen data, KML only for GIS
  users, missing data, coordinates and UTC.
- New [tool catalog](../design/TOOLS.md); the iteration-1 catalog moved to
  `TOOLS_ITERATION_1.md`. Server version 0.3.0. II-31 (generated contract vs Biome).
- Checked end to end over stdio against the live map date service.

**Requirements implemented (TypeScript):** FR-URL-005, FR-KB-010, FR-MCP-002, FR-MCP-008,
FR-MCP-009, FR-AUTH-002, SEC-002, NFR-002, NFR-003, NFR-004, DOC-002.

**Next:** WK-30 removes the Python server (ADR-0012 §6).

**ARL milestones supported:** ARL4-M1 (in progress: the TypeScript components integrated
behind the MCP interface).

### 2026-11-18 — WK-30: Python server removed; map catalog check in TypeScript (`feature/remove-python`)

**What was done**

- Removed the iteration-1 Python server from `main` as ADR-0012 §6 planned: `src/firms_mcp/`,
  `tests/`, `pyproject.toml`, `uv.lock`, `.python-version`, the Python CI jobs, the uv
  Dependabot entry, and `server.json` (it described an unpublished PyPI package; FR-MCP-005
  deferred under ADR-0011 §9). Iteration 1 stays at tag `v0-iteration-1`.
- New Node 26 `Dockerfile` (runs as `node`, binds `0.0.0.0` with
  `FIRMS_MCP_ALLOWED_HOSTS` defaulting to local names) and a CI job that builds the image and
  checks `/health` and `tools/list`. Building the image locally exposed II-32 (`yaml` was a
  development dependency but is needed at run time); fixed, with a test, and the rebuilt
  image is healthy and lists the seven tools.
- WK-29: `npm run map-catalog` replaces the Python catalog check and finds the bundle the
  Python check had stopped finding; run on 2026-11-18 with nothing added or missing.
- README, CONTRIBUTING, Architecture, Configuration, Testing, Adding a tool, and Versioning
  and releasing rewritten for the TypeScript server; iteration-1 design documents marked
  retired.

**ARL milestones supported:** ARL4-M1 (one implementation, integrated and tested).

### 2026-11-18 — WK-31: Fire Map link feedback (`feature/map-link-feedback`)

**What was done**

- The owner tested the server in a chat client and gave two links as they would have built
  them in the map. Built links now match both: the Maryland link at the owner's zoom (8.6),
  with its center computed (−76.5, 38.7 against the owner's −76.8, 38.6), and the Saibai Island
  link with the owner's layers and zoom, centered so the island is in the middle of the visible
  map.
- No more gray box (II-33, FR-MAP-008): an area or point goes in the middle of the part of the
  map left in view, left of the map's 380-pixel menu (measured in a 1512 x 860 window), zoomed
  so the place fills it. The map's scale was measured in the browser (plain longitude/latitude,
  256-pixel tiles). Views of a place show the detailed borders and roads overlay (owner: no
  point of reference without it).
- Smoke (FR-MAP-009): mode `smoke` adds the OMPS Aerosol Index (NOAA-20 from 2025-04-28,
  Suomi NPP before) for the last day of the period, written `d:<start>..<end>,<end>` so the
  map shows that day's image, with the map's stretched palette (`=pal-default..squash`, read
  from the map's own hash writer), at zoom 7.1 or wider. The tool description and server
  instructions tell agents to choose it when users ask about smoke, haze, or air quality.
- Map-style links (FR-MAP-010): fire layers sorted as the map writes them, the map's
  coordinate precision, Dark Gray basemap for fire views, Landsat on the US/Canada map.
- Referral parameters stay before the `#`: after it the map drops them (LU-14).
- Both example links were opened in the browser: every layer kept, no box drawn, the smoke
  view on the requested week with the Aerosol Index on.

**ARL milestones supported:** ARL4-M1 (integrated behaviour checked against the real map).

### 2026-12-20 — WK-32: guided Fire Map link sets (`feature/guided-map-links`)

**What was done**

- The owner's chat-client feedback (a Papua New Guinea smoke question that got Basic mode;
  simple past-date questions landing in Advanced mode; FIRMS support's Jasper answer as the
  model) led to [ADR-0014](../decisions/0014-guided-fire-map-link-sets.md) and a
  [design](../design/GUIDED_FIRE_MAP_LINKS.md), approved the same day.
- `firms_build_fire_map_url` 2.0.0 (breaking) takes a required `question` kind and returns a
  guided set: ordered steps with a plain `title`, a `look_for` sentence, one answering step and
  the FAQ entries to quote. Mode follows the question, smoke always wins, and every mode uses
  the map's own top-of-list fire layers, so the standard/NRT choice and splitting are gone from
  map links (API URLs keep standard first).
- Time Based coloring (`t:tsd`, `t:tsd-daily`), true-color imagery, perimeters, a 31-day limit
  with splitting, and day-by-day sets. FR-MAP-007 superseded; FR-MAP-011 … 017 added; `CONTEXT.md`
  glossary started with TSD. Server 0.5.0.

**ARL milestones supported:** ARL4-M1.

### 2026-12-20 — WK-33: release process (`feature/release-tags`)

**What was done**

- `main` protected on GitHub, as the owner chose: pull request required (no approvals; the
  owner works alone), CI checks `TypeScript (Node 24)`, `TypeScript (Node 26)` and
  `Container image` required, branches need not be up to date, no admin bypass, no force
  pushes or deletion. The FAQ sync still works: it opens a pull request from its own branch.
- `main` at `0f7c5da` tagged `v0.4.0` (signed, annotated) before the guided Fire Map links
  merge. The request named `v0.1.0`; the owner chose `v0.4.0` because the code reports 0.4.0
  and 0.1.0 was the iteration-1 Python server.
- The latest-tag rule (ADR-0010 §5, PRJ-003): only the highest exact `vMAJOR.MINOR.PATCH`
  tag is latest; suffixed tags are prereleases; tags like `v0-iteration-1` are not versions.
  A *Release* workflow applies it with GitHub Releases, which the owner asked for.

**ARL milestones supported:** ARL4-M2 (process), ARL8-M3 (maintenance documentation).
