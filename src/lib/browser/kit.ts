import { type Kit, openKit, type PieceName } from "@/lib/reel/kit";

const opened = new Map<PieceName, Promise<HTMLImageElement>>();

async function open(name: PieceName) {
  const image = new Image();
  image.src = `/kit/${name}.webp`;
  await image.decode();
  return image;
}

/** Loads cut-outs for the browser. Each file is fetched once, however often it is used. */
export function loadKit(names: Iterable<PieceName>): Promise<Kit> {
  return openKit(names, (name) => {
    let image = opened.get(name);
    if (!image) {
      image = open(name);
      image.catch(() => opened.delete(name));
      opened.set(name, image);
    }
    return image;
  });
}
