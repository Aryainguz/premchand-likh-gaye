import { SarvamError } from "@/lib/sarvam";

type Stop = { type: "stop"; reason: "busy" | "failed" };

/**
 * Sends events as they are ready, one JSON object per line. If something breaks on
 * the way, the last line says why, because the status code has already gone out.
 */
export function streamEvents<Event extends { type: string }>(
  request: Request,
  events: AsyncIterable<Event | Stop>,
) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: Event | Stop) =>
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      try {
        for await (const event of events) send(event);
      } catch (error) {
        if (request.signal.aborted) return;
        console.error(new URL(request.url).pathname, error);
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

export async function* busy(): AsyncGenerator<Stop> {
  yield { type: "stop", reason: "busy" };
}
