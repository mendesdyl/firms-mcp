import { describe, expect, it } from "vitest";
import { planRelease, strictVersion } from "../../scripts/ts/release.js";

const TAGS = ["v0-iteration-1", "v0.4.0", "v0.5.0-rc1"];

describe("release tags", () => {
  it("[REQ-PRJ-003] marks the highest vMAJOR.MINOR.PATCH tag as latest", () => {
    expect(planRelease("v0.4.0", TAGS)).toEqual({ kind: "release", latest: true });
    expect(planRelease("v0.5.0", [...TAGS, "v0.5.0"])).toEqual({ kind: "release", latest: true });
    expect(planRelease("v0.10.0", [...TAGS, "v0.9.9"])).toEqual({ kind: "release", latest: true });
    expect(planRelease("v1.0.0", [...TAGS, "v0.99.99"])).toEqual({ kind: "release", latest: true });
  });

  it("[REQ-PRJ-003] does not mark a lower release as latest", () => {
    expect(planRelease("v0.3.1", TAGS)).toEqual({ kind: "release", latest: false });
    expect(planRelease("v0.4.0", [...TAGS, "v0.4.1"])).toEqual({ kind: "release", latest: false });
  });

  it("[REQ-PRJ-003] makes a tag with text after the last number a prerelease, never latest", () => {
    for (const tag of ["v0.5.0-rc1", "v0.5.0-test", "v0.5.0.1", "v1.0.0+build", "v01.0.0"]) {
      expect(planRelease(tag, TAGS)).toEqual({ kind: "prerelease", latest: false });
    }
  });

  it("[REQ-PRJ-003] ignores tags that are not versions", () => {
    for (const tag of ["v0-iteration-1", "v1", "v1.2", "release-1.0.0", "0.4.0"]) {
      expect(planRelease(tag, TAGS)).toEqual({ kind: "skip", latest: false });
    }
  });

  it("[REQ-PRJ-003] counts only strict tags when looking for a higher one", () => {
    expect(planRelease("v0.4.0", ["v0.4.0", "v0.9.0-rc1", "v9-iteration-1"])).toEqual({
      kind: "release",
      latest: true,
    });
    expect(strictVersion("v0.9.0-rc1")).toBeUndefined();
    expect(strictVersion("v0.10.2")).toEqual([0, 10, 2]);
  });
});
