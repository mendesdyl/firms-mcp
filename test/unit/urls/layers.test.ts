import { describe, expect, it } from "vitest";
import {
  aerosolLayer,
  fireLayers,
  goesLayer,
  imageryLayer,
  orbitLayers,
  perimeterLayer,
  timeBasedTab,
} from "../../../src/maplinks/layers.js";
import { COVERAGE, TODAY } from "./fixtures.js";

describe("guided link layer choices", () => {
  it("[REQ-FR-MAP-012] uses the top-of-list fire layers in every mode, never _sp or _nrt", () => {
    expect(
      fireLayers("basic", undefined, "global", "2026-07-01", "2026-07-31", COVERAGE).layers,
    ).toEqual(["fire_layers_basic"]);
    const adv = fireLayers(
      "advanced",
      undefined,
      "us-canada",
      "2026-07-01",
      "2026-07-31",
      COVERAGE,
    ).layers;
    expect(adv).toEqual([
      "fires_landsat_landsat",
      "fires_modis_aqua",
      "fires_modis_terra",
      "fires_viirs_noaa20",
      "fires_viirs_noaa21",
      "fires_viirs_snpp",
    ]);
    expect(
      fireLayers("advanced", ["viirs_noaa21"], "us-canada", "2024-07-24", "2024-07-24", COVERAGE)
        .layers,
    ).toEqual(["fires_viirs_noaa21"]);
    expect(
      fireLayers("advanced", ["modis"], "global", "2026-07-01", "2026-07-01", COVERAGE, "compare")
        .layers,
    ).toEqual([
      "fires_modis_aqua_nrt",
      "fires_modis_aqua_sp",
      "fires_modis_terra_nrt",
      "fires_modis_terra_sp",
    ]);
  });
  it("[REQ-FR-MAP-012] compares standard with NRT only where a standard product exists", () => {
    const r = fireLayers(
      "advanced",
      ["landsat", "viirs_noaa21"],
      "us-canada",
      "2026-07-01",
      "2026-07-01",
      COVERAGE,
      "compare",
    );
    expect(r.layers).toEqual(["fires_viirs_noaa21_nrt", "fires_viirs_noaa21_sp"]);
    expect(r.notes.join()).toMatch(/Landsat.*left out of the comparison/);
    const plain = fireLayers(
      "advanced",
      ["landsat"],
      "us-canada",
      "2026-07-01",
      "2026-07-01",
      COVERAGE,
    );
    expect(plain.layers).toEqual(["fires_landsat_landsat"]);
    expect(plain.notes.join()).not.toMatch(/standard-processing/);
  });
  it("[REQ-FR-MAP-012] notes a named satellite with no data for the dates", () => {
    const r = fireLayers(
      "advanced",
      ["viirs_noaa21"],
      "global",
      "2020-07-01",
      "2020-07-01",
      COVERAGE,
    );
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
    expect(orbitLayers(["viirs_noaa21", "modis"])).toEqual([
      "Aqua_Orbit_Asc",
      "Aqua_Orbit_Dsc",
      "NOAA-21_Orbit_Asc",
      "NOAA-21_Orbit_Dsc",
      "Terra_Orbit_Asc",
      "Terra_Orbit_Dsc",
    ]);
    // Suomi NPP's tracks have the map's own IDs (catalog and live map).
    expect(orbitLayers(["viirs_snpp"])).toEqual(["Suomi_NPP_Orbit_Asc", "Suomi_NPP_Orbit_Dsc"]);
    expect(aerosolLayer("2026-11-18", true)).toBe("noaa20_omps_aerosol_pyro");
    expect(aerosolLayer("2020-01-01", true)).toBe("snpp_omps_aerosol_pyro");
    expect(goesLayer(-118.5, 34.1, TODAY, TODAY)).toBe("goes_w_color");
    expect(goesLayer(-80, 26, TODAY, TODAY)).toBe("goes_e_color");
    expect(goesLayer(142.6, -9.4, TODAY, TODAY)).toBeUndefined();
    expect(goesLayer(-118.5, 34.1, "2026-08-19", TODAY)).toBeUndefined(); // 91 days back
  });
});
