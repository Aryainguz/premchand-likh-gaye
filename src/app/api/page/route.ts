import { findPage, type Wish } from "@/lib/library";
import { allow } from "@/lib/limits";

/** Longer than this is not one situation any more. */
const LONGEST = 300;
/** He may think of this many stories. */
const MOST = 4;

/** What is happening in somebody's day in, the page Premchand wrote about it out. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<
    keyof Wish,
    unknown
  > | null;
  const situation =
    typeof body?.situation === "string" ? body.situation.trim() : "";
  if (!situation || situation.length > LONGEST) {
    return Response.json({ error: "bad-words" }, { status: 400 });
  }
  const stories = (Array.isArray(body?.stories) ? body.stories : [])
    .filter((name): name is string => typeof name === "string")
    .slice(0, MOST)
    .map((name) => name.slice(0, 60));
  if (!(await allow("page", request))) {
    return Response.json({ error: "busy" }, { status: 429 });
  }
  try {
    const page = await findPage({ situation, stories }, request.signal);
    return Response.json({ page: page ?? null });
  } catch (error) {
    console.error("/api/page", error);
    return Response.json({ error: "failed" }, { status: 502 });
  }
}
