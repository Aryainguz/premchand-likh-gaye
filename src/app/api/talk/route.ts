import { allow } from "@/lib/limits";
import { talk } from "@/lib/munshi";
import { cleanMessage } from "@/lib/munshi/script";
import { busy, streamEvents } from "@/lib/ndjson";

/** A message to Munshi ji in, newline-separated `TalkEvent`s out: his words, then his voice. */
export async function POST(request: Request) {
  const message = cleanMessage(await request.json().catch(() => null));
  if (!message) return Response.json({ error: "bad-words" }, { status: 400 });

  const { words, past, heard, asking } = message;
  const allowed = await allow("talk", request);
  return streamEvents(
    request,
    allowed ? talk(words, past, heard, request.signal, asking) : busy(),
  );
}
