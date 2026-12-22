# Guided Fire Map Link Sets — Design

Status: approved by the owner on 2026-12-20, with the perimeter and Time Based notes in §5.3; builder check done the same day. Branch `feature/guided-map-links` (from `main`
`0f7c5da`). Builds on [MAP_LINKS.md](MAP_LINKS.md) and [ADR-0006](../decisions/0006-firms-fire-map-deep-links.md);
replaces [ADR-0011 §4](../decisions/0011-keyless-scope-typescript-rewrite-standard-data-first.md)
for Fire Map links only.

## 1. Intent and why

The owner's feedback from chat-client testing (gathered up to 2026-12-20):

- Users with no FIRMS experience get confused when a simple question lands them in Advanced
  mode. The MCP sends them there for every past date, only so that it can pick the
  `SP:` layers.
- Questions about smoke must always open Smoke & Aerosols mode. A Papua New Guinea smoke
  question ("how the fire detections are affecting smoke over the past week") got Basic mode
  and a gray area box.
- FIRMS support's answer to "why are there no detections for the Jasper fire on 2024-07-24?"
  is the gold standard. It gives the cloud-cover and overpass explanation from the FAQ, then
  one link per day. Each link is in Advanced mode with Time Based coloring (`t:tsd`), the
  satellite's true-color imagery, fire perimeters and the Blue Marble basemap. One link
  answers the question, and the others give context.

The support answer's four links, all with `#t:tsd;m:advanced;d:<day>,<day>;l:fires_viirs_noaa21,fire-perimeter,countries,noaa21_crtc,earth;@-117.918,52.689,11.556z` on `/usfs/map/`:

| Day | What the owner says it shows |
|---|---|
| 2024-07-23 | NOAA-21 detections on NOAA-21 imagery, with a large smoke plume to the northeast |
| 2024-07-24 | Most detections from the night overpass (09:45 UTC, cream), far fewer from the day overpass (19:34 UTC, brown), under a thick cloud bank |
| 2024-07-25 | A persistent cloud bank and no detections |
| 2024-08-02 | The first day with detections again (red 21:46 UTC, orange 10:15 UTC, cream 08:35 UTC) |

