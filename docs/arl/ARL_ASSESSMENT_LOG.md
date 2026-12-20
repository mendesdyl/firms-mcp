# ARL Assessment Log

This log applies the NASA Application Readiness Level metric
([reference](ARL_METRIC_REFERENCE.md)) to the FIRMS MCP project. It is **append-only**:
assessments are never edited after they are recorded; corrections are made by adding a
new entry.

**Determination rule (from the NASA document):** *"a project's ARL is determined at any
given time by the highest level for which all milestones preceding it have been completed
in full."* The milestone board below is the single source of truth for that computation.

## Milestone board

Status key: ✅ complete in full (with evidence) · 🟡 in progress · ⬜ not started.
"Commit" is the commit in which the evidence was completed.

| Milestone | Status | Evidence | Completed | Commit |
|---|---|---|---|---|
| ARL1-M1 Ideas for how research results could enhance decision making | ✅ | [Plan §1, §3, §7](../plan/PROJECT_PLAN.md) | 2026-10-09 | `ba18000` |
| ARL1-M2 Baseline support research identified and documented | ✅ | [Data products](../science/DATA_PRODUCTS.md), [References](../research/REFERENCES.md) | 2026-10-09 | `ba18000` |
| ARL2-M1 Independent application components formulated and created | ✅ | Knowledge base (`src/firms_mcp/knowledge/`, `e9c1bfe`); FIRMS API client (`src/firms_mcp/firms/`, `951aa26`); map-link builder (`src/firms_mcp/maplinks/`, `b4bf2b6`); authentication (`src/firms_mcp/auth/`, merge of `feature/oauth-map-key`) | 2026-10-10 | see L-5 |
| ARL2-M2 Decision making activity identified | ✅ | [Decision context §1–§3](../science/DECISION_CONTEXT.md) | 2026-10-09 | `4f832b8` |
| ARL2-M3 Plans to better characterize the decision making activity | ✅ | [Decision context §5](../science/DECISION_CONTEXT.md), [Evaluation plan](../design/EVALUATION.md) | 2026-10-09 | `4f832b8` |
| ARL3-M1 Components tested and validated independently | ✅ | Knowledge base: 52 tests incl. line-by-line FAQ completeness (`e9c1bfe`); API client: 73 tests (`951aa26`); map links: 24 tests mirroring the map's parser, links verified in the real map (`b4bf2b6`); authentication: 34 tests (token codec, step-up, the full connect flow with FIRMS mocked; `feature/oauth-map-key`) | 2026-10-10 | see L-5 |
| ARL3-M2 Detailed characterization of user decision making process | ✅ | [Decision context §3–§4](../science/DECISION_CONTEXT.md) (mechanisms M1–M4, limitations F1–F11; quantitative baseline to be measured by the evaluation) | 2026-10-09 | `4f832b8` |
| ARL3-M3 Convincing case for viability | ✅ | [Viability case](../plan/VIABILITY_CASE.md) (owner review pending; reverts to 🟡 if not accepted) | 2026-10-10 | see L-3 |
| ARL4-M1 Components integrated; technical integration issues worked out | 🟡 | Reopened by L-8 for the TypeScript rewrite. Iteration 1 evidence (Python, `v0-iteration-1`): MCP server composing all four components, integration tests in both protocol eras over in-memory, Streamable HTTP, and stdio, integration issues II-01 … II-16, CI quality gates. Iteration 2 needs the same for the TypeScript server | 2026-10-10 (iteration 1) | see L-7, L-8 |
| ARL4-M2 Organizational and human process issues identified and managed | 🟡 | Reopened by L-8: [Operations and governance](../project/OPERATIONS_AND_GOVERNANCE.md) must be revised for the keyless scope (ADR-0011) and accepted by the owner | 2026-10-10 (iteration 1) | see L-6, L-8 |
| ARL5-M1 Functioning prototype with realistic supporting elements | ⬜ | | | |
| ARL5-M2 Potential to improve decision making articulated | ⬜ | | | |
| ARL6-M1 Beta-tested in simulated operational environment | ⬜ | | | |
| ARL6-M2 Projected improvements demonstrated | ⬜ | | | |
| ARL7-M1 Integrated into end-user's operational environment | ⬜ | | | |
| ARL7-M2 Functionality tested & demonstrated in decision making | ⬜ | | | |
| ARL8-M1 Finalized system tested and proven operational | ⬜ | | | |
| ARL8-M2 Qualified and approved by user | ⬜ | | | |
| ARL8-M3 User documentation and training completed | ⬜ | | | |
| ARL9-M1 Sustained use in decision making context | ⬜ | | | |

