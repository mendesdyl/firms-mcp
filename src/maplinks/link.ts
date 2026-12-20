/**
 * The one Fire Map link writer (design §5.3). A step spec becomes a URL in the map's own
 * segment order (`t:`, `m:`, `d:`, `l:`, `@…z`) and layer order (fire layers, alerts, orbit
 * tracks, extra layers, Aerosol Index, overlays, imagery, basemap), plus a plain description.
 * Links never use the map's `i:` area box (FR-MAP-008): an area becomes a center and zoom.
 */
import { type BoundingBox, checkBox, formatNumber } from "../common/area.js";
import { describeDates, type IsoDate } from "../common/dates.js";
import { UrlBuilderError } from "../common/errors.js";
import { FIRMS_BASE_URL, SP_VS_NRT_ENTRY } from "../common/links.js";
import { allowedLayers, layerTitle, MAP_CATALOG, type MapName } from "./catalog.js";

export const REFERRAL = { utm_source: "firms-mcp", utm_medium: "mcp" } as const;

/** The map's recent periods, written by name in `d:` (`d:7days`). */
export const PERIODS = ["today", "24hrs", "48hrs", "72hrs", "7days"] as const;
export type Period = (typeof PERIODS)[number];
export const PERIOD_TEXT: Record<Period, string> = {
  today: "today (00:00 UTC to now)",
  "24hrs": "the last 24 hours",
  "48hrs": "the last 48 hours",
  "72hrs": "the last 72 hours",
  "7days": "the last 7 days",
};
/** Days before today that each period reaches back (the map's own `getNumDays`). */
export const PERIOD_PAST_DAYS: Record<Period, number> = {
  today: 0,
  "24hrs": 1,
  "48hrs": 2,
  "72hrs": 3,
  "7days": 6,
};

/** View when no area or center is given. */
const DEFAULT_VIEW: Record<MapName, { longitude: number; latitude: number; zoom: number }> = {
  global: { longitude: 0, latitude: 0, zoom: 3 },
  "us-canada": { longitude: -100, latitude: 45, zoom: 4 },
};

/**
 * The map is in plain longitude/latitude (EPSG:4326) with 256-pixel tiles: one screen pixel
 * spans 360/256/2^zoom degrees. Measured 2026-11-18 on the US/Canada map at zoom 8.6
 * (0.003624° per pixel both ways).
 */
const DEGREES_PER_PIXEL_AT_ZOOM_0 = 360 / 256;
/**
 * The window links are framed for (CSS pixels): a 14-inch laptop's browser window. Measured
 * 2026-11-18 at this size, the map fills the window below a 52-pixel header, and on load the
 * map covers part of itself: the mode menu down the right (380 pixels wide), the cursor
 * coordinates along the top (23), and the tool bar and timeline along the bottom (107).
 */
export const REFERENCE_WINDOW = { width: 1512, height: 860 } as const;
const MAP_HEADER = 52;
const MAP_COVERED = { top: 23, right: 380, bottom: 107 } as const;
/** The part of the map left in view, where links put their subject. */
export const VISIBLE_MAP = {
  width: REFERENCE_WINDOW.width - MAP_COVERED.right,
  height: REFERENCE_WINDOW.height - MAP_HEADER - MAP_COVERED.top - MAP_COVERED.bottom,
} as const;
/**
 * Boxes an agent writes for a place are rough and padded ("a rectangle around Maryland"), so
 * the view fits 90 % of the box: its outer edges may fall just outside, and the place itself
 * fills the view (the owner's Maryland link, zoom 8.6).
 */
const BOX_FILL = 0.9;
/**
 * Smoke travels hundreds of kilometres from its fires, so smoke links show at least about 12°
 * (some 1,300 km) across the visible map.
 */
export const SMOKE_MAX_ZOOM = 7.1;
/** Zoom for a center given without one. */
const CENTER_ZOOM = 8;

/** The zoom (to 0.1, rounded down) at which the visible map shows the box (BOX_FILL of it). */
export function fitZoom(box: BoundingBox): number {
  const pixelsPerDegree = Math.min(
    VISIBLE_MAP.width / ((box.east - box.west) * BOX_FILL),
    VISIBLE_MAP.height / ((box.north - box.south) * BOX_FILL),
  );
  return Math.floor(Math.log2(DEGREES_PER_PIXEL_AT_ZOOM_0 * pixelsPerDegree) * 10) / 10;
}

/**
 * The map center that puts `longitude`, `latitude` in the middle of the visible map: east of it
 * by half the menu's width and south of it by half the difference of the bottom and top bars.
 */
