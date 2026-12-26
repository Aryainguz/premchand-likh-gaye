import { readFileSync } from "node:fs";
import { SITE_URL } from "@/lib/site";

/** The Mac app's installer, told to fetch the app from wherever this site is running. */
export function GET() {
  const script = readFileSync("mac/install.sh", "utf8").replace(
    /^site=.*$/m,
    `site="${SITE_URL}"`,
  );
  return new Response(script, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
