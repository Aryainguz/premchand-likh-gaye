import { beforeEach, expect, it, vi } from "vitest";

const from = (ip: string) =>
  new Request("http://localhost/api/reel", {
    headers: { "x-forwarded-for": ip },
  });

/** A fresh server, with nothing counted yet. */
let limits: typeof import("@/lib/limits");
beforeEach(async () => {
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.resetModules();
  limits = await import("@/lib/limits");
});

async function uses(ip: (i: number) => string, tries: number) {
  let allowed = 0;
  for (let i = 0; i < tries; i++)
    if (await limits.allow("reel", from(ip(i)))) allowed++;
  return allowed;
}

it("stops one address after eight reels, and nobody else", async () => {
  expect(await uses(() => "203.0.113.7", 50)).toBe(8);
  expect(await uses(() => "203.0.113.8", 1)).toBe(1);
});

it("stops one address for the day, however patient it is", async () => {
  vi.useFakeTimers({ now: new Date("2026-12-25T01:00:00Z") });
  let allowed = 0;
  for (let round = 0; round < 10; round++) {
    allowed += await uses(() => "203.0.113.7", 10);
    vi.advanceTimersByTime(601_000);
  }
  vi.useRealTimers();
  expect(allowed).toBe(30);
});

it("caps the whole site for the day", async () => {
  expect(await uses((i) => `10.0.${i >> 8}.${i & 255}`, 400)).toBe(200);
});

it("sees one IPv6 connection as one visitor", () => {
  const same = ["2405:201:5:9::1", "2405:0201:0005:0009:aaaa:bbbb:cccc:dddd"];
  expect(new Set(same.map((ip) => limits.visitorOf(from(ip)))).size).toBe(1);
  expect(limits.visitorOf(from("2405:201::1"))).toBe("2405:201:0:0");
  expect(limits.visitorOf(from("203.0.113.7, 10.0.0.1"))).toBe("203.0.113.7");
});
