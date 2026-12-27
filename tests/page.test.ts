import { beforeEach, expect, it, vi } from "vitest";
import type { Passage } from "@/lib/library/shelf";

const passage = (story: string): Passage => ({
  story,
  page: 1,
  first: 0,
  last: 3,
  text: `${story} का अंश`,
  note: "",
});
const found = [passage("ईदगाह"), passage("नशा")];
let odds: Record<string, number> = {};
const search = vi.fn(async (..._: unknown[]) => found);

vi.mock("@/lib/library/search", () => ({
  search: (...given: unknown[]) => search(...given),
}));
vi.mock("@/lib/sarvam", () => ({
  embed: async (texts: string[]) => texts.map(() => [1, 0]),
  decide: async () => ({ page: odds }),
}));

let POST: (request: Request) => Promise<Response>;
beforeEach(async () => {
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.resetModules();
  search.mockClear();
  odds = { 0: 0.8, 1: 0.1, none: 0.1 };
  ({ POST } = await import("@/app/api/page/route"));
});

const ask = (body: unknown, ip = "203.0.113.9") =>
  POST(
    new Request("http://localhost/api/page", {
      method: "POST",
      headers: { "x-forwarded-for": ip },
      body: JSON.stringify(body),
    }),
  );

it("answers a situation with the page that fits it", async () => {
  const response = await ask({ situation: "माँ के लिए तोहफ़ा लिया" });
  expect(await response.json()).toEqual({ page: found[0] });
});

it("says that there is no page rather than show one that does not fit", async () => {
  odds = { 0: 0.05, 1: 0.05, none: 0.9 };
  expect(await (await ask({ situation: "नमस्ते" })).json()).toEqual({
    page: null,
  });
});

it("takes a few names of stories and nothing else beside them", async () => {
  const stories = ["ईदगाह", 7, "नशा", "मंत्र", "जेल", "सौत"];
  await ask({ situation: "थकान", stories });
  expect(search.mock.calls[0][0]).toMatchObject({
    stories: ["ईदगाह", "नशा", "मंत्र", "जेल"],
  });
});

it("refuses empty and endless situations", async () => {
  for (const situation of ["", "  ", 5, "क".repeat(301)]) {
    expect((await ask({ situation })).status).toBe(400);
  }
});

it("stops one address after a while", async () => {
  const answers = [];
  for (let i = 0; i < 26; i++) answers.push(await ask({ situation: "थकान" }));
  expect(
    answers.map(({ status }) => status).filter((s) => s === 429),
  ).toHaveLength(1);
});