export function mapCenter(
  longitude: number,
  latitude: number,
  zoom: number,
): { longitude: number; latitude: number } {
  const degreesPerPixel = DEGREES_PER_PIXEL_AT_ZOOM_0 / 2 ** zoom;
  return {
    longitude: Math.min(longitude + (MAP_COVERED.right / 2) * degreesPerPixel, 180),
    latitude: Math.max(
      latitude - ((MAP_COVERED.bottom - MAP_COVERED.top) / 2) * degreesPerPixel,
      -90,
    ),
  };
}

/** `@lon,lat,zoomz` with the map's own precision: 1 decimal, 2 from zoom 9, 3 from zoom 11. */
export function formatView(longitude: number, latitude: number, zoom: number): string {
  const digits = zoom >= 11 ? 3 : zoom >= 9 ? 2 : 1;
  const fixed = (value: number) => {
    const text = value.toFixed(digits);
    return Number(text) === 0 ? (0).toFixed(digits) : text;
  };
  return `@${fixed(longitude)},${fixed(latitude)},${fixed(zoom)}z`;
}

export interface View {
  longitude: number;
  latitude: number;
  zoom: number;
  where: string;
}

/**
 * The view: always a center and zoom. An area is framed (never drawn as a box, FR-MAP-008), and
 * an area or center is put in the middle of the part of the map left in view. `where` describes
 * it in words.
 */
export function frameView(
  input: {
    area?: BoundingBox | undefined;
    center?: { longitude: number; latitude: number } | undefined;
    zoom?: number | undefined;
  },
  map: MapName,
  smoke: boolean,
): View {
  const limits = MAP_CATALOG.maps[map];
  if (!limits) throw new UrlBuilderError(`unknown map ${map}`);
  if (input.area !== undefined && input.center !== undefined) {
    throw new UrlBuilderError("give either an area or a center, not both");
  }
  const clampZoom = (zoom: number) => Math.min(Math.max(zoom, limits.min_zoom), limits.max_zoom);
  let longitude: number;
  let latitude: number;
  let zoom: number;
  let where: string;
  const regional = input.area !== undefined || input.center !== undefined;
  if (input.area !== undefined) {
    const box = checkBox(input.area);
    longitude = (box.west + box.east) / 2;
    latitude = (box.south + box.north) / 2;
    zoom = clampZoom(smoke ? Math.min(fitZoom(box), SMOKE_MAX_ZOOM) : fitZoom(box));
    where = `the area west ${formatNumber(box.west)}, south ${formatNumber(box.south)}, east ${formatNumber(box.east)}, north ${formatNumber(box.north)}`;
  } else {
    const view = DEFAULT_VIEW[map];
    ({ longitude, latitude } = input.center ?? view);
    if (!(Math.abs(longitude) <= 180 && Math.abs(latitude) <= 90)) {
      throw new UrlBuilderError("center must have longitude -180 to 180 and latitude -90 to 90");
    }
    zoom = input.zoom ?? (input.center ? (smoke ? SMOKE_MAX_ZOOM : CENTER_ZOOM) : view.zoom);
    if (!(zoom >= limits.min_zoom && zoom <= limits.max_zoom)) {
      throw new UrlBuilderError(
        `zoom must be between ${limits.min_zoom} and ${limits.max_zoom} for this map`,
      );
    }
    where = input.center
      ? `longitude ${formatNumber(Math.round(longitude * 1e4) / 1e4)}, latitude ${formatNumber(Math.round(latitude * 1e4) / 1e4)}`
      : "";
  }
  const placed = regional ? mapCenter(longitude, latitude, zoom) : { longitude, latitude };
  const zoomText = formatView(placed.longitude, placed.latitude, zoom).slice(1, -1).split(",")[2];
  where = where
    ? `${where}, in the middle of the map's visible area (left of its menu) at zoom ${zoomText}${smoke ? ", a regional view, because smoke travels far from its fires" : ""}`
    : `the map's default view at zoom ${zoomText}`;
  return { ...placed, zoom, where };
}

/** A hash layer value's ID, without `=<options>`. */
const layerId = (value: string) => value.split("=")[0] as string;

export function checkLayers(layers: string[], mode: string, basemap: string): void {
  const ids = layers.map(layerId);
  const unknown = ids.filter((id) => !MAP_CATALOG.layers.has(id));
  if (unknown.length) throw new UrlBuilderError(`unknown Fire Map layer(s): ${unknown.join(", ")}`);
  const allowed = allowedLayers(mode);
  const notInMode = ids.filter((id) => !allowed.has(id));
  if (notInMode.length) {
    throw new UrlBuilderError(
      `layer(s) ${notInMode.join(", ")} are not available in ${mode} mode` +
        (mode === "basic" ? " (per-satellite fire layers need mode 'advanced')" : ""),
    );
  }
  if (MAP_CATALOG.layers.get(basemap)?.category !== "basemap") {
    throw new UrlBuilderError(`${JSON.stringify(basemap)} is not a basemap`);
  }
}

