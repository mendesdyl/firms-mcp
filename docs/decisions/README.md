# Architecture Decision Records

Significant design and scientific-handling decisions are recorded here, one file per
decision, following [ADR-0001](0001-record-architecture-decisions.md). Each record states
the context, the decision, the alternatives that were rejected and why, the consequences,
and which ARL milestones it supports.

| ADR | Title | Status | Date |
|---|---|---|---|
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions | Accepted | 2026-10-09 |
| [0002](0002-follow-nasa-earthdata-mcp-conventions.md) | Follow NASA Earthdata MCP conventions | Superseded in part by ADR-0012 | 2026-10-09 |
| [0003](0003-target-mcp-2026-07-28-with-backward-compatibility.md) | Target MCP 2026-07-28 with backward compatibility | Accepted | 2026-10-09 |
| [0004](0004-authentication-bring-your-own-map-key.md) | Authentication: bring your own FIRMS MAP_KEY | Superseded in part by ADR-0011 | 2026-10-09 |
| [0005](0005-knowledge-base-verbatim-and-extensible.md) | Knowledge base: verbatim, provenance-tracked, extensible | Accepted | 2026-10-09 |
| [0006](0006-firms-fire-map-deep-links.md) | FIRMS Fire Map deep links | Accepted | 2026-10-09 |
| [0007](0007-data-tool-design.md) | Data tool design | Superseded in part by ADR-0011 | 2026-10-09 |
| [0008](0008-testing-and-verification-strategy.md) | Testing and verification strategy | Accepted | 2026-10-09 |
| [0009](0009-interactive-map-via-mcp-apps.md) | Interactive in-client map via MCP Apps | Proposed | 2026-10-09 |
| [0010](0010-branching-commits-and-versioning.md) | Branching, commits, and versioning | Accepted | 2026-10-09 |
| [0011](0011-keyless-scope-typescript-rewrite-standard-data-first.md) | Keyless scope, TypeScript rewrite, standard data first | Accepted; §4 superseded for map links by ADR-0014 | 2026-11-02 |
| [0012](0012-typescript-project-layout-and-tool-contracts.md) | TypeScript project layout and tool contracts | Accepted | 2026-11-18 |
| [0013](0013-faq-completeness-reference-follows-the-synced-page.md) | FAQ completeness reference follows the synced page | Accepted | 2026-11-18 |
| [0014](0014-guided-fire-map-link-sets.md) | Guided Fire Map link sets, and the map's own best-data layers | Accepted | 2026-12-20 |

Statuses: *Proposed* (agreed direction, not yet implemented) → *Accepted* → optionally
*Superseded by ADR-NNNN*. Accepted records are not rewritten; a change of decision is a
new ADR that supersedes the old one.
