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
import { drawReel, STAGE } from "@/lib/reel/stage";
import { sceneAt, type Timeline } from "@/lib/reel/timeline";
import type { Reel } from "./open-reel";

/** Each picture is held for two frames, because social apps expect at least 24. */
const HOLD = 2;
const FPS = POSES_PER_SECOND * HOLD;
const VIDEO = { codec: "avc", bitrate: 3_500_000 } as const;
const AUDIO = { codec: "aac", bitrate: 128_000 } as const;

export const canSave = () => canEncodeVideo(VIDEO.codec, { ...STAGE });

/** Which moment of the film each picture of the reel shows, or -1 for none. */
function filmMoments(timeline: Timeline) {
  const pictures = Math.ceil(timeline.duration * POSES_PER_SECOND);
  return Array.from({ length: pictures }, (_, i) => {
    const t = i / POSES_PER_SECOND;
    const scene = sceneAt(timeline, t);
    if (scene.kind === "film") return scene.from + t - scene.start;
    return scene.kind === "aside" ? scene.frozenAt : -1;
  });
}

/**
 * Draws the reel again, picture by picture, straight into an MP4 file. It all
 * happens in the visitor's browser: no server ever renders or stores a reel.
 */
export async function saveReel(
  { assets, film, script, sound, timeline }: Reel,
  onProgress: (progress: number) => void,
  signal: AbortSignal,
): Promise<File> {
  if (!(await canEncodeAudio(AUDIO.codec))) {
    const { registerAacEncoder } = await import("@mediabunny/aac-encoder");
    registerAacEncoder();
  }
  const response = await fetch(film.src, { signal });
  const input = new Input({
    source: new BlobSource(await response.blob()),
    formats: ALL_FORMATS,
  });
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new Error(`No picture in ${film.src}`);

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
  await output.start();
  await audio.add(sound);
  audio.close();

  const moments = filmMoments(timeline);
  const frames = new CanvasSink(track, { poolSize: 2 }).canvasesAtTimestamps(
    moments.filter((moment) => moment >= 0),
  );
  try {
    for (const [i, moment] of moments.entries()) {
      signal.throwIfAborted();
      const next = moment >= 0 ? await frames.next() : undefined;
      const frame = next?.value?.canvas ?? null;
      const t = i / POSES_PER_SECOND;
      drawReel(ctx, { ...assets, filmFrame: () => frame }, script, timeline, t);
      for (let held = 0; held < HOLD; held++)
        await picture.add(t + held / FPS, 1 / FPS);
      if (i % 6 === 0) onProgress(i / moments.length);
    }
    picture.close();
    await output.finalize();
  } catch (error) {
    await output.cancel();
    throw error;
  } finally {
    await frames.return?.();
    input.dispose();
  }
  if (!target.buffer) throw new Error("The video came out empty");
  onProgress(1);
  return new File(
    [target.buffer],
    `premchand-likh-gaye-${film.src.split("/").pop()}`,
    {
      type: "video/mp4",
    },
  );
}
