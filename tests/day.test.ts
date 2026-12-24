import { describe, expect, it } from "vitest";
import { cleanDay, DAY_LIMIT } from "@/lib/day";

describe("cleanDay", () => {
  it("joins lines and trims spaces", () => {
    expect(cleanDay({ day: "  आज \n बारिश   हुई " })).toBe("आज बारिश हुई");
  });

  it.each([
    [null],
    ["आज बारिश हुई"],
    [{}],
    [{ day: 42 }],
    [{ day: "ओह" }],
    [{ day: "अ".repeat(DAY_LIMIT.max + 1) }],
  ])("refuses %j", (body) => {
    expect(cleanDay(body)).toBeNull();
  });
});
