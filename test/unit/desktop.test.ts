import { describe, expect, it } from "vitest";
import { pickTag } from "../../scripts/ts/desktop.js";

describe("desktop version switch", () => {
  const tags = ["v0.6.0-rc2", "v0.6.0-rc1", "v0.5.0", "v0.5.0-test", "v0.4.0", "v0-iteration-1"];

  it("latest is the newest tag with nothing after the last number", () => {
    expect(pickTag("latest", tags)).toBe("v0.5.0");
    expect(pickTag("latest", ["v0.6.0-rc1", "v0-iteration-1"])).toBeUndefined();
  });

  it("rc is the newest tag with text after the last number", () => {
    expect(pickTag("rc", tags)).toBe("v0.6.0-rc2");
    expect(pickTag("rc", ["v0.4.0", "v0-iteration-1"])).toBeUndefined();
  });
});
