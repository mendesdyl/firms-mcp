# Guided Fire Map Link Sets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `firms_build_fire_map_url` takes a required `question` kind and returns a guided set
of Fire Map links. Each link has a plain-language step, one step is marked as the answer, and
every mode uses the map's own top-of-list fire layers.

**Architecture:** A question-kind registry (`src/maplinks/questions.ts`) maps each kind to its
plain "when to use" text, default mode, FAQ entries and a set builder. Set builders return
step specs. One link writer (`src/maplinks/link.ts`) turns a spec into a URL in the map's own
segment and layer order, plus a description. `buildFireMapUrls` resolves mode, dates and view,
then dispatches to the registry. The standard-versus-NRT switching and the period splitting
are removed from map links.

**Tech Stack:** TypeScript (Node LTS, ESM), MCP TS SDK v2, zod/v4, vitest, biome.

**Spec:** `docs/design/GUIDED_FIRE_MAP_LINKS.md` (approved 2026-12-20). Read it before any task.

## Global Constraints

- Branch `feature/guided-map-links` (already exists, with the design commits). Commits are
  signed through 1Password. On a signing failure, follow the snapshot procedure in
  `docs/project/RUNNING_LIST.md` ("Pending signed commits"). Never disable signing.
- Test names carry `[REQ-<ID>]`. Every new requirement has at least one test
  (`npm run traceability:check`).
- Links never contain `i:`. The query `?utm_source=firms-mcp&utm_medium=mcp` stays before
  the `#`.
- Segment order: `t:`, `m:` (omitted for Basic), `d:`, `l:`, `@…z`.
- Layer order inside `l:`: fire layers (sorted by ID), alerts (`fire-perimeter`), orbit
  tracks, extra layers, Aerosol Index, overlays, imagery, basemap.
- Longest `d:` range on the map: 31 days inclusive, in every mode. This is the bundle's
  `timelineController.MAX_DAYS=31`; a 365-day range collapses to its last day (checked
  2026-12-20).
- The map rewrites future days to `today`, so no link may name a future day.
- Step `title` is at most 8 words. `look_for` is one or two plain sentences. Neither uses an
  acronym without spelling it out.
- Server version `0.5.0`. Tool `firms_build_fire_map_url` version `2.0.0`.
- Live map data, checked 2026-12-20 (bundle `firms_map.ce43488d.js`):
  - Imagery start (and end) dates:
    - `noaa21_crtc` from 2024-04-19;
    - `noaa20_crtc` from 2020-04-25;
    - `viirs_crtc` 2015-11-24 to 2026-11-02;
    - `aqua_crc` from 2002-07-03.
  - Pyrocumulonimbus Aerosol Index:
    - `noaa20_omps_aerosol_pyro` from 2025-04-28;
    - `snpp_omps_aerosol_pyro` 2012-01-26 to 2026-11-02.
  - GOES GeoColor (`goes_w_color`, `goes_e_color`) covers the last 90 days only.

## Review Focus

1. **A range longer than 31 days** (overview, fire_progress, detail). The user expects every
   day to be shown. It is split into consecutive links of at most 31 days, with a note, and
   never collapses to one day. Test in Task 4.
2. **`missing_detections` for today or yesterday.** There is no future day link, and the
   orbit-tracks step is included. Test in Task 5.
3. **Dates older than some imagery or the Aerosol Index** (2010, 1999):
   - imagery falls back down the list, or is left out with a note;
   - the smoke step without an Aerosol Index says so.

   Tests in Tasks 2 and 6.
4. **A named satellite with no data for the dates** (NOAA-21 in 2020). The user expects to be
   told. The step keeps its imagery, and a note names the satellite. Test in Task 5.
5. **Smoke `daytime_movement` outside GOES reach** (Papua New Guinea, or 6 months ago). There
   is no GOES step, and a note explains why. Test in Task 6.

---

### Task 1: Orbit tracks allowed in Advanced mode

**Files:**
- Modify: `src/maplinks/catalog.ts`
- Test: `test/unit/urls/maplinks.test.ts`

**Interfaces:**
- Produces: `VERIFIED_EXTRA_LAYERS: Readonly<Record<string, readonly string[]>>`, merged into
  `allowedLayers(mode)`.

- [ ] **Step 1: Write the failing test**

