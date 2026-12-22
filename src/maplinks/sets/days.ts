/**
 * Day-by-day guided sets (design §5.4): `missing_detections`, `timing`, `next_overpass` and
 * `fire_progress`. They follow FIRMS support's Jasper answer (design §1): one link per day, in
 * Time Based coloring, with that day's true color imagery and fire perimeters, and today's
 * orbit tracks where the next satellite passes matter. The map has no future days, so no link
 * names one; orbit tracks are always today's (`d:today,today`).
 */
import { addDays, eachDay, type IsoDate } from "../../common/dates.js";
import { planSensors, type SensorId } from "../../sources/index.js";
import { allowedLayers, MAP_CATALOG } from "../catalog.js";
import { imageryLayer, orbitLayers, perimeterLayer, timeBasedTab } from "../layers.js";
import { datesValue, type LinkSpec, type Period } from "../link.js";
import type { SetContext, StepSpec } from "../questions.js";
import {
  background,
  fireNotes,
  fires,
  missingDaysNote,
  type Part,
  rangeLink,
  rangeStep,
} from "./simple.js";

/** The `d:` value of orbit-track links: today, whatever day the link is opened. */
const TODAY_DATES = "today,today";

/** Most day links a `fire_progress` set gives. */
export const MAX_DAY_LINKS = 14;
/** Days at the start of a long `fire_progress` set that are always given. */
const FIRST_DAYS = 3;

/** True when the mode has the layer; otherwise a note says the links leave it out. */
function inMode(ctx: SetContext, id: string, what: string): boolean {
  if (allowedLayers(ctx.mode).has(id.split("=")[0] as string)) return true;
  const label = MAP_CATALOG.modes.get(ctx.mode)?.label ?? ctx.mode;
  ctx.notes.push(`${label} has no ${what}, so the links leave them out.`);
  return false;
}

/**
 * Time Based coloring for a link (design §5.3): hours for one day or less (`today`, `24hrs`, a
 * single day), days for longer. Smoke links use it only for timing questions (design §3).
 */
function timeBased(
  ctx: SetContext,
  start: IsoDate,
  end: IsoDate,
  period?: Period,
): "tsd" | "tsd-daily" | undefined {
  if (ctx.mode === "smoke" && ctx.input.question !== "timing") return undefined;
  if (period) return period === "today" || period === "24hrs" ? "tsd" : "tsd-daily";
  return timeBasedTab(start, end);
}

/** The Time Based coloring for a part of the dates asked (a period by name, or days). */
const partTab = (ctx: SetContext, part: Part) =>
  timeBased(ctx, part.start, part.end, part.linkStart === null ? ctx.period : undefined);

/** Fire perimeters for a link ending on `lastDay` (US/Canada map only), with a note if none. */
function perimeters(ctx: SetContext, lastDay: IsoDate): string | undefined {
  if (ctx.map !== "us-canada") return undefined;
  const id = perimeterLayer(ctx.map, lastDay, ctx.today);
  if (!id) {
    ctx.notes.push(
      `Fire perimeters on the map cover the past 12 months only, so links for days before ${addDays(ctx.today, -365)} have none.`,
    );
    return undefined;
  }
  return inMode(ctx, id, "fire perimeters") ? id : undefined;
}

/** One day as a part of the dates. */
function dayPart(ctx: SetContext, day: IsoDate): Part {
  return {
    start: day,
    end: day,
    dates: datesValue(day, day, ctx.mode),
    linkStart: day,
    linkEnd: day,
  };
}

/**
 * One day as FIRMS support links it: Time Based coloring, the day's fires, perimeters where
 * the map has them, and the day's true color imagery on Blue Marble.
 */
function dayLink(ctx: SetContext, day: IsoDate, noImagery: Set<IsoDate>): LinkSpec {
  const found = imageryLayer(day);
  if (!found) noImagery.add(day);
  const imagery = found && inMode(ctx, found, "true color imagery") ? found : undefined;
  const perimeter = perimeters(ctx, day);
  const tab = timeBased(ctx, day, day);
  return {
    map: ctx.map,
    mode: ctx.mode,
    ...(tab ? { tab } : {}),
    dates: datesValue(day, day, ctx.mode),
    start: day,
    end: day,
    fires: fires(ctx, day, day, true),
    ...(perimeter ? { alerts: [perimeter] } : {}),
    ...(ctx.input.extra_layers?.length ? { extra: [...ctx.input.extra_layers] } : {}),
    ...(imagery ? { imagery } : {}),
    ...background(ctx, imagery !== undefined),
  };
}