**Computed current ARL:** 3 (L-8, 2026-11-02: ARL 1–3 complete; ARL4-M1 and ARL4-M2
reopened for the TypeScript rewrite and keyless scope of iteration 2). ARL3-M3 is recorded
pending the owner's review of the viability case; if it is not accepted, the computed ARL
falls back to 2. The reasoning is explained in the [ARL guide](ARL_GUIDE.md). Updated with each LifeCycle entry below.

---

## Start-of-Project ARL

**Date:** 2026-10-09 · **Assessed by:** implementing agent, for owner approval · **ARL: 1**

Rationale:

- The research base this application depends on is mature and published: the MODIS and
  VIIRS active fire algorithms and their validation (Giglio et al. 2003; Schroeder et al.
  2014, 2016; Csiszar et al. 2006, 2014; Hall et al. 2019), the FIRMS distribution system,
  the FIRMS API, and the FIRMS FAQ. The ARL 1 milestones explicitly count baseline research
  "whether done by the PI's Team or not".
- The application idea — giving AI agents FIRMS data, FIRMS's own documentation, and map
  links through MCP — was articulated by the owner at project start.
- No application component existed, and the decision-making activity had not been
  characterized, so ARL 2 had not been reached.

The ARL 1 milestones are marked 🟡 rather than ✅ because the *documentation* the
milestones require is produced by work packages WP0 and WP1. They are closed in the first
LifeCycle entry that cites the committed evidence.

## Goal ARL

**Goal (End-of-Project) ARL: 7** — *Application Prototype in Partner's Decision Making
(Functionality Demonstrated).*

Rationale and conditions:

1. ARL 1–5 are within the project team's control: they require documentation, working
   software, tests, live validation with a real FIRMS `MAP_KEY`, and an evaluation design.
2. ARL 6 requires external beta testers using the server through real chatbot clients.
3. ARL 7 requires a **partner** — an organization whose operational environment the
   prototype is integrated into (for example a NASA FIRMS / Earthdata channel, or an
   organization operating a public assistant). Risk R9 in the plan covers the case where
   no partner is secured; the fallback End-of-Project ARL would then be 6.
4. ARL 8–9 require partner qualification and sustained operational use. They are planned
   as sustainment beyond this project and are not claimed as goals.

## LifeCycle ARL assessments

*(Append new entries at the bottom. Each entry lists the milestones newly completed, the
evidence, and the computed ARL.)*

### L-0 — 2026-10-09 — Project initialization

- Repository created; plan, ARL reference, and decision-record process committed.
- Milestones newly complete: none yet (ARL 1 evidence in progress).
- Computed ARL: 0 by the strict rule; Start-of-Project ARL recorded as 1 above on the
  basis of external baseline research, pending documentation.

### L-1 — 2026-10-09 — Knowledge base merged (`e9c1bfe`)

- Milestones newly complete: **ARL1-M1**, **ARL1-M2** (plan and baseline research,
  `ba18000`); **ARL2-M2**, **ARL2-M3**, **ARL3-M2** (decision-making characterization and
  evaluation plan, `4f832b8`).
- Milestones in progress: **ARL2-M1** and **ARL3-M1** — the knowledge-base component is
  created and independently validated (52 tests, including a line-by-line completeness
  check against the owner-provided FAQ with 0 missing lines); the API client, map-link
  builder, and authentication components remain.
- Note on ARL3-M2: the characterization documents mechanisms and limitations
  qualitatively. Quantitative baseline performance will be added from the first
  evaluation run (condition A of the evaluation plan); the owner may choose to treat that
  measurement as a precondition for this milestone, in which case it reverts to 🟡.
