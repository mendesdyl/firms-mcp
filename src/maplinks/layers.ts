/**
 * Layer choices for guided Fire Map links (design §5.2–5.3). Every mode uses the map's own
 * top-of-list fire layers (never `_sp` or `_nrt`, except when comparing the two), and the
 * helpers here pick the imagery, perimeters, Time Based tab, orbit tracks, Aerosol Index and
 * GOES layer that exist for a date and place. Live map data checked 2026-12-20 (bundle
 * `firms_map.ce43488d.js`).
 */
import { addDays, daysInclusive, type IsoDate } from "../common/dates.js";
import {
  type Coverage,
  getSensor,
  getSource,
  planSensor,
  planSensors,
  type SensorId,
} from "../sources/index.js";
import type { MapName } from "./catalog.js";

/** The longest `d:` range the map shows (its `timelineController.MAX_DAYS`), in every mode. */
export const MAX_RANGE_DAYS = 31;

const BASIC_FIRE_LAYER = "fire_layers_basic";

/**
 * Fire layers for a mode: Basic's combined layer, or the map's top-of-list layers for the
 * sensors asked for (or the default sensors, plus Landsat on the US/Canada map and in Smoke
 * mode). A sensor is included if FIRMS has data for it in the dates; a named sensor with none
 * is left out with a note. The map's top layers already show FIRMS's best data, so notes about
 * standard versus near-real-time processing are dropped, except when comparing the two:
 * `compare` returns both the near-real-time and standard layers of each sensor that has a
 * standard product, and leaves the others (Landsat) out with a note.
 */
export function fireLayers(
  mode: string,
  sensors: SensorId[] | undefined,
  map: MapName,
  start: IsoDate,
  end: IsoDate,
  coverage: Coverage,
  processing?: "compare",
): { layers: string[]; notes: string[] } {
  if (mode === "basic" && !sensors?.length) return { layers: [BASIC_FIRE_LAYER], notes: [] };
  const chosen = sensors?.length ? sensors : undefined;
  const planned = planSensors(chosen, start, end, coverage, "standard_first");
  let plans = planned.plans;
  const notes = [...planned.notes];
  if (!chosen && (map === "us-canada" || mode === "smoke")) {
    const landsat = planSensor("landsat", start, end, coverage, "standard_first");
    if (landsat.runs.length) {
      plans = [...plans, landsat];
      notes.push(...landsat.notes);
    }
  }
  const layers: string[] = [];
  for (const plan of plans.filter((p) => p.runs.length)) {
    const sensor = getSensor(plan.sensor);
    const nrt = getSource(sensor.nrt_source).map_layers;
    if (processing !== "compare") {
      layers.push(...nrt);
    } else if (sensor.sp_source) {
      layers.push(...nrt.map((id) => `${id}_nrt`), ...getSource(sensor.sp_source).map_layers);
    } else {
      notes.push(
        `${sensor.label} has no standard-processing product, so it is left out of the comparison of standard and near real-time layers.`,
      );
    }
  }
  const kept = notes.filter(
    (note) =>
      !note.includes("FIRMS has no standard-processing product") &&
      (processing === "compare" || !note.includes("standard-processing")),
  );
  return { layers: layers.sort(), notes: kept };
}

/** Splits `start`…`end` into consecutive ranges of at most `max` days (the map's longest). */
export function splitRange(
  start: IsoDate,
  end: IsoDate,
  max = MAX_RANGE_DAYS,
): [IsoDate, IsoDate][] {
  const parts: [IsoDate, IsoDate][] = [];
  for (let from = start; from <= end; from = addDays(from, max)) {
    const to = addDays(from, max - 1);
    parts.push([from, to < end ? to : end]);
  }
  return parts;
}

/** True color imagery, newest satellite first, with the dates the map gives each. */
const IMAGERY: readonly { id: string; from: IsoDate; to: IsoDate | null }[] = [
  { id: "noaa21_crtc", from: "2024-04-19", to: null },
  { id: "noaa20_crtc", from: "2020-04-25", to: null },
  { id: "viirs_crtc", from: "2015-11-24", to: "2026-11-02" },
  { id: "aqua_crc", from: "2002-07-03", to: null },
];

/** The newest true color imagery layer with data on `day`, if any. */
export function imageryLayer(day: IsoDate): string | undefined {
  return IMAGERY.find((l) => l.from <= day && (l.to === null || day <= l.to))?.id;
}

