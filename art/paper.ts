import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";
import { type Cutout, seeded } from "./svg.ts";

/** The kit is drawn on a 1080x1920 stage and saved at two thirds of that. */
export const SCALE = 2 / 3;
const MARGIN = 26;

interface Pixels {
  data: Buffer;
  width: number;
  height: number;
}

const GRAIN = { width: 900, height: 1360 };
let grainTile: Float32Array | undefined;

/** Three layers of blurred noise: fine fibre, long streaks and faint blotches. */
async function grain(): Promise<Float32Array> {
  if (grainTile) return grainTile;
  const { width, height } = GRAIN;
  const random = seeded(7);
  const noise = Buffer.from(
    Uint8Array.from({ length: width * height }, () => random() * 255),
  );
  const raw = { raw: { width, height, channels: 1 as const } };
  const layer = async (w: number, h: number, weight: number, soften = 0.4) => {
    const small = await sharp(noise, raw)
      .resize(w, h, { kernel: "cubic", fit: "fill" })
      .blur(soften)
      .extractChannel(0)
      .raw()
      .toBuffer();
    const { data, info } = await sharp(small, {
      raw: { width: w, height: h, channels: 1 },
    })
      .resize(width, height, { kernel: "cubic", fit: "fill" })
      .raw()
      .toBuffer({ resolveWithObject: true });
    const count = width * height;
    let mean = 0;
    for (let i = 0; i < count; i++) mean += data[i * info.channels];
    mean /= count;
    let spread = 0;
    for (let i = 0; i < count; i++)
      spread += (data[i * info.channels] - mean) ** 2;
    spread = Math.sqrt(spread / count) || 1;
    return Float32Array.from(
      { length: count },
      (_, i) => ((data[i * info.channels] - mean) / spread) * weight,
    );
  };
  const [fibre, streak, blotch] = await Promise.all([
    layer(620, 940, 0.026),
    layer(80, 1360, 0.018),
    layer(90, 136, 0.026, 7),
  ]);
  grainTile = fibre.map((v, i) => 1 + v + streak[i] + blotch[i]);
  return grainTile;
}

/** Shrinks a shape by `r` pixels; what is left over is the pale cut edge. */
function erode(alpha: Uint8Array, width: number, height: number, r: number) {
  const pass = (
    from: Uint8Array,
    stride: number,
    limit: (i: number) => number,
  ) =>
    from.map((_, i) => {
      let low = 255;
      const at = limit(i);
      const size = stride === 1 ? width : height;
      for (let k = -r; k <= r; k++) {
        const p = at + k;
        low = Math.min(low, p < 0 || p >= size ? 0 : from[i + k * stride]);
      }
      return low;
    });
  const across = pass(alpha, 1, (i) => i % width);
  return pass(across, width, (i) => Math.floor(i / width));
}

function draw(cut: Cutout, scale: number, margin: number): Pixels {
  const { width, height, body } = cut;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width + margin * 2}" height="${height + margin * 2}" viewBox="${-margin} ${-margin} ${width + margin * 2} ${height + margin * 2}">${body}</svg>`;
  const image = new Resvg(svg, {
    fitTo: { mode: "zoom", value: scale },
  }).render();
  return { data: image.pixels, width: image.width, height: image.height };
}

interface PaperOptions {
  scale?: number;
  seed?: number;
  /** The rearmost sheet of a backdrop: grain, but no cut edge or shadow. */
  sheet?: boolean;
  /** Keep the drawing's own size, with no margin for the shadow to fall into. */
  flush?: boolean;
}

/** Turns a flat drawing into cardboard: grain, a pale cut edge and a soft shadow. */
export async function paper(
  cut: Cutout,
  { scale = SCALE, seed = 1, sheet = false, flush = sheet }: PaperOptions = {},
): Promise<Pixels & { pin: [number, number] }> {
  const margin = flush ? 0 : MARGIN;
  const { data, width, height } = draw(cut, scale, margin);
  const tile = await grain();
  const random = seeded(seed);
  const left = Math.floor(random() * Math.max(1, GRAIN.width - width));
  const top = Math.floor(random() * Math.max(1, GRAIN.height - height));
  const count = width * height;
  const alpha = Uint8Array.from({ length: count }, (_, i) => data[i * 4 + 3]);
  const inner = sheet ? alpha : erode(alpha, width, height, 2);
  const out = Buffer.alloc(count * 4);
  for (let i = 0; i < count; i++) {
    const x = (left + (i % width)) % GRAIN.width;
    const y = (top + Math.floor(i / width)) % GRAIN.height;
    const fibre = tile[y * GRAIN.width + x];
    const edge = ((alpha[i] - inner[i]) / 255) * 0.75;
    const a = alpha[i] / 255 || 1;
    for (let c = 0; c < 3; c++) {
      const flat = (data[i * 4 + c] / a) * fibre;
      const lit = flat * (1 - edge) + [246, 236, 214][c] * edge;
      out[i * 4 + c] = Math.max(0, Math.min(255, lit));
    }
    out[i * 4 + 3] = alpha[i];
  }
  const pin: [number, number] = [
    Math.round((cut.pin[0] + margin) * scale * 10) / 10,
    Math.round((cut.pin[1] + margin) * scale * 10) / 10,
  ];
  if (sheet) return { data: out, width, height, pin };

  const shade = Buffer.alloc(count * 4);
  const [dx, dy] = [5, 9];
  for (let y = dy; y < height; y++)
    for (let x = dx; x < width; x++) {
      const i = (y * width + x) * 4;
      shade[i] = 18;
      shade[i + 1] = 14;
      shade[i + 2] = 40;
      shade[i + 3] = alpha[(y - dy) * width + x - dx] * 0.42;
    }
  const raw = { raw: { width, height, channels: 4 as const } };
  const shadow = await sharp(shade, raw).blur(5).raw().toBuffer();
  const done = await sharp(shadow, raw)
    .composite([{ input: out, ...raw }])
    .raw()
    .toBuffer();
  return { data: done, width, height, pin };
}

/** Stacks whole sheets into one backdrop, each throwing a shadow on the last. */
export async function stack(layers: string[], width: number, height: number) {
  const sheets = await Promise.all(
    layers.map(async (body, i) => {
      const cut = { width, height, pin: [0, 0] as [number, number], body };
      const sheet = await paper(cut, {
        seed: i + 3,
        flush: true,
        sheet: i === 0,
      });
      return {
        input: sheet.data,
        raw: { width: sheet.width, height: sheet.height, channels: 4 as const },
      };
    }),
  );
  const [first, ...rest] = sheets;
  return sharp(first.input, { raw: first.raw }).composite(rest).removeAlpha();
}
