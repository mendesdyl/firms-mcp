/**
 * Simple guided sets (design §5.4): `overview`, `detail` and `burned_area`, and the helpers
 * every set shares: fire layers for the resolved mode, the background, and links over the
 * dates asked, split where they are longer than the map shows (design §5.5).
 */
import { daysInclusive, type IsoDate } from "../../common/dates.js";
import { allowedLayers } from "../catalog.js";
import {
  AEROSOL_OPTIONS,
  aerosolLayer,
  fireLayers,
  MAX_RANGE_DAYS,
  splitRange,
  timeBasedTab,
} from "../layers.js";
import { datesValue, type LinkSpec } from "../link.js";
import type { SetContext, StepSpec } from "../questions.js";

/**
 * The fire layers of the context's mode and sensors for the dates; notes go to the context.
 * A set of many links over one range passes `quiet` for its day links and calls `fireNotes`
 * once, so each satellite's gap is reported once for the whole set, not once per day.
 */
export function fires(ctx: SetContext, start: IsoDate, end: IsoDate, quiet = false): string[] {
  const processing = ctx.mode === "advanced" ? ctx.input.processing : undefined;
  const { layers, notes } = fireLayers(
    ctx.mode,
    ctx.sensors,
    ctx.map,
    start,
    end,
    ctx.coverage,
    processing,
  );
  if (!quiet) ctx.notes.push(...notes);
  return layers;
}

/** The notes about fire layers over a whole set's range, reported once. */
export function fireNotes(ctx: SetContext, start: IsoDate, end: IsoDate): void {
  fires(ctx, start, end);
}

/** One note naming the span of days a layer is missing for, or none when `days` is empty. */
export function missingDaysNote(days: Iterable<IsoDate>, text: (span: string) => string): string[] {
  const sorted = [...new Set(days)].sort();
  if (!sorted.length) return [];
  const first = sorted[0] as IsoDate;
  const last = sorted.at(-1) as IsoDate;
  return [text(sorted.length === 1 ? first : `${first} to ${last}`)];
}

/**
 * Basemap and overlays unless the input gives them. Fire-only links use Dark Gray where the
 * mode offers it, so detections stand out; links with imagery, and Basic and Smoke links, use
 * Blue Marble. A view of a place gets the detailed borders and roads overlay as points of
 * reference (owner feedback, 2026-11-18); the map's default world view keeps the basic one.
 */
export function background(
  ctx: SetContext,
  withImagery: boolean,
): { basemap: string; overlays: string[] } {
  const darkGray =
    !withImagery &&
    ctx.mode !== "basic" &&
    ctx.mode !== "smoke" &&
    allowedLayers(ctx.mode).has("dark_gray");
  const regional = ctx.input.area !== undefined || ctx.input.center !== undefined;
  return {
    basemap: ctx.input.basemap ?? (darkGray ? "dark_gray" : "earth"),
    overlays: ctx.input.overlays
      ? [...ctx.input.overlays]
      : [regional ? "countries" : "country-outline"],
  };
}

/** One link's dates: the first and last day, and how the link writes them. */
export interface Part {
  start: IsoDate;
  end: IsoDate;
  /** The `d:` value: a period's name, or the days. */
  dates: string;
  /** The link's own dates: null for a period written by name. */
  linkStart: IsoDate | null;
  linkEnd: IsoDate | null;
}

/**
 * The dates asked, as links: a recent period by its name (`d:7days`), except in Smoke mode,
 * whose date picker takes days; explicit dates split into consecutive links of at most 31 days,
 * with a note, so the map never collapses a long range to its last day.
 */
export function rangeParts(ctx: SetContext): Part[] {
  if (ctx.period && ctx.mode !== "smoke") {
    return [{ start: ctx.start, end: ctx.end, dates: ctx.period, linkStart: null, linkEnd: null }];
  }
  const ranges = splitRange(ctx.start, ctx.end);
  if (ranges.length > 1) {
    ctx.notes.push(
      `The map shows at most ${MAX_RANGE_DAYS} days in one link, so ${ctx.start} to ${ctx.end} is split into ${ranges.length} consecutive links; open each one to see every day.`,
    );
  }
  return ranges.map(([start, end]) => ({
    start,
    end,
    dates: datesValue(start, end, ctx.mode),
    linkStart: start,
    linkEnd: end,
  }));
}