```ts
it("[REQ-FR-MAP-002] allows the plain orbit-track layers in Advanced mode, as the live map does", () => {
  for (const id of ["NOAA-21_Orbit_Asc", "NOAA-21_Orbit_Dsc", "NOAA-20_Orbit_Asc", "Suomi_NPP_Orbit_Dsc", "Terra_Orbit_Asc", "Aqua_Orbit_Dsc"])
    expect(allowedLayers("advanced").has(id), id).toBe(true);
  expect(allowedLayers("basic").has("NOAA-21_Orbit_Asc")).toBe(false);
  expect(allowedLayers("advanced").has("fire-perimeter")).toBe(true);
});
```

- [ ] **Step 2:** Run `npx vitest run test/unit/urls/maplinks.test.ts`. It should fail on
  `NOAA-21_Orbit_Asc`.
- [ ] **Step 3:** Add `VERIFIED_EXTRA_LAYERS = { advanced: [the 10 VIIRS/MODIS ids of the
  `orbits-smoke` module] }`. Its doc comment says: "checked 2026-12-20, the live map keeps
  these in `m:advanced` links; the catalog lists them as `_vl_…`". Add them in
  `allowedLayers` before the cache is filled.
- [ ] **Step 4:** Run the same command. It should pass.
- [ ] **Step 5:** Commit: `feat(maplinks): orbit tracks in Advanced mode (WK-32)`.

### Task 2: Layer choices — top-of-list fires, imagery, perimeters, Time Based, orbits

**Files:**
- Create: `src/maplinks/layers.ts`
- Test: `test/unit/urls/layers.test.ts`

**Interfaces:**
- Consumes: `planSensors`, `planSensor`, `getSensor`, `getSource`, `Coverage`, `SensorId`
  (`src/sources`); `addDays`, `daysInclusive`, `IsoDate` (`src/common/dates`); `MapName`.
- Produces:
  - `MAX_RANGE_DAYS = 31`
  - `fireLayers(mode: string, sensors: SensorId[] | undefined, map: MapName, start: IsoDate, end: IsoDate, coverage: Coverage, processing?: "compare"): { layers: string[]; notes: string[] }`
  - `imageryLayer(day: IsoDate): string | undefined`
  - `perimeterLayer(map: MapName, lastDay: IsoDate, today: IsoDate): string | undefined`
  - `timeBasedTab(start: IsoDate, end: IsoDate): "tsd" | "tsd-daily"`
  - `orbitLayers(sensors: SensorId[]): string[]`
  - `aerosolLayer(day: IsoDate, pyro?: boolean): string | undefined` (moved from `builder.ts`,
    with a pyro list added)
  - `goesLayer(longitude: number, latitude: number, day: IsoDate, today: IsoDate): string | undefined`

- [ ] **Step 1: Write the failing tests** (`test/unit/urls/layers.test.ts`, using
  `COVERAGE`, `TODAY = "2026-11-18"` from `./fixtures.js`)

