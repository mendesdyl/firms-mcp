import { describe, expect, it } from "vitest";
import { buildFireMapUrls } from "../../../src/maplinks/index.js";
import { COVERAGE, TODAY } from "./fixtures.js";

const MAP = "https://firms.modaps.eosdis.nasa.gov/map/?utm_source=firms-mcp&utm_medium=mcp";
const BOX = { west: -119.2, south: 33.8, east: -117.6, north: 34.6 };

function build(input: Parameters<typeof buildFireMapUrls>[0]) {
  return buildFireMapUrls(input, COVERAGE, TODAY);
}

const SAIBAI = {
  question: "smoke" as const,
  area: { west: 142.1, south: -9.9, east: 143.1, north: -8.9 },
  period: "7days" as const,
};

describe("smoke set", () => {
  it("[REQ-FR-MAP-015] builds the Papua New Guinea smoke set: the whole week first, then each day newest first", () => {
    const r = build(SAIBAI);
    expect(r.links[0]?.url).toBe(
      `${MAP}#m:smoke;d:2026-11-12..2026-11-18,2026-11-18;l:fires_landsat_landsat,fires_modis_aqua,fires_modis_terra,fires_viirs_noaa20,fires_viirs_noaa21,noaa20_omps_aerosol=pal-default..squash,countries,noaa21_crtc,earth;@144.5,-9.8,7.1z`,
    );
    expect(r.links.slice(1).map((l) => l.dates)).toEqual(
      [
        "2026-11-18",
        "2026-11-17",
        "2026-11-16",
        "2026-11-15",
        "2026-11-14",
        "2026-11-13",
        "2026-11-12",
      ].map((d) => `${d},${d}`),
    );
    expect(r.links.map((l) => l.answers_question)).toEqual([
      true,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it("[REQ-FR-MAP-015] uses the pyrocumulonimbus index and GOES GeoColor only when asked and available", () => {
    expect(build({ ...SAIBAI, smoke_focus: "pyrocumulonimbus" }).links[0]?.layers).toContain(
      "noaa20_omps_aerosol_pyro=pal-default..squash",
    );
    const png = build({ ...SAIBAI, smoke_focus: "daytime_movement" });
    expect(png.links.some((l) => l.layers.some((id) => id.startsWith("goes_")))).toBe(false);
    expect(png.notes.join()).toMatch(/GOES/);
    const la = build({
      question: "smoke",
      area: BOX,
      period: "24hrs",
      smoke_focus: "daytime_movement",
    });
    expect(la.links.at(-1)?.layers).toContain("goes_w_color");
  });

  it("[REQ-FR-MAP-015] says so when no Aerosol Index covers the dates", () => {
    expect(build({ question: "smoke", start_date: "2011-06-01" }).notes.join()).toMatch(
      /no OMPS Aerosol Index/,
    );
  });

  it("[REQ-FR-MAP-015] smoke always wins over another mode, with a note", () => {
    const r = build({ question: "smoke", mode: "advanced", period: "24hrs" });
    expect(r.links[0]?.mode).toBe("smoke");
    expect(r.notes.join()).toMatch(/[Ss]moke/);
  });

  it("[REQ-FR-MAP-015] keeps step titles short and spells out acronyms", () => {
    const spelledOut = (text: string, acronym: string) => {
      const initials = [...text.matchAll(/\b[A-Z][a-z]+/g)].map((m) => m[0][0]);
      return initials.join("").includes(acronym);
    };
    for (const input of [
      SAIBAI,
      { ...SAIBAI, smoke_focus: "pyrocumulonimbus" as const },
      {
        question: "smoke" as const,
        area: BOX,
        period: "24hrs" as const,
        smoke_focus: "daytime_movement" as const,
      },
    ]) {
      const result = build(input);
      expect(new Set(result.notes).size).toBe(result.notes.length);
      for (const link of result.links) {
        expect(link.title.split(/\s+/).length, link.title).toBeLessThanOrEqual(8);
        const text = `${link.title} ${link.look_for}`;
        for (const acronym of text.match(/\b[A-Z]{2,}\b/g) ?? []) {
          expect(spelledOut(text, acronym), `${acronym} in ${text}`).toBe(true);
        }
      }
    }
  });
});
