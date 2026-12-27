import "server-only";
import { clickhouse, TABLE } from "./clickhouse";
import { DIMENSIONS, type Passage, readPassages, readVectors } from "./shelf";

/** A day as numbers, and the stories that came to his mind when he heard of it. */
export interface Day {
  meaning: number[];
  stories: string[];
}

/** A place on a list that nobody reaches. */
const NOWHERE = 100_000;

/**
 * The passages closest in meaning. A day rarely shares its words with a book, so there are
 * three kinds of list: what happens in a passage, its own words, and both of them within
 * each story he thought of. A passage counts by its best place on any list.
 */
function askClickHouse(
  { meaning, stories }: Day,
  count: number,
  signal?: AbortSignal,
) {
  const day = meaning.map((n) => Number(n).toFixed(5)).join();
  const names = stories.map((name) => `'${name.replace(/[\\']/g, "\\$&")}'`);
  return clickhouse<Passage>(
    `WITH [${day}]::Array(Float32) AS day
     SELECT story, page, first, last, text, note FROM (
       SELECT *, cosineDistance(note_vector, day) AS happens,
              cosineDistance(text_vector, day) AS words,
              row_number() OVER (ORDER BY happens) AS a,
              row_number() OVER (ORDER BY words) AS b,
              if(story IN {stories:Array(String)},
                 row_number() OVER (PARTITION BY story ORDER BY happens + words), ${NOWHERE}) AS c
       FROM ${TABLE}
     ) ORDER BY least(a, b, c), happens + words LIMIT ${count}`,
    "",
    signal,
    { stories: `[${names.join()}]` },
  );
}

let shelf: Promise<[Passage[], Int8Array]> | undefined;

function closeness(vectors: Int8Array, row: number, meaning: number[]) {
  let dot = 0;
  let length = 0;
  for (let i = 0; i < DIMENSIONS; i++) {
    const n = vectors[row * DIMENSIONS + i];
    dot += n * meaning[i];
    length += n * n;
  }
  return dot / Math.sqrt(length || 1);
}

/** The same question to the copy that lies next to the code. */
async function askTheCopy({ meaning, stories }: Day, count: number) {
  shelf ??= Promise.all([readPassages(), readVectors()]);
  const [passages, vectors] = await shelf;
  const near = passages.map((passage, i) => {
    const words = closeness(vectors, i * 2, meaning);
    const happens = closeness(vectors, i * 2 + 1, meaning);
    return { passage, words, happens, both: words + happens, best: NOWHERE };
  });
  const rank = (list: typeof near, by: "words" | "happens" | "both") => {
    list
      .toSorted((a, b) => b[by] - a[by])
      .forEach((one, i) => {
        one.best = Math.min(one.best, i);
      });
  };
  rank(near, "happens");
  rank(near, "words");
  for (const story of new Set(stories)) {
    rank(
      near.filter(({ passage }) => passage.story === story),
      "both",
    );
  }
  return near
    .sort((a, b) => a.best - b.best || b.both - a.both)
    .slice(0, count)
    .map(({ passage }) => passage);
}

/** Munshi ji must find his page even on a day when the database does not answer. */
export async function search(day: Day, count: number, signal?: AbortSignal) {
  if (!process.env.CLICKHOUSE_URL) return askTheCopy(day, count);
  try {
    return await askClickHouse(day, count, signal);
  } catch (error) {
    if (signal?.aborted) throw error;
    console.error("library: ClickHouse did not answer", error);
    return askTheCopy(day, count);
  }
}
