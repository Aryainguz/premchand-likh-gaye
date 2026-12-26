import { cleanDay } from "@/lib/day";
import { directReel } from "@/lib/director";
import { allow } from "@/lib/limits";
import { busy, streamEvents } from "@/lib/ndjson";

/** A day in, a reel out: newline-separated `ReelEvent`s, sent as they are ready. */
export async function POST(request: Request) {
  const day = cleanDay(await request.json().catch(() => null));
  if (!day) return Response.json({ error: "bad-day" }, { status: 400 });

  const allowed = await allow("reel", request);
  return streamEvents(
    request,
    allowed ? directReel(day, request.signal) : busy(),
  );
}