```ts
it("[REQ-FR-MAP-012] uses the top-of-list fire layers in every mode, never _sp or _nrt", () => {
  expect(fireLayers("basic", undefined, "global", "2026-07-01", "2026-07-31", COVERAGE).layers).toEqual(["fire_layers_basic"]);
  const adv = fireLayers("advanced", undefined, "us-canada", "2026-07-01", "2026-07-31", COVERAGE).layers;
  expect(adv).toEqual(["fires_landsat_landsat","fires_modis_aqua","fires_modis_terra","fires_viirs_noaa20","fires_viirs_noaa21","fires_viirs_snpp"]);
  expect(fireLayers("advanced", ["viirs_noaa21"], "us-canada", "2024-07-24", "2024-07-24", COVERAGE).layers).toEqual(["fires_viirs_noaa21"]);
  expect(fireLayers("advanced", ["modis"], "global", "2026-07-01", "2026-07-01", COVERAGE, "compare").layers)
    .toEqual(["fires_modis_aqua_nrt","fires_modis_aqua_sp","fires_modis_terra_nrt","fires_modis_terra_sp"]);
});
it("[REQ-FR-MAP-012] notes a named satellite with no data for the dates", () => {
  const r = fireLayers("advanced", ["viirs_noaa21"], "global", "2020-07-01", "2020-07-01", COVERAGE);
  expect(r.layers).toEqual([]);
  expect(r.notes.join()).toMatch(/NOAA-21.*no data/);
});
it("[REQ-FR-MAP-013] picks imagery NOAA-21, then NOAA-20, S-NPP, MODIS Aqua by date", () => {
  expect(imageryLayer("2024-07-24")).toBe("noaa21_crtc");
  expect(imageryLayer("2024-04-18")).toBe("noaa20_crtc");
  expect(imageryLayer("2018-01-01")).toBe("viirs_crtc");
  expect(imageryLayer("2010-01-01")).toBe("aqua_crc");
  expect(imageryLayer("1999-01-01")).toBeUndefined();
});
it("[REQ-FR-MAP-013] shows current perimeters for the last 7 days, all perimeters within 12 months, US/Canada only", () => {
  expect(perimeterLayer("us-canada", "2026-11-12", TODAY)).toBe("fire-perimeter");
  expect(perimeterLayer("us-canada", "2026-11-11", TODAY)).toBe("fire-perimeter=all");
  expect(perimeterLayer("us-canada", "2025-11-18", TODAY)).toBe("fire-perimeter=all");
  expect(perimeterLayer("us-canada", "2025-11-17", TODAY)).toBeUndefined();
  expect(perimeterLayer("global", TODAY, TODAY)).toBeUndefined();
});
it("[REQ-FR-MAP-014] colors by hours for one day and by days for longer", () => {
  expect(timeBasedTab("2024-07-24", "2024-07-24")).toBe("tsd");
  expect(timeBasedTab("2024-07-23", "2024-07-24")).toBe("tsd-daily");
});
it("[REQ-FR-MAP-015] gives orbit tracks, the pyro Aerosol Index, and GOES only where they exist", () => {
  expect(orbitLayers(["viirs_noaa21", "modis"])).toEqual(["Aqua_Orbit_Asc","Aqua_Orbit_Dsc","NOAA-21_Orbit_Asc","NOAA-21_Orbit_Dsc","Terra_Orbit_Asc","Terra_Orbit_Dsc"]);
  expect(aerosolLayer("2026-11-18", true)).toBe("noaa20_omps_aerosol_pyro");
  expect(aerosolLayer("2020-01-01", true)).toBe("snpp_omps_aerosol_pyro");
  expect(goesLayer(-118.5, 34.1, TODAY, TODAY)).toBe("goes_w_color");
  expect(goesLayer(-80, 26, TODAY, TODAY)).toBe("goes_e_color");
  expect(goesLayer(142.6, -9.4, TODAY, TODAY)).toBeUndefined();
  expect(goesLayer(-118.5, 34.1, "2026-08-19", TODAY)).toBeUndefined(); // 91 days back
});
```

- [ ] **Step 2:** Run `npx vitest run test/unit/urls/layers.test.ts`. It should fail
  (module not found).
- [ ] **Step 3: Implement `src/maplinks/layers.ts`.**
  - `fireLayers` keeps today's rule: default sensors plus Landsat on `us-canada` and in
    `smoke`. A sensor is included if `planSensor(…, "standard_first")` has any run. It uses
    the sensor's NRT source's `map_layers`, which are the plain IDs.
  - `compare` uses both sources' layers, with the `_nrt` and `_sp` suffixes (the
    `sources.json` `map_layers` for SP sources already end in `_sp`; for NRT, append `_nrt`).
  - Sort the result.
  - `perimeterLayer`: within 6 days of today gives `fire-perimeter`; from
    `addDays(today, -365)` gives `fire-perimeter=all`.
  - GOES: West for longitude < −100, East for −100 to −30. Latitude must be within ±60.
    Longitude must be −180 to −30. The day must be within 90 days of today. These ranges
    are constants with a comment marking them as approximate full-disk reach.
  - The orbit IDs come from a `Record<SensorId, string[]>`; Landsat has none.
  - `aerosolLayer` keeps its signature for the non-pyro case.
- [ ] **Step 4:** Run the same command. It should pass.
- [ ] **Step 5:** Commit: `feat(maplinks): layer choices for guided links (WK-32)`.

### Task 3: Link writer

**Files:**
- Create: `src/maplinks/link.ts`
- Modify: `src/maplinks/builder.ts` (move `fitZoom`, `mapCenter`, `formatView` and the view
  framing into `link.ts`, re-exported from `index.ts`)
- Test: `test/unit/urls/link.test.ts`

**Interfaces:**
- Consumes: Task 2 (`aerosolLayer` options string `=pal-default..squash` stays in
  `layers.ts` as `AEROSOL_OPTIONS`).
- Produces:

