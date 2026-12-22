# FIRMS Fire Map Links — Design

Implements [ADR-0006](../decisions/0006-firms-fire-map-deep-links.md) and
[ADR-0014](../decisions/0014-guided-fire-map-link-sets.md) (guided link sets; the question
kinds and steps are in [Guided Fire Map link sets](GUIDED_FIRE_MAP_LINKS.md)).
Requirements: FR-MAP-001 … FR-MAP-017 (FR-MAP-007 superseded). Code: `src/maplinks/`
(TypeScript). Map links use the map's own top-of-list layers; the standard-data-first rule in
[URL builders](URL_BUILDERS.md) now applies to FIRMS API URLs only. Iteration 1's Python
builder is at tag `v0-iteration-1`.

## Grammar (derived from the map's own parser; verified in the browser)

```
https://firms.modaps.eosdis.nasa.gov/map/[?utm_source=firms-mcp&utm_medium=mcp]#
    [t:<tsd|tsd-daily>;][m:<mode>;]d:<dates>[,<day>];l:<layer>[=<options>],…;@<lon>,<lat>,<zoom>z
```

Links are written the way the map writes its own hash (its `update`, `datesToString`,
`getHashLayerInformation`, and `locationToString` functions), so they look like a link copied
from the map.

| Segment | Builder rule |
|---|---|
| `t:` | Time Based coloring (TSD, time since detection), first in the hash as the map writes it. `tsd` colors by hours, for a link of one day or less (`today`, `24hrs`, a single day); `tsd-daily` colors by days, up to 5, for a link of two days or more. Used on `timing`, `missing_detections`, `next_overpass` and `fire_progress` links. Selects "Time Based" in Basic, Advanced and Smoke / Aerosols modes (checked 2026-12-20) |
| `m:` | Omitted for Basic. The question kind picks the mode (Basic by default, Advanced for detailed questions, `smoke` whenever smoke comes up, `burned_area`); an explicit `mode` overrides it, except that smoke always wins ([guided sets](GUIDED_FIRE_MAP_LINKS.md)). Past dates no longer force Advanced |
| `d:` | One of `today`, `24hrs` (default — the map's own default), `48hrs`, `72hrs`, `7days`; or `YYYY-MM-DD`; or `YYYY-MM-DD..YYYY-MM-DD` (UTC days). Future dates rejected, and no link names a future day (the map rewrites one to `today`). A single day is written `d:<day>,<day>` as the map writes it. **At most 31 days in every mode**: the map collapses a longer range (365 days checked) to its last day, so a longer period is split into consecutive links of at most 31 days, with a note. In Smoke / Aerosols mode a period is written as the same days (`7days` → today−6 … today, the map's own `getNumDays`) and a range ends with `,<last day>`: the map's single day, which picks the daily image (the Aerosol Index) shown; without it the map uses the first day |
| `l:` | In the map's own order: fire layers (sorted by ID), alerts (`fire-perimeter`), orbit tracks, extra layers, the Aerosol Index in smoke mode, overlays, imagery, the basemap. Every ID must exist in the catalog **and** be available in the chosen mode. **Fire layers are the ones at the top of the mode's list** (`fire_layers_basic` in Basic, the plain per-satellite layers elsewhere); `_sp` and `_nrt` layers only with `processing: "compare"` (FIRMS: the map "will always make the 'best' data available by default"). Default basemap: Dark Gray for fire-only Advanced links, Blue Marble in Basic, in Smoke / Aerosols mode, and on any link with true-color imagery (as in FIRMS support's Jasper answer). Default overlay: `countries` (Borders / Roads - DETAILED) for a view of a place, so the user has points of reference; `country-outline` (basic) for the map's default world view |
| `=<options>` | Layer options. `=pal-<palette>[..squash]` sets an imagery layer's palette; `squash` stretches it to the values on screen. The map writes `noaa20_omps_aerosol=pal-default..squash` for its default, and so do we |
| `@…z` | Always used. Center (EPSG:4326) and zoom within the map's limits (global 1–16; US/Canada 4–16), with the map's precision: 1 decimal, 2 from zoom 9, 3 from zoom 11. An area or point is put in the middle of the part of the map left in view, and an area is zoomed to fill it (see Framing); smoke links are capped at zoom 7.1 (about 12° across) because smoke travels far from its fires. The map's default world view is not shifted |
| `i:` | **Never used** (II-33, FR-MAP-008). The map fits the view to `i:<w>,<s>,<e>,<n>` but draws a gray area-of-interest box the user cannot turn off, and fits with a coarse whole-number zoom |

**Scale.** The map is plain longitude/latitude with 256-pixel tiles: one CSS pixel spans
360/256/2^zoom degrees. Measured 2026-11-18 on the US/Canada map at zoom 8.6 by reading the
map's cursor coordinates 600 px apart (0.003624° per pixel, the same east-west and
north-south).