- **Computed ARL: 1.**

### L-2 — 2026-10-10 — FIRMS API client and map-link builder merged (`951aa26`, `b4bf2b6`)

- Both features were committed while the owner was away, held as tree snapshots, and
  replayed as signed commits and `--no-ff` merges with the owner present (owner decision
  2026-10-10). After the replay, `main`'s tree equals the final snapshot tree
  (`6b52cb0`) exactly; 149 tests pass on `main`.
- Milestones newly complete: none.
- Milestones in progress:
  - **ARL2-M1** — three of the four independent components now exist as separate modules
    with their own design documents and ADRs: knowledge base (ADR-0005), FIRMS API client
    with source catalog, parser, cache, and transaction budget (ADR-0007,
    [design](../design/FIRMS_API_CLIENT.md)), and Fire Map link builder (ADR-0006,
    [design](../design/MAP_LINKS.md)). The authentication component (ADR-0004, WP8) remains.
  - **ARL3-M1** — each of those three components is validated independently: 52, 73, and
    24 tests respectively, all offline (network guard), with the MODIS confidence
    thresholds checked against the MODIS C6/C6.1 user guide and the generated map links
    verified by cold loads in the real global and US/Canada maps. The authentication
    component's tests remain.
- Neither milestone is claimed until the authentication component exists and is tested,
  because the plan (§8, ARL 2) lists the auth module among the components.
- **Computed ARL: 1** (unchanged; ARL 2 awaits ARL2-M1).

### L-3 — 2026-10-10 — Viability case (WP6)

- Milestone newly complete: **ARL3-M3** — [Viability case](../plan/VIABILITY_CASE.md).
  The case fixes nine criteria (V1–V9) before presenting the evidence and rates each as
  demonstrated, supported, or open: three of four components built and tested; a
  feasibility spike against the locked FastMCP 4.1.0 / `mcp` 2.3.0 in both protocol eras,
  in memory and over Streamable HTTP; query costs from FIRMS's own transaction-weight
  formula (a 1° × 1° one-day query with the four default sources is 7 of the 5,000
  transactions allowed per 10 minutes); a mechanism for each baseline failure mode
  F1–F11; a survey of comparable MCP servers (2026-10-10); organizational constraints;
  and four conditions (K1–K4) under which the concept would not be viable.
- The plan names owner review as this milestone's verification. The milestone is recorded
  as complete on submission, as ARL2-M2, ARL2-M3, and ARL3-M2 were in L-1; if the owner
  does not accept the case, a new entry reverts it to 🟡.
- Milestones in progress: ARL2-M1 and ARL3-M1 (authentication component, WP8).
- **Computed ARL: 1** (unchanged; ARL 2 awaits ARL2-M1). Once WP8 completes ARL2-M1 and
  ARL3-M1, all ARL 1–3 milestones will be complete and the computed ARL becomes 3
  (phase gate G1).

### L-4 — 2026-10-10 — MCP server integrated (merge of `feature/mcp-server`, WP7)

- The three existing components are brought together in one MCP server: nine tools
  registered from per-tool manifests (Earthdata MCP layout), three resources, two prompts,
  server instructions (*Orient → Retrieve → Contextualize → Link*), `/health`,
  `/.well-known/ard.json`, and `server.json`. Detection results carry per-source
  summaries, paged records, FIRMS caveat references, the Fire Map disclaimer and FIRMS
  citation verbatim, a reproducing map link, and provenance with the key redacted.
- Verified together, not only separately: 68 new tests (217 in total), including the
  server in the 2026-07-28 and handshake eras (2025-11-25 through the client, 2025-06-18
  through a raw `initialize`), in memory, over Streamable HTTP, and over stdio with the
  real `python -m firms_mcp` process.
- Technical integration issues found and worked out are recorded in the
  [integration issues log](../project/INTEGRATION_ISSUES.md): II-01 … II-08 (five resolved
  or mitigated, one accepted, two open and assigned to WP8 and WP10).
