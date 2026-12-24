import { allow } from "@/lib/limits";
import { transcribe } from "@/lib/sarvam";

/** About 30 seconds of speech from any phone, with room to spare. */
const MAX_BYTES = 3 * 1024 * 1024;

/** The visitor's voice in, their words out, for them to check before the reel. */
export async function POST(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  if (!type.startsWith("audio/")) {
    return Response.json({ error: "not-audio" }, { status: 415 });
  }
  if (!(await allow("listen", request))) {
    return Response.json({ error: "busy" }, { status: 429 });
  }
  const audio = await request.arrayBuffer();
  if (audio.byteLength === 0 || audio.byteLength > MAX_BYTES) {
    return Response.json({ error: "bad-size" }, { status: 413 });
  }
  try {
    const text = await transcribe(new Blob([audio], { type }), request.signal);
    return Response.json({ text });
  } catch (error) {
    console.error("listen", error);
    return Response.json({ error: "failed" }, { status: 502 });
  }
}