```ts
export interface View { longitude: number; latitude: number; zoom: number; where: string }
export function frameView(input: { area?: BoundingBox; center?: {longitude:number;latitude:number}; zoom?: number }, map: MapName, smoke: boolean): View
export interface LinkSpec {
  map: MapName; mode: string; tab?: "tsd" | "tsd-daily";
  dates: string;            // the d: value, written by datesValue()
  start: IsoDate | null; end: IsoDate | null;
  fires: string[]; alerts?: string[]; orbits?: string[]; extra?: string[];
  aerosol?: string; overlays: string[]; imagery?: string; basemap: string;
}
export function datesValue(start: IsoDate, end: IsoDate, mode: string): string
export function writeLink(spec: LinkSpec, view: View, referral: boolean): { url: string; layers: string[] }
export function describeLink(spec: LinkSpec, view: View): string
```

- [ ] **Step 1: Write the failing tests**

```ts
it("[REQ-FR-MAP-001] writes segments and layers in the map's order (the Jasper support link)", () => {
  const view = { longitude: -117.918, latitude: 52.689, zoom: 11.556, where: "" };
  const { url } = writeLink({ map: "us-canada", mode: "advanced", tab: "tsd", dates: datesValue("2024-07-24", "2024-07-24", "advanced"),
    start: "2024-07-24", end: "2024-07-24", fires: ["fires_viirs_noaa21"], alerts: ["fire-perimeter"],
    overlays: ["countries"], imagery: "noaa21_crtc", basemap: "earth" }, view, false);
  expect(url).toBe("https://firms.modaps.eosdis.nasa.gov/usfs/map/#t:tsd;m:advanced;d:2024-07-24,2024-07-24;l:fires_viirs_noaa21,fire-perimeter,countries,noaa21_crtc,earth;@-117.918,52.689,11.556z");
});
it("[REQ-FR-MAP-001] writes dates the way each mode reads them", () => {
  expect(datesValue("2026-07-01", "2026-07-31", "basic")).toBe("2026-07-01..2026-07-31");
  expect(datesValue("2026-11-12", "2026-11-18", "smoke")).toBe("2026-11-12..2026-11-18,2026-11-18");
  expect(datesValue("2026-11-18", "2026-11-18", "basic")).toBe("2026-11-18,2026-11-18");
});
it("[REQ-FR-MAP-008] rejects a layer the mode lacks and never writes i:", () => { /* orbit layer in basic → UrlBuilderError; url !~ /[#;]i:/ */ });
```

- [ ] **Step 2:** Run `npx vitest run test/unit/urls/link.test.ts`. It should fail.
- [ ] **Step 3:** Implement `link.ts`.
  - `writeLink` validates through the existing `checkLayers` (moved here) and writes
    `formatView(view…)`.
  - `describeLink` keeps today's description sentence structure. It names the Time Based
    form ("colored by hours since detection" / "by days since detection, up to 5 days"),
    the imagery and the perimeters. It says FIRMS shows its best data (standard processing
    where available), citing `SP_VS_NRT_ENTRY`.
  - `frameView` is today's view block from `buildFireMapUrls`, unchanged in behavior.
- [ ] **Step 4:** Run `npx vitest run test/unit/urls`. The new tests pass. The old
  `maplinks.test.ts` view tests still pass through the re-exports.
- [ ] **Step 5:** Commit: `refactor(maplinks): one link writer in the map's order (WK-32)`.

### Task 4: Question registry, mode and date rules, simple sets (overview, detail, burned_area)

**Files:**
- Create: `src/maplinks/questions.ts`, `src/maplinks/sets/simple.ts`
- Modify: `src/maplinks/builder.ts` (replace `resolveStretches`/`resolveSmoke` with
  registry dispatch), `src/maplinks/index.ts`
- Test: `test/unit/urls/maplinks.test.ts` (rewrite the FR-MAP-007 tests; update the golden
  tests)

**Interfaces:**
- Consumes: Tasks 2–3.
- Produces:

```ts
export const QUESTION_KINDS = ["overview","smoke","missing_detections","timing","next_overpass","fire_progress","detail","burned_area"] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];
export interface SetContext {
  input: FireMapInput; map: MapName; mode: string; sensors: SensorId[] | undefined;
  start: IsoDate; end: IsoDate; period: Period | undefined; today: IsoDate;
  coverage: Coverage; view: View; notes: string[];
}
export interface StepSpec { title: string; look_for: string; answers_question: boolean; link: LinkSpec }
export interface QuestionKindEntry {
  id: QuestionKind; when: string; examples: readonly string[]; mode: string;
  faq_entries: readonly string[]; build: (ctx: SetContext) => StepSpec[];
}
export const QUESTIONS: Readonly<Record<QuestionKind, QuestionKindEntry>>;
export function questionGuide(): string;   // the classification text the tool and instructions use
export function splitRange(start: IsoDate, end: IsoDate, max?: number): [IsoDate, IsoDate][];
```

