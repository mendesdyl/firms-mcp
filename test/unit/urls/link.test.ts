import { describe, expect, it } from "vitest";
import { UrlBuilderError } from "../../../src/common/index.js";
import { datesValue, type LinkSpec, writeLink } from "../../../src/maplinks/link.js";

describe("link writer", () => {
  it("[REQ-FR-MAP-001] writes segments and layers in the map's order (the Jasper support link)", () => {
    const view = { longitude: -117.918, latitude: 52.689, zoom: 11.556, where: "" };
    const { url } = writeLink(
      {
        map: "us-canada",
        mode: "advanced",
        tab: "tsd",
        dates: datesValue("2024-07-24", "2024-07-24", "advanced"),
        start: "2024-07-24",
        end: "2024-07-24",
        fires: ["fires_viirs_noaa21"],
        alerts: ["fire-perimeter"],
        overlays: ["countries"],
        imagery: "noaa21_crtc",
        basemap: "earth",
      },
      view,
      false,
    );
    expect(url).toBe(
      "https://firms.modaps.eosdis.nasa.gov/usfs/map/#t:tsd;m:advanced;d:2024-07-24,2024-07-24;l:fires_viirs_noaa21,fire-perimeter,countries,noaa21_crtc,earth;@-117.918,52.689,11.556z",
    );
  });

  it("[REQ-FR-MAP-001] writes dates the way each mode reads them", () => {
    expect(datesValue("2026-07-01", "2026-07-31", "basic")).toBe("2026-07-01..2026-07-31");
    expect(datesValue("2026-11-12", "2026-11-18", "smoke")).toBe(
      "2026-11-12..2026-11-18,2026-11-18",
    );
    expect(datesValue("2026-11-18", "2026-11-18", "basic")).toBe("2026-11-18,2026-11-18");
  });

  it("[REQ-FR-MAP-008] rejects a layer the mode lacks and never writes i:", () => {
    const view = { longitude: 0, latitude: 0, zoom: 3, where: "" };
    const base: LinkSpec = {
      map: "global",
      mode: "basic",
      dates: "24hrs",
      start: null,
      end: null,
      fires: ["fire_layers_basic"],
      overlays: ["country-outline"],
      basemap: "earth",
    };
    expect(() => writeLink({ ...base, orbits: ["NOAA-21_Orbit_Asc"] }, view, true)).toThrow(
      UrlBuilderError,
    );
    const { url } = writeLink(base, view, true);
    expect(url).not.toMatch(/[#;]i:/);
    expect(url).toContain("?utm_source=firms-mcp&utm_medium=mcp#d:24hrs;");
  });
});
