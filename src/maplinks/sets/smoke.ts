/**
 * The `smoke` guided set (design §5.3–5.5). Step 1 is the whole period with fires, the OMPS
 * Aerosol Index and true color imagery for its last day (the answer). Up to 7 daily steps follow,
 * newest first, so the user can follow the smoke day by day. `smoke_focus` adds the
 * pyrocumulonimbus index to step 1, or a GOES GeoColor step inside GOES reach.
 */
import { addDays, daysInclusive, type IsoDate } from "../../common/dates.js";
import { AEROSOL_OPTIONS, aerosolLayer, goesLayer, imageryLayer } from "../layers.js";
import { datesValue, type LinkSpec } from "../link.js";
import type { SetContext, StepSpec } from "../questions.js";
import { background, fires, missingDaysNote, type Part, rangeParts } from "./simple.js";

const MAX_DAILY_STEPS = 7;

/** The days each layer is missing for, so the set gives one note per layer, not one per day. */
interface Gaps {
  pyro: Set<IsoDate>;
  aerosol: Set<IsoDate>;
  imagery: Set<IsoDate>;
}

/** A smoke link over `part`: fires, the Aerosol Index and imagery for its last day. */
function smokeLink(
  ctx: SetContext,
  part: Part,
  pyro: boolean,
  gaps: Gaps,
  imagery?: string,
  quiet = false,
): LinkSpec {
  const day = part.end;
  let id = aerosolLayer(day, pyro);
  if (!id && pyro) {
    id = aerosolLayer(day);
    if (id) {
      gaps.pyro.add(day);
    }
  }
  if (!id) gaps.aerosol.add(day);
  const image = imagery ?? imageryLayer(day);
  if (!image) gaps.imagery.add(day);
  return {
    map: ctx.map,
    mode: "smoke",
    dates: part.dates,
    start: part.linkStart,
    end: part.linkEnd,
    fires: fires(ctx, part.start, part.end, quiet),
    ...(ctx.input.extra_layers?.length ? { extra: [...ctx.input.extra_layers] } : {}),
    ...(id ? { aerosol: `${id}${AEROSOL_OPTIONS}` } : {}),
    ...(image ? { imagery: image } : {}),
    ...background(ctx, Boolean(image)),
  };
}

/** The one-day part for `day`. */
function dayPart(ctx: SetContext, day: IsoDate): Part {
  return {
    start: day,
    end: day,
    dates: datesValue(day, day, ctx.mode),
    linkStart: day,
    linkEnd: day,
  };
}

/** The place the user asked about, for picking a GOES satellite. */
function place(ctx: SetContext): { longitude: number; latitude: number } | undefined {
  const { area, center } = ctx.input;
  if (area) {
    return { longitude: (area.west + area.east) / 2, latitude: (area.south + area.north) / 2 };
  }
  return center;
}

export function smokeSet(ctx: SetContext): StepSpec[] {
  const pyro = ctx.input.smoke_focus === "pyrocumulonimbus";
  const parts = rangeParts(ctx);
  const gaps: Gaps = { pyro: new Set(), aerosol: new Set(), imagery: new Set() };
  const steps: StepSpec[] = parts.map((part, i) => ({
    title:
      parts.length > 1
        ? `Smoke over your dates, part ${i + 1} of ${parts.length}`
        : "Smoke over your dates",
    look_for: pyro
      ? "Look for a bright, compact patch of high Aerosol Index values above the fires, which can mean the fire made its own storm cloud. Compare it with the true color imagery beneath."
      : "The colored Aerosol Index layer shows where smoke and other particles are in the air. Look for plumes that start at fire detections and drift downwind.",
    answers_question: true,
    link: smokeLink(ctx, part, pyro, gaps),
    ...(i > 0 ? { continues: true } : {}),
  }));

  const last = ctx.end;
  const days = Math.min(daysInclusive(ctx.start, last), MAX_DAILY_STEPS);
  if (daysInclusive(ctx.start, last) > 1) {
    for (let i = 0; i < days; i++) {
      const day = addDays(last, -i);
      steps.push({
        title: `Smoke on ${day}`,
        look_for:
          "Compare this day with the days before and after it to see how the smoke moved and whether it grew or thinned.",
        answers_question: false,
        link: smokeLink(ctx, dayPart(ctx, day), false, gaps, undefined, true),
      });
    }
  }

  if (ctx.input.smoke_focus === "daytime_movement") {
    const where = place(ctx);
    const goes = where ? goesLayer(where.longitude, where.latitude, last, ctx.today) : undefined;
    if (goes) {
      steps.push({
        title: "Smoke moving through the day",
        look_for:
          "This true color picture comes from a weather satellite that stays over one spot (the Geostationary Operational Environmental Satellite, GOES, GeoColor layer). Step through the day on the map's timeline to watch the smoke move.",
        answers_question: false,
        link: smokeLink(ctx, dayPart(ctx, last), false, gaps, goes, true),
      });
    } else {
      ctx.notes.push(
        "GOES GeoColor only covers the Americas and the last 90 days, so there is no GOES step for this place and these dates.",
      );
    }
  }
  ctx.notes.push(
    ...missingDaysNote(
      gaps.pyro,
      (span) =>
        `FIRMS has no pyrocumulonimbus Aerosol Index layer for ${span}, so those links use the regular OMPS Aerosol Index.`,
    ),
    ...missingDaysNote(
      gaps.aerosol,
      (span) =>
        `FIRMS has no OMPS Aerosol Index layer for ${span}, so those links show fires and imagery only.`,
    ),
    ...missingDaysNote(
      gaps.imagery,
      (span) => `FIRMS has no true color imagery for ${span}, so those links have none.`,
    ),
  );
  ctx.notes.splice(0, ctx.notes.length, ...new Set(ctx.notes));
  return steps;
}
