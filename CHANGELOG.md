# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/) for the server and for each tool
([ADR-0010](docs/decisions/0010-branching-commits-and-versioning.md)).

## [Unreleased]

### 0.5.0 (iteration 2): guided Fire Map link sets

- **Breaking:** `firms_build_fire_map_url` 2.0.0 requires a `question` kind (`overview`,
  `smoke`, `missing_detections`, `timing`, `next_overpass`, `fire_progress`, `detail`,
  `burned_area`) and returns a guided set: ordered `links[]` with `step`, `title`, `look_for`
  and `answers_question`, plus `faq_entries`. New inputs `smoke_focus`, `detailed` and
  `processing: "compare"`. Mode follows the question: Basic by default, Advanced for detailed
  questions, Smoke & Aerosols whenever smoke comes up. Server version 0.5.0.
- Map links use the fire layers at the top of the map's own list (the map shows FIRMS's best
  data by default). The standard-versus-NRT choice by date, and the splitting of periods for
  it, are removed from map links; FIRMS API URLs keep standard first
  ([ADR-0014](docs/decisions/0014-guided-fire-map-link-sets.md), superseding ADR-0011 section 4
  for map links; FR-MAP-007 superseded).
- Time Based coloring (`t:tsd` by hours, `t:tsd-daily` by days), true-color imagery and fire
  perimeters on guided links, day-by-day sets, and a 31-day limit per link with splitting.
- When FIRMS's date service cannot be checked and the saved snapshot is used, map links assume
  satellites that were sending data on the snapshot date still are, and say so only when a
  range was extended and the set's dates reach past the snapshot date.
- `npm run desktop` switches the version Claude Desktop runs for testing: the latest release, the
  newest release candidate, `main`, or any branch, tag, or commit (WK-34).
- `CONTEXT.md` glossary (TSD first). The server instructions tell agents to give only links the
  tool returned, unchanged.

### Changed (iteration 2)