The MCP should answer every similar question that way. It should give several links, each
with a plain-language step saying what to look for, and mark the one step that answers the
question (the parts of a step split at 31 days share it). The MCP, not the model, builds the set (owner's choice, 2026-12-20), so the answer
does not depend on the model remembering a rule. Leaving `mode` out is how the smoke
question went wrong.

**Where the gray box came from.** The Papua New Guinea answer is from 2026-11-18. Its link
(`#d:7days;l:fire_layers_basic,country-outline,earth;i:142.1,-9.9,143.1,-8.9`) is exactly what
the builder wrote before PR #34 merged on 2026-11-19. That chat's model also didn't know about
Smoke mode. Both problems came from that older build; the current builder never writes `i:`.
This design still adds a rule against hand-written links (§5.6).

## 2. Goals, non-goals, anti-goals

**Goals**

1. Mode follows the question:
   - **Basic** is the default, including for past dates.
   - **Advanced** is for detailed questions:
     - the user names a satellite or sensor;
     - they ask about overpass times, orbit tracks or swaths;
     - they ask why detections are missing (clouds, imagery);
     - they want detection times or day-by-day comparisons;
     - they mention fire perimeters or geostationary satellites.
   - **Smoke & Aerosols** whenever smoke, haze, aerosols or air quality come up. This always
     wins, even over the Advanced triggers.
   - **Burned area** for burn scars.
2. In every mode, fire layers are the ones at the top of the map's layer list. FIRMS says it
   "will always make the 'best' data available by default", meaning standard data where it
   exists. The MCP stops choosing between standard and NRT layers itself.
3. Questions about timing get Time Based coloring (TSD, "time since detection",
   `t:tsd`). It recolors every satellite shown.
4. Satellites: show all of the mode's default satellites. Narrow them only when the user asks
   to. Imagery uses VIIRS NOAA-20 or NOAA-21 true color.
5. Guided sets: the result is ordered steps, each with a short title, a plain-language "what
   to look for" and a link. Exactly one step is marked as the answer; the parts of a step split at 31 days share it.
6. Smoke sets carry the layers that fit the question:
   - always: fires, the OMPS Aerosol Index and true-color imagery;
   - the pyrocumulonimbus Aerosol Index when the user asks about storm clouds made by fire;
   - GOES GeoColor in the Americas when the user asks how smoke moved during the day.
7. A glossary in the repo defines TSD and the other terms this work uses.

**Non-goals**

- Fetching detections. The server stays keyless (ADR-0011 §1), so it cannot find the day
  detections came back, as the Jasper answer's 08/02 link did. It offers the following days
  and the orbit tracks instead, and says why.
- Changing the FIRMS API URL builder. Its standard-first source choice stays as it is (API
  sources are separate datasets, not map layers).
- The Map Widget (separate spike).

**Anti-goals** (failures even if the code works)

- Overwhelming a beginner: jargon in step text, many layers on one link, or Advanced as the
  fallback.
- A link the tool didn't build, or a model editing a link.
- Describing what the map shows. The model has not seen it.
- A set where no step clearly answers the question.

## 3. Constraints

- **Keyless and stateless** (ADR-0011): no fire data, no MAP_KEY.
- **Links look copied from the map.** Segments come in the map's own order, `t:` first, as in
  `#t:tsd;m:advanced;d:…;l:…;@…z`. Precision and framing follow FR-MAP-008, and `i:` is never
  used.
- **Layer availability per mode comes from the catalog** (`src/maplinks/catalog.json`). It
  needs a refresh from the live bundle (`firms_map.ce43488d.js` on 2026-12-20) before
  building.
- **The server cannot see the user's question.** The model classifies it into a `question`
  kind, and the tool makes that field required.
- **Verified on the live map, 2026-12-20:**
  - `t:tsd` selects "Time Based" in Advanced and in Basic.
  - Basic accepts a 31-day `d:` range on the US/Canada map.
  - Advanced's fire group text says FIRMS shows the best data by default. Its "NRT and
    Standard (for research)" group is for comparisons.
  - `fire-perimeter` is the live WFIGS service. In Basic, the map marks it "data only
    available 2026-12-13 to present".
- **Also verified, 2026-12-20:**
  - `t:tsd` selects "Time Based" in Smoke & Aerosols mode too.
  - Advanced keeps plain orbit-track IDs (`NOAA-21_Orbit_Asc`, `NOAA-21_Orbit_Dsc`), so the
    catalog's `_vl_…` names need a refresh.
  - The map writes layers as fires, alerts (`fire-perimeter`), orbit tracks, overlays,
    imagery, basemap. The gold standard has the same order.
  - The map rewrites a future `d:` day to `today,today`, so it has no "tomorrow" view.
  - Basic accepts a 31-day range in 2012 on the global map.
  - Imagery starts on 2024-04-19 for `noaa21_crtc` and 2020-04-25 for `noaa20_crtc`.
  - GOES GeoColor has `minDate: -90` (the last 90 days) and a 30-minute time step.
  - `fire-perimeter` is the live WFIGS service.
- **Still to verify in a browser** (builder task, §7):
  - how GOES GeoColor uses the `d:` day and time;
  - the longest `d:` range in each mode;
  - with `t:tsd` in Smoke mode, a past `,<day>` was rewritten to `,24hrs`, so check what the
    Aerosol Index shows then. Smoke links use TSD only on `timing` questions.

## 4. Approaches

| Approach | Trade-off | Outcome |
|---|---|---|
| **A. The MCP builds guided sets** from a required `question` kind | More server code, but every similar question gets the same answer, and the model can't leave out a choice | **Chosen by the owner, 2026-12-20** |
| B. The model assembles sets: `mode` required, new switches (coloring, imagery, orbit tracks), and instructions telling the model to call several times | Small change and flexible, but quality depends on the model following instructions every time (how Smoke mode was missed) | Rejected |
| C. Ready-made prompts (slash commands) per question type | Users have to pick them, and most won't | Rejected |

## 5. Design

### 5.1 Tool contract: `firms_build_fire_map_url` v2.0.0 (breaking)

New **required** field `question`, which the model picks from what the user wants to learn:

| `question` | When | Mode |
|---|---|---|
| `overview` | Where are fires, what's happening (the default kind of question) | Basic |
| `smoke` | Smoke, haze, aerosols, air quality, how fires affect the air | Smoke & Aerosols (always wins) |
| `missing_detections` | Why no or few detections, clouds, "can't see the fire" | Advanced |
| `timing` | When fires were detected, close timing, which overpass | Advanced + TSD |
| `next_overpass` | When satellites will next see it | Advanced + orbit tracks |
| `fire_progress` | How a fire grew or moved over days (a long event like Palisades) | Basic, or Advanced if detailed |
| `detail` | Names satellites, perimeters, geostationary, specific layers | Advanced |
| `burned_area` | Burn scars | Burned area |

Other inputs are kept: `map`, `area` or `center` with `zoom`, `period` or `start_date` and
`end_date`, `sensors`, `extra_layers`, `overlays` and `basemap`. New optional inputs:

- `smoke_focus`: `pyrocumulonimbus` or `daytime_movement`.
- `detailed: boolean`, which moves `overview` and `fire_progress` to Advanced.

`mode` stays only as an explicit override for when the user names a mode. Smoke always wins:
`question: smoke` ignores another `mode`, and the result notes that.

Output: `links[]` gains `step` (1…n), `title` (≤ 8 plain words), `look_for` (one or two plain
sentences) and `answers_question` (true for exactly one step; the parts of a split step share it). It keeps `url`, `map`, `mode`,
`dates`, `layers` and `description`. The result gains `faq_entries`: IDs of the FAQ entries
the model should quote for this kind of question, for example:

- missing detections: `faq.getting-started.why-was-a-particular-fire-not-detected`,
  `faq.caveats.how-do-i-know-if-a-fire-detection-was-missed-due-to-cloud-or`,
  `faq.getting-started.what-time-does-the-satellite-pass-over-my-area`;
- standard versus NRT: `SP_VS_NRT_ENTRY`.

### 5.2 Fire layers: the top of the list

- Basic: `fire_layers_basic`.
- Advanced, Smoke and Burned area: the plain per-satellite layers (`fires_viirs_noaa21`, …)
  that the mode lists first. With no `sensors`, use the mode's own default satellites; on the
  US/Canada map that includes Landsat, as now.
- `_sp` and `_nrt` layers appear only when the user explicitly asks to compare standard with
  NRT (new optional `processing: "compare"` → Advanced, that group's layers).

Removed:

- choosing standard or NRT layers by date;
- splitting a period into links where standard coverage ends;
- the related notes.

The coverage lookup stays, only to leave out satellites with no data for the dates (OD-07)
and for `coverage` in the result. Descriptions say FIRMS shows its best data (standard where
available) and cite the standard-versus-NRT FAQ entry by ID.

### 5.3 Shared link rules

- **Segment order:** `t:` (if any), `m:` (omitted for Basic), `d:`, `l:`, `@`.
- **Time Based coloring** (owner, 2026-12-20) comes in two forms:
  - `t:tsd` colors by hours since detection. It is used for links of one day or less
    (`today`, `24hrs`, a single day), so even detections within one day can be told apart.
  - `t:tsd-daily` colors by days since detection, up to 5 days. It is used for links of two
    days or more.

  Either form goes on `timing`, `missing_detections` and `next_overpass` links, and on
  `fire_progress` overview links.
- **Imagery:** one true-color layer per link, for that link's day. Use `noaa21_crtc` where its
  imagery covers the day, else `noaa20_crtc`, else `viirs_crtc`, else MODIS (`aqua_crc`).
  Imagery links use the Blue Marble basemap (as in the gold standard). Fire-only Advanced
  links keep Dark Gray (FR-MAP-010).
- **Fire perimeters** (US/Canada map only; owner, 2026-12-20):
  - `fire-perimeter` shows current perimeters. It is used when the link's last day is within
    the last 7 days.
  - `fire-perimeter=all` shows all perimeters from the past 12 months. It is used when the
    last day is older than that but within 12 months.
  - Older links get no perimeter layer, and a note says so.

  The owner's examples:
  - `#m:advanced;d:24hrs;l:fires_landsat_landsat,fires_modis_aqua,fires_viirs_noaa20,fires_viirs_noaa21,fire-perimeter,countries,earth;@-67.7,28.1,4.0z`
  - `#t:tsd-daily;m:advanced;d:24hrs;l:…,fire-perimeter=all,countries,earth;@-67.7,28.1,4.0z`
- **Single-day links** are written `d:<day>,<day>` as the map writes them (gold standard). In
  Smoke mode, a range ends with `,<last day>` (FR-MAP-009).
- **Overlay:** `countries` for a place, as now.

### 5.4 The sets

Each set lists its steps in order; ★ marks the step that answers the question.

**`overview`**
1. ★ Basic, the period or dates asked.
2. The same view with TSD, "to see which detections are newest". Only for periods longer
   than one day.

**`smoke`** (period P, last day L)
1. ★ Smoke & Aerosols, P, with fires, the Aerosol Index for L and true-color imagery for L
   (plumes are visible).
2. One link per day of P (up to 7, newest first), each with that day's Aerosol Index and
   imagery, so the user can follow the smoke day by day.

With `smoke_focus`:
- `pyrocumulonimbus`: step 1 uses the matching `*_omps_aerosol_pyro` layer.
- `daytime_movement`: adds a GOES GeoColor step (`goes_w_color` or `goes_e_color`, picked by
  longitude), only inside GOES coverage. Outside it, the result has a note.

**`missing_detections`** (day D, default today)
1. D − 1.
2. ★ D.
3. D + 1 (left out if it is in the future).

Each of these is Advanced with TSD, the default satellites, imagery for that day, perimeters
where available, and Blue Marble. Then:

4. When D is within the last two days, an orbit-tracks step (as `next_overpass`).

Step text follows the gold standard: compare where the clouds are with where detections are
missing. The result's notes say the MCP can't tell which later day detections came back, and
suggest the later days or the orbit tracks.

**`timing`**
1. ★ Advanced + TSD over the dates.
2. The orbit tracks for the last day, so the user can match detections to overpasses.

**`next_overpass`**
1. ★ Advanced, `d:today,today` (the map has no future days), with the shown satellites'
   ascending and descending orbit tracks and fires with TSD.

The step text says the tracks show today's passes with their times, and that opening the
same link tomorrow shows tomorrow's. `timing` step 2 and `missing_detections` step 4 reuse
this link.

**`fire_progress`** (dates S…E)
1. ★ The whole period with TSD.
2. Then one link per day: every day up to 14 days. For longer periods, the first three days,
   then every N-th day so that at most 14 day links are given, then the last day (my call;
   §6).

Basic unless `detailed` is set.

**`detail`**
1. ★ One Advanced link with the requested satellites and layers (today's behavior, without
   standard/NRT switching).

**`burned_area`**: unchanged, one link.

### 5.4a Question kinds are a registry

The owner approved the kinds as long as the MCP reliably knows which kind a question
belongs to, and expects more kinds later. Each kind is one entry in a registry module
(`src/maplinks/questions.ts`) with these fields:

- `id`;
- `when`: plain sentences with example user questions, which become the tool's `question`
  description and the instructions' table, so the classification guidance has one source;
- the mode it uses;
- its step builder;
- its `faq_entries`.

Adding a kind means adding one entry, its builder and its tests. Classification is checked by
a table of example user questions mapped to kinds. The Papua New Guinea question maps to
`smoke`, and the Jasper question to `missing_detections`. The table is in the instructions
for the model and in a test that keeps the registry and the instructions in step.

### 5.5 Limits and overrides

- **Too long for the mode.** A link longer than the mode's longest `d:` range is split into
  consecutive links in the same mode, with a note. The mode never changes to fit.
- **`mode` given with a question kind** applies to every step. Layers a step needs that the
  mode lacks are dropped, with a note. Basic has the true-color imagery, but not orbit tracks
  or perimeters. Smoke always wins. A named Basic mode with named `sensors` is refused with a
  message, because the map itself drops per-satellite layers in Basic (MAP_LINKS.md records
  this); the caller drops `mode` or `sensors`.
- **`sensors` counts as a detailed question** (owner: "names a satellite or sensor" →
  Advanced). It moves `overview` and `fire_progress` to Advanced, and narrows the fire layers
  of every step.

### 5.6 Glossary

A new root `CONTEXT.md` glossary with these terms: TSD (time since detection, the map's
"Time Based" coloring), SP, NRT, overpass, orbit track, swath, corrected reflectance (true
color), Aerosol Index, pyrocumulonimbus, guided set and step. The Map Widget worktree has its
own uncommitted `CONTEXT.md`. When that branch is picked up, the two are merged.

### 5.7 Server instructions

- **CHOOSING WHAT TO SHOW** becomes the `question` table:
  - smoke always wins;
  - Basic unless the question is detailed;
  - ask a clarifying question (place, dates) when needed, as the Papua New Guinea answer did,
    which the owner liked.
- **STANDARD DATA FIRST** for maps: FIRMS's top layers already show standard data where it
  exists. Cite the FAQ entry by ID. The FIRMS API part is unchanged.
- **New LINKS rule:** give only links this tool returned, unchanged. Never write, shorten or
  edit a Fire Map URL.
- **PRESENT** a set as numbered steps in plain language. Lead with the ★ step, quote the
  `faq_entries` that apply, and say what the link cannot show.

### 5.8 Records

- New **ADR-0014**: guided Fire Map link sets, and FIRMS's best-data layers on the map. It
  supersedes ADR-0011 §4 for map links.
- **Requirements:**
  - FR-MAP-007 → `superseded`;
  - FR-MAP-003 reworded (API→map layer mapping stays for `compare`);
  - FR-MAP-009 and 010 updated;
  - new FR-MAP-011 to 016 (question kinds and modes; top-of-list layers; TSD; guided sets;
    smoke layers; tool-built links only).
- MAP_LINKS.md, TOOLS.md and URL_BUILDERS.md updated, plus the running list (WK-32),
  CHANGELOG, server 0.5.0, tool 2.0.0 and the ARL log entry.
- The memory note "standard data preferred everywhere" is updated: the map uses FIRMS's
  top layers.

## 6. Calls made by the designer (owner to check)

- The question kinds and their names (§5.1).
- The `fire_progress` cap of 14 day links, and the spacing for longer events.
- The `smoke` per-day links: up to 7, newest first.
- The `overview` second step (TSD) only for periods longer than a day.
- The imagery preference: NOAA-21, then NOAA-20, then S-NPP, then MODIS.
- Fire-only Advanced links keep Dark Gray; links with imagery use Blue Marble.
- `processing: "compare"` as the only way to get `_sp`/`_nrt` layers.
- The limits and overrides in §5.5 (split rather than change mode; `sensors` means detailed).
- `next_overpass` uses today's orbit tracks only, because the map can't show tomorrow.

## 7. Left to the builder

- The browser checks in §3, and the catalog refresh.
- Exact step and `look_for` wording, within the anti-goals: plain words, no unexplained
  acronyms.
- Golden tests:
  - the Jasper set for 2024-07-24 (US/Canada, `sensors: ["viirs_noaa21"]`). Its links must
    match the support links in §1 for the `t:`, `m:`, `d:` and `l:` segments, apart from the
    perimeter rule found in §3. Steps 1–3 are 07-23, 07-24 and 07-25; there is no orbit step,
    because the day is in the past;
  - the Saibai smoke set;
  - an `overview` for Maryland, July 2026, in Basic mode.
- Version and contract updates, and `npm run check`.
