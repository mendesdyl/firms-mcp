# Glossary

Terms used in the guided Fire Map link work ([design](docs/design/GUIDED_FIRE_MAP_LINKS.md),
[ADR-0014](docs/decisions/0014-guided-fire-map-link-sets.md)). Where FIRMS defines a term in
its own FAQ, the knowledge base has FIRMS's wording; these entries only say how this
project uses the term.

**TSD (time since detection).** The map's "Time Based" fire coloring. `t:tsd` colors
detections by hours since they were seen, and `t:tsd-daily` by days, up to 5. It recolors
every satellite shown. The server uses it for close timing questions.

**SP (standard processing).** FIRMS's research-quality fire data, produced some time after
the satellite pass. Replaces NRT data for the same dates when it becomes available. The FIRMS
API has separate SP sources; on the map the top-of-list layers already show the best data
available.

**NRT (near real time).** Fire data available within about three hours of the satellite pass,
before standard processing. FIRMS's FAQ explains URT, RT, NRT and standard in full; the
server cites that entry by ID and does not restate it.

**Overpass.** One pass of a satellite over an area. A fire is only seen if a satellite passes
over it, the sky is clear enough, and the fire is large and hot enough.

**Orbit track.** The line on the map a satellite follows on one pass, shown with its pass
times. Each satellite has an ascending (`_Asc`) and a descending (`_Dsc`) track. The map can
only show today's tracks.

**Swath.** The strip of ground a satellite sees along its orbit track on one pass.

**Corrected reflectance (true color).** Satellite imagery adjusted to look like a photograph,
shown on the map as layers such as `noaa21_crtc` (VIIRS NOAA-21 true color). It shows clouds
and smoke plumes.

**Aerosol Index.** The OMPS satellite layer that rises where there are smoke or dust
particles in the air (`noaa20_omps_aerosol`, `snpp_omps_aerosol`). Used in Smoke & Aerosols
mode. It shows particles, not how healthy the air is.

**Pyrocumulonimbus.** A storm cloud that a large fire makes itself. The map has a separate
Aerosol Index layer for these (`*_omps_aerosol_pyro`), used when a user asks about them.

**Guided set.** The result of `firms_build_fire_map_url`: several Fire Map links, built by the
server for one question, each with a plain-language step. One step is marked as the answer
and the others give context.

**Step.** One link in a guided set, with a `title` (at most 8 words), a `look_for` sentence
saying what to look at on the map, and `answers_question`, which is true for exactly one step.

**Question kind.** The `question` input to `firms_build_fire_map_url` (overview, smoke,
missing_detections, timing, next_overpass, fire_progress, detail, burned_area). The model picks
it from what the user wants to learn, and the server picks the mode and the steps from it.
