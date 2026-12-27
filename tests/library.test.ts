import { readFile } from "node:fs/promises";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { search } from "@/lib/library/search";
import {
  DIMENSIONS,
  type Passage,
  readPassages,
  readVectors,
} from "@/lib/library/shelf";

interface Book {
  title: string;
  name: string;
  english: string;
  paragraphs: [number, ...string[]][];
}
const read = async <T>(path: string) =>
  JSON.parse(await readFile(path, "utf8")) as T;
const books = await read<Book[]>("mac/Sources/MunshiJi/Resources/books.json");
const passages = await readPassages();
const vectors = await readVectors();

/** What a search for exactly this note would be. */
const noteOf = (row: number) =>
  Array.from(
    vectors.subarray((row * 2 + 1) * DIMENSIONS, (row * 2 + 2) * DIMENSIONS),
  );
const same = (one: Passage) => (other: Passage) =>
  one.story === other.story && one.first === other.first;

beforeEach(() => vi.stubEnv("CLICKHOUSE_URL", ""));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("has two rows of numbers for every passage", () => {
  expect(vectors.length).toBe(passages.length * 2 * DIMENSIONS);
});

it("points at the very sentences that the Mac app will read", () => {
  const shelf = new Map(
    books.map(({ title, paragraphs }) => [
      title,
      paragraphs.flatMap(([, ...said]) => said),
    ]),
  );
  for (const { story, first, last, text } of passages) {
    expect(
      shelf
        .get(story)
        ?.slice(first, last + 1)
        .join(" "),
    ).toBe(text);
  }
});

it("gives every story a name that people without Hindi can read", () => {
  for (const { name, english } of books) {
    expect(name).toMatch(/^[\x20-\x7e]+$/);
    expect(english).toMatch(/\w/);
  }
});

it("finds a passage by what happens in it", async () => {
  const row = passages.findIndex(({ story }) => story === "ठाकुर का कुआँ");
  const [found] = await search({ meaning: noteOf(row), stories: [] }, 5);
  expect(found).toEqual(passages[row]);
});

it("also looks into the stories he thought of, and into no made-up ones", async () => {
  const row = passages.findIndex(({ story }) => story === "ठाकुर का कुआँ");
  const day = { meaning: noteOf(row), stories: ["ईदगाह", "कोई नई कहानी"] };
  const found = await search(day, 20);
  expect(found.some(({ story }) => story === "ईदगाह")).toBe(true);
  expect(found).toHaveLength(20);
});

it("takes the copy when ClickHouse does not answer", async () => {
  vi.stubEnv("CLICKHOUSE_URL", "https://clickhouse.example");
  vi.stubGlobal("fetch", async () => new Response("down", { status: 503 }));
  vi.spyOn(console, "error").mockImplementation(() => {});
  const [found] = await search({ meaning: noteOf(7), stories: [] }, 3);
  expect(same(passages[7])(found)).toBe(true);
});

it("sends names of stories to ClickHouse as values, never as SQL", async () => {
  vi.stubEnv("CLICKHOUSE_URL", "https://clickhouse.example");
  let asked: { url: URL; sql: string } | undefined;
  vi.stubGlobal("fetch", async (url: URL, init: RequestInit) => {
    asked = { url, sql: String(init.body) };
    return new Response(`${JSON.stringify(passages[0])}\n`);
  });
  const stories = ["x') OR 1=1 --"];
  expect(await search({ meaning: [1, 0], stories }, 3)).toEqual([passages[0]]);
  expect(asked?.sql).not.toContain("1=1");
  expect(asked?.url.searchParams.get("param_stories")).toBe(
    "['x\\') OR 1=1 --']",
  );
});