`FireMapInput` gains:
- `question: QuestionKind` (required);
- `smoke_focus?: "pyrocumulonimbus" | "daytime_movement"`;
- `detailed?: boolean`;
- `processing?: "compare"`.

`FireMapLink` gains `step: number`, `title`, `look_for`, `answers_question: boolean`.
`FireMapResult` gains `faq_entries: string[]`.

Mode rule, in `resolveMode(input)` in `builder.ts`:
- `question` `smoke` gives `smoke`. A different `input.mode` gets a note saying smoke wins.
- Otherwise an explicit `input.mode` is used.
- Otherwise `overview` and `fire_progress` give `advanced` when `detailed` is set or
  `sensors` is given, and `basic` if not.
- `processing: "compare"` forces `advanced`.
- Otherwise the entry's `mode`.

- [ ] **Step 1: Write the failing tests**

```ts
it("[REQ-FR-MAP-011] keeps simple questions in Basic mode, past dates included (owner's Maryland view)", () => {
  const r = build({ question: "overview", map: "us-canada", area: { west: -79.49, south: 37.91, east: -74.98, north: 39.72 }, start_date: "2026-07-01", end_date: "2026-07-31" });
  expect(r.links.map((l) => l.url)).toEqual([
    "https://firms.modaps.eosdis.nasa.gov/usfs/map/?utm_source=firms-mcp&utm_medium=mcp#d:2026-07-01..2026-07-31;l:fire_layers_basic,countries,earth;@-76.5,38.7,8.6z",
    "https://firms.modaps.eosdis.nasa.gov/usfs/map/?utm_source=firms-mcp&utm_medium=mcp#t:tsd-daily;d:2026-07-01..2026-07-31;l:fire_layers_basic,countries,earth;@-76.5,38.7,8.6z",
  ]);
  expect(r.links.filter((l) => l.answers_question).map((l) => l.step)).toEqual([1]);
});
it("[REQ-FR-MAP-011] moves to Advanced only for detailed questions; smoke always wins", () => {
  expect(build({ question: "overview", sensors: ["viirs_noaa21"], period: "24hrs" }).links[0]?.mode).toBe("advanced");
  expect(build({ question: "overview", detailed: true, period: "24hrs" }).links[0]?.mode).toBe("advanced");
  const s = build({ question: "smoke", mode: "advanced", period: "24hrs" });
  expect(s.links[0]?.mode).toBe("smoke");
  expect(s.notes.join()).toMatch(/smoke/i);
});
it("[REQ-FR-MAP-016] splits ranges longer than 31 days instead of letting the map collapse them", () => {
  const r = build({ question: "overview", start_date: "2026-01-01", end_date: "2026-03-15" });
  expect(r.links.filter((l) => !l.url.includes("t:")).map((l) => l.dates)).toEqual(["2026-01-01..2026-01-31","2026-02-01..2026-03-03","2026-03-04..2026-03-15"]);
  expect(r.notes.join()).toMatch(/31 days/);
});
it("[REQ-FR-MAP-001] defaults to the map's own view: Basic mode, last 24 hours", () => {
  expect(build({ question: "overview" }).links[0]?.url).toBe(`${MAP}#d:24hrs;l:fire_layers_basic,country-outline,earth;@0.0,0.0,3.0z`);
});
```

Also:
- Every test still calling `build({...})` gains a `question`.
- Delete the five FR-MAP-007 tests.
- Mark FR-MAP-007 `superseded` (Task 8).

- [ ] **Step 2:** Run `npx vitest run test/unit/urls/maplinks.test.ts`. It should fail.
- [ ] **Step 3:** Implement the registry with all eight entries.
  - Each `when` and `examples` covers the owner's triggers (design §2).
  - The examples include the Papua New Guinea question under `smoke` and the Jasper
    question under `missing_detections`.
  - The `build` of kinds from Tasks 5–7 throws "not built yet" until those tasks.
  - `overview`:
    - step 1 is the whole period (split per `splitRange`);
    - step 2 is the same with `timeBasedTab`, only when the period is longer than one day
      or is `48hrs`, `72hrs` or `7days`;
    - recent periods keep their `d:` name (`7days`).
  - `detail` is one Advanced link with sensors, extras and `compare`.
  - `burned_area` is today's behavior.
  - Background: Dark Gray for fire-only links in modes that offer it, Blue Marble when the
    link has imagery and in Basic and Smoke.
- [ ] **Step 4:** Run `npx vitest run test/unit/urls`. It should pass.
- [ ] **Step 5:** Commit: `feat(maplinks): question kinds; Basic by default; top-of-list layers (WK-32)`.

### Task 5: Day-by-day sets — missing_detections, timing, next_overpass, fire_progress

**Files:**
- Create: `src/maplinks/sets/days.ts`
- Modify: `src/maplinks/questions.ts`
- Test: `test/unit/urls/sets.test.ts`

**Interfaces:**
- Consumes: Tasks 2–4. The day asked about is `end_date ?? start_date ?? today`.

- [ ] **Step 1: Write the failing tests**

```ts
const JASPER = { question: "missing_detections" as const, map: "us-canada" as const, sensors: ["viirs_noaa21" as const],
  center: { longitude: -117.918, latitude: 52.689 }, zoom: 11.556, start_date: "2024-07-24" };
