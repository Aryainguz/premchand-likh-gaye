import manifest from "./kit.json";
import type { Place, Prop, Role } from "./vocabulary";

/** People from Premchand's side. They walk into the visitor's world at the end. */
export type StoryRole =
  | "halku"
  | "hamid"
  | "kaki"
  | "bhaisahab"
  | "chhota"
  | "vanshidhar"
  | "alopidin"
  | "babu"
  | "ishwari"
  | "algu"
  | "jumman"
  | "jhuri"
  | "heera"
  | "moti"
  | "mirza"
  | "mir"
  | "shankar"
  | "jankinath"
  | "anandi"
  | "lalbihari"
  | "champion"
  | "bhagat"
  | "chaddha";

/** `munshi` is Premchand himself, who answers the letters. */
export type Puppet = Role | StoryRole | "munshi";
export type PieceName = keyof typeof manifest;

/** Pieces are saved at two thirds of their size on the 1080x1920 stage. */
export const KIT_SCALE = 2 / 3;

export interface Piece {
  image: CanvasImageSource;
  width: number;
  height: number;
  pin: readonly [number, number];
}

/** The cut-outs that have been loaded, ready to draw. */
export type Kit = ReadonlyMap<PieceName, Piece>;

export const puppetPieces = (who: Puppet): PieceName[] =>
  (["head", "body", "arm"] as const)
    .map((part) => `${who}-${part}`)
    .filter((name): name is PieceName => name in manifest);

export const propPiece = (prop: Exclude<Prop, "none">): PieceName =>
  `prop-${prop}`;
export const placePiece = (place: Place): PieceName => `place-${place}`;

/** Loads cut-outs with whatever can open an image: the browser, or Node. */
export async function openKit(
  names: Iterable<PieceName>,
  open: (name: PieceName) => Promise<CanvasImageSource>,
): Promise<Kit> {
  const pieces = [...new Set(names)].map(async (name) => {
    const { width, height, pin } = manifest[name];
    const piece: Piece = {
      image: await open(name),
      width,
      height,
      pin: pin as [number, number],
    };
    return [name, piece] as const;
  });
  return new Map(await Promise.all(pieces));
}