- Fire Map links (owner feedback): an area is shown zoomed in, in the middle of the map's visible
  area (left of its menu), instead of the map's area-of-interest box, which could not be turned
  off; views of a place show the detailed borders and roads overlay; questions about smoke get the
  Smoke / Aerosols view with the OMPS Aerosol Index at a regional zoom; links match the map's
  own hash (fire layers sorted, the map's precision) and fire views use the Dark Gray basemap.
  `firms_build_fire_map_url` 1.0.1; server version 0.4.0.

- Removed the iteration-1 Python server, its tests and CI jobs, and `server.json` (kept at
  tag `v0-iteration-1`). The container image is now Node 26. `npm run map-catalog` checks the
  Fire Map layer catalog against the live map.

- Seven keyless `firms_` tools (knowledge search, entries, topics; Fire Map, FIRMS API, and
  KML URL building; source catalog), three resources, and full server instructions. Default
  sensors include Suomi NPP only for dates FIRMS has its data. Server version 0.3.0.

- URL builders in TypeScript, standard data first: FIRMS area API URLs with a `[MAP_KEY]`
  placeholder, split into labelled standard and NRT stretches; Fire Map links that use the
  standard-processing layers for past dates; KML footprint links; coverage from FIRMS's map
  date service with a saved fallback. Adds the VIIRS NOAA-21 standard product and the
  renamed Basic-mode map layer `fire_layers_basic`. Not yet exposed as tools (WK-23).

- Weekly FAQ sync runs from the owner's Mac (`scripts/mac/`), because the FAQ page refuses
  GitHub's runners; the *Knowledge sync* workflow is manual only. Review pull requests list
  the files whose wording changed.

- FAQ sync ported to TypeScript (byte-identical output to iteration 1 on the 2026-11-18
  page), with a guard against implausible parses, a dry-run `check`, the saved page
  snapshot, and FIRMS's missing-data table. A weekly *Knowledge sync* workflow opens a
  review pull request with the change report. The completeness check now follows the
  synced page (ADR-0013). The PyPI and MCP Registry publication workflows were removed
  (ADR-0011 §9).

- Knowledge base ported to TypeScript (`src/knowledge/`): same schemas, hashes, ordering,
  and search ranking as iteration 1 (verified on 26 queries), the FAQ completeness check,
  and `npm run knowledge -- validate | rehash`.

- TypeScript server skeleton on the MCP TypeScript SDK v2 (stdio and stateless Streamable
  HTTP, `/health`), the `defineTool` convention with generated `contracts/tools.json`,
  vitest traceability via `[REQ-<ID>]` test names, and a TypeScript CI job on Node 24 and
  26 (ADR-0012). Requirements reclassified for the keyless scope of ADR-0011. The Python
  server remains until the TypeScript server reaches parity.

### Added (release process)

- `main` is protected: changes arrive through pull requests with passing CI. Version tags
  follow ADR-0010 §5: only the highest exact `vX.Y.Z` tag is the latest release; a tag with
  text after the last number is a prerelease. A *Release* workflow creates the GitHub Release
  for each version tag accordingly. First tag: `v0.4.0`.

### Security

- Dependency updates for published advisories found by `pip-audit` on 2026-11-02: authlib
  1.8.0 → 1.9.2 (PYSEC-2026-4355…4360, CVE-2026-96760, CVE-2026-116672), fastmcp 4.1.0 →
  4.1.5 (GHSA-7xgj-8392-5q4r, GHSA-vqqp-x5qm-5qp4), joserfc 1.7.5 → 1.7.7 (CVE-2026-119284),
  certifi 2026.7.22 → 2026.10.23 (PYSEC-2026-4320). Floors raised to `fastmcp>=4.1.2` and
  `joserfc>=1.7.6`. Also takes the open Dependabot bumps: starlette 1.10.0, pydantic
  2.14.2, pydantic-settings 2.16.2, ruff 0.17.3.

### Added

- Container image (`Dockerfile`), CI on Python 3.12–3.14, release and MCP Registry
  publication workflows, pull-request checklist, Dependabot; testing and releasing guides.
- Operations and governance: roles, organizational issue register, data handled,
  procedures (deployment, FAQ refresh, catalog checks, key rotation, incidents).
- MAP_KEY connect flow for remote use (`firms-mcp http`): OAuth 2.1 authorization server
  with Client ID Metadata Documents and Dynamic Client Registration, PKCE, RFC 9207 `iss`,
  a connect page that checks the key with FIRMS, encrypted (JWE) audience-bound access
  tokens, rotating refresh tokens with replay detection, revocation, and per-tool step-up
  authentication; `firms-mcp keygen` for token keys.
- MCP server (`firms-mcp`, `python -m firms_mcp`) on stdio and Streamable HTTP, serving
  MCP 2026-07-28 and handshake-era clients: nine tools (`search_knowledge`,
  `get_knowledge_entry`, `list_knowledge_topics`, `get_fire_data_sources`,
  `get_data_availability`, `get_fire_detections`, `get_map_key_status`,
  `build_fire_map_link`, `get_fire_footprint_kml_links`) registered from per-tool
  manifests, three resources, two prompts, server instructions, `/health`,
  `/.well-known/ard.json`, and MCP Registry metadata (`server.json`).
- Detection results with per-source summaries, paged records, FIRMS caveats, the Fire Map
  disclaimer and FIRMS citation verbatim, and a reproducing Fire Map link.
- JSON logs on stderr with MAP_KEY redaction; `FIRMS_MCP_HOST`, `FIRMS_MCP_PORT`,
  `FIRMS_MCP_LOG_LEVEL` settings.
- Viability case for the application concept (ARL3-M3), including a survey of comparable
  MCP servers and FIRMS transaction costs for typical queries.
- FIRMS Fire Map link builder (`firms_mcp.maplinks`) for the global and US/Canada maps,
  validated against a snapshot of the map's own layer and mode configuration, with a live
  drift check (`scripts/check_map_catalog.py`).
- FIRMS API client (`firms_mcp.firms`): source catalog, validated areas, async client for
  `area`, `data_availability`, MAP_KEY status, and the public map date service; CSV parsing
  and per-source summaries; response cache with request coalescing; transaction budget
  using FIRMS's displayed weight formula; KML footprint links; stable error codes; MAP_KEY
  redaction in logs and errors.
- Knowledge base (`knowledge/`, `firms_mcp.knowledge`): the complete FIRMS FAQ as 142
  verbatim entries with provenance, 8 verbatim supplements (Fire Map disclaimer, LANCE
  disclaimer and acknowledgments, attribute definitions, FIRMS API pages), deterministic
  search, strict validation, and `validate` / `rehash` / `sync` / `import-page` commands.
  Verified line by line against the owner-provided FAQ text (0 missing lines).
- Decision-making characterization, evaluation plan, 61 machine-readable requirements,
  and a requirements-traceability harness.
- Repository initialized with the ARL-structured project plan, NASA ARL metric reference
  and assessment log, Architecture Decision Records 0001–0010, FIRMS data-products
  baseline, research references (including an analysis of NASA's Earthdata MCP), running
  list, and work summary.

### Changed

- Lint and format checks now cover `src/firms_mcp/knowledge`, which an over-broad
  exclusion had skipped.
- `FIRMS_MCP_KNOWLEDGE_DIRS` is read through the settings, so a value in `.env` now
  applies (it was previously read only from the process environment).