/**
 * The plain link for a part: fires, extra layers, and in Smoke mode the Aerosol Index. With
 * `noAerosol` (a day link in a set of many), the link adds no notes: fire notes are left to
 * the set, and a day without an Aerosol Index is recorded in `noAerosol` for one set note.
 */
export function rangeLink(ctx: SetContext, part: Part, noAerosol?: Set<IsoDate>): LinkSpec {
  let aerosol: string | undefined;
  if (ctx.mode === "smoke") {
    const id = aerosolLayer(part.end);
    if (id) aerosol = `${id}${AEROSOL_OPTIONS}`;
    else if (noAerosol) noAerosol.add(part.end);
    else
      ctx.notes.push(
        `FIRMS has no OMPS Aerosol Index layer for ${part.end}, so the link shows fires only.`,
      );
  }
  return {
    map: ctx.map,
    mode: ctx.mode,
    dates: part.dates,
    start: part.linkStart,
    end: part.linkEnd,
    fires: fires(ctx, part.start, part.end, noAerosol !== undefined),
    ...(ctx.input.extra_layers?.length ? { extra: [...ctx.input.extra_layers] } : {}),
    ...(aerosol ? { aerosol } : {}),
    ...background(ctx, false),
  };
}

/** A title, with "part i of n" when a step is split; keep `title` to four words. */
function partTitle(title: string, index: number, count: number): string {
  return count > 1 ? `${title}, part ${index + 1} of ${count}` : title;
}

/** One step over the dates asked: one link, or one per part of a split range. */
export function rangeStep(
  ctx: SetContext,
  title: string,
  lookFor: string,
  answers: boolean,
  link: (part: Part) => LinkSpec = (part) => rangeLink(ctx, part),
): StepSpec[] {
  const parts = rangeParts(ctx);
  return parts.map((part, i) => ({
    title: partTitle(title, i, parts.length),
    look_for: lookFor,
    answers_question: answers,
    link: link(part),
    ...(i > 0 ? { continues: true } : {}),
  }));
}

/** True for periods and dates longer than one day. */
function longerThanADay(ctx: SetContext): boolean {
  return ctx.period
    ? ["48hrs", "72hrs", "7days"].includes(ctx.period)
    : daysInclusive(ctx.start, ctx.end) > 1;
}

/**
 * `overview`: the dates asked (the answer), then, for more than one day, the same view colored by
 * time since detection.
 */
export function overviewSet(ctx: SetContext): StepSpec[] {
  const steps = rangeStep(
    ctx,
    "Fires in your dates",
    "Each mark is a place where a satellite detected the heat of a fire during these dates. Zoom in to see single detections.",
    true,
  );
  // Smoke mode rewrote a past `,<day>` to `,24hrs` with `t:tsd` (design §3), so Smoke links
  // use Time Based coloring only for timing questions.
  if (longerThanADay(ctx) && ctx.mode !== "smoke") {
    steps.push(
      ...rangeStep(
        ctx,
        "Detections colored by age",
        "Each detection is colored by how long ago it was found (the map's Time Based coloring), so the newest fires stand out from older ones.",
        false,
        (part) => ({ ...rangeLink(ctx, part), tab: timeBasedTab(part.start, part.end) }),
      ),
    );
  }
  return steps;
}

/** `detail`: one Advanced link with the satellites, extra layers and comparison asked for. */
export function detailSet(ctx: SetContext): StepSpec[] {
  const compare = ctx.mode === "advanced" && ctx.input.processing === "compare";
  return rangeStep(
    ctx,
    "Chosen satellites and layers",
    compare
      ? "Each satellite has a near real-time layer and a standard (research-quality) layer, so you can compare the two."
      : "Each satellite's detections are a separate layer in the map's layer list, so you can turn them on and off to compare them.",
    true,
  );
}

/** `burned_area`: one link in Burned Area mode. */
export function burnedAreaSet(ctx: SetContext): StepSpec[] {
  return rangeStep(
    ctx,
    "Burned areas and fires",
    "Burned areas show land scarred by fire. Compare them with the fire detections for the same dates.",
    true,
  );
}
