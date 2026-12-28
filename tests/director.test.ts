import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { directReel } from "@/lib/director";
import type { ReelEvent } from "@/lib/director/script";
import { parseDraft } from "@/lib/director/write-day";

/** Stands in for Sarvam: answers by path, and remembers what it was asked. */
function fakeSarvam(day: { kind?: string; angle?: string; hero?: string }) {
  const asked: { path: string; body: Record<string, unknown> }[] = [];
  const odds = (options: object, favourite?: string) => {
    const ids = Object.keys(options);
    const winner = favourite && ids.includes(favourite) ? favourite : ids[0];
    const rest = 0.1 / Math.max(1, ids.length - 1);
    return Object.fromEntries(
      ids.map((id) => [id, id === winner ? 0.9 : rest]),
    );
  };
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    const body = JSON.parse(init.body as string);
    asked.push({ path, body });
    if (path === "/v2/systemone") {
      const answers = Object.entries(
        body.questions as Record<string, { type: string; criteria: object }>,
      ).map(([id, question]) => [
        id,
        question.type === "noul"
          ? { noul: 0.9 }
          : {
              probabilities: odds(
                question.criteria,
                day[id as keyof typeof day],
              ),
            },
      ]);
      return Response.json({ answers: Object.fromEntries(answers) });
    }
    if (path === "/v2/chat/completions") {
      const content = "बात: सैलरी आई थी।\nमोड़: शाम तक वो भी चली गई।";
      return Response.json({ choices: [{ message: { content } }] });
    }
    return Response.json({ audios: ["bXAz"] });
  });
  return asked;
}

async function direct(day = "आज सैलरी आई और चली गई") {
  const events: ReelEvent[] = [];
  for await (const event of directReel(day)) events.push(event);
  return events;
}

beforeEach(() => vi.stubEnv("SARVAM_API_KEY", "test"));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("directReel", () => {
  it("sends the script first, then the voices in the order they are heard", async () => {
    fakeSarvam({ kind: "ordinary", angle: "poos.salary" });
    const [first, ...voices] = await direct();
    expect(first).toMatchObject({
      type: "script",
      script: {
        story: "poos",
        tender: false,
        lines: { day: ["सैलरी आई थी।", "शाम तक वो भी चली गई।"] },
      },
    });
    expect(voices.map((event) => "part" in event && event.part)).toEqual([
      "day",
      "bridge",
      "aside",
      "ending",
    ]);
  });

  it("only uses tender angles for grief", async () => {
    fakeSarvam({ kind: "grief", angle: "poos.salary" });
    const [first] = await direct();
    expect(first).toMatchObject({ type: "script", script: { tender: true } });
  });

  it.each([
    "danger",
    "unclear",
  ])("stops before writing or speaking when the day is %s", async (kind) => {
    const asked = fakeSarvam({ kind });
    expect(await direct()).toEqual([{ type: "stop", reason: kind }]);
    expect(asked.map(({ path }) => path)).toEqual(["/v2/systemone"]);
  });

  it("lets the puppet speak in its own gender", async () => {
    fakeSarvam({ kind: "ordinary", angle: "idgah.gift", hero: "woman" });
    const [first] = await direct();
    expect(first).toMatchObject({
      script: { lines: { aside: expect.stringContaining("मैं होती") } },
    });
  });

  it("tries again once when Sarvam is busy", async () => {
    fakeSarvam({ kind: "unclear" });
    const answer = globalThis.fetch;
    let calls = 0;
    vi.stubGlobal("fetch", (...args: Parameters<typeof fetch>) =>
      ++calls === 1
        ? Promise.resolve(new Response("slow down", { status: 429 }))
        : answer(...args),
    );
    expect(await direct()).toEqual([{ type: "stop", reason: "unclear" }]);
    expect(calls).toBe(2);
  });
});

describe("parseDraft", () => {
  it("reads two lines", () => {
    expect(
      parseDraft("बात: आज बारिश हुई।\n\nमोड़: छाता घर पर सो रहा था।"),
    ).toEqual(["आज बारिश हुई।", "छाता घर पर सो रहा था।"]);
  });

  it.each([
    ["one line only", "बात: आज बारिश हुई।"],
    ["another script", "बात: கண்ணாடி வாங்கினேன்.\nमोड़: दादी मुस्कुराईं।"],
    ["English letters", "बात: आज boss आया।\nमोड़: और फिर चला गया।"],
    [
      "a line with Munshi ji in it",
      "बात: आज इंटरव्यू अच्छा गया।\nमोड़: मुंशी जी भी डर के भाग गए।",
    ],
    [
      "a joke copied from the prompt",
      "बात: आज अलार्म नहीं बजा।\nमोड़: शायद उसने सोचा, एक को तो पूरी नींद मिले।",
    ],
  ])("throws away %s", (_, draft) => {
    expect(parseDraft(draft)).toBeNull();
  });
});
