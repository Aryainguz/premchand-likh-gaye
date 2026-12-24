import { cleanDay } from "@/lib/day";
import { directReel } from "@/lib/director";
import type { ReelEvent } from "@/lib/director/script";
import { allow } from "@/lib/limits";
import { SarvamError } from "@/lib/sarvam";

/** A day in, a reel out: newline-separated `ReelEvent`s, sent as they are ready. */
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const day = cleanDay(body);
  if (!day) return Response.json({ error: "bad-day" }, { status: 400 });

  const allowed = await allow("reel", request);
  const events = allowed ? directReel(day, request.signal) : busy();

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ReelEvent) =>
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      try {
        for await (const event of events) send(event);
      } catch (error) {
        if (request.signal.aborted) return;
        console.error("reel", error);
        const busy = error instanceof SarvamError && error.status === 429;
        send({ type: "stop", reason: busy ? "busy" : "failed" });
      }
      controller.close();
    },
  });
  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

async function* busy(): AsyncGenerator<ReelEvent> {
  yield { type: "stop", reason: "busy" };
}
