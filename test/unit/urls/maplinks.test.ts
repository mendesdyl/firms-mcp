import { describe, expect, it } from "vitest";
import { LIMITATIONS } from "../../../src/common/index.js";
import {
  aerosolLayer,
  allowedLayers,
  buildFireMapUrls,
  fitZoom,
  formatView,
  MAP_CATALOG,
  mapCenter,
  VISIBLE_MAP,
} from "../../../src/maplinks/index.js";
import { COVERAGE, TODAY } from "./fixtures.js";

const MAP = "https://firms.modaps.eosdis.nasa.gov/map/?utm_source=firms-mcp&utm_medium=mcp";
const BOX = { west: -119.2, south: 33.8, east: -117.6, north: 34.6 };

function build(input: Parameters<typeof buildFireMapUrls>[0] = {}) {
  return buildFireMapUrls(input, COVERAGE, TODAY);
}

describe("Fire Map links", () => {
  it("[REQ-FR-MAP-001] defaults to the map's own view: Basic mode, last 24 hours", () => {
    const result = build();
    expect(result.links.map((l) => l.url)).toEqual([
      `${MAP}#d:24hrs;l:fire_layers_basic,country-outline,earth;@0.0,0.0,3.0z`,
    ]);
    expect(result.limitations).toBe(LIMITATIONS);
  });

  it("[REQ-FR-MAP-008] frames an area with a center and zoom, never the map's drawn box", () => {
    const [link] = build({ area: BOX, period: "7days" }).links;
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
      for (const link of build(input).links) expect(link.url).not.toMatch(/[#;]i:/);
    }
  });

  it("[REQ-FR-MAP-010] builds the owner's Maryland link: SP layers in the map's order on Dark Gray", () => {
    const result = build({
      map: "us-canada",
      area: { west: -79.49, south: 37.91, east: -74.98, north: 39.72 },
      start_date: "2026-07-01",
      end_date: "2026-07-31",
    });
    expect(result.links.map((l) => l.url)).toEqual([
      "https://firms.modaps.eosdis.nasa.gov/usfs/map/?utm_source=firms-mcp&utm_medium=mcp#m:advanced;d:2026-07-01..2026-07-31;l:fires_landsat_landsat,fires_modis_aqua_sp,fires_modis_terra_sp,fires_viirs_noaa20_sp,fires_viirs_noaa21_sp,fires_viirs_snpp_sp,countries,dark_gray;@-76.5,38.7,8.6z",
    ]);
  });

  it("[REQ-FR-MAP-009] builds the owner's Saibai smoke link: fires, Aerosol Index, regional view", () => {
    const result = build({
      area: { west: 142.1, south: -9.9, east: 143.1, north: -8.9 },
      period: "7days",
      mode: "smoke",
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
    const old = build({ mode: "smoke", start_date: "2024-08-01", end_date: "2024-08-03" });
    expect(old.links[0]?.dates).toBe("2024-08-01..2024-08-03,2024-08-03");
    expect(old.links[0]?.layers).toContain("snpp_omps_aerosol=pal-default..squash");
    expect(aerosolLayer("2026-11-02")).toBe("noaa20_omps_aerosol");
    expect(aerosolLayer("2011-01-01")).toBeUndefined();
    const ancient = build({ mode: "smoke", start_date: "2011-06-01" });
    expect(ancient.notes.join("\n")).toMatch(/no OMPS Aerosol Index layer/);
    const center = build({ mode: "smoke", center: { longitude: 142.6, latitude: -10 } });
    expect(center.links[0]?.url).toMatch(/;@144\.5,-10\.4,7\.1z$/);
    const zoomed = build({ mode: "smoke", center: { longitude: 142.6, latitude: -10 }, zoom: 9 });
    expect(zoomed.links[0]?.url).toMatch(/;@143\.12,-10\.12,9\.00z$/);
  });

  it("[REQ-FR-MAP-001] centers on a point at a zoom, in the middle of the visible map", () => {
    const [link] = build({ center: { longitude: -118.5, latitude: 34.1 }, zoom: 7 }).links;
    // 190 pixels east and 42 pixels south of the point at 0.011° per pixel.
    expect(link?.url).toMatch(/;@-116\.4,33\.6,7\.0z$/);
  });

  it("[REQ-FR-MAP-007] uses standard-processing layers for past dates standard data cover", () => {
    const result = build({ area: BOX, start_date: "2026-07-01", end_date: "2026-07-03" });
    expect(result.links.map((l) => l.url)).toEqual([
      `${MAP}#m:advanced;d:2026-07-01..2026-07-03;l:fires_modis_aqua_sp,fires_modis_terra_sp,fires_viirs_noaa20_sp,fires_viirs_noaa21_sp,fires_viirs_snpp_sp,countries,dark_gray;@-118.16,34.15,10.10z`,
    ]);
    expect(result.links[0]?.description).toMatch(/standard processing/);
  });

  it("[REQ-FR-MAP-007] splits at the end of standard coverage into an SP link and an NRT link", () => {
    const result = build({
      area: BOX,
      sensors: ["viirs_noaa20"],
      start_date: "2026-07-30",
      end_date: "2026-08-02",
    });
    expect(result.links.map((l) => [l.start_date, l.end_date, l.layers])).toEqual([
      ["2026-07-30", "2026-07-31", ["fires_viirs_noaa20_sp", "countries", "dark_gray"]],
      ["2026-08-01", "2026-08-02", ["fires_viirs_noaa20", "countries", "dark_gray"]],
    ]);
    expect(result.notes.join("\n")).toMatch(
      /VIIRS NOAA-20: standard-processing data currently end on 2026-07-31/,
    );
  });

  it("[REQ-FR-MAP-007] cuts links where any chosen sensor changes between SP and NRT", () => {
    const result = build({
      sensors: ["modis", "viirs_noaa20"],
      start_date: "2026-08-30",
      end_date: "2026-09-02",
    });
    expect(result.links.map((l) => [l.dates, l.layers.slice(0, 3)])).toEqual([
      [
        "2026-08-30..2026-08-31",
        ["fires_modis_aqua_sp", "fires_modis_terra_sp", "fires_viirs_noaa20"],
      ],
      ["2026-09-01..2026-09-02", ["fires_modis_aqua", "fires_modis_terra", "fires_viirs_noaa20"]],
    ]);
  });

  it("[REQ-FR-MAP-007] uses NRT for a sensor with no standard layer and says so", () => {
    const result = build({ area: BOX, sensors: ["landsat"], start_date: "2026-07-01" });
    expect(result.links[0]?.layers[0]).toBe("fires_landsat_landsat");
    expect(result.notes.join("\n")).toMatch(/Landsat.*no standard-processing product/);
    expect(result.links[0]?.description).toMatch(/near real-time/);
  });

  it("[REQ-FR-MAP-007] uses NRT layers for recent periods, with a note", () => {
    const result = build({ sensors: ["viirs_noaa21"], period: "72hrs" });
    expect(result.links[0]?.url).toBe(
      `${MAP}#m:advanced;d:72hrs;l:fires_viirs_noaa21,country-outline,dark_gray;@0.0,0.0,3.0z`,
    );
    expect(result.notes.join("\n")).toMatch(/standard-processing data cannot exist yet/);
  });

  it("[REQ-FR-URL-005] shows default sensors only for dates they have data", () => {
    const recent = build({ mode: "advanced", period: "24hrs" });
    expect(recent.links[0]?.layers).toEqual([
      "fires_modis_aqua",
      "fires_modis_terra",
      "fires_viirs_noaa20",
      "fires_viirs_noaa21",
      "country-outline",
      "dark_gray",
    ]);
    const past = build({ start_date: "2026-11-01", end_date: "2026-11-04" });
    expect(past.links.map((l) => [l.dates, l.layers.includes("fires_viirs_snpp")])).toEqual([
      ["2026-11-01..2026-11-02", true],
      ["2026-11-03..2026-11-04", false],
    ]);
  });

  it("[REQ-FR-MAP-002] validates layers against the catalog and the mode", () => {
    expect(() => build({ extra_layers: ["no_such_layer"] })).toThrow(
      /unknown Fire Map layer\(s\): no_such_layer/,
    );
    expect(() => build({ mode: "basic", sensors: ["modis"] })).toThrow(
      /not available in basic mode.*mode 'advanced'/,
    );
    expect(() => build({ basemap: "country-outline" })).toThrow(/not a basemap/);
    expect(() =>
      build({ mode: "burned_area", sensors: ["modis"], start_date: "2026-07-01" }),
    ).toThrow(/standard-processing layers.*advanced mode/);
  });

  it("[REQ-FR-MAP-002] always ends the layer list with a basemap", () => {
    for (const link of build({ basemap: "street", overlays: [] }).links) {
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
    expect(() => build({ start_date: "2026-11-19" })).toThrow(/in the future/);
    expect(() => build({ period: "24hrs", start_date: "2026-07-01" })).toThrow(
      /either a period or start_date/,
    );
    expect(() => build({ area: BOX, center: { longitude: 0, latitude: 0 } })).toThrow(
      /either an area or a center/,
    );
    expect(() => build({ zoom: 20 })).toThrow(/zoom must be between 1 and 16/);
  });

  it("[REQ-FR-MAP-004] supports the US/Canada map and its zoom limits", () => {
    const result = build({ map: "us-canada", center: { longitude: -100, latitude: 45 }, zoom: 5 });
    expect(result.links[0]?.url).toMatch(
      /^https:\/\/firms\.modaps\.eosdis\.nasa\.gov\/usfs\/map\/\?utm_source=firms-mcp&utm_medium=mcp#/,
    );
    expect(() => build({ map: "us-canada", zoom: 3 })).toThrow(/zoom must be between 4 and 16/);
  });

  it("[REQ-FR-MAP-005] adds referral parameters unless turned off", () => {
    const [link] = build({ referral: false }).links;
    expect(link?.url.startsWith("https://firms.modaps.eosdis.nasa.gov/map/#")).toBe(true);
  });

  it("[REQ-FR-MAP-006] describes each link in plain language", () => {
    const [link] = build({ area: BOX, sensors: ["modis"], start_date: "2026-07-01" }).links;
    expect(link?.description).toBe(
      "Opens the FIRMS Fire Map (Advanced Mode) showing SP: MODIS / Aqua [1km], SP: MODIS / Terra [1km] (standard processing) for 2026-07-01 (UTC), over the area west -119.2, south 33.8, east -117.6, north 34.6, in the middle of the map's visible area (left of its menu) at zoom 10.10, on the Dark Gray basemap with Borders / Roads - DETAILED. The map, not this server, renders FIRMS data; times are UTC.",
    );
  });
});
