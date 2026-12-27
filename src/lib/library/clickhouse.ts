import "server-only";

export const TABLE = "passages";

/** ClickHouse over plain HTTPS: SQL in, one JSON object per row out. */
export async function clickhouse<Row>(
  sql: string,
  body = "",
  signal?: AbortSignal,
  /** Values for {name:Type} in the statement, so nothing from outside becomes SQL. */
  values: Record<string, string> = {},
): Promise<Row[]> {
  const { CLICKHOUSE_URL, CLICKHOUSE_USER, CLICKHOUSE_PASSWORD } = process.env;
  if (!CLICKHOUSE_URL) throw new Error("CLICKHOUSE_URL is not set");
  const limit = AbortSignal.timeout(body ? 60_000 : 6000);
  const url = new URL(CLICKHOUSE_URL);
  // A long body is data to insert, and then the statement travels in the address.
  if (body) url.searchParams.set("query", sql);
  for (const [name, value] of Object.entries(values)) {
    url.searchParams.set(`param_${name}`, value);
  }
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "x-clickhouse-user": CLICKHOUSE_USER ?? "default",
      "x-clickhouse-key": CLICKHOUSE_PASSWORD ?? "",
      "x-clickhouse-format": "JSONEachRow",
    },
    body: body || sql,
    signal: signal ? AbortSignal.any([signal, limit]) : limit,
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(
      `ClickHouse said ${response.status}: ${text.slice(0, 200)}`,
    );
  }
  return text
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Row);
}
