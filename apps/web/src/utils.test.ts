import { describe, expect, it } from "vitest";
import { formatPercent, toneFromNumber } from "./utils";

describe("formatPercent", () => {
  it("marks positive percentages with an explicit plus", () => {
    expect(formatPercent(4.2)).toBe("+4.20%");
  });
});

describe("toneFromNumber", () => {
  it("maps values to semantic tones", () => {
    expect(toneFromNumber(1)).toBe("positive");
    expect(toneFromNumber(-1)).toBe("negative");
    expect(toneFromNumber(0)).toBe("neutral");
  });
});
