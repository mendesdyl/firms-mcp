# ADR-0014: Guided Fire Map link sets, and the map's own best-data layers

- **Status:** Accepted
- **Date:** 2026-12-20
- **Supersedes:** [ADR-0011](0011-keyless-scope-typescript-rewrite-standard-data-first.md) §4
  for Fire Map links only. FIRMS API URLs keep standard data first.
- **Refines:** [ADR-0006](0006-firms-fire-map-deep-links.md).
- **ARL linkage:** ARL4-M1 (integrated behaviour checked against the real map).

## Context

The owner tested the server in chat clients and gave feedback up to 2026-12-20:

- A simple question about a past date landed a beginner in Advanced mode, because the
  builder only used Advanced to reach the standard-processing (`_sp`) layers.
- A smoke question about Papua New Guinea got Basic mode, because the model left `mode`
  out. (That link came from the build before PR #34; the model also did not know about the
  smoke view.)
- FIRMS support's answer to "why are there no detections for the Jasper fire on
  2024-07-24?" is the gold standard: the FAQ explanation, then one link per day, each in
  Advanced mode with Time Based coloring, true-color imagery, perimeters and Blue Marble.
  One link answers the question and the others give context.
- The owner pointed out that the layers at the top of each map's layer list already show
  FIRMS's best data. The map's own text says: "FIRMS will always make the 'best' data
  available by default". That means standard data where it exists.

Left as it was, ADR-0011 §4 made the server choose between standard and NRT layers by date
and split periods where the choice changed. That gave more links, a forced Advanced mode,
and layers that no user would pick from the map.

## Decision

1. **`firms_build_fire_map_url` v2.0.0 (breaking)** takes a required `question` kind:
   `overview`, `smoke`, `missing_detections`, `timing`, `next_overpass`, `fire_progress`,
   `detail`, `burned_area`. The model classifies the user's question, since the server
   cannot see it; the server decides the mode and builds the set. The kinds are entries in
   one registry, so more can be added later, and a table of example questions keeps the
   classification guidance and the tests in step.
2. **Mode follows the question.** Basic is the default, including for past dates. Advanced is
   for detailed questions (named satellites, overpass times, orbit tracks, missing
   detections, perimeters). Smoke & Aerosols always wins when smoke, haze, aerosols or air
   quality come up. `mode` stays as an explicit override.
3. **The map's own layers.** Every mode uses the fire layers at the top of the map's list
   (`fire_layers_basic`, or the plain per-satellite layers). `_sp` and `_nrt` layers appear
   only for `processing: "compare"`. The server no longer picks standard or NRT by date
   and no longer splits periods for it. The coverage lookup stays only to leave out
   satellites with no data for the dates (OD-07).
4. **Guided sets.** The result is ordered steps, each with a `title`, a plain-language
   `look_for` and `answers_question` (exactly one is true), plus `faq_entries` for the model
   to quote. Several links are the point: one answers the question, the others give
   context.
5. **Time Based coloring**: `t:tsd` (hours) for links of a day or less and `t:tsd-daily`
   (days, up to 5) for longer ones, on timing questions and where day-by-day views help.
6. **Imagery and perimeters** follow the gold standard: one true-color layer per link,
   Blue Marble basemap, and on the US/Canada map `fire-perimeter` (last 7 days) or
   `fire-perimeter=all` (last 12 months).
7. **Long periods** are split into consecutive links of at most 31 days (the map's limit in
   every mode) in the same mode. The mode never changes to fit.
8. **Tool-built links only.** The server instructions tell the model to give only the links
   the tool returned, unchanged.
9. **FIRMS API URLs are unchanged.** ADR-0011 §4 still governs them: the API's sources are
   separate datasets, not map layers, so standard first still applies.

## Alternatives considered

| Alternative | Why not |
|---|---|
| The model assembles sets: `mode` required, switches for coloring, imagery and orbit tracks, and instructions to call several times | Quality depends on the model following the instructions every time, which is how Smoke mode was missed |
| Ready-made prompts (slash commands) per question type | Users have to pick them, and most will not |
| Keep standard-versus-NRT switching on the map and add the guided sets | More links and Advanced mode for plain questions, for no benefit the map does not already give |

## Consequences

- A beginner's simple question stays in Basic mode; a smoke question always reaches the
  smoke view.
- Tool 2.0.0 and server 0.5.0. Clients that call the tool without `question` get an error
  that lists the valid kinds.
- Fewer rules in the builder: no SP/NRT choice, no splitting by processing, and the notes
  that went with them are removed. The FAQ entry on URT, RT, NRT and standard is cited by
  ID instead.
- The server still cannot find the day detections came back after a gap, because it is
  keyless (ADR-0011 §1). It offers the following days and the orbit tracks and says why.
- Requirement FR-MAP-007 is superseded. FR-MAP-011 to FR-MAP-017 are new.
- Design: [Guided Fire Map link sets](../design/GUIDED_FIRE_MAP_LINKS.md).
