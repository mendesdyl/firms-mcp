/**
 * FIRMS Fire Map deep links (ADR-0006; FR-MAP-001 … FR-MAP-016). The map keeps its state in
 * the URL hash; the grammar was derived from the map's own parser and writer and verified with
 * cold page loads on the global (`/map/`) and US/Canada (`/usfs/map/`) maps:
 *
 *     #[t:<tab>;][m:<mode>;]d:<dates>[,<day>];l:<layer>[=<options>],…;@<lon>,<lat>,<zoom>z
 *
 * The result is a guided set (design GUIDED_FIRE_MAP_LINKS.md): the model names the kind of
 * question, and the kind's entry in the registry (`questions.ts`) builds ordered steps, each
 * with a plain title, what to look for, and one link; one step answers the question. Here the
 * mode, dates and view are resolved once, and each step's link is written by the one link writer
 * (`link.ts`), in the map's own segment and layer order, never with the `i:` area box.
 *
 * Every mode uses the map's top-of-list fire layers: FIRMS shows its best data, standard
 * processing where it exists, so map links no longer choose between standard and near-real-time
 * layers (that stays in the FIRMS API builder).
 */
import type { BoundingBox } from "../common/area.js";
import { addDays, checkDate, type IsoDate } from "../common/dates.js";
import { UrlBuilderError } from "../common/errors.js";
import { LIMITATIONS } from "../common/links.js";
import type { SourceId } from "../sources/catalog.js";
import {
  type Coverage,
  type CoverageSummary,
  type DateRange,
  getSensor,
  type SensorId,
  summarizeCoverage,
} from "../sources/index.js";
import { LINKABLE_MODES, MAP_CATALOG, type MapName } from "./catalog.js";
import {
  describeLink,
  frameView,
  PERIOD_PAST_DAYS,
  PERIODS,
  type Period,
  writeLink,
} from "./link.js";
import { QUESTION_KINDS, QUESTIONS, type QuestionKind, type SetContext } from "./questions.js";

export { PERIODS, type Period } from "./link.js";

export interface FireMapInput {
  /** The kind of question the user asked; it picks the guided set and its mode. */
  question: QuestionKind;
  map?: MapName | undefined;
  area?: BoundingBox | undefined;
  center?: { longitude: number; latitude: number } | undefined;
  zoom?: number | undefined;
  /** A recent period; the default is the map's own default, the last 24 hours. */
  period?: Period | undefined;
  start_date?: string | undefined;
  end_date?: string | undefined;
  /** Sensors shown one by one; naming them makes the question detailed (Advanced mode). */
  sensors?: readonly SensorId[] | undefined;
  extra_layers?: readonly string[] | undefined;
  overlays?: readonly string[] | undefined;
  basemap?: string | undefined;
  /** Only when the user names a mode; smoke questions always use Smoke mode. */
  mode?: string | undefined;
  smoke_focus?: "pyrocumulonimbus" | "daytime_movement" | undefined;
  /** Moves `overview` and `fire_progress` to Advanced mode. */
  detailed?: boolean | undefined;
  /** Compare standard with near-real-time layers (Advanced mode). */
  processing?: "compare" | undefined;
  referral?: boolean | undefined;
}

export interface FireMapLink {
  url: string;
  /** The step this link belongs to, from 1; the parts of a split range share a step. */
  step: number;
  title: string;
  look_for: string;
  answers_question: boolean;
  map: MapName;
  mode: string;
  /** Value of the `d:` segment. */
  dates: string;
  start_date: IsoDate | null;
  end_date: IsoDate | null;
  layers: string[];
  description: string;
}

export interface FireMapResult {
  links: FireMapLink[];
  notes: string[];
  /** IDs of the FAQ entries to quote for this kind of question. */
  faq_entries: string[];
  coverage: CoverageSummary;
  limitations: string;
}

/**
 * The mode for a question (design §2, §5.1): smoke questions always use Smoke mode; comparing
 * standard with near-real-time layers needs Advanced; a mode the user named is used next; then
 * `overview` and `fire_progress` move to Advanced when the question is detailed (`detailed`, or
 * named sensors); otherwise the kind's own mode.
 */
export function resolveMode(
  input: Pick<FireMapInput, "question" | "mode" | "detailed" | "sensors" | "processing">,
): { mode: string; notes: string[] } {
  const notes: string[] = [];
  if (input.question === "smoke") {
    if (input.mode !== undefined && input.mode !== "smoke") {
      notes.push(
        `Smoke questions always open Smoke & Aerosols mode, so mode '${input.mode}' was not used.`,
      );
    }
    if (input.processing === "compare") {
      notes.push(
        "Comparing standard with near real-time layers needs Advanced mode, which smoke questions do not use.",
      );
    }
    return { mode: "smoke", notes };
  }
  if (input.processing === "compare") {
    if (input.mode !== undefined && input.mode !== "advanced") {
      notes.push(
        `Comparing standard with near real-time layers needs Advanced mode, so mode '${input.mode}' was not used.`,
      );
    }
    return { mode: "advanced", notes };
  }
  if (input.mode !== undefined) return { mode: input.mode, notes };
  if (
    (input.question === "overview" || input.question === "fire_progress") &&
    (input.detailed || input.sensors?.length)
  ) {
    return { mode: "advanced", notes };
  }
  return { mode: QUESTIONS[input.question].mode, notes };
}