- Milestones in progress: **ARL4-M1** (🟡) — the authentication component is not yet
  built, so it is not yet integrated; **ARL2-M1**, **ARL3-M1** (authentication component,
  WP8). ARL4-M2 starts with WP9.
- **Computed ARL: 1** (unchanged; ARL 2 awaits ARL2-M1).

### L-5 — 2026-10-10 — Authentication merged; phase gate G1 (merge of `feature/oauth-map-key`, WP8)

- The fourth component, authentication (ADR-0004), is built and validated: an OAuth 2.1
  authorization server whose consent step is the "Connect your FIRMS MAP_KEY" page
  (key checked with FIRMS's MAP_KEY status service), Client ID Metadata Documents and
  Dynamic Client Registration, PKCE S256, single-use codes, `iss` on every authorization
  response, JWE access tokens (`dir` + A256GCM, audience-bound) with rotating refresh
  tokens and replay detection, a public-client revocation endpoint, and per-tool step-up
  using the `Mcp-Name` header on 2026-07-28 requests and the JSON-RPC body otherwise.
- Validated independently and together: 34 new tests (251 in total), including the full
  flow from the 401 challenge to a detection request made with the connected key, through
  the FastMCP client in both protocol eras; attacks on the flow (forged CSRF token, missing
  browser binding, unregistered redirect URI, code reuse, wrong PKCE verifier, refresh
  replay, tokens for other audiences or issuers or encrypted with other keys, header
  spoofing) are refused.
- Integration issues II-09 … II-16 were found and worked out (two of them, II-14 and II-15,
  were defects in this work package caught by its own tests and by running the command).
- Milestones newly complete: **ARL2-M1** (all four components exist as separate modules
  with their own design records) and **ARL3-M1** (each validated independently).
- **Phase gate G1 reached: every ARL 1–3 milestone is complete. Computed ARL: 3**
  (*Proof of Application Concept — Viability Established*). Caveat: ARL3-M3 rests on the
  viability case submitted in L-3, whose owner review is pending.
- Milestones in progress: **ARL4-M1** (🟡) — all components are integrated and the
  technical integration issues are worked out except II-08 (lint configuration, WP10);
  **ARL4-M2** starts with WP9.

### L-6 — 2026-10-10 — Operations and governance (WP9)

- Milestone newly complete: **ARL4-M2** — [Operations and governance](../project/OPERATIONS_AND_GOVERNANCE.md).
  Roles; a register of 18 organizational and human-process issues (getting a key,
  transaction limits, third-party handling of keys, the operator key, terms and citation,
  endorsement, knowledge-base governance, map-grammar drift, FIRMS API change, key
  security, support, operations ownership, privacy, licensing, release management,
  dependency churn, accessibility, partnership), each with an owner and a mitigation,
  eight still waiting on an owner decision or an external answer; the data the server
  handles and how long; procedures for deployment, FAQ refresh, catalog checks, token-key
  rotation, incidents, and FIRMS changes; a review cadence.
- The plan names owner review as this milestone's verification; it is recorded on
  submission, as ARL3-M3 was, and reverts if the owner does not accept it.
- Milestones in progress: **ARL4-M1** (🟡), waiting only on integration issue II-08 (WP10).
- **Computed ARL: 3** (unchanged; ARL 4 awaits ARL4-M1).

### L-7 — 2026-10-10 — Packaging and quality gates; phase gate G2 (merge of `feature/packaging-ci`, WP10)

- Integration issue II-08 resolved: the lint exclusion that hid `src/firms_mcp/knowledge`
  is anchored to the content directory and the package's findings are fixed; `ruff check .` and `ruff format --check .` pass on the
  whole repository. Every integration issue in the log is now resolved, mitigated, or
  accepted.
- Quality gates written for CI (lint, format, knowledge-base validation, tests with
  coverage on Python 3.12, 3.13, and 3.14, traceability, wheel contents, container smoke
  test), a container image, release and MCP Registry publication workflows, a pull-request
  checklist, and Dependabot. The full suite was run locally on CPython 3.12.15, 3.13.16,
  and 3.14.6 (252 tests each). The workflows will first run when the repository is
  published (OD-03); the container build has not yet been run locally (Docker daemon not
  running; running-list item WK-16).
- Milestone newly complete: **ARL4-M1** — components integrated and technical integration
  issues worked out (plan §8: server, integration tests, integration issues log).
- **Phase gate G2 reached: every ARL 1–4 milestone is complete. Computed ARL: 4**
  (*Initial Integration & Verification*). Caveat: ARL3-M3 and ARL4-M2 await owner review.
- Next: ARL5-M1 needs the server against the live FIRMS API with a real MAP_KEY and real
  MCP clients (WP11, OD-05); ARL5-M2 needs the projected-impact analysis with numbers from
  the first evaluation run.

### L-8 — 2026-11-02 — Iteration 2: keyless scope and TypeScript rewrite; reassessed to ARL 3

- Iteration 1 is preserved unchanged at branch `archive/iteration-1` and signed tag
  `v0-iteration-1` (`d41a57d`). Its evidence for ARL 1–4 stands as a record of that code.
- The owner decided ([ADR-0011](../decisions/0011-keyless-scope-typescript-rewrite-standard-data-first.md)),
  after a design review on 2026-11-02, to rewrite the server in TypeScript and narrow it
  to knowledge, URL building, and keyless checks; fetching data with a user's MAP_KEY
  moves to a documented extension ([design](../design/EXTENDING_TO_KEYED_DATA.md)).
  The [iteration 1 retrospective](../project/ITERATION_1_RETROSPECTIVE.md) gives the
  reasoning.
- Milestones reopened:
  - **ARL4-M1** — integration must be verified on the TypeScript server that will ship;
    the Python integration tests do not cover it.
  - **ARL4-M2** — the organizational issue register was written for a server that holds
    users' keys and must be revised for the keyless scope, then accepted by the owner.
- Milestones kept: **ARL 1–3**. They concern the application concept and its proof; the
  components were created and validated independently in iteration 1, and the rewrite
  changes the implementation language, not their design or what their tests proved.
  Removing the API client and authentication components does not invalidate the evidence
  for the components that remain. A stricter reading (reopening ARL2-M1 and ARL3-M1 until
  the TypeScript components pass their own tests, giving ARL 1) is set out in the
  [ARL guide §5](ARL_GUIDE.md#5-where-the-project-stands-arl-3) for the owner's review.
- Decided by the owner on 2026-11-02: record the drop to 3 now and return to 4 once the
  TypeScript tests prove the components and their integration, so that the score reflects
  the code that ships.
- **Computed ARL: 3** (*Proof of Application Concept — Viability Established*). Caveat:
  ARL3-M3 still awaits owner review.
- Next: ARL4-M1 (TypeScript integration), ARL4-M2 (revised operations and governance,
  owner review). Goal ARL unchanged (7; fallback 6 without a partner).

### L-9 — 2026-12-20 — Guided Fire Map link sets (`feature/guided-map-links`, WK-32)

- Owner feedback from chat-client testing led to
  [ADR-0014](../decisions/0014-guided-fire-map-link-sets.md): `firms_build_fire_map_url`
  2.0.0 takes a required `question` kind and returns a guided set of links; mode follows the
  question (smoke always wins); map links use the map's own top-of-list layers instead of
  choosing standard or NRT by date. FR-MAP-007 is superseded; FR-MAP-011 … 017 are new.
- Milestones: none reopened or closed. ARL4-M1 (integration verified on the TypeScript server
  against the real map) gains evidence: the layer, `t:` and date behaviour was checked on the
  live map on 2026-12-20 ([MAP_LINKS](../design/MAP_LINKS.md)), and the new requirements carry
  tests. ARL4-M2 is unchanged.
- **Computed ARL: 3** (unchanged). Next: ARL4-M1 and ARL4-M2 as in L-8; live checks of the
  guided sets are recorded in MAP_LINKS "Verification performed" when run.

## Fiscal Year ARL

| Fiscal year | Date assessed | ARL | Notes |
|---|---|---|---|
| FY2027 | due August 2027 | — | — |

## End-of-Project ARL

Not yet assessed.
