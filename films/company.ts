import { type Image, loadImage } from "@napi-rs/canvas";
import sharp from "sharp";
import { type Kit, openKit, type Piece, type PieceName } from "@/lib/reel/kit";
import manifest from "@/lib/reel/kit.json";
import { type PaperOptions, paper, SCALE, stack } from "../art/paper";
import { arm, body, head, type Look } from "../art/people";
import { type Cutout, line, path, rect } from "../art/svg";
import type { Recipe } from "./recipe";
import {
  FILM_PEOPLE,
  FILM_PLACES,
  FILM_THINGS,
  type FilmPerson,
  type FilmPlace,
} from "./scenery";

/** The opening in the cardboard through which a film is seen. */
export const WINDOW = { x: 58, y: 188, width: 964, height: 1572, round: 34 };

const { x, y, width, height, round } = WINDOW;
const [right, bottom] = [x + width, y + height];
const opening = `M${x + round} ${y} H${right - round} Q${right} ${y} ${right} ${y + round} V${bottom - round} Q${right} ${bottom} ${right - round} ${bottom} H${x + round} Q${x} ${bottom} ${x} ${bottom - round} V${y + round} Q${x} ${y} ${x + round} ${y} Z`;

const FRAME: Record<string, Cutout> = {
  cardboard: {
    width: 1080,
    height: 1920,
    pin: [0, 0],
    body:
      `<path fill-rule="evenodd" d="M0 0 H1080 V1920 H0 Z ${opening}" fill="#bd8c50"/>` +
      `<path d="${opening}" fill="none" stroke="#fff1cf" stroke-width="9" stroke-dasharray="20 13" stroke-linecap="round" transform="translate(540 974) scale(1.022 1.014) translate(-540 -974)"/>`,
  },
  strip: {
    width: 770,
    height: 104,
    pin: [385, 52],
    body: path("M6 10 L764 3 L758 96 L380 101 L12 93 Z", "#fff1cf"),
  },
  tag: {
    width: 384,
    height: 116,
    pin: [192, 58],
    body: path("M4 10 L380 3 L376 108 L366 113 L8 106 Z", "#ffc23d"),
  },
  pages: {
    width: 1000,
    height: 380,
    pin: [500, 10],
    body:
      path(
        "M0 40 C160 -4 360 -2 500 34 C640 -2 840 -4 1000 40 V380 H0 Z",
        "#8a3a2a",
      ) +
      path("M18 46 C170 8 360 10 500 44 L500 380 H18 Z", "#fff6e2") +
      path("M982 46 C830 8 640 10 500 44 L500 380 H982 Z", "#fdf0d6") +
      rect(470, 40, 60, 340, "#00000012") +
      line("M500 44 V380", "#00000030", 4),
  },
};

const known = (name: string): name is PieceName => name in manifest;

async function cut(cutout: Cutout, options: PaperOptions): Promise<Piece> {
  const { data, width, height, pin } = await paper(cutout, options);
  const png = await sharp(data, { raw: { width, height, channels: 4 } })
    .png({ compressionLevel: 1 })
    .toBuffer();
  return { image: drawable(await loadImage(png)), width, height, pin };
}

/** The Node canvas has its own image type, which the shared drawing code accepts. */
const drawable = (image: Image) => image as unknown as CanvasImageSource;

export const fromKit = async (name: PieceName) =>
  drawable(await loadImage(`public/kit/${name}.webp`));

/** Every piece of paper one film needs: from the kit, or cut on the spot. */
export async function gather({ shots }: Recipe): Promise<Kit> {
  const people = new Set(
    shots.flatMap(({ actors = [] }) => actors.map(({ who }) => who)),
  );
  const things = new Set(
    shots.flatMap(({ things = [] }) => things.map(({ what }) => what)),
  );
  const places = new Set(shots.map(({ place }) => place));

  const cutouts: Record<string, Cutout> = { ...FRAME };
  for (const who of people) {
    if (!(who in FILM_PEOPLE)) continue;
    const look: Look = FILM_PEOPLE[who as FilmPerson];
    cutouts[`${who}-head`] = head(look);
    cutouts[`${who}-body`] = body(look);
    cutouts[`${who}-arm`] = arm(look);
  }
  const extra: Record<string, Cutout> = FILM_THINGS;
  for (const what of things) if (extra[what]) cutouts[what] = extra[what];

  const ready = await openKit(
    [
      ...[...people].flatMap((who) =>
        ["head", "body", "arm"].map((part) => `${who}-${part}`),
      ),
      ...things,
    ].filter(known),
    fromKit,
  );
  const kit = new Map<string, Piece>(ready);
  await Promise.all([
    ...Object.entries(cutouts).map(async ([name, cutout], i) => {
      const flush = name === "cardboard";
      kit.set(name, await cut(cutout, { seed: i + 40, flush }));
    }),
    ...[...places].map(async (place) => kit.set(place, await hang(place))),
  ]);
  return kit as Kit;
}

async function hang(place: FilmPlace): Promise<Piece> {
  const sheet = await stack(FILM_PLACES[place], 1080, 1920);
  const png = await sheet.png({ compressionLevel: 1 }).toBuffer();
  return {
    image: drawable(await loadImage(png)),
    width: 1080 * SCALE,
    height: 1920 * SCALE,
    pin: [0, 0],
  };
}
