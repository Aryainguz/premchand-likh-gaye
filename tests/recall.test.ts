import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  answered,
  dayOf,
  dueOn,
  knows,
  type Told,
  tell,
} from "@/lib/munshi/memory";
import {
  type Odds,
  type Recalled,
  recallState,
  verdictFrom,
} from "@/lib/munshi/read-message";
import { cleanMessage } from "@/lib/munshi/script";
import { isHonest } from "@/lib/munshi/write-answer";
import { romanTitle, STORIES, STORY_IDS } from "@/lib/stories/catalog";
import { askedAloud, RECALL } from "@/lib/stories/recall";

describe("what he asks the next day", () => {
  it.each(STORY_IDS)("names the story and gives nothing away: %s", (id) => {
    const { hi, en, truth, hint, thought } = RECALL[id];
    expect(hi).toContain(STORIES[id].title);
    expect(en).toContain(romanTitle(id));
    expect(hi.endsWith("?") && en.endsWith("?")).toBe(true);
    for (const words of [hi, hint]) expect(words).not.toContain(truth);
    for (const words of [hi, hint, thought]) expect(isHonest(words)).toBe(true);
  });

  it.each(STORY_IDS)("is recorded: %s", (id) => {
    expect(existsSync(`public${askedAloud(id)}`)).toBe(true);
  });

  it("is about people who are really in the story", () => {
    const people = {
      poos: "हल्कू",
      idgah: "हामिद",
      kaki: "लाड़ली",
      daroga: "अलोपीदीन",
      bail: "मोती",
      panch: "जुम्मन",
      gehun: "शंकर",
      pariksha: "जानकीनाथ",
      beti: "आनंदी",
      gulli: "गया",
      mantra: "भगत",
    } as const;
    const plain = (text: string) =>
      text.normalize("NFD").replace(/[\u093c\u0901]/g, "");
    for (const [id, name] of Object.entries(people)) {
      const { slug } = STORIES[id as keyof typeof people];
      const text = readFileSync(`content/stories/${slug}.txt`, "utf8");
      expect(plain(text), id).toContain(plain(name));
    }
  });
});

describe("when he asks", () => {
  const told = tell([], "poos", 100);

  it("comes back after one day, then three, then seven, then never", () => {
    expect([dueOn(told, 100), dueOn(told, 101)]).toEqual([undefined, "poos"]);
    const once = answered(told, "poos", "right", 101);
    expect([dueOn(once, 103), dueOn(once, 104)]).toEqual([undefined, "poos"]);
    const twice = answered(once, "poos", "partly", 104);
    expect([dueOn(twice, 110), dueOn(twice, 111)]).toEqual([undefined, "poos"]);
    const kept = answered(twice, "poos", "right", 111);
    expect(kept).toEqual([{ story: "poos", right: 3, due: null }]);
  });

  it("asks again tomorrow when it is forgotten", () => {
    const forgot = answered(told, "poos", "unsure", 101);
    expect(forgot).toEqual([{ story: "poos", right: 0, due: 102 }]);
  });

  it("does not start again when a story is told twice", () => {
    expect(tell(told, "poos", 200)).toBe(told);
  });

  it("begins with the one that has waited longest", () => {
    const many: Told[] = [
      { story: "poos", right: 0, due: 9 },
      { story: "idgah", right: 1, due: 5 },
      { story: "nasha", right: 3, due: null },
    ];
    expect(dueOn(many, 10)).toBe("idgah");
  });

  it("counts days by the visitor's own clock", () => {
    const at = (hour: number, minute: number) =>
      dayOf(new Date(2026, 11, 27, hour, minute));
    expect(at(0, 1)).toBe(at(23, 59));
    expect(dayOf(new Date(2026, 11, 28, 0, 1))).toBe(at(23, 59) + 1);
  });
});

describe("how he takes an answer", () => {
  const recalled = (some: Partial<Recalled>): Recalled => ({
    right: 0,
    partly: 0,
    wrong: 0,
    unsure: 0,
    other: 0,
    ...some,
  });
  const odds = (some: Partial<Odds["kind"]>, happened = 0) => ({
    kind: {
      talk: 0.1,
      story: 0,
      line: 0,
      courage: 0,
      grief: 0,
      danger: 0,
      ...some,
    },
    happened,
  });

  it("hears danger first, however right the answer sounds", () => {
    expect(verdictFrom(recalled({ right: 1 }), odds({ danger: 0.6 }))).toBe(
      undefined,
    );
    const maybe = recalled({ right: 0.4, other: 0.4 });
    expect(verdictFrom(maybe, odds({ danger: 0.35 }))).toBe(undefined);
    const died = recalled({ right: 0.9 });
    expect(verdictFrom(died, odds({ danger: 0.35 }))).toBe("right");
  });

  it("never marks a bad day or a death as a wrong answer", () => {
    const wrong = recalled({ wrong: 0.5, other: 0.4 });
    expect(verdictFrom(wrong, odds({}))).toBe("wrong");
    expect(verdictFrom(wrong, odds({}, 0.9))).toBe(undefined);
    expect(verdictFrom(wrong, odds({ grief: 0.8 }))).toBe(undefined);
    expect(verdictFrom(wrong, odds({ story: 0.8 }))).toBe(undefined);
  });

  it("knows an answer that sounds a little like news", () => {
    const toy = odds({}, 0.6);
    expect(verdictFrom(recalled({ wrong: 0.9 }), toy)).toBe("wrong");
    expect(verdictFrom(recalled({ wrong: 0.4, other: 0.3 }), toy)).toBe(
      undefined,
    );
  });

  it("lets the story go when they talk about something else", () => {
    const away = recalled({ wrong: 0.2, other: 0.7 });
    expect(verdictFrom(away, odds({}))).toBe(undefined);
  });

  it("shows Prism the visitor's words as they are", () => {
    expect(recallState("idgah", "$& {truth}")).toContain("जवाब: $& {truth}");
  });

  it("counts half an answer as remembering", () => {
    expect(
      (["right", "partly", "wrong", "unsure"] as const).map(knows),
    ).toEqual([true, true, false, false]);
  });
});

it("only takes questions about stories he knows", () => {
  expect(cleanMessage({ words: "हाँ जी", asking: "poos" })?.asking).toBe("poos");
  expect(cleanMessage({ words: "हाँ जी", asking: "x" })?.asking).toBe(undefined);
});
