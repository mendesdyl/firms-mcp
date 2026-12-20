/**
 * Question kinds (design §5.1, §5.4a). The model classifies what the user wants to learn into
 * one kind; each kind's entry says when to use it (with example questions), the mode it opens,
 * the FAQ entries worth quoting, and the builder of its guided set of steps. The `when` and
 * `examples` text is the single source for the tool's `question` description and the server
 * instructions (`questionGuide()`). Adding a kind means adding one entry, its builder and tests.
 */
import type { IsoDate } from "../common/dates.js";
import { UrlBuilderError } from "../common/errors.js";
import { SP_VS_NRT_ENTRY } from "../common/links.js";
import type { Coverage, SensorId } from "../sources/index.js";
import type { FireMapInput } from "./builder.js";
import type { MapName } from "./catalog.js";
import type { LinkSpec, Period, View } from "./link.js";
import { fireProgressSet, missingDetectionsSet, nextOverpassSet, timingSet } from "./sets/days.js";
import { burnedAreaSet, detailSet, overviewSet } from "./sets/simple.js";

export { splitRange } from "./layers.js";

export const QUESTION_KINDS = [
  "overview",
  "smoke",
  "missing_detections",
  "timing",
  "next_overpass",
  "fire_progress",
  "detail",
  "burned_area",
] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];

/** What a set builder gets: the input, and the mode, dates and view already resolved. */
export interface SetContext {
  input: FireMapInput;
  map: MapName;
  mode: string;
  sensors: SensorId[] | undefined;
  /** First and last UTC day; for a period, the days the period reaches. */
  start: IsoDate;
  end: IsoDate;
  period: Period | undefined;
  today: IsoDate;
  coverage: Coverage;
  view: View;
  /** Notes for the result; builders push to it. Repeats are removed. */
  notes: string[];
}

export interface StepSpec {
  /** At most 8 plain words, no unexplained acronyms. */
  title: string;
  /** One or two plain sentences. */
  look_for: string;
  answers_question: boolean;
  link: LinkSpec;
  /**
   * This link is a later part of the previous step (a range longer than the map shows, split
   * into consecutive links): it keeps that step's number.
   */
  continues?: boolean;
}

export interface QuestionKindEntry {
  id: QuestionKind;
  /** Plain sentences: when this kind fits. */
  when: string;
  /** Example user questions that belong to this kind. */
  examples: readonly string[];
  /** The mode this kind opens unless the rules in `resolveMode` say otherwise. */
  mode: string;
  /** IDs of FAQ entries the model should quote for this kind of question. */
  faq_entries: readonly string[];
  build: (ctx: SetContext) => StepSpec[];
}

/** Builder for kinds whose sets come in a later task. */
function notBuiltYet(id: QuestionKind): (ctx: SetContext) => StepSpec[] {
  return () => {
    throw new UrlBuilderError(`question '${id}' is not built yet`);
  };
}

