/** Shared by the text box and the server, so both agree on what a day is. */
export const DAY_LIMIT = { min: 4, max: 400 } as const;

/** The visitor's day from a request body, or null if there is nothing to work with. */
export function cleanDay(body: unknown) {
  if (typeof body !== "object" || body === null || !("day" in body))
    return null;
  if (typeof body.day !== "string") return null;
  const day = body.day.replace(/\s+/g, " ").trim();
  return day.length >= DAY_LIMIT.min && day.length <= DAY_LIMIT.max
    ? day
    : null;
}
