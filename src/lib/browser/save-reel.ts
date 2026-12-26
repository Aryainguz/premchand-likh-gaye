import {
  ALL_FORMATS,
  AudioBufferSource,
  BlobSource,
  BufferTarget,
  CanvasSink,
  CanvasSource,
  canEncodeAudio,
  canEncodeVideo,
  Input,
  Mp4OutputFormat,
  Output,
} from "mediabunny";
import type { Canvas2D } from "@/lib/reel/draw";
import { POSES_PER_SECOND } from "@/lib/reel/motion";
import { STAGE } from "@/lib/reel/set";
import type { Reel } from "./open-reel";

/** Each picture is held for two frames, because social apps expect at least 24. */
const HOLD = 2;
const FPS = POSES_PER_SECOND * HOLD;
const VIDEO = { codec: "avc", bitrate: 3_500_000 } as const;
const AUDIO = { codec: "aac", bitrate: 128_000 } as const;

const mp4 = (parts: BlobPart[], { name }: Reel) =>
  new File(parts, `premchand-likh-gaye-${name}.mp4`, { type: "video/mp4" });

async function openFilm(src: string, signal: AbortSignal) {
  const response = await fetch(src, { signal });
  if (!response.ok) throw new Error(`${response.status} for ${src}`);
  return response.blob();
}

/** The pictures of a film at the given moments, one after another. */
async function framesOf(film: Blob, moments: number[]) {
  const input = new Input({
    source: new BlobSource(film),
    formats: ALL_FORMATS,
  });
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new Error("There is no picture in the film");
  const frames = new CanvasSink(track, { poolSize: 2 }).canvasesAtTimestamps(
    moments,
  );
  return {
    next: async () => (await frames.next()).value?.canvas ?? null,
    async close() {
      await frames.return?.();
      input.dispose();
    },
  };
}

/**
 * Draws the reel again, picture by picture, straight into an MP4 file. It all
 * happens in the visitor's browser: no server ever renders or stores a reel.
 */
export async function saveReel(
  reel: Reel,
  onProgress: (progress: number) => void,
  signal: AbortSignal,
): Promise<File> {
  const { duration, film, sound } = reel;
  if (!(await canEncodeVideo(VIDEO.codec, { ...STAGE })))
    throw new Error("No video encoder here");
  if (!(await canEncodeAudio(AUDIO.codec))) {
    const { registerAacEncoder } = await import("@mediabunny/aac-encoder");
    registerAacEncoder();
  }

  const canvas = document.createElement("canvas");
  canvas.width = STAGE.width;
  canvas.height = STAGE.height;
  const ctx = canvas.getContext("2d", { alpha: false }) as Canvas2D;

  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat(), target });
  const picture = new CanvasSource(canvas, VIDEO);
  const audio = new AudioBufferSource(AUDIO);
  output.addVideoTrack(picture, { frameRate: FPS });
  output.addAudioTrack(audio);

  const times = Array.from(
    { length: Math.ceil(duration * POSES_PER_SECOND) },
    (_, i) => i / POSES_PER_SECOND,
  );
  const moments = times.map((t) => film?.momentAt(t)?.at);
  const frames =
    film &&
    (await framesOf(
      await openFilm(film.src, signal),
      moments.filter((moment) => moment !== undefined),
    ));
  try {
    await output.start();
    await audio.add(sound);
    audio.close();
    for (const [i, t] of times.entries()) {
      signal.throwIfAborted();
      const shown = moments[i] !== undefined && (await frames?.next());
      reel.draw(ctx, t, shown || null);
      for (let held = 0; held < HOLD; held++)
        await picture.add(t + held / FPS, 1 / FPS);
      if (i % 6 === 0) onProgress(i / times.length);
    }
    picture.close();
    await output.finalize();
  } catch (error) {
    await output.cancel();
    throw error;
  } finally {
    await frames?.close();
  }
  if (!target.buffer) throw new Error("The video came out empty");
  onProgress(1);
  return mp4([target.buffer], reel);
}
