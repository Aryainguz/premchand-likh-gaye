import "server-only";

/**
 * Every reel spends Sarvam credits, so each visitor and the whole site have a cap.
 * With Upstash Redis the counts are shared by all server instances; without it they
 * live in this instance's memory, which is enough for development.
 */
const LIMITS = {
  reel: { perVisitor: 8, windowSeconds: 600, siteEachDay: 2000 },
  listen: { perVisitor: 12, windowSeconds: 600, siteEachDay: 3000 },
} as const;

type Action = keyof typeof LIMITS;

const memory = new Map<string, { count: number; until: number }>();

function countInMemory(key: string, seconds: number) {
  const now = Date.now();
  if (memory.size > 10_000) {
    for (const [old, entry] of memory)
      if (entry.until < now) memory.delete(old);
  }
  const entry = memory.get(key);
  if (!entry || entry.until < now) {
    memory.set(key, { count: 1, until: now + seconds * 1000 });
    return 1;
  }
  entry.count += 1;
  return entry.count;
}

async function countInRedis(url: string, key: string, seconds: number) {
  const response = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`,
    },
    body: JSON.stringify([
      ["INCR", key],
      ["EXPIRE", key, seconds, "NX"],
    ]),
    signal: AbortSignal.timeout(1500),
  });
  if (!response.ok) throw new Error(`Redis said ${response.status}`);
  const [{ result }] = (await response.json()) as [{ result: number }];
  return result;
}

async function count(key: string, seconds: number) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  if (!url) return countInMemory(key, seconds);
  try {
    return await countInRedis(url, key, seconds);
  } catch (error) {
    console.error("limits: falling back to memory", error);
    return countInMemory(key, seconds);
  }
}

/** Counts one use, and says whether it is still within both caps. */
export async function allow(action: Action, request: Request) {
  const { perVisitor, windowSeconds, siteEachDay } = LIMITS[action];
  const visitor =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const mine = await count(`${action}:${visitor}`, windowSeconds);
  if (mine > perVisitor) return false;
  const today = new Date().toISOString().slice(0, 10);
  return (await count(`${action}:${today}`, 86_400)) <= siteEachDay;
}
