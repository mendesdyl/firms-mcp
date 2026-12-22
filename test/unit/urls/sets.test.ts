import { describe, expect, it } from "vitest";
import { buildFireMapUrls } from "../../../src/maplinks/index.js";
import { COVERAGE, TODAY } from "./fixtures.js";

const BOX = { west: -119.2, south: 33.8, east: -117.6, north: 34.6 };

function build(input: Parameters<typeof buildFireMapUrls>[0]) {
  return buildFireMapUrls(input, COVERAGE, TODAY);
}

/** The `t:`, `m:`, `d:` and `l:` segments of a link (everything but the view). */
const hash = (url: string) => url.split("#")[1]?.split(";").slice(0, -1).join(";");

const JASPER = {
  question: "missing_detections" as const,
  map: "us-canada" as const,
  sensors: ["viirs_noaa21" as const],
  center: { longitude: -117.918, latitude: 52.689 },
  zoom: 11.556,
  start_date: "2024-07-24",
};

describe("Day-by-day guided sets", () => {
  it("[REQ-FR-MAP-014] builds FIRMS support's Jasper set: day before, the day (the answer), day after", () => {
    const r = build(JASPER);
    const segs = (u: string) => u.split("#")[1]?.split(";").slice(0, 4).join(";");
    expect(r.links.map((l) => segs(l.url))).toEqual([
      "t:tsd;m:advanced;d:2024-07-23,2024-07-23;l:fires_viirs_noaa21,countries,noaa21_crtc,earth",
      "t:tsd;m:advanced;d:2024-07-24,2024-07-24;l:fires_viirs_noaa21,countries,noaa21_crtc,earth",
      "t:tsd;m:advanced;d:2024-07-25,2024-07-25;l:fires_viirs_noaa21,countries,noaa21_crtc,earth",
    ]); // perimeters left out: older than 12 months before TODAY (2026-11-18)
    expect(r.links.map((l) => l.answers_question)).toEqual([false, true, false]);
    expect(r.links.map((l) => l.step)).toEqual([1, 2, 3]);
    expect(r.faq_entries).toEqual(
      expect.arrayContaining([
        "faq.getting-started.why-was-a-particular-fire-not-detected",
        "faq.caveats.how-do-i-know-if-a-fire-detection-was-missed-due-to-cloud-or",
        "faq.getting-started.what-time-does-the-satellite-pass-over-my-area",
      ]),
    );
    expect(r.notes.join()).toMatch(/cannot tell which later day/);
    expect(r.links[1]?.look_for).toMatch(/clouds/);
  });

  it("[REQ-FR-MAP-013] says why a link on the US/Canada map has no fire perimeters", () => {
    expect(build(JASPER).notes.join()).toMatch(/perimeters/);
  });

  it("[REQ-FR-MAP-014] for today: no future day, plus an orbit-tracks step", () => {
    const r = build({ question: "missing_detections", map: "us-canada", area: BOX });
    expect(r.links.map((l) => l.dates)).toEqual([
      "2026-11-17,2026-11-17",
      "2026-11-18,2026-11-18",
      "today,today",
    ]);
    expect(r.links[2]?.layers).toEqual(
      expect.arrayContaining(["NOAA-21_Orbit_Asc", "NOAA-21_Orbit_Dsc"]),
    );
    expect(r.links[1]?.layers).toContain("fire-perimeter");
    expect(r.links.map((l) => l.answers_question)).toEqual([false, true, false]);
  });

  it("[REQ-FR-MAP-014] for yesterday: the day after is today, then the orbit tracks", () => {
    const r = build({ question: "missing_detections", map: "us-canada", start_date: "2026-11-17" });
    expect(r.links.map((l) => l.dates)).toEqual([
      "2026-11-16,2026-11-16",
      "2026-11-17,2026-11-17",
      "2026-11-18,2026-11-18",
      "today,today",
    ]);
    const older = build({ question: "missing_detections", start_date: "2026-11-15" });
    expect(older.links.map((l) => l.dates)).not.toContain("today,today");
  });

  it("[REQ-FR-MAP-012] keeps a step with imagery when the named satellite has no data, and says so", () => {
    const r = build({ ...JASPER, start_date: "2020-07-01" });
    expect(r.links[1]?.layers).toEqual(["countries", "noaa20_crtc", "earth"]);
    expect(r.notes.join()).toMatch(/NOAA-21.*no data/);
    expect(r.links[1]?.description).not.toMatch(/showing {2}/);
  });

  it("[REQ-FR-MAP-014] timing: Time Based over the dates, then that day's orbit tracks", () => {
    const r = build({
      question: "timing",
      map: "us-canada",
      area: BOX,
      start_date: "2026-11-10",
      end_date: "2026-11-12",
    });
    expect(r.links).toHaveLength(2);
    expect(r.links[0]?.url.split("#")[1]).toMatch(
      /^t:tsd-daily;m:advanced;d:2026-11-10\.\.2026-11-12;/,
    );
    expect(r.links[0]?.answers_question).toBe(true);
    expect(r.links[1]?.answers_question).toBe(false);
    expect(r.links[1]?.url.split("#")[1]).toMatch(/^t:tsd;m:advanced;d:today,today;/);
    expect(r.links[1]?.layers).toEqual(
      expect.arrayContaining(["NOAA-20_Orbit_Asc", "NOAA-21_Orbit_Dsc", "Aqua_Orbit_Asc"]),
    );
    expect(r.notes.join()).toMatch(/orbit tracks for today only/);
  });

  it("[REQ-FR-MAP-014] next_overpass: today's orbit tracks with fires colored by hours", () => {
    const r = build({ question: "next_overpass" });
    expect(r.links).toHaveLength(1);
    expect(r.links[0]).toMatchObject({
      step: 1,
      answers_question: true,
      dates: "today,today",
      mode: "advanced",
    });
    // The shown satellites: the defaults with data today (Suomi NPP data ended on 2026-11-02).
    expect(hash(r.links[0]?.url ?? "")).toBe(
      "t:tsd;m:advanced;d:today,today;l:fires_modis_aqua,fires_modis_terra,fires_viirs_noaa20,fires_viirs_noaa21," +
        "Aqua_Orbit_Asc,Aqua_Orbit_Dsc,NOAA-20_Orbit_Asc,NOAA-20_Orbit_Dsc,NOAA-21_Orbit_Asc,NOAA-21_Orbit_Dsc," +
        "Terra_Orbit_Asc,Terra_Orbit_Dsc,country-outline,dark_gray",
    );
    expect(r.links[0]?.description).toMatch(/today/);
    expect(r.links[0]?.look_for).toMatch(/tomorrow/);
  });

  it("[REQ-FR-MAP-014] next_overpass: the named satellites' orbit tracks, Suomi NPP included", () => {
    const r = build({ question: "next_overpass", sensors: ["viirs_snpp"] });
    expect(r.links[0]?.layers).toEqual(
      expect.arrayContaining(["Suomi_NPP_Orbit_Asc", "Suomi_NPP_Orbit_Dsc"]),
    );
  });

  it("[REQ-FR-MAP-014] fire_progress: whole period first, then every day up to 14", () => {
    const short = build({
      question: "fire_progress",
      start_date: "2025-01-07",
      end_date: "2025-01-16",
    });
    expect(short.links.length).toBe(11);
    expect(short.links[0]?.answers_question).toBe(true);
    expect(short.links[0]?.url.split("#")[1]).toMatch(/^t:tsd-daily;d:2025-01-07\.\.2025-01-16;/);
    expect(short.links.slice(1).map((l) => l.dates)).toContain("2025-01-10,2025-01-10");
    const long = build({
      question: "fire_progress",
      start_date: "2025-01-01",
      end_date: "2025-01-31",
    });
    const days = long.links.slice(1).map((l) => l.start_date);
    expect(days.length).toBe(14);
    expect(days.slice(0, 3)).toEqual(["2025-01-01", "2025-01-02", "2025-01-03"]);
    expect(days.at(-1)).toBe("2025-01-31");
    expect(new Set(days).size).toBe(14);
    expect([...days].sort()).toEqual(days);
  });

  it("[REQ-FR-MAP-016] fire_progress splits a period longer than 31 days into parts of step 1", () => {
    const r = build({
      question: "fire_progress",
      start_date: "2025-01-01",
      end_date: "2025-03-01",
    });
    expect(r.links.filter((l) => l.step === 1).map((l) => l.dates)).toEqual([
      "2025-01-01..2025-01-31",
      "2025-02-01..2025-03-01",
    ]);
    expect(r.links.filter((l) => l.step > 1)).toHaveLength(14);
  });

  it("[REQ-FR-MAP-011] a named mode applies to every step; layers it lacks are left out with a note", () => {
    const r = build({ question: "missing_detections", map: "us-canada", mode: "basic" });
    // Today: no day after, and Basic has no orbit tracks, so no orbit step.
    expect(r.links.map((l) => l.mode)).toEqual(["basic", "basic"]);
    expect(r.links.flatMap((l) => l.layers)).not.toContain("fire-perimeter");
    expect(r.notes.join()).toMatch(/Basic Mode has no orbit tracks/);
  });

  it("[REQ-FR-MAP-014] step titles are short and plain", () => {
    for (const input of [
      JASPER,
      { question: "missing_detections" as const },
      { question: "timing" as const },
      { question: "next_overpass" as const },
      { question: "fire_progress" as const, start_date: "2025-01-01", end_date: "2025-01-31" },
    ]) {
      for (const link of build(input).links) {
        expect(link.title.split(/\s+/).length, link.title).toBeLessThanOrEqual(8);
        expect(`${link.title} ${link.look_for}`).not.toMatch(/\b[A-Z]{2,}\b/);
      }
    }
  });
});