export const QUESTIONS: Readonly<Record<QuestionKind, QuestionKindEntry>> = {
  overview: {
    id: "overview",
    when: "Where fires are, or what is happening in a place, with no special detail asked for. This is the default kind; it opens the simple Basic view, past dates included.",
    examples: [
      "Where are the fires in California right now?",
      "Show me fires in Maryland in July 2026.",
    ],
    mode: "basic",
    faq_entries: [
      "faq.getting-started.what-does-a-fire-detection-mean-on-the-ground",
      "faq.fire-map.what-does-today-vs-24-hours-mean",
      SP_VS_NRT_ENTRY,
    ],
    build: overviewSet,
  },
  smoke: {
    id: "smoke",
    when: "Smoke, haze, aerosols, air quality, or how fires affect the air. Smoke always wins: use it even when the question also names satellites, dates or other details.",
    examples: [
      "I live south west papua new guinea. I would like to see how the fire detections are affecting smoke over the past week.",
      "Is the haze over Sydney today coming from bushfire smoke?",
      "Did the fire make its own storm cloud (pyrocumulonimbus)?",
    ],
    mode: "smoke",
    faq_entries: [
      "faq.fire-map.what-is-the-best-way-to-view-smoke-in-the-fire-map",
      "faq.fire-map.why-should-i-care-about-using-the-noaa-20-omps-ai-instead-of-or",
    ],
    build: notBuiltYet("smoke"),
  },
  missing_detections: {
    id: "missing_detections",
    when: "Why there are no detections, or fewer than expected, for a fire: clouds or smoke hiding it, gaps between satellite passes, or 'I can't see the fire on the map'.",
    examples: [
      "Why are there no active fire detections visible in FIRMS for the wildfire in Jasper, BC (July 24th, 2024)?",
      "Why can't I see the fire near my town on the map today?",
    ],
    mode: "advanced",
    faq_entries: [
      "faq.getting-started.why-was-a-particular-fire-not-detected",
      "faq.caveats.how-do-i-know-if-a-fire-detection-was-missed-due-to-cloud-or",
      "faq.getting-started.what-time-does-the-satellite-pass-over-my-area",
    ],
    build: missingDetectionsSet,
  },
  timing: {
    id: "timing",
    when: "When fires were detected: detection times, which came first, or which satellite pass saw them.",
    examples: [
      "What time was the fire first detected?",
      "Which satellite pass picked up the fire on Tuesday?",
    ],
    mode: "advanced",
    faq_entries: [
      "faq.getting-started.what-time-does-the-satellite-pass-over-my-area",
      "faq.swaths.what-is-a-satellite-swath",
    ],
    build: timingSet,
  },
  next_overpass: {
    id: "next_overpass",
    when: "When satellites will next pass over a place, or where their orbit tracks and swaths fall today.",
    examples: [
      "When will a satellite next pass over Los Angeles?",
      "Show me today's satellite orbit tracks over Portugal.",
    ],
    mode: "advanced",
    faq_entries: [
      "faq.getting-started.what-time-does-the-satellite-pass-over-my-area",
      "faq.swaths.what-is-a-satellite-swath",
      "faq.swaths.why-do-i-sometimes-see-gaps-between-swaths-near-the-equator",
    ],
    build: nextOverpassSet,
  },
  fire_progress: {
    id: "fire_progress",
    when: "How a fire grew or moved over several days, or a day-by-day comparison of a long event.",
    examples: [
      "How did the Palisades fire grow over its first week?",
      "Show me the Park Fire day by day.",
    ],
    mode: "basic",
    faq_entries: [
      "faq.getting-started.what-does-a-fire-detection-mean-on-the-ground",
      "faq.us-canada.how-do-i-interpret-use-wildfire-perimeter-data-in-the-context",
    ],
    build: fireProgressSet,
  },
  detail: {
    id: "detail",
    when: "The user names a satellite or sensor, fire perimeters, geostationary satellites or other specific layers, or wants to compare standard with near real-time data.",
    examples: [
      "Show only NOAA-21 VIIRS detections near Athens for yesterday.",
      "Show the fire perimeters for the fires in Oregon.",
      "Compare standard and near real-time detections for July 2026.",
    ],
    mode: "advanced",
    faq_entries: [
      "faq.fire-map.what-are-the-different-sources-of-fire-data-in-fire-map",
      SP_VS_NRT_ENTRY,
      "faq.geostationary.how-are-geostationary-active-fire-data-different-from-the-other",
    ],
    build: detailSet,
  },
  burned_area: {
    id: "burned_area",
    when: "Burn scars, or the area a fire burned.",
    examples: ["Show me the burn scar from the Dixie Fire."],
    mode: "burned_area",
    faq_entries: [
      "faq.caveats.can-i-estimate-burned-area-from-active-fire-data",
      "faq.modis.where-can-i-get-the-modis-burned-area-product",
    ],
    build: burnedAreaSet,
  },
};

/** The classification guide: one paragraph per kind, with its examples. */
export function questionGuide(): string {
  const kinds = QUESTION_KINDS.map((kind) => {
    const entry = QUESTIONS[kind];
    const examples = entry.examples.map((e) => `"${e}"`).join("; ");
    return `- ${kind}: ${entry.when} Examples: ${examples}`;
  });
  return [
    "Pick `question` from what the user wants to learn, not only from their words; smoke always wins: any question about smoke, haze, aerosols or air quality is `smoke`. Otherwise questions stay simple (`overview`) unless they ask for detail.",
    ...kinds,
  ].join("\n");
}