**Framing.** Links are framed for a 1512 x 860 browser window (a 14-inch laptop). Measured
2026-11-18 at that size: the map fills the window below a 52-pixel header and, on load, covers
part of itself with the mode menu down the right (380 pixels), the cursor coordinates along the
top (23), and the tool bar and timeline along the bottom (107). That leaves 1132 x 678 pixels in
view. The place goes in the middle of that area, so the map center is 190 pixels east and 42
pixels south of it; an area is zoomed so that 90 % of the box fills it, because boxes an agent
writes for a place are rough and padded. Checked in the map: for the Maryland box the middle of
the visible area reads −77.19, 38.85 (box center −77.235, 38.815), and the visible area spans
longitude −79.22 to −75.14 (Maryland −79.49 to −75.05). On a larger screen the place is still in
the middle with more around it; on a smaller one its edges may fall outside.

**Aerosol Index layers** (dates from the map's layer configuration, 2026-11-18):
`noaa20_omps_aerosol` from 2025-04-28 (preferred); `snpp_omps_aerosol` 2012-01-26 to
2026-11-02. A smoke link uses the newest one with data on its last day, or none (with a note).
The pyrocumulonimbus layers are `noaa20_omps_aerosol_pyro` from 2025-04-28 and
`snpp_omps_aerosol_pyro` 2012-01-26 to 2026-11-02 (bundle `firms_map.ce43488d.js`, 2026-12-20).

**True-color imagery** (one layer per link, for its day; dates from the same bundle,
2026-12-20): `noaa21_crtc` from 2024-04-19, else `noaa20_crtc` from 2020-04-25, else
`viirs_crtc` 2015-11-24 to 2026-11-02, else `aqua_crc` from 2002-07-03. GOES GeoColor
(`goes_w_color`, `goes_e_color`) covers the last 90 days only, in 30-minute steps.

**Fire perimeters** (US/Canada map only): `fire-perimeter` shows current perimeters, used when
the link's last day is within the last 7 days; `fire-perimeter=all` shows all perimeters of the
past 12 months, used when the last day is older but within 12 months; older links have none and
a note says so. In Basic mode the map marks the layer "data only available 2026-12-13 to
present"; it is the live WFIGS service.

**Referral parameters** must stay in the query, before the `#`. Placed after it they become
part of the map state; the map parses past them and rewrites its hash without them, and
`location.search` is empty, so FIRMS would never see the referral (checked 2026-11-18). Agents
show links as named Markdown links instead, so users need not read the URL.

Modes and layer availability come from the catalog snapshot
(`src/maplinks/catalog.json`, 269 layers, 9 modes, 37 modules; captured 2026-10-09 and
refreshed from the map bundle `firms_map.8994472e.js` on 2026-11-18). The refresh found the
Basic-mode fire layer renamed from `fires_all` to `fire_layers_basic`, and new
`fires_viirs_noaa21_sp` and `fires_viirs_noaa21_nrt` layers in Advanced mode (II-29, II-30).
The iteration-1 copy was not changed; it was removed with the Python server (WK-30). A mode's available layers are, for each of its modules, the module's explicit
`layer_refs`, or else every layer with the module's `tag`.

## Verification performed (2026-10-09/10, cold page loads)

| Link | Result |
|---|---|
| `/map/#d:24hrs;@-118.5,34.1,7.0z` | Defaults: `earth`, `fires_all` (renamed `fire_layers_basic` by 2026-11-18), `country-outline` |
| `/map/#d:24hrs;l:fires_viirs_noaa20,fires_viirs_snpp,fires_modis_aqua,earth;@…` | Per-satellite layers **dropped** (Basic mode) |
| `/map/#m:advanced;d:24hrs;l:fires_viirs_noaa20,fires_viirs_snpp,fires_modis_aqua,earth;@…` | All four layers visible |
| `/map/?utm_source=firms-mcp&utm_medium=mcp#m:advanced;d:2025-01-07..2025-01-09;l:fires_viirs_noaa20,fires_viirs_snpp,country-outline,street;i:-119.2,33.8,-117.6,34.6` (builder output) | Exactly those layers; box drawn; view fit at zoom 8; dates applied |
| `/usfs/map/#m:advanced;d:2025-01-07..2025-01-09;l:fires_viirs_noaa20,fires_viirs_snpp,street;i:…` | Same behaviour on the US/Canada map (270 layers; minimum zoom 4) |
| 2026-11-18: `/map/?utm_…#m:advanced;d:2025-01-07..2025-01-09;l:fires_viirs_noaa21_sp,fires_modis_terra_sp,fires_modis_aqua_sp,country-outline,earth;i:-119.2,33.8,-117.6,34.6` (TypeScript builder output) | All three SP layers kept, including the new NOAA-21 SP layer; dates applied; view fit at zoom 8 |
| 2026-11-18: `/map/?utm_…#d:24hrs;l:fire_layers_basic,country-outline,earth;i:…` (builder default) | Kept as given |
| 2026-11-18: `/map/#d:24hrs;l:fires_all,country-outline,earth;@…` (iteration-1 default) | `fires_all` **dropped**: the map rewrote the hash to `l:country-outline,earth` (II-29) |

| 2026-11-18: `/usfs/map/?utm_…#m:advanced;d:2026-07-01..2026-07-31;l:fires_landsat_landsat,fires_modis_aqua_sp,fires_modis_terra_sp,fires_viirs_noaa20_sp,fires_viirs_noaa21_sp,fires_viirs_snpp_sp,dark_gray;@-77.2,38.8,8.6z` (Maryland, builder output) | All six layers kept, Dark Gray basemap, 31 days, no box |
| 2026-11-18: `/map/?utm_…#m:smoke;d:2026-11-12..2026-11-18,2026-11-18;l:fires_landsat_landsat,fires_modis_aqua,fires_modis_terra,fires_viirs_noaa20,fires_viirs_noaa21,noaa20_omps_aerosol=pal-default..squash,country-outline,earth;@142.6,-9.4,7.1z` (Saibai Island, builder output) | Smoke / Aerosols mode, week of 12–18 Nov, NOAA-20 Aerosol Index on, five fire layers on, no box. The map rewrote the single day `2026-11-18` (today) as `24hrs` |
| 2026-11-18, 1512 x 860 window: `…countries,dark_gray;@-76.5,38.7,8.6z` (Maryland, final builder output) | Layers kept as given; the visible area's middle is −77.19, 38.85. With the browser pane hidden, the vector basemap and overlay tiles did not draw for this link or for the owner's own link, a background-tab artefact; with the pane shown, the owner's link with `countries` drew detailed state and county lines |
| 2026-11-18: the Maryland link with `?utm_source=…` after the zoom instead of before the `#` | Map loads; the parameters are dropped from the hash and `location.search` is empty |

Checked 2026-12-20 (guided link sets design, section 3), on the live map:

| Check | Result |
|---|---|
| `t:tsd` in Advanced, Basic and Smoke / Aerosols modes | "Time Based" selected in each |
| Basic with a 31-day `d:` range on the US/Canada map, and in 2012 on the global map | Accepted |
| A 365-day `d:` range | Collapsed to its last day, so links are capped at 31 days |
| A future `d:` day | Rewritten to `today,today`; the map has no "tomorrow" |
| Advanced orbit tracks | Plain IDs (`NOAA-21_Orbit_Asc`, `NOAA-21_Orbit_Dsc`); the catalog's `_vl_…` names needed a refresh |
| Layer order the map writes | Fires, alerts (`fire-perimeter`), orbit tracks, overlays, imagery, basemap |
| Imagery dates | `noaa21_crtc` from 2024-04-19; `noaa20_crtc` from 2020-04-25 |
| GOES GeoColor | `minDate: -90` (last 90 days), 30-minute time step |
| `fire-perimeter` | The live WFIGS service; in Basic, "data only available 2026-12-13 to present" |
| Smoke mode with `t:tsd` and a past `,<day>` | The day was rewritten to `,24hrs`; smoke links use TSD only on `timing` questions |

Live checks of the guided sets (2026-12-20, cold page loads):

| Link | What the map showed |
|---|---|
| Jasper step 2: `t:tsd;m:advanced;d:2024-07-24,2024-07-24;l:fires_viirs_noaa21,countries,noaa21_crtc,earth` | Advanced, Time Based (hours), 2024-07-24, one satellite, NOAA-21 imagery under the detections |
| Today's orbit step: `t:tsd;m:advanced;d:today,today` with NOAA-20, NOAA-21 and `Suomi_NPP_Orbit_*` tracks | NOAA-20 and NOAA-21 fires and tracks kept (4/21 tracks); Suomi NPP fires and tracks dropped by the map because the satellite has no data today. `Suomi_NPP_Orbit_Asc/Dsc` are the map's own IDs |
| Papua New Guinea smoke step 1: `m:smoke;d:2026-12-14..2026-12-20,2026-12-20` with `noaa20_omps_aerosol=pal-default..squash` | Smoke / Aerosols mode, aerosol layer on (1/6); the map rewrote the dates to its own `7days,today` |
| Maryland step 2: `t:tsd-daily;d:2026-07-01..2026-07-31;l:fire_layers_basic` | Basic mode, 31 days, Time Based kept |

The map's date service (`/api/map_dates/`) answered with an HTML page on 2026-12-20, so the
server fell back to its saved dates. Map links then treat satellites still sending data on the
saved date as ongoing (with a note), so recent links keep their fire layers.

## Keeping it current

`npm run map-catalog` compares the snapshot with the live map's
configuration and exits non-zero if a layer the builder depends on has disappeared
(risk R2; running-list item LU-05 asks FIRMS to confirm the grammar is stable).
