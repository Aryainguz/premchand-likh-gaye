/**
 * Makes the shelf searchable: `pnpm library`. Every story is cut into passages of a few
 * sentences. 105B notes in one line what happens in each, because people tell their day
 * in other words than a book does, and EmbeddingGemma turns text and note into numbers.
 * With CLICKHOUSE_URL set, the passages are also loaded into ClickHouse.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { clickhouse, TABLE } from "@/lib/library/clickhouse";
import { DIMENSIONS, type Passage } from "@/lib/library/shelf";
import { chat, embed } from "@/lib/sarvam";

interface Book {
  title: string;
  /** The page a paragraph begins on, then its sentences. */
  paragraphs: [number, ...string[]][];
}

const at = (path: string) => new URL(`../${path}`, import.meta.url);
const read = async <T>(path: string) =>
  JSON.parse(await readFile(at(path), "utf8")) as T;

const BREATH = { least: 25, enough: 70 };
const wordsIn = (text: string) => text.split(/\s+/).length;

export function cut({ title, paragraphs }: Book) {
  const passages: Omit<Passage, "note">[] = [];
  const sentences = paragraphs.flatMap(([page, ...said]) =>
    said.map((text) => ({ page, text })),
  );
  let first = 0;
  let words = 0;
  sentences.forEach((sentence, last) => {
    words += wordsIn(sentence.text);
    const isOver = last === sentences.length - 1;
    if (words < BREATH.enough && !isOver) return;
    if (words >= BREATH.least) {
      const part = sentences.slice(first, last + 1);
      const text = part.map(({ text }) => text).join(" ");
      passages.push({ story: title, page: part[0].page, first, last, text });
    }
    first = last + 1;
    words = 0;
  });
  return passages;
}

const NOTE = `तुम प्रेमचंद की किताबों की सूची बना रहे हो। हर अंश के लिए एक पंक्ति लिखो, आसान बोलचाल की हिंदी में, 8 से 18 शब्द: इंसान किस हालात में है और उसके मन में क्या है। ऐसे लिखो कि आज का कोई आदमी पढ़कर कहे "यह तो मेरे साथ भी हुआ है"। नाम मत लिखो, रिश्ता या काम लिखो (माँ, दोस्त, क्लर्क, किसान)। जो अंश में नहीं है वह मत जोड़ो। सिर्फ़ वर्णन या बहस हो जिसमें किसी इंसान के हालात न हों, तो सिर्फ़ - लिखो।
जवाब का रूप, हर अंश की एक पंक्ति:
1: ...
2: ...`;

/** Notes cost the most, so they are kept between runs, by the text they belong to. */
const CACHE = ".cache/notes.json";
/** Requests a minute that the site can spare for this. */
const PACE = 40;

const groups = <T>(all: T[], size: number) =>
  Array.from({ length: Math.ceil(all.length / size) }, (_, i) =>
    all.slice(i * size, (i + 1) * size),
  );

async function noteAll(passages: Omit<Passage, "note">[]) {
  const notes = await read<Record<string, string>>(CACHE).catch(
    () => ({}) as Record<string, string>,
  );
  const missing = passages.filter(({ text }) => !notes[text]);
  if (missing.length) console.log(`${missing.length} passages need a note`);
  await mkdir(at(".cache"), { recursive: true });
  await Promise.all(
    groups(missing, 14).map(async (group, i) => {
      await new Promise((done) => setTimeout(done, (i * 60_000) / PACE));
      const letter = group
        .map(({ story, text }, n) => `अंश ${n + 1} (कहानी: ${story}):\n${text}`)
        .join("\n\n");
      const answer = await chat(
        [
          { role: "system", content: NOTE },
          { role: "user", content: letter },
        ],
        1300,
      ).catch((error) => {
        console.error(String(error).slice(0, 120));
        return "";
      });
      for (const [, n, note] of answer.matchAll(
        /^\s*(?:अंश\s*)?(\d+)\s*[:.)]\s*(.+)$/gm,
      )) {
        const passage = group[Number(n) - 1];
        if (passage) notes[passage.text] = note.trim();
      }
      await writeFile(at(CACHE), JSON.stringify(notes));
    }),
  );
  return passages.map((p) => ({ ...p, note: notes[p.text] ?? "" }));
}

/** From -127 to 127: a quarter of the size of a float, and close enough. */
function small(meaning: number[]) {
  const most = Math.max(...meaning.map(Math.abs));
  return meaning.map((n) => Math.round((n / most) * 127));
}

async function understand(passages: Passage[]) {
  const texts = passages.flatMap(({ story, text, note }) => [
    `title: ${story} | text: ${text}`,
    // A passage without people in it is found by its text alone.
    `title: none | text: ${note.length > 3 ? note : text}`,
  ]);
  const rows: number[][] = [];
  for (const wave of groups(groups(texts, 64), 6)) {
    const found = await Promise.all(wave.map((texts) => embed(texts)));
    rows.push(...found.flat());
  }
  return rows;
}

async function fillClickHouse(passages: Passage[], meanings: number[][]) {
  await clickhouse(`CREATE OR REPLACE TABLE ${TABLE} (
    story LowCardinality(String), page UInt16, first UInt16, last UInt16,
    text String, note String,
    text_vector Array(Float32), note_vector Array(Float32)
  ) ENGINE = MergeTree ORDER BY (story, first)`);
  for (const group of groups([...passages.entries()], 500)) {
    await clickhouse(
      `INSERT INTO ${TABLE} FORMAT JSONEachRow`,
      group
        .map(([i, passage]) =>
          JSON.stringify({
            ...passage,
            text_vector: meanings[i * 2],
            note_vector: meanings[i * 2 + 1],
          }),
        )
        .join("\n"),
    );
  }
  const [{ n }] = await clickhouse<{ n: string }>(
    `SELECT count() AS n FROM ${TABLE}`,
  );
  console.log(`ClickHouse holds ${n} passages`);
}

const books = await read<Book[]>("mac/Sources/MunshiJi/Resources/books.json");
const passages = await noteAll(books.flatMap(cut));
console.log(
  `${books.length} stories, ${passages.length} passages, ${passages.filter((p) => !p.note).length} without a note`,
);
const meanings = await understand(passages);
await writeFile(at("library/passages.json"), JSON.stringify(passages));
await writeFile(
  at("library/vectors.bin"),
  Int8Array.from(meanings.flatMap(small)),
);
if (meanings.some((row) => row.length !== DIMENSIONS)) {
  throw new Error("The numbers do not have the length the search expects");
}
if (process.env.CLICKHOUSE_URL) await fillClickHouse(passages, meanings);
