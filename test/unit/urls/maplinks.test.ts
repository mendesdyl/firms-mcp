import { describe, expect, it } from "vitest";
import { LIMITATIONS, SP_VS_NRT_ENTRY } from "../../../src/common/index.js";
import { loadKnowledgeBase } from "../../../src/knowledge/index.js";
import {
  aerosolLayer,
  allowedLayers,
  buildFireMapUrls,
  fitZoom,
  formatView,
  MAP_CATALOG,
  mapCenter,
  QUESTION_KINDS,
  QUESTIONS,
  questionGuide,
  resolveMode,
  splitRange,
  VISIBLE_MAP,
} from "../../../src/maplinks/index.js";
import { COVERAGE, TODAY } from "./fixtures.js";

const MAP = "https://firms.modaps.eosdis.nasa.gov/map/?utm_source=firms-mcp&utm_medium=mcp";
const BOX = { west: -119.2, south: 33.8, east: -117.6, north: 34.6 };

function build(input: Parameters<typeof buildFireMapUrls>[0]) {
  return buildFireMapUrls(input, COVERAGE, TODAY);
}

describe("Fire Map links", () => {
  it("[REQ-FR-MAP-001] defaults to the map's own view: Basic mode, last 24 hours", () => {
    expect(build({ question: "overview" }).links[0]?.url).toBe(
      `${MAP}#d:24hrs;l:fire_layers_basic,country-outline,earth;@0.0,0.0,3.0z`,
    );
    const result = build({ question: "overview" });
    expect(result.links).toHaveLength(1);
    expect(result.links[0]).toMatchObject({ step: 1, answers_question: true });
    expect(result.limitations).toBe(LIMITATIONS);
  });

  it("[REQ-FR-MAP-008] frames an area with a center and zoom, never the map's drawn box", () => {
    const [link] = build({ question: "overview", area: BOX, period: "7days" }).links;
    expect(link?.url).toBe(
      `${MAP}#d:7days;l:fire_layers_basic,countries,earth;@-118.16,34.15,10.10z`,
    );
    expect(link?.description).not.toMatch(/box/);
  });

  it("[REQ-FR-MAP-008] fits the zoom to the map's visible area, in the map's own precision", () => {
    expect(VISIBLE_MAP).toEqual({ width: 1132, height: 678 });
    expect(fitZoom({ west: -79.49, south: 37.91, east: -74.98, north: 39.72 })).toBe(8.6);
    expect(fitZoom({ west: -180, south: -90, east: 180, north: 90 })).toBe(2.2);
    expect(formatView(-77.235, 38.815, 8.6)).toBe("@-77.2,38.8,8.6z");
    expect(formatView(-118.4, 34.2, 10.1)).toBe("@-118.40,34.20,10.10z");
    expect(formatView(-0.0001, 51.5, 12)).toBe("@0.000,51.500,12.000z");
    // The place lands in the middle of the visible area: left of the 380-pixel menu, between the
    // top bar and the bottom tool bar (checked in the map: -77.19, 38.85 at that pixel).
    const center = mapCenter(-77.235, 38.815, 8.6);
    expect(center.longitude).toBeCloseTo(-76.546, 3);
    expect(center.latitude).toBeCloseTo(38.663, 3);
    for (const input of [
      { area: BOX },
      { area: BOX, start_date: "2026-07-01" },
      { area: BOX, mode: "smoke" as const },
      { map: "us-canada" as const, area: BOX, period: "7days" as const },
    ]) {
      for (const link of build({ question: "overview", ...input }).links)
        expect(link.url).not.toMatch(/[#;]i:/);
    }
  });

  it("[REQ-FR-MAP-010] builds the owner's Maryland link in detail: top-of-list layers on Dark Gray", () => {
    const result = build({
      question: "detail",
      map: "us-canada",
      area: { west: -79.49, south: 37.91, east: -74.98, north: 39.72 },
      start_date: "2026-07-01",
      end_date: "2026-07-31",
    });
    expect(result.links.map((l) => l.url)).toEqual([
      "https://firms.modaps.eosdis.nasa.gov/usfs/map/?utm_source=firms-mcp&utm_medium=mcp#m:advanced;d:2026-07-01..2026-07-31;l:fires_landsat_landsat,fires_modis_aqua,fires_modis_terra,fires_viirs_noaa20,fires_viirs_noaa21,fires_viirs_snpp,countries,dark_gray;@-76.5,38.7,8.6z",
    ]);
    expect(result.links[0]).toMatchObject({ step: 1, answers_question: true });
    expect(result.notes.join("\n")).not.toMatch(/standard-processing/);
  });

  // replaced in Task 6: the smoke question kind throws "not built yet" until then.
  it.skip("[REQ-FR-MAP-009] builds the owner's Saibai smoke link: fires, Aerosol Index, regional view", () => {
    const result = build({
      question: "smoke",
      area: { west: 142.1, south: -9.9, east: 143.1, north: -8.9 },
      period: "7days",
    });
    expect(result.links.map((l) => l.url)).toEqual([
      `${MAP}#m:smoke;d:2026-11-12..2026-11-18,2026-11-18;l:fires_landsat_landsat,fires_modis_aqua,fires_modis_terra,fires_viirs_noaa20,fires_viirs_noaa21,noaa20_omps_aerosol=pal-default..squash,countries,earth;@144.5,-9.8,7.1z`,
    ]);
    const [link] = result.links;
    expect(link?.description).toMatch(/NOAA-20 OMPS Aerosol Index for 2026-11-18/);
    expect(link?.description).toMatch(/tracking the transport of smoke/);
    expect(result.notes.join("\n")).toMatch(/Suomi NPP is left out/);
    expect(result.notes.join("\n")).toMatch(/no standard-processing fire layers/);
  });

  it("[REQ-FR-MAP-009] picks the Aerosol Index satellite by date and keeps an explicit zoom", () => {
    const old = build({
      question: "overview",
      mode: "smoke",
      start_date: "2024-08-01",
      end_date: "2024-08-03",
    });
    expect(old.links[0]?.dates).toBe("2024-08-01..2024-08-03,2024-08-03");
    expect(old.links[0]?.layers).toContain("snpp_omps_aerosol=pal-default..squash");
    expect(aerosolLayer("2026-11-02")).toBe("noaa20_omps_aerosol");
    expect(aerosolLayer("2011-01-01")).toBeUndefined();
    const ancient = build({ question: "overview", mode: "smoke", start_date: "2011-06-01" });
    expect(ancient.notes.join("\n")).toMatch(/no OMPS Aerosol Index layer/);
    const center = build({
      question: "overview",
      mode: "smoke",
      center: { longitude: 142.6, latitude: -10 },
    });
    expect(center.links[0]?.url).toMatch(/;@144\.5,-10\.4,7\.1z$/);
    const zoomed = build({
      question: "overview",
      mode: "smoke",
      center: { longitude: 142.6, latitude: -10 },
      zoom: 9,
    });
    expect(zoomed.links[0]?.url).toMatch(/;@143\.12,-10\.12,9\.00z$/);
  });

  it("[REQ-FR-MAP-001] centers on a point at a zoom, in the middle of the visible map", () => {
    const [link] = build({
      question: "overview",
      center: { longitude: -118.5, latitude: 34.1 },
      zoom: 7,
    }).links;
    // 190 pixels east and 42 pixels south of the point at 0.011° per pixel.
    expect(link?.url).toMatch(/;@-116\.4,33\.6,7\.0z$/);
  });

  it("[REQ-FR-URL-005] shows default sensors only for dates they have data", () => {
    const recent = build({ question: "overview", mode: "advanced", period: "24hrs" });
    expect(recent.links[0]?.layers).toEqual([
      "fires_modis_aqua",
      "fires_modis_terra",
      "fires_viirs_noaa20",
      "fires_viirs_noaa21",
      "country-outline",
      "dark_gray",
    ]);
    // Suomi NPP data end on 2026-11-02: shown when it has data for some of the dates.
    const past = build({ question: "detail", start_date: "2026-11-01", end_date: "2026-11-04" });
    expect(past.links.map((l) => [l.dates, l.layers.includes("fires_viirs_snpp")])).toEqual([
      ["2026-11-01..2026-11-04", true],
    ]);
    const later = build({ question: "detail", start_date: "2026-11-03", end_date: "2026-11-04" });
    expect(later.links[0]?.layers).not.toContain("fires_viirs_snpp");
    expect(later.notes.join("\n")).toMatch(/Suomi NPP is left out of the default sensors/);
  });

  it("[REQ-FR-MAP-002] validates layers against the catalog and the mode", () => {
    expect(() => build({ question: "overview", extra_layers: ["no_such_layer"] })).toThrow(
      /unknown Fire Map layer\(s\): no_such_layer/,
    );
    expect(() => build({ question: "overview", mode: "basic", sensors: ["modis"] })).toThrow(
      /not available in basic mode.*mode 'advanced'/,
    );
    expect(() => build({ question: "overview", basemap: "country-outline" })).toThrow(
      /not a basemap/,
    );
    expect(() => build({ question: "burned_area", extra_layers: ["noaa21_crtc"] })).toThrow(
      /not available in burned_area mode/,
    );
  });

  it("[REQ-FR-MAP-002] always ends the layer list with a basemap", () => {
    for (const link of build({ question: "overview", basemap: "street", overlays: [] }).links) {
      expect(link.layers.at(-1)).toBe("street");
    }
  });

  it("[REQ-FR-MAP-002] knows the renamed Basic-mode fire layer and the NOAA-21 layers", () => {
    expect(MAP_CATALOG.layers.has("fires_all")).toBe(false);
    expect(allowedLayers("basic").has("fire_layers_basic")).toBe(true);
    expect(allowedLayers("advanced").has("fires_viirs_noaa21_sp")).toBe(true);
  });

  it("[REQ-FR-MAP-002] allows the plain orbit-track layers in Advanced mode, as the live map does", () => {
    for (const id of [
      "NOAA-21_Orbit_Asc",
      "NOAA-21_Orbit_Dsc",
      "NOAA-20_Orbit_Asc",
      "Suomi_NPP_Orbit_Dsc",
      "Terra_Orbit_Asc",
      "Aqua_Orbit_Dsc",
    ])
      expect(allowedLayers("advanced").has(id), id).toBe(true);
    expect(allowedLayers("basic").has("NOAA-21_Orbit_Asc")).toBe(false);
    expect(allowedLayers("advanced").has("fire-perimeter")).toBe(true);
  });

  it("[REQ-FR-DATA-002] validates dates, places, and zoom", () => {
    const q = { question: "overview" } as const;
    expect(() => build({ ...q, start_date: "2026-11-19" })).toThrow(/in the future/);
    expect(() => build({ ...q, period: "24hrs", start_date: "2026-07-01" })).toThrow(
      /either a period or start_date/,
    );
    expect(() => build({ ...q, area: BOX, center: { longitude: 0, latitude: 0 } })).toThrow(
      /either an area or a center/,
    );
    expect(() => build({ ...q, zoom: 20 })).toThrow(/zoom must be between 1 and 16/);
  });

  it("[REQ-FR-MAP-004] supports the US/Canada map and its zoom limits", () => {
    const result = build({
      question: "overview",
      map: "us-canada",
      center: { longitude: -100, latitude: 45 },
      zoom: 5,
    });
    expect(result.links[0]?.url).toMatch(
      /^https:\/\/firms\.modaps\.eosdis\.nasa\.gov\/usfs\/map\/\?utm_source=firms-mcp&utm_medium=mcp#/,
    );
    expect(() => build({ question: "overview", map: "us-canada", zoom: 3 })).toThrow(
      /zoom must be between 4 and 16/,
    );
  });

  it("[REQ-FR-MAP-005] adds referral parameters unless turned off", () => {
    const [link] = build({ question: "overview", referral: false }).links;
    expect(link?.url.startsWith("https://firms.modaps.eosdis.nasa.gov/map/#")).toBe(true);
  });

  it("[REQ-FR-MAP-006] describes each link in plain language", () => {
    const [link] = build({
      question: "detail",
      area: BOX,
      sensors: ["modis"],
      start_date: "2026-07-01",
    }).links;
    expect(link?.description).toMatch(
      /^Opens the FIRMS Fire Map \(Advanced Mode\) showing .*MODIS.* for 2026-07-01 \(UTC\), with Borders \/ Roads - DETAILED, over the area west -119\.2, south 33\.8, east -117\.6, north 34\.6, .* on the Dark Gray basemap\./,
    );
    expect(link?.description).toContain(`FAQ entry ${SP_VS_NRT_ENTRY}`);
    expect(build({ question: "overview", period: "7days" }).links[0]?.description).toMatch(
      / for the last 7 days,/,
    );
  });
});

describe("question kinds", () => {
  const MARYLAND = { west: -79.49, south: 37.91, east: -74.98, north: 39.72 };

  it("[REQ-FR-MAP-011] keeps simple questions in Basic mode, past dates included (owner's Maryland view)", () => {
    const r = build({
      question: "overview",
      map: "us-canada",
      area: MARYLAND,
      start_date: "2026-07-01",
      end_date: "2026-07-31",
    });
    expect(r.links.map((l) => l.url)).toEqual([
      "https://firms.modaps.eosdis.nasa.gov/usfs/map/?utm_source=firms-mcp&utm_medium=mcp#d:2026-07-01..2026-07-31;l:fire_layers_basic,countries,earth;@-76.5,38.7,8.6z",
      "https://firms.modaps.eosdis.nasa.gov/usfs/map/?utm_source=firms-mcp&utm_medium=mcp#t:tsd-daily;d:2026-07-01..2026-07-31;l:fire_layers_basic,countries,earth;@-76.5,38.7,8.6z",
    ]);
    expect(r.links.filter((l) => l.answers_question).map((l) => l.step)).toEqual([1]);
    expect(r.links.map((l) => l.step)).toEqual([1, 2]);
    const step2 = r.links[1]?.description ?? "";
    expect(step2).toMatch(/days since detection/);
    expect(step2).toContain(SP_VS_NRT_ENTRY);
    expect(r.faq_entries).toEqual(QUESTIONS.overview.faq_entries);
  });

  it("[REQ-FR-MAP-011] moves to Advanced only for detailed questions; smoke always wins", () => {
    expect(
      build({ question: "overview", sensors: ["viirs_noaa21"], period: "24hrs" }).links[0]?.mode,
    ).toBe("advanced");
    expect(build({ question: "overview", detailed: true, period: "24hrs" }).links[0]?.mode).toBe(
      "advanced",
    );
    // The smoke set itself is built in Task 6; the mode rule is checked directly here.
    const s = resolveMode({ question: "smoke", mode: "advanced" });
    expect(s.mode).toBe("smoke");
    expect(s.notes.join()).toMatch(/smoke/i);
    expect(resolveMode({ question: "smoke" })).toEqual({ mode: "smoke", notes: [] });
    expect(resolveMode({ question: "overview" }).mode).toBe("basic");
    expect(resolveMode({ question: "fire_progress", sensors: ["modis"] }).mode).toBe("advanced");
    expect(resolveMode({ question: "fire_progress" }).mode).toBe("basic");
    expect(resolveMode({ question: "overview", mode: "burned_area" }).mode).toBe("burned_area");
    expect(resolveMode({ question: "overview", processing: "compare" }).mode).toBe("advanced");
    expect(resolveMode({ question: "missing_detections" }).mode).toBe("advanced");
    expect(resolveMode({ question: "burned_area" }).mode).toBe("burned_area");
  });

  it("[REQ-FR-MAP-016] splits ranges longer than 31 days instead of letting the map collapse them", () => {
    const r = build({ question: "overview", start_date: "2026-01-01", end_date: "2026-03-15" });
    expect(r.links.filter((l) => !l.url.includes("t:")).map((l) => l.dates)).toEqual([
      "2026-01-01..2026-01-31",
      "2026-02-01..2026-03-03",
      "2026-03-04..2026-03-15",
    ]);
    expect(r.notes.join()).toMatch(/31 days/);
    // The parts of a split range are one step: step 1 answers the question, step 2 adds color.
    expect(r.links.map((l) => [l.step, l.answers_question])).toEqual([
      [1, true],
      [1, true],
      [1, true],
      [2, false],
      [2, false],
      [2, false],
    ]);
    expect(splitRange("2026-01-01", "2026-01-31")).toEqual([["2026-01-01", "2026-01-31"]]);
    expect(splitRange("2026-01-01", "2026-02-01")).toEqual([
      ["2026-01-01", "2026-01-31"],
      ["2026-02-01", "2026-02-01"],
    ]);
    expect(splitRange("2026-01-01", "2026-01-05", 2)).toEqual([
      ["2026-01-01", "2026-01-02"],
      ["2026-01-03", "2026-01-04"],
      ["2026-01-05", "2026-01-05"],
    ]);
  });

  it("[REQ-FR-MAP-011] overview: Time Based step only for periods longer than a day", () => {
    const week = build({ question: "overview", period: "7days" });
    expect(week.links.map((l) => l.dates)).toEqual(["7days", "7days"]);
    expect(week.links[1]?.url).toContain("#t:tsd-daily;d:7days;");
    expect(build({ question: "overview", period: "48hrs" }).links).toHaveLength(2);
    expect(build({ question: "overview", period: "today" }).links).toHaveLength(1);
    expect(build({ question: "overview", period: "24hrs" }).links).toHaveLength(1);
    expect(build({ question: "overview", mode: "smoke", period: "7days" }).links).toHaveLength(1);
    const day = build({ question: "overview", start_date: "2026-07-01" });
    expect(day.links.map((l) => l.dates)).toEqual(["2026-07-01,2026-07-01"]);
  });

  it("[REQ-FR-MAP-012] detail: one Advanced link with the sensors, extra layers and comparison", () => {
    const r = build({
      question: "detail",
      sensors: ["modis"],
      processing: "compare",
      start_date: "2026-07-01",
    });
    expect(r.links).toHaveLength(1);
    expect(r.links[0]?.layers).toEqual([
      "fires_modis_aqua_nrt",
      "fires_modis_aqua_sp",
      "fires_modis_terra_nrt",
      "fires_modis_terra_sp",
      "country-outline",
      "dark_gray",
    ]);
    const extras = build({
      question: "detail",
      extra_layers: ["fire-perimeter"],
      map: "us-canada",
    });
    expect(extras.links[0]?.layers).toContain("fire-perimeter");
  });

  it("[REQ-FR-MAP-012] leaves Landsat out of a standard-versus-NRT comparison, with a note", () => {
    const r = build({
      question: "detail",
      map: "us-canada",
      processing: "compare",
      start_date: "2026-07-01",
    });
    expect(r.links[0]?.layers.some((id) => id.startsWith("fires_landsat"))).toBe(false);
    expect(r.notes.join()).toMatch(/Landsat.*left out of the comparison/);
  });

  it("[REQ-FR-MAP-011] burned_area: one link in Burned Area mode", () => {
    const r = build({ question: "burned_area", period: "7days" });
    expect(r.links).toHaveLength(1);
    expect(r.links[0]?.url).toMatch(/#m:burned_area;d:7days;l:fires_/);
    expect(r.links[0]?.answers_question).toBe(true);
  });

  it("[REQ-FR-MAP-011] has a registry entry for every kind, with plain steps and real FAQ entries", () => {
    const kb = loadKnowledgeBase();
    expect(Object.keys(QUESTIONS)).toEqual([...QUESTION_KINDS]);
    for (const kind of QUESTION_KINDS) {
      const entry = QUESTIONS[kind];
      expect(entry.id).toBe(kind);
      expect(entry.when.length).toBeGreaterThan(20);
      expect(entry.examples.length).toBeGreaterThan(0);
      expect(entry.faq_entries.length).toBeGreaterThan(0);
      for (const id of entry.faq_entries) expect(kb.get(id), id).toBeDefined();
    }
    expect(QUESTIONS.smoke.examples).toContain(
      "I live south west papua new guinea. I would like to see how the fire detections are affecting smoke over the past week.",
    );
    expect(QUESTIONS.missing_detections.examples).toContain(
      "Why are there no active fire detections visible in FIRMS for the wildfire in Jasper, BC (July 24th, 2024)?",
    );
    const guide = questionGuide();
    for (const kind of QUESTION_KINDS) {
      expect(guide).toContain(kind);
      for (const example of QUESTIONS[kind].examples) expect(guide).toContain(example);
    }
    expect(guide).toMatch(/smoke always wins/i);
    for (const input of [
      { question: "overview" as const, start_date: "2026-01-01", end_date: "2026-03-15" },
      { question: "detail" as const, sensors: ["modis" as const], processing: "compare" as const },
      { question: "burned_area" as const },
    ]) {
      for (const link of build(input).links) {
        expect(link.title.split(/\s+/).length, link.title).toBeLessThanOrEqual(8);
        expect(`${link.title} ${link.look_for}`).not.toMatch(/\b[A-Z]{2,}\b/);
      }
    }
  });

  it("[REQ-FR-MAP-011] says which kinds are not built yet", () => {
    for (const kind of [
      "smoke",
      "missing_detections",
      "timing",
      "next_overpass",
      "fire_progress",
    ] as const)
      expect(() => build({ question: kind })).toThrow(/not built yet/);
    // @ts-expect-error: a question kind is required
    expect(() => build({})).toThrow(/question must be one of/);
  });
});
