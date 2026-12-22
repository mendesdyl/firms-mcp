# URL Builders — Design (iteration 2)

Implements [ADR-0011](../decisions/0011-keyless-scope-typescript-rewrite-standard-data-first.md)
§2, §4 and §7. Requirements: FR-URL-001 … FR-URL-004, FR-MAP-001 … FR-MAP-017 (map links: ADR-0014),
FR-DATA-002, FR-DATA-008, FR-DATA-010, FR-DATA-011, FR-DATA-015. Running list: WK-22.

The builders are pure functions (the tools in [TOOLS.md](TOOLS.md) call them): they take the request, the date coverage, and today's
date, and return URLs with notes. They never fetch FIRMS data and never see a MAP_KEY. The
tools that call them (WK-23) fetch the coverage first.

| Module | Role |
|---|---|
| `src/sources/sources.json` | Language-neutral source catalog: sensors, SP and NRT sources, map layers, map-date keys, KML sensor names, knowledge entries, and the 2026-11-18 coverage snapshot |
| `src/sources/coverage.ts` | Coverage from the keyless map date service, with the snapshot as fallback |
| `src/sources/selection.ts` | Standard data first: per sensor and day, SP if it covers the day, else NRT, else nothing |
| `src/apiurls/area.ts` | Area API CSV URLs |
| `src/apiurls/kml.ts` | KML fire footprint links |
| `src/maplinks/` | Guided Fire Map link sets, the question-kind registry and the layer catalog ([grammar](MAP_LINKS.md)) |
| `src/common/` | Dates, areas, the `[MAP_KEY]` placeholder, the limitations statement, related FIRMS pages |

## Coverage

`fetchCoverage` asks `https://firms.modaps.eosdis.nasa.gov/api/map_dates/` (keyless,
undocumented; LU-17) with a 10-second timeout. The result is presented as "the dates the
FIRMS Fire Map currently shows". On any failure (network, HTTP error, not JSON, unexpected
shape, nothing recognisable) it returns the snapshot from `sources.json` with
`checked: false` and a note that coverage could not be checked. If the service stops
listing one product, that product alone falls back to the snapshot, and the note names it.

## Standard data first (FIRMS API URLs)

This rule applies to the FIRMS API URLs and the source catalog. Fire Map links no longer apply
it: the map's top-of-list layers already show FIRMS's best data, so map links do not choose
between SP and NRT layers ([ADR-0014](../decisions/0014-guided-fire-map-link-sets.md)).

For each requested sensor, every day of the period gets one choice:

1. the sensor's standard-processing (SP) source, if SP coverage includes the day;
2. otherwise its NRT source, if NRT coverage includes the day;
3. otherwise nothing, reported in a note ("no data for … in the dates FIRMS lists").

Consecutive days with the same choice form a run. The notes say where SP ends and that
the NRT days after it are provisional, citing the FAQ entry
`faq.getting-started.what-are-the-key-differences-between-urt-rt-nrt-and-standard` by ID
rather than restating it. A user who explicitly asks for NRT gets NRT, with a note that SP
exists for those dates and is preferred. Landsat has no SP product and says so.

"The most recent N days" (API) and the map's period presets (`today` … `7days`) always use
NRT, with a note that SP cannot exist yet for those days.

## Area API URLs

```
/api/area/csv/[MAP_KEY]/<SOURCE>/<world | w,s,e,n>/<DAY_RANGE>[/<DATE>]
```

- `DAY_RANGE` is 1–5 (FIRMS limit), and `DATE … DATE+DAY_RANGE−1` is returned, so each run
  is cut into URLs of at most five days. A request may cover at most 31 days; longer
  periods are sent to the archive download page.
- Without dates, `recent_days` (1–5) builds the "most recent data" URL. A sensor whose NRT
  data stopped before that window (Suomi NPP after 2026-11-02) gets no URL and a note.
- Default sensors: VIIRS NOAA-20, VIIRS NOAA-21, VIIRS Suomi NPP, MODIS (Landsat is
  US/Canada only and must be asked for). A default sensor is used only for the dates FIRMS
  has its data (owner decision 2026-11-18, OD-07; FR-URL-005): Suomi NPP, whose data stopped
  on 2026-11-02, is left out after that with one note naming the default sensors that cover
  those dates. A sensor the user names keeps the "no data" warning.
- Every result carries the MAP_KEY guidance (placeholder, sign-up page, where it goes), the
  fixed limitations statement, and the related pages: the `data_availability` URL, the
  missing-data page, the archive download page, and the MAP_KEY page.

## Fire Map links

Grammar and verification: [MAP_LINKS.md](MAP_LINKS.md); the sets and their steps:
[Guided Fire Map link sets](GUIDED_FIRE_MAP_LINKS.md). `firms_build_fire_map_url` takes a
required `question` kind, which sets the mode (Basic by default, past dates included) and
the steps. Every mode uses the fire layers at the top of the map's list, which show FIRMS's
best data. The `_sp` and `_nrt` layers are used only for `processing: "compare"`, and no
link is split by processing. The coverage lookup is kept only to leave out satellites with
no data for the dates. A period longer than the map's 31-day limit is split into
consecutive links of at most 31 days.

## KML footprints

Keyless download links for 12 regions, four periods (24 h to 7 days), and five sensors;
Landsat only for Canada and the contiguous US + Hawaii (FIRMS page, checked 2026-11-18).
They are NRT only. Results say the link downloads a file for a GIS tool; the server
instructions (WK-23) offer KML only to users who work with such tools.
