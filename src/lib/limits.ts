import "server-only";

/**
 * Every reel spends Sarvam credits, so each visitor and the whole site have a cap.
 * The Vercel Firewall also limits each IP address before a request gets this far.
 * With Upstash Redis the counts are shared by all server instances; without it they
 * live in this instance's memory.
 */
const TEN_MINUTES = 600;
const DAY = 86_400;
const LIMITS = {
  reel: { burst: 10, visitorEachDay: 40, siteEachDay: 300 },
  listen: { burst: 15, visitorEachDay: 60, siteEachDay: 450 },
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

/**
 * Who is asking, by IP address. Vercel sets this header itself, so it cannot be faked.
 * One IPv6 connection owns a whole /64, so only that half of the address counts.
 */
export function visitorOf(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  if (!ip) return "local";
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [start, end] = ip.split("::");
  const groups = start.split(":").filter(Boolean);
  if (end !== undefined) {
    const last = end.split(":").filter(Boolean);
    while (groups.length + last.length < 8) groups.push("0");
    groups.push(...last);
  }
  return groups
    .slice(0, 4)
    .map((group) => Number.parseInt(group, 16).toString(16))
    .join(":");
}

/** Counts one use, and says whether it is still within every cap. */
export async function allow(action: Action, request: Request) {
  const { burst, visitorEachDay, siteEachDay } = LIMITS[action];
  const visitor = `${action}:${visitorOf(request)}`;
  const today = new Date().toISOString().slice(0, 10);
  // One after another, so a visitor who is over their own cap uses up nobody else's.
  return (
    (await count(visitor, TEN_MINUTES)) <= burst &&
    (await count(`${visitor}:${today}`, DAY)) <= visitorEachDay &&
    (await count(`${action}:${today}`, DAY)) <= siteEachDay
  );
}