/**
 * Fire perimeters (US/Canada map only): current perimeters when the last day is within the last
 * 7 days, all perimeters of the past 12 months otherwise.
 */
export function perimeterLayer(map: MapName, lastDay: IsoDate, today: IsoDate): string | undefined {
  if (map !== "us-canada") return undefined;
  if (lastDay >= addDays(today, -6)) return "fire-perimeter";
  if (lastDay >= addDays(today, -365)) return "fire-perimeter=all";
  return undefined;
}

/** Time Based coloring: hours since detection for one day, days since detection for longer. */
export function timeBasedTab(start: IsoDate, end: IsoDate): "tsd" | "tsd-daily" {
  return daysInclusive(start, end) <= 1 ? "tsd" : "tsd-daily";
}

const ORBIT_LAYERS: Record<SensorId, string[]> = {
  viirs_noaa20: ["NOAA-20_Orbit_Asc", "NOAA-20_Orbit_Dsc"],
  viirs_noaa21: ["NOAA-21_Orbit_Asc", "NOAA-21_Orbit_Dsc"],
  viirs_snpp: ["Suomi_NPP_Orbit_Asc", "Suomi_NPP_Orbit_Dsc"],
  modis: ["Aqua_Orbit_Asc", "Aqua_Orbit_Dsc", "Terra_Orbit_Asc", "Terra_Orbit_Dsc"],
  landsat: [],
};

/** Orbit track layers for the sensors, sorted. Landsat has none. */
export function orbitLayers(sensors: SensorId[]): string[] {
  return [...new Set(sensors.flatMap((s) => ORBIT_LAYERS[s]))].sort();
}

/**
 * OMPS Aerosol Index layers, newest first, with the dates the map's layer configuration gives
 * them. Suomi NPP data stopped on 2026-11-02.
 */
const AEROSOL_LAYERS: readonly { id: string; from: IsoDate; to: IsoDate | null }[] = [
  { id: "noaa20_omps_aerosol", from: "2025-04-28", to: null },
  { id: "snpp_omps_aerosol", from: "2012-01-26", to: "2026-11-02" },
];
/** The pyrocumulonimbus (fire storm cloud) Aerosol Index layers. */
const AEROSOL_PYRO_LAYERS: readonly { id: string; from: IsoDate; to: IsoDate | null }[] = [
  { id: "noaa20_omps_aerosol_pyro", from: "2025-04-28", to: null },
  { id: "snpp_omps_aerosol_pyro", from: "2012-01-26", to: "2026-11-02" },
];
/**
 * Default palette, stretched ("squashed") to the values on screen, as the map writes it for
 * these layers by default; it makes faint smoke stand out.
 */
export const AEROSOL_OPTIONS = "=pal-default..squash";

/** The newest OMPS Aerosol Index layer (or the pyro one) with data on `day`, if any. */
export function aerosolLayer(day: IsoDate, pyro = false): string | undefined {
  return (pyro ? AEROSOL_PYRO_LAYERS : AEROSOL_LAYERS).find(
    (l) => l.from <= day && (l.to === null || day <= l.to),
  )?.id;
}

/**
 * Approximate full-disk reach of the GOES-West and GOES-East satellites, in degrees. These are
 * deliberately rough limits, not the satellites' exact view.
 */
const GOES_MAX_LATITUDE = 60;
const GOES_WEST_LONGITUDE = { from: -180, to: -100 } as const;
const GOES_EAST_LONGITUDE = { from: -100, to: -30 } as const;
/** GOES GeoColor covers only the last 90 days. */
const GOES_DAYS = 90;

/** The GOES GeoColor layer that sees the place on `day`, if any. */
export function goesLayer(
  longitude: number,
  latitude: number,
  day: IsoDate,
  today: IsoDate,
): string | undefined {
  if (Math.abs(latitude) > GOES_MAX_LATITUDE) return undefined;
  if (day < addDays(today, -GOES_DAYS) || day > today) return undefined;
  if (longitude >= GOES_WEST_LONGITUDE.from && longitude < GOES_WEST_LONGITUDE.to)
    return "goes_w_color";
  if (longitude >= GOES_EAST_LONGITUDE.from && longitude <= GOES_EAST_LONGITUDE.to)
    return "goes_e_color";
  return undefined;
}
