import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** A few sentences of a story that belong together: about as much as one breath holds. */
export interface Passage {
  /** The story's title, as it stands in books.json. */
  story: string;
  /** Its page in the printed edition. */
  page: number;
  /** Its sentences, counted from the start of the story. */
  first: number;
  last: number;
  text: string;
  /** What is happening here and how it feels, in 105B's words. For the search only. */
  note: string;
}

export const DIMENSIONS = 768;
const HOME = join(process.cwd(), "library");

export const readPassages = async () =>
  JSON.parse(await readFile(join(HOME, "passages.json"), "utf8")) as Passage[];

/**
 * Two rows of numbers for each passage, one for its text and one for its note. They are
 * kept as whole numbers from -127 to 127: a quarter of the size, and the same pages found.
 */
export async function readVectors() {
  const file = await readFile(join(HOME, "vectors.bin"));
  return new Int8Array(file.buffer, file.byteOffset, file.byteLength);
}