export interface LinkSpec {
  map: MapName;
  mode: string;
  tab?: "tsd" | "tsd-daily";
  /** The `d:` value, written by `datesValue()`. */
  dates: string;
  start: IsoDate | null;
  end: IsoDate | null;
  fires: string[];
  alerts?: string[];
  orbits?: string[];
  extra?: string[];
  /** Full Aerosol Index layer value, with its options. */
  aerosol?: string;
  overlays: string[];
  imagery?: string;
  basemap: string;
}

/**
 * The `d:` value. One day is `<day>,<day>` in every mode; a range is `<start>..<end>`, and in
 * Smoke mode `<start>..<end>,<end>` (the last day picks the daily image).
 */
export function datesValue(start: IsoDate, end: IsoDate, mode: string): string {
  if (start === end) return `${start},${end}`;
  return mode === "smoke" ? `${start}..${end},${end}` : `${start}..${end}`;
}

export function writeLink(
  spec: LinkSpec,
  view: View,
  referral: boolean,
): { url: string; layers: string[] } {
  const limits = MAP_CATALOG.maps[spec.map];
  if (!limits) throw new UrlBuilderError(`unknown map ${spec.map}`);
  const layers = [
    ...new Set([
      ...spec.fires,
      ...(spec.alerts ?? []),
      ...(spec.orbits ?? []),
      ...(spec.extra ?? []),
      ...(spec.aerosol ? [spec.aerosol] : []),
      ...spec.overlays,
      ...(spec.imagery ? [spec.imagery] : []),
      spec.basemap,
    ]),
  ];
  checkLayers(layers, spec.mode, spec.basemap);
  const segments = [
    ...(spec.tab ? [`t:${spec.tab}`] : []),
    ...(spec.mode === "basic" ? [] : [`m:${spec.mode}`]),
    `d:${spec.dates}`,
    `l:${layers.join(",")}`,
    formatView(view.longitude, view.latitude, view.zoom),
  ];
  const query = referral ? `?${new URLSearchParams(REFERRAL)}` : "";
  return { url: `${FIRMS_BASE_URL}${limits.path}${query}#${segments.join(";")}`, layers };
}

/** A plain description of what the link opens. */
export function describeLink(spec: LinkSpec, view: View): string {
  const modeLabel = MAP_CATALOG.modes.get(spec.mode)?.label ?? spec.mode;
  const dates =
    spec.start === null
      ? // A period by name, or `today,today` (today, whatever day the link is opened).
        (PERIOD_TEXT[spec.dates.split(",")[0] as Period] ?? spec.dates)
      : `${describeDates(spec.start, spec.end ?? spec.start)} (UTC)`;
  const titles = (ids: string[]) => ids.map((id) => layerTitle(layerId(id))).join(", ");
  const parts: string[] = [];
  if (spec.tab) {
    parts.push(
      spec.tab === "tsd"
        ? "colored by hours since detection"
        : "colored by days since detection, up to 5 days",
    );
  }
  if (spec.alerts?.length) {
    parts.push(
      spec.alerts.some((id) => id.endsWith("=all"))
        ? "with all fire perimeters of the past 12 months"
        : "with current fire perimeters",
    );
  }
  if (spec.orbits?.length) parts.push(`with satellite orbit tracks (${titles(spec.orbits)})`);
  if (spec.extra?.length) parts.push(`with ${titles(spec.extra)}`);
  if (spec.aerosol) parts.push(`with the ${titles([spec.aerosol])} over them`);
  if (spec.overlays.length) parts.push(`with ${titles(spec.overlays)}`);
  if (spec.imagery) parts.push(`over ${titles([spec.imagery])} imagery`);
  return (
    `Opens the FIRMS ${spec.map === "us-canada" ? "US/Canada " : ""}Fire Map (${modeLabel}) showing ` +
    `${spec.fires.length ? titles(spec.fires) : "no fire layers"} for ${dates}${parts.length ? `, ${parts.join(", ")}` : ""}, ` +
    `over ${view.where}, on the ${layerTitle(spec.basemap)} basemap. ` +
    `FIRMS shows its best data, standard processing where available (FAQ entry ${SP_VS_NRT_ENTRY}). ` +
    `The map, not this server, renders FIRMS data; times are UTC.`
  );
}