/** One note for the days without true color imagery (design §5.4), not one per day. */
function imageryNote(ctx: SetContext, days: Set<IsoDate>): void {
  ctx.notes.push(
    ...missingDaysNote(
      days,
      (span) => `The map has no true color imagery for ${span}, so those links show fires only.`,
    ),
  );
}

/** The satellites shown today: those named, or the default ones with data today. */
function shownSensors(ctx: SetContext): SensorId[] {
  if (ctx.sensors) return ctx.sensors;
  return planSensors(undefined, ctx.today, ctx.today, ctx.coverage).plans.map((p) => p.sensor);
}

/**
 * Today's fires, in hours since detection, with the shown satellites' orbit tracks. Its fire
 * notes are left to the set, which reports each satellite's gap once.
 */
function overpassLink(ctx: SetContext): LinkSpec {
  let orbits = orbitLayers(shownSensors(ctx));
  if (!orbits.length) {
    ctx.notes.push("The map has no orbit tracks for the satellites shown.");
  } else if (!inMode(ctx, orbits[0] as string, "orbit tracks")) {
    orbits = [];
  }
  const tab = timeBased(ctx, ctx.today, ctx.today);
  return {
    map: ctx.map,
    mode: ctx.mode,
    ...(tab ? { tab } : {}),
    dates: TODAY_DATES,
    start: null,
    end: null,
    fires: fires(ctx, ctx.today, ctx.today, true),
    ...(orbits.length ? { orbits } : {}),
    ...(ctx.input.extra_layers?.length ? { extra: [...ctx.input.extra_layers] } : {}),
    ...background(ctx, false),
  };
}

const OVERPASS_TITLE = "Today's satellite passes and orbit tracks";
const MODE_WITHOUT_ORBITS =
  "The orbit tracks, which show when satellites pass, need Advanced mode, so this link does not draw them.";

/**
 * The orbit-tracks step (`next_overpass`, reused by `timing` and `missing_detections`). A step
 * that does not answer the question is left out where the mode has no orbit tracks.
 */
function overpassStep(ctx: SetContext, answers: boolean, lookFor: string): StepSpec[] {
  const link = overpassLink(ctx);
  if (!link.orbits?.length) {
    if (!answers) return [];
    return [
      {
        title: OVERPASS_TITLE,
        look_for: `This link shows today's fires, colored by hours since detection. ${MODE_WITHOUT_ORBITS}`,
        answers_question: answers,
        link,
      },
    ];
  }
  return [{ title: OVERPASS_TITLE, look_for: lookFor, answers_question: answers, link }];
}

/**
 * `missing_detections` for day D (`end_date ?? start_date ?? today`): D − 1, D (the answer),
 * D + 1 unless it is after today, then today's orbit tracks when D is within the last two days.
 */
export function missingDetectionsSet(ctx: SetContext): StepSpec[] {
  // With dates, ctx.end is end_date ?? start_date; with a period (or none), it is today.
  const day = ctx.end;
  const noImagery = new Set<IsoDate>();
  const steps: StepSpec[] = [
    {
      title: "The day before, for context",
      look_for:
        "See where the fire was detected the day before, and any smoke or clouds around it on the satellite image.",
      answers_question: false,
      link: dayLink(ctx, addDays(day, -1), noImagery),
    },
    {
      title: "The day you asked about",
      look_for:
        "Compare where the clouds are on the satellite image with where detections are missing: thick cloud or smoke hides a fire from the satellite. Detections are colored by the hour they were found, so each satellite pass has its own color.",
      answers_question: true,
      link: dayLink(ctx, day, noImagery),
    },
  ];
  const next = addDays(day, 1);
  if (next <= ctx.today) {
    steps.push({
      title: "The day after",
      look_for:
        "Check whether clouds still cover the fire area or the detections came back. If they have not, open the following days on the map.",
      answers_question: false,
      link: dayLink(ctx, next, noImagery),
    });
  }
  if (day >= addDays(ctx.today, -1)) {
    steps.push(
      ...overpassStep(
        ctx,
        false,
        "The lines are today's satellite orbit tracks, marked with their pass times. They show when satellites next pass over the fire, so you know when new detections may appear.",
      ),
    );
  }
  if (ctx.start !== ctx.end && !ctx.period) {
    ctx.notes.push(
      `missing_detections looks at the last day of the range, ${day}. To ask about another day, give that day as start_date.`,
    );
  }
  imageryNote(ctx, noImagery);
  fireNotes(ctx, addDays(day, -1), next <= ctx.today ? next : day);
  ctx.notes.push(
    `This server cannot tell which later day detections came back on after ${day}. Open the following days on the map, or use today's orbit tracks to see when satellites next pass.`,
  );
  return steps;
}

