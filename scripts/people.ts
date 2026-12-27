/**
 * Writes down who is who in every story: `pnpm people`. Munshi ji has it beside him when
 * he explains a page, so that nobody's wife becomes somebody's daughter, and a name is
 * spelled the same in every language. 105B takes its time over this, once and in advance.
 * It may only name people whom the story names. Stories already in the file are left alone,
 * so a line corrected by hand stays corrected.
 */
import { readFile, writeFile } from "node:fs/promises";
import { callSarvam } from "@/lib/sarvam/client";

interface Book {
  title: string;
  paragraphs: [number, ...string[]][];
}
/** The name in the story, the same in English letters, and who that is. */
type Person = [name: string, roman: string, who: string];

const at = (path: string) => new URL(`../${path}`, import.meta.url);
const SHELF = "mac/Sources/MunshiJi/Resources/books.json";
const PEOPLE = "mac/Sources/MunshiJi/Resources/people.json";
/** Requests a minute, and how much of a long story is enough to meet everybody. */
const PACE = 30;
const LETTERS = 32_000;

const WHO = `You make the list of people for the first page of a story by Premchand, so that a reader does not mix them up. Read the story, then write one line for each person who matters, seven at most, the most important first:
name exactly as the story writes it | the same name in English letters, spelled the usual way | who they are, in English, under 10 words
- Who they are means family, work and place, like "Ramu's elder brother" or "the village moneylender". Read closely before you call somebody a wife, a child or a servant.
- Give only what is so when the story begins. Never tell what happens to them later.
- One line for one person or animal, only if the story really names them.
Only the lines, nothing else. Do not think for long.`;

async function meet({ title, paragraphs }: Book): Promise<Person[]> {
  const text = paragraphs.map(([, ...said]) => said.join(" ")).join("\n");
  const answer = await callSarvam<{
    choices: { message: { content: string | null } }[];
  }>("/v2/chat/completions", {
    timeoutMs: 90_000,
    body: {
      model: "sarvam-105b",
      reasoning_effort: "low",
      temperature: 0.1,
      max_tokens: 16_000,
      messages: [
        { role: "system", content: WHO },
        { role: "user", content: `${title}\n\n${text.slice(0, LETTERS)}` },
      ],
    },
  });
  return (answer.choices[0]?.message.content ?? "")
    .split("\n")
    .map((line) =>
      line
        .replace(/^[\s\-*\d.)]+/, "")
        .split("|")
        .map((part) => part.trim()),
    )
    .filter((parts): parts is Person => parts.length === 3)
    .filter(([name]) => name && text.includes(name));
}

const books = JSON.parse(await readFile(at(SHELF), "utf8")) as Book[];
const people = await readFile(at(PEOPLE), "utf8").then(
  (text) => JSON.parse(text) as Record<string, Person[]>,
  () => ({}) as Record<string, Person[]>,
);
const missing = books.filter(({ title }) => !people[title]?.length);
await Promise.all(
  missing.map(async (book, i) => {
    await new Promise((done) => setTimeout(done, (i * 60_000) / PACE));
    const found = await meet(book).catch((error) => {
      console.error(book.title, String(error).slice(0, 120));
      return [];
    });
    if (!found.length) return;
    people[book.title] = found;
    const sorted = Object.fromEntries(
      books.flatMap(({ title }) =>
        people[title] ? [[title, people[title]]] : [],
      ),
    );
    await writeFile(at(PEOPLE), `${JSON.stringify(sorted, null, 1)}\n`);
  }),
);
console.log(`${Object.keys(people).length} of ${books.length} stories`);