/** The first and last day asked, and the period if one was given (default: the last 24 hours). */
function resolveDates(
  input: FireMapInput,
  today: IsoDate,
): { start: IsoDate; end: IsoDate; period: Period | undefined } {
  const hasDates = input.start_date !== undefined || input.end_date !== undefined;
  if (input.period !== undefined && hasDates) {
    throw new UrlBuilderError("give either a period or start_date/end_date, not both");
  }
  if (hasDates) {
    if (input.start_date === undefined)
      throw new UrlBuilderError("give start_date as well as end_date");
    const start = checkDate(input.start_date, "start_date", today);
    const end = checkDate(input.end_date ?? input.start_date, "end_date", today);
    if (start > end) throw new UrlBuilderError("start_date is after end_date");
    return { start, end, period: undefined };
  }
  const period = input.period ?? "24hrs";
  if (!PERIODS.includes(period))
    throw new UrlBuilderError(`period must be one of ${PERIODS.join(", ")}`);
  return { start: addDays(today, -PERIOD_PAST_DAYS[period]), end: today, period };
}

/**
 * When the map date service could not be reached, the saved snapshot ends on the day it was
 * saved, which would leave out every satellite for later days. For map links, a satellite that
 * was sending data on (or a day before) the snapshot date is assumed to still be, so its range
 * is extended to today; satellites that had already ended stay as they were. A satellite with
 * no data simply shows nothing on the map. Live (checked) coverage is returned unchanged. The
 * note is given only when a range was extended and the set's dates (`lastDay`) reach past the
 * snapshot date, since only then does the assumption change what the links show.
 */
export function assumeOngoing(
  coverage: Coverage,
  today: IsoDate,
  lastDay: IsoDate = today,
): { coverage: Coverage; note?: string } {
  if (coverage.checked) return { coverage };
  const cutoff = addDays(coverage.as_of, -1);
  const ranges = {} as Record<SourceId, DateRange>;
  let extended = false;
  for (const [id, range] of Object.entries(coverage.ranges) as [SourceId, DateRange][]) {
    if (range.end >= cutoff && range.end < today) {
      ranges[id] = { start: range.start, end: today };
      extended = true;
    } else {
      ranges[id] = range;
    }
  }
  return {
    coverage: { ...coverage, ranges },
    ...(extended && lastDay > coverage.as_of ? { note: ASSUMED_NOTE(coverage.as_of) } : {}),
  };
}

const ASSUMED_NOTE = (asOf: IsoDate) =>
  `FIRMS's date service could not be checked, so satellites that were sending data on ${asOf} are assumed to still be; a satellite with no data simply shows nothing on the map.`;

export function buildFireMapUrls(
  input: FireMapInput,
  coverage: Coverage,
  today: IsoDate,
): FireMapResult {
  if (!(QUESTION_KINDS as readonly string[]).includes(input.question)) {
    throw new UrlBuilderError(`question must be one of ${QUESTION_KINDS.join(", ")}`);
  }
  const map: MapName = input.map ?? "global";
  if (!MAP_CATALOG.maps[map])
    throw new UrlBuilderError(`map must be one of ${Object.keys(MAP_CATALOG.maps).join(", ")}`);
  if (input.mode !== undefined && !(LINKABLE_MODES as readonly string[]).includes(input.mode)) {
    throw new UrlBuilderError(`mode must be one of ${LINKABLE_MODES.join(", ")}`);
  }

  const { mode, notes } = resolveMode(input);
  const { start, end, period } = resolveDates(input, today);
  const assumed = assumeOngoing(coverage, today, end);
  coverage = assumed.coverage;
  if (assumed.note !== undefined) notes.push(assumed.note);
  const ctx: SetContext = {
    input,
    map,
    mode,
    sensors: input.sensors?.length ? input.sensors.map((s) => getSensor(s).id) : undefined,
    start,
    end,
    period,
    today,
    coverage,
    view: frameView(input, map, mode === "smoke"),
    notes,
  };
  const entry = QUESTIONS[input.question];
  const steps = entry.build(ctx);

  let step = 0;
  const links = steps.map((spec): FireMapLink => {
    if (!spec.continues) step += 1;
    const { url, layers } = writeLink(spec.link, ctx.view, input.referral ?? true);
    return {
      url,
      step,
      title: spec.title,
      look_for: spec.look_for,
      answers_question: spec.answers_question,
      map,
      mode: spec.link.mode,
      dates: spec.link.dates,
      start_date: spec.link.start,
      end_date: spec.link.end,
      layers,
      description: describeLink(spec.link, ctx.view),
    };
  });
  const answering = new Set(links.filter((l) => l.answers_question).map((l) => l.step));
  if (answering.size !== 1) {
    throw new Error(`question '${input.question}' built ${answering.size} answering steps`);
  }

  return {
    links,
    notes: [...new Set(notes)],
    faq_entries: [...entry.faq_entries],
    coverage: summarizeCoverage(coverage),
    limitations: LIMITATIONS,
  };
}