/** `timing`: Time Based coloring over the dates (the answer), then today's orbit tracks. */
export function timingSet(ctx: SetContext): StepSpec[] {
  const steps = rangeStep(
    ctx,
    "When each fire was detected",
    "Each detection is colored by how long ago it was found, so you can see which came first. Click a detection to see the time the satellite found it.",
    true,
    (part) => {
      const tab = partTab(ctx, part);
      return { ...rangeLink(ctx, part), ...(tab ? { tab } : {}) };
    },
  );
  if (ctx.end < ctx.today) {
    ctx.notes.push(
      `The map shows satellite orbit tracks for today only, so the orbit tracks step shows today's passes, not those of ${ctx.end}.`,
    );
  }
  steps.push(
    ...overpassStep(
      ctx,
      false,
      "The lines are today's satellite orbit tracks, marked with their pass times. Each satellite passes over a place at about the same times every day, so they help match detections to the pass that found them.",
    ),
  );
  return steps;
}

/** `next_overpass`: today's orbit tracks of the shown satellites, with today's fires. */
export function nextOverpassSet(ctx: SetContext): StepSpec[] {
  fireNotes(ctx, ctx.today, ctx.today);
  return overpassStep(
    ctx,
    true,
    "The lines are today's orbit tracks of the satellites shown, marked with their pass times, and fires are colored by hours since detection. Open the same link tomorrow to see tomorrow's passes.",
  );
}

/**
 * The days a `fire_progress` set links one by one: every day when there are at most `max`;
 * otherwise the first three days, then days spread evenly across the rest, then the last day,
 * `max` days in all.
 */
export function pickDays(days: readonly IsoDate[], max = MAX_DAY_LINKS): IsoDate[] {
  if (days.length <= max) return [...days];
  const middle = days.slice(FIRST_DAYS, -1);
  const count = max - FIRST_DAYS - 1;
  const spread = Array.from(
    { length: count },
    (_, i) => middle[Math.round((i * (middle.length - 1)) / (count - 1))] as IsoDate,
  );
  return [...days.slice(0, FIRST_DAYS), ...spread, days.at(-1) as IsoDate];
}

/** `fire_progress`: the whole period in Time Based coloring (the answer), then day by day. */
export function fireProgressSet(ctx: SetContext): StepSpec[] {
  const coloured = timeBased(ctx, ctx.start, ctx.end, ctx.period) !== undefined;
  const steps = rangeStep(
    ctx,
    "How the fire spread",
    coloured
      ? "Detections are colored by how long ago they were found, so you can see which way the fire spread. The day links that follow show one day at a time."
      : "Every detection in your dates is shown. The day links that follow show one day at a time.",
    true,
    (part) => {
      const tab = partTab(ctx, part);
      return { ...rangeLink(ctx, part), ...(tab ? { tab } : {}) };
    },
  );
  const days = eachDay(ctx.start, ctx.end);
  if (days.length < 2) return steps;
  const picked = pickDays(days);
  if (picked.length < days.length) {
    ctx.notes.push(
      `The ${days.length} days from ${ctx.start} to ${ctx.end} get ${picked.length} day links: the first ${FIRST_DAYS} days, days spread evenly between, and the last day.`,
    );
  }
  const noAerosol = new Set<IsoDate>();
  for (const day of picked) {
    steps.push({
      title: `Fires on ${day}`,
      look_for:
        "Only the fires detected on this day. Open the days in order to follow the fire from day to day.",
      answers_question: false,
      link: rangeLink(ctx, dayPart(ctx, day), noAerosol),
    });
  }
  ctx.notes.push(
    ...missingDaysNote(
      noAerosol,
      (span) =>
        `FIRMS has no OMPS Aerosol Index layer for ${span}, so those links show fires only.`,
    ),
  );
  return steps;
}