it("[REQ-FR-MAP-014] builds FIRMS support's Jasper set: day before, the day (the answer), day after", () => {
  const r = build(JASPER);
  const segs = (u: string) => u.split("#")[1]?.split(";").slice(0, 4).join(";");
  expect(r.links.map((l) => segs(l.url))).toEqual([
    "t:tsd;m:advanced;d:2024-07-23,2024-07-23;l:fires_viirs_noaa21,countries,noaa21_crtc,earth",
    "t:tsd;m:advanced;d:2024-07-24,2024-07-24;l:fires_viirs_noaa21,countries,noaa21_crtc,earth",
    "t:tsd;m:advanced;d:2024-07-25,2024-07-25;l:fires_viirs_noaa21,countries,noaa21_crtc,earth",
  ]); // perimeters left out: older than 12 months before TODAY (2026-11-18)
  expect(r.links.map((l) => l.answers_question)).toEqual([false, true, false]);
  expect(r.faq_entries).toEqual(expect.arrayContaining([
    "faq.getting-started.why-was-a-particular-fire-not-detected",
    "faq.caveats.how-do-i-know-if-a-fire-detection-was-missed-due-to-cloud-or",
    "faq.getting-started.what-time-does-the-satellite-pass-over-my-area"]));
  expect(r.notes.join()).toMatch(/cannot tell which later day/);
});
it("[REQ-FR-MAP-014] for today: no future day, plus an orbit-tracks step", () => {
  const r = build({ question: "missing_detections", map: "us-canada", area: BOX });
  expect(r.links.map((l) => l.dates)).toEqual(["2026-11-17,2026-11-17", "2026-11-18,2026-11-18", "today,today"]);
  expect(r.links[2]?.layers).toEqual(expect.arrayContaining(["NOAA-21_Orbit_Asc", "NOAA-21_Orbit_Dsc"]));
  expect(r.links[1]?.layers).toContain("fire-perimeter");
});
it("[REQ-FR-MAP-012] keeps a step with imagery when the named satellite has no data, and says so", () => {
  const r = build({ ...JASPER, start_date: "2020-07-01" });
  expect(r.links[1]?.layers).toEqual(["countries", "noaa20_crtc", "earth"]);
  expect(r.notes.join()).toMatch(/NOAA-21.*no data/);
});
it("[REQ-FR-MAP-014] timing: Time Based over the dates, then that day's orbit tracks", () => { /* 2 steps; step 1 t:tsd-daily for 3 days; step 2 orbits */ });
it("[REQ-FR-MAP-014] next_overpass: today's orbit tracks with fires colored by hours", () => { /* 1 step, d:today,today, t:tsd */ });
it("[REQ-FR-MAP-014] fire_progress: whole period first, then every day up to 14", () => {
  const short = build({ question: "fire_progress", start_date: "2025-01-07", end_date: "2025-01-16" });
  expect(short.links.length).toBe(11);
  expect(short.links[0]?.answers_question).toBe(true);
  const long = build({ question: "fire_progress", start_date: "2025-01-01", end_date: "2025-01-31" });
  const days = long.links.slice(1).map((l) => l.start_date);
  expect(days.length).toBe(14);
  expect(days.slice(0, 3)).toEqual(["2025-01-01", "2025-01-02", "2025-01-03"]);
  expect(days.at(-1)).toBe("2025-01-31");
});
```

- [ ] **Step 2:** Run `npx vitest run test/unit/urls/sets.test.ts`. It should fail.
- [ ] **Step 3:** Implement the four builders in `days.ts` and register them.
  - **`missing_detections`:**
    - Advanced, `t:tsd`, single-day links, `imageryLayer(day)`, `perimeterLayer`, Blue
      Marble;
    - D + 1 is left out when it is after today;
    - the orbit step is added when D ≥ today − 1. Its d is the literal `today,today`, and it
      reuses the `next_overpass` builder;
    - the note says the server cannot tell which later day detections came back, and
      suggests opening the following days or the orbit tracks.
  - **`fire_progress` day picking:**
    - every day when there are 14 or fewer;
    - otherwise the first 3 days, then 10 days evenly spaced, then the last day.
  - **Wording:** step titles and `look_for` text follow design §5.4. For example, step 2 of
    missing_detections looks for clouds over the fire area where detections are missing.
- [ ] **Step 4:** Run `npx vitest run test/unit/urls`. It should pass.
- [ ] **Step 5:** Commit: `feat(maplinks): day-by-day guided sets (WK-32)`.

### Task 6: Smoke set

**Files:**
- Create: `src/maplinks/sets/smoke.ts`
- Modify: `src/maplinks/questions.ts`
- Test: `test/unit/urls/sets.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
const SAIBAI = { question: "smoke" as const, area: { west: 142.1, south: -9.9, east: 143.1, north: -8.9 }, period: "7days" as const };
it("[REQ-FR-MAP-015] builds the Papua New Guinea smoke set: the whole week first, then each day newest first", () => {
  const r = build(SAIBAI);
  expect(r.links[0]?.url).toBe(`${MAP}#m:smoke;d:2026-11-12..2026-11-18,2026-11-18;l:fires_landsat_landsat,fires_modis_aqua,fires_modis_terra,fires_viirs_noaa20,fires_viirs_noaa21,noaa20_omps_aerosol=pal-default..squash,countries,noaa21_crtc,earth;@144.5,-9.8,7.1z`);
  expect(r.links.slice(1).map((l) => l.dates)).toEqual(["2026-11-18","2026-11-17","2026-11-16","2026-11-15","2026-11-14","2026-11-13","2026-11-12"].map((d) => `${d},${d}`));
  expect(r.links.map((l) => l.answers_question)).toEqual([true, false, false, false, false, false, false, false]);
});
it("[REQ-FR-MAP-015] uses the pyrocumulonimbus index and GOES GeoColor only when asked and available", () => {
  expect(build({ ...SAIBAI, smoke_focus: "pyrocumulonimbus" }).links[0]?.layers).toContain("noaa20_omps_aerosol_pyro=pal-default..squash");
  const png = build({ ...SAIBAI, smoke_focus: "daytime_movement" });
  expect(png.links.some((l) => l.layers.some((id) => id.startsWith("goes_")))).toBe(false);
  expect(png.notes.join()).toMatch(/GOES/);
  const la = build({ question: "smoke", area: BOX, period: "24hrs", smoke_focus: "daytime_movement" });
  expect(la.links.at(-1)?.layers).toContain("goes_w_color");
});
it("[REQ-FR-MAP-015] says so when no Aerosol Index covers the dates", () => {
  expect(build({ question: "smoke", start_date: "2011-06-01" }).notes.join()).toMatch(/no OMPS Aerosol Index/);
});
```

- [ ] **Step 2:** Run the tests. They should fail.
- [ ] **Step 3:** Implement `smoke.ts`.
  - Step 1 is the whole period: fires, Aerosol Index for the last day, imagery for the last
    day.
  - Then up to 7 daily steps, newest first; with one-day periods, only step 1.
  - The GOES step comes last, for the last day.
  - The old Saibai golden test is replaced by this one; delete it from `maplinks.test.ts`.
- [ ] **Step 4:** Run `npx vitest run test/unit/urls`. It should pass.
- [ ] **Step 5:** Commit: `feat(maplinks): smoke guided set (WK-32)`.

### Task 7: Tool v2.0.0 and server instructions

**Files:**
- Modify: `src/tools/firms_build_fire_map_url/tool.ts`, `src/server/instructions.ts`,
  `src/version.ts`, `package.json`, `contracts/tools.json` (via `npm run contracts`)
- Test: `test/unit/tools/tools.test.ts`

**Interfaces:**
- Consumes: `QUESTION_KINDS`, `QUESTIONS`, `questionGuide()` (Task 4).

- [ ] **Step 1: Write the failing tests**

```ts
it("[REQ-FR-MAP-011] requires a question kind and explains each one from the registry", async () => {
  // calling firms_build_fire_map_url without `question` → tool error naming `question`
  // the tool's inputSchema `question` description contains questionGuide()
});
it("[REQ-FR-MAP-017] tells the model to use only tool-built links and to present steps", () => {
  for (const phrase of ["only links this tool returned", "Never write, shorten, or edit a Fire Map URL", "smoke always wins"])
    expect(INSTRUCTIONS).toContain(phrase);
  for (const kind of QUESTION_KINDS) expect(INSTRUCTIONS).toContain(kind);
  for (const q of Object.values(QUESTIONS)) for (const ex of q.examples) expect(INSTRUCTIONS).toContain(ex);
});
```

- [ ] **Step 2:** Run `npx vitest run test/unit/tools`. It should fail.
- [ ] **Step 3: Tool.** Update the tool as in design §5.1:
  - `question` required, described by `questionGuide()`;
  - `smoke_focus`, `detailed` and `processing` added;
  - output fields added;
  - the description paragraphs rewritten (guided sets, Basic by default, smoke always wins,
    FIRMS shows its best data in the top layers);
  - version `2.0.0`.
- [ ] **Step 4: Instructions.** Rewrite them as in design §5.7:
  - CHOOSING WHAT TO SHOW embeds `questionGuide()`;
  - STANDARD DATA FIRST is split into map (top layers) and API (unchanged);
  - add a LINKS section with the exact phrases tested;
  - PRESENT covers numbered steps, the ★ step first, and quoting `faq_entries`;
  - keep the clarifying-question advice.

  Bump `0.5.0` in `src/version.ts` and `package.json`. Run `npm run contracts`.
- [ ] **Step 5:** Run `npm test && npm run contracts:check`. It should pass.
- [ ] **Step 6:** Commit: `feat(tools): firms_build_fire_map_url 2.0.0 with guided sets (WK-32)`.

### Task 8: Records, glossary, catalog check, live verification

**Files:**
- Create: `CONTEXT.md`, `docs/decisions/0014-guided-fire-map-link-sets.md`
- Modify:
  - `docs/project/requirements.yaml`;
  - `docs/design/MAP_LINKS.md`, `docs/design/TOOLS.md`, `docs/design/URL_BUILDERS.md`;
  - `docs/decisions/0011-…md` (§4: "superseded for map links by ADR-0014");
  - `docs/decisions/README.md`;
  - `docs/project/RUNNING_LIST.md` (WK-32), `docs/project/WORK_SUMMARY.md`;
  - `docs/arl/ARL_ASSESSMENT_LOG.md` (append);
  - `CHANGELOG.md`.

- [ ] **Step 1: Requirements.**
  - FR-MAP-007 gets `status: superseded`, with a note pointing to ADR-0014.
  - FR-MAP-003, 009 and 010 are reworded for top-of-list layers and the smoke imagery.
  - New `implemented` entries:
    - FR-MAP-011: question kinds and mode rule;
    - FR-MAP-012: top-of-list layers;
    - FR-MAP-013: imagery and perimeters;
    - FR-MAP-014: Time Based coloring and day-by-day sets;
    - FR-MAP-015: smoke set;
    - FR-MAP-016: 31-day split;
    - FR-MAP-017: tool-built links only and step presentation.
  - Each has source "Owner feedback 2026-12-20".
- [ ] **Step 2: Glossary.** Write `CONTEXT.md` with the terms in design §5.6, each one
  defined in one or two sentences. TSD comes first: "Time since detection: the map's 'Time
  Based' fire coloring; `t:tsd` colors by hours, `t:tsd-daily` by days up to 5".
- [ ] **Step 3: Checks.** Run `npm run check`. Expected: lint, typecheck, knowledge
  validation, tests, contracts, traceability, build and smoke all pass.
- [ ] **Step 4: Catalog check.** Run `npm run map-catalog`. It contacts FIRMS twice. Expected:
  no layer the builders use is missing.
- [ ] **Step 5: Live check.** Open these on the live map in the browser pane:
  - step 2 of the Jasper set;
  - step 1 of the Papua New Guinea smoke set;
  - the today `missing_detections` set's orbit step.
  - step 2 of the Maryland overview (`t:tsd-daily` in Basic mode).

  For each, confirm that `location.hash` keeps every layer and the `t:` value, and that
  "Time Based" is selected where `t:` is set. Write the results in `MAP_LINKS.md` under
  "Verification performed".
- [ ] **Step 6:** Commit: `docs: ADR-0014, requirements, glossary and records for WK-32`.
- [ ] **Step 7:** Update the memory notes `firms-mcp-project` and
  `fire-map-link-preferences`: maps use the top-of-list layers (standard first stays for API
  URLs), guided sets, the question kinds, TSD forms and perimeter rules.
