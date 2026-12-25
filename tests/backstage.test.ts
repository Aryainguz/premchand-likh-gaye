import { expect, it } from "vitest";
import { IN_ENGLISH } from "@/components/backstage/in-english";
import trace from "@/components/backstage/trace.json";

it("every line of the recorded run can be read in English", () => {
  const { day, bridge } = trace.script.lines;
  const lines = [
    trace.heard,
    ...trace.drafts.map(({ text }) => text),
    day.join(" "),
    bridge,
  ];
  expect(lines.filter((line) => !IN_ENGLISH[line])).toEqual([]);
});
