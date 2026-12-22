import * as z from "zod/v4";
import { buildFireMapUrls, PERIODS } from "../../maplinks/index.js";
import { QUESTION_KINDS, questionGuide } from "../../maplinks/questions.js";
import {
  BoxInput,
  CoverageOutput,
  currentCoverage,
  IsoDateInput,
  ModeInput,
  READ_ONLY_FIRMS,
  SensorsInput,
  today,
} from "../common.js";
import { defineTool } from "../definition.js";

export const buildFireMapUrl = defineTool({
  name: "firms_build_fire_map_url",
  version: "2.0.0",
  title: "Build a FIRMS Fire Map link set",
  description: [
    "Build a guided set of links that open the FIRMS Fire Map (global, or the US/Canada map) on a place, dates, and layers. Choose `question` from what the user wants to learn; the tool picks the map mode and builds the steps. Each link is one step with a short `title`, a plain `look_for` sentence, and a `description` of what it will show; exactly one step has `answers_question: true`. No MAP_KEY is needed.",
    "Basic mode is the default, because most questions are simple. Smoke always wins: any question about smoke, haze, aerosols or air quality uses `question: smoke` and Smoke & Aerosols mode, whatever other mode is named. Ask for detail (`detailed`, named `sensors`, or a detail question) only when the user wants satellite-by-satellite views.",
    "Links look like ones copied from the map itself: no area box is drawn, the place sits in the middle of the part of the map left in view, and the fire layers are the map's own top-of-list layers. FIRMS shows its best data in those top layers (standard processing where it exists, near real-time after that), so the tool does not switch between them by date; say so with the `faq_entries` it returns. A range longer than 31 days is split into consecutive links with a note.",
    "Give either `area` (the map is centered and zoomed to show it) or `center` with `zoom`; and either `period` or `start_date`/`end_date` (UTC). Present the steps as a numbered list, the step marked as the answer first, each as a Markdown link with short text rather than the raw URL, followed by `look_for` and `notes`. Give only links this tool returned, unchanged. You have not seen the map: do not describe fires or smoke on it.",
  ].join("\n\n"),
  inputSchema: z.strictObject({
    question: z.enum(QUESTION_KINDS).describe(questionGuide()),
    map: z
      .enum(["global", "us-canada"])
      .default("global")
      .describe("'us-canada' opens FIRMS US/Canada, which has extra US/Canada layers"),
    area: BoxInput.optional(),
    center: z
      .strictObject({
        longitude: z.number().min(-180).max(180),
        latitude: z.number().min(-90).max(90),
      })
      .optional()
      .describe("Map center, if no area is given"),
    zoom: z
      .number()
      .min(1)
      .max(16)
      .optional()
      .describe("Zoom with `center` (global 1-16, US/Canada 4-16)"),
    period: z.enum(PERIODS).optional().describe("A recent period; default 24hrs"),
    start_date: IsoDateInput.optional().describe("First UTC day (YYYY-MM-DD), for past dates"),
    end_date: IsoDateInput.optional().describe("Last UTC day; defaults to start_date"),
    sensors: SensorsInput.optional().describe(
      "Satellites to show one by one; naming them makes the question detailed (Advanced mode)",
    ),
    smoke_focus: z
      .enum(["pyrocumulonimbus", "daytime_movement"])
      .optional()
      .describe(
        "For `smoke`: 'pyrocumulonimbus' for storm clouds a fire makes (matching Aerosol Index), 'daytime_movement' for how smoke moves in daylight (GOES GeoColor where GOES reaches)",
      ),
    detailed: z
      .boolean()
      .optional()
      .describe("Move `overview` and `fire_progress` to Advanced mode, with per-satellite layers"),
    processing: z
      .enum(["compare"])
      .optional()
      .describe(
        "'compare' shows the standard and near real-time layers side by side (Advanced mode); leave out otherwise",
      ),
    mode: ModeInput.optional().describe(
      "Only when the user names a map mode; otherwise leave it out, because `question` picks it. Smoke questions ignore it, with a note",
    ),
    basemap: z
      .string()
      .max(80)
      .optional()
      .describe(
        "Basemap layer ID; default 'dark_gray' for fire-only Advanced and Burned area links, 'earth' (Blue Marble) otherwise",
      ),
    overlays: z
      .array(z.string().max(80))
      .max(10)
      .optional()
      .describe(
        "Overlay layer IDs; default ['countries'] (detailed borders and roads) with an area or center, else ['country-outline']",
      ),
    extra_layers: z
      .array(z.string().max(80))
      .max(10)
      .optional()
      .describe("Further Fire Map layer IDs to show (must exist in the chosen mode)"),
  }),
  outputSchema: z.object({
    links: z.array(
      z.object({
        url: z.string(),
        step: z.number().int().describe("Step number from 1; the parts of a split range share one"),
        title: z.string().describe("Short plain name of the step"),
        look_for: z.string().describe("What to look for on the map, in plain words"),
        answers_question: z.boolean().describe("True for the one step that answers the question"),
        map: z.string(),
        mode: z.string(),
        dates: z.string().describe("The map's d: value"),
        start_date: z.string().nullable(),
        end_date: z.string().nullable(),
        layers: z.array(z.string()),
        description: z.string().describe("What the link shows; repeat it to the user"),
      }),
    ),
    notes: z.array(z.string()),
    faq_entries: z.array(z.string()).describe("IDs of the FAQ entries to quote for this question"),
    coverage: CoverageOutput,
    limitations: z.string(),
  }),
  annotations: READ_ONLY_FIRMS,
  async run(input, signal) {
    return buildFireMapUrls(input, await currentCoverage(signal), today());
  },
});
