/** Draws a contact sheet of cut-outs, to look at while making them. */
import sharp from "sharp";
import { paper } from "./paper.ts";
import type { Cutout } from "./svg.ts";

export async function contactSheet(
  cutouts: Record<string, Cutout>,
  file: string,
  columns = 8,
  cell = 200,
) {
  const drawn = await Promise.all(
    Object.values(cutouts).map(async (cut) => {
      const { data, width, height } = await paper(cut);
      return sharp(data, { raw: { width, height, channels: 4 } })
        .resize(cell - 10, cell - 10, {
          fit: "inside",
          withoutEnlargement: true,
        })
        .png()
        .toBuffer({ resolveWithObject: true });
    }),
  );
  const rows = Math.ceil(drawn.length / columns);
  await sharp({
    create: {
      width: columns * cell,
      height: rows * cell,
      channels: 3,
      background: "#b9c3f5",
    },
  })
    .composite(
      drawn.map(({ data, info }, i) => ({
        input: data,
        left: (i % columns) * cell + Math.floor((cell - info.width) / 2),
        top:
          Math.floor(i / columns) * cell + Math.floor((cell - info.height) / 2),
      })),
    )
    .png()
    .toFile(file);
}
