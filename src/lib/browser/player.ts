import type { Canvas2D } from "@/lib/reel/draw";
import { drawReel, STAGE } from "@/lib/reel/stage";
import { sceneAt } from "@/lib/reel/timeline";
import { wakeAudio } from "./audio";
import type { Reel } from "./open-reel";

export type PlayerState = "playing" | "paused" | "loading" | "ended";

interface PlayerEvents {
  onState: (state: PlayerState) => void;
  /** Called with every new picture, from 0 to 1. */
  onProgress: (progress: number) => void;
}

/** How far the film's picture may drift from the sound before it is moved. */
const DRIFT = 0.18;
/** The same, for a film that stands still: well inside one picture. */
const STILL_DRIFT = 0.03;

/**
 * Plays a reel on a canvas. The sound is the clock: every picture is drawn for the
 * moment being heard, so the lips and the captions cannot run away from the voice.
 */
export class ReelPlayer {
  private readonly ctx: Canvas2D;
  private readonly audio = wakeAudio();
  private readonly film = document.createElement("video");
  /** The picture the film stopped on, shown until the stopped film is ready again. */
  private still: HTMLCanvasElement | null = null;
  private source: AudioBufferSourceNode | null = null;
  private startedAt = 0;
  private position = 0;
  private frame = 0;
  private state: PlayerState = "paused";

  constructor(
    canvas: HTMLCanvasElement,
    private readonly reel: Reel,
    private readonly events: PlayerEvents,
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser cannot draw on a canvas");
    const scale = canvas.width / STAGE.width;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    this.ctx = ctx;
    this.film.muted = true;
    this.film.playsInline = true;
    this.film.preload = "auto";
    this.film.src = reel.film.src;
    this.film.addEventListener("seeked", () => {
      this.still = null;
      if (!this.source) this.draw();
    });
    this.draw();
  }

  play() {
    if (this.source) return;
    if (this.position >= this.reel.timeline.duration) this.position = 0;
    void this.audio.resume();
    const source = this.audio.createBufferSource();
    source.buffer = this.reel.sound;
    source.connect(this.audio.destination);
    source.start(0, this.position);
    this.source = source;
    this.startedAt = this.audio.currentTime - this.position;
    this.enter("playing");
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(this.tick);
  }

  pause() {
    this.hold();
    this.enter("paused");
  }

  toggle() {
    if (this.state === "playing" || this.state === "loading") this.pause();
    else this.play();
  }

  seek(progress: number) {
    const wasPlaying = this.state === "playing";
    this.hold();
    this.position = progress * this.reel.timeline.duration;
    this.draw();
    if (wasPlaying) this.play();
    else this.enter("paused");
  }

  destroy() {
    this.hold();
    this.film.removeAttribute("src");
    this.film.load();
  }

  private enter(state: PlayerState) {
    if (state === this.state) return;
    this.state = state;
    this.events.onState(state);
  }

  /** Stops the sound and the clock where they are. */
  private hold() {
    cancelAnimationFrame(this.frame);
    this.film.pause();
    if (!this.source) return;
    this.position = this.now();
    this.source.stop();
    this.source.disconnect();
    this.source = null;
  }

  private now() {
    return this.source
      ? this.audio.currentTime - this.startedAt
      : this.position;
  }

  private readonly tick = () => {
    const { duration } = this.reel.timeline;
    if (this.now() >= duration) {
      this.hold();
      this.position = duration;
      this.draw();
      this.enter("ended");
      return;
    }
    if (this.syncFilm()) this.draw();
    else this.waitForFilm();
    if (this.source) this.frame = requestAnimationFrame(this.tick);
  };

  /** Keeps the film's picture with the sound. False if it has not loaded that far. */
  private syncFilm() {
    const now = this.now();
    const scene = sceneAt(this.reel.timeline, now);
    if (scene.kind === "aside") {
      this.freezeFilm(scene.frozenAt);
      return true;
    }
    if (scene.kind !== "film") {
      this.film.pause();
      return true;
    }
    this.still = null;
    const wanted = scene.from + now - scene.start;
    if (this.film.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return false;
    if (Math.abs(this.film.currentTime - wanted) > DRIFT)
      this.film.currentTime = wanted;
    if (this.film.paused) void this.film.play().catch(() => {});
    return true;
  }

  /** Stops the film on one exact picture, wherever it happened to be. */
  private freezeFilm(at: number) {
    const { film } = this;
    if (!film.paused) {
      this.still = copyOf(film);
      film.pause();
    }
    if (Math.abs(film.currentTime - at) > STILL_DRIFT) film.currentTime = at;
  }

  /** On a slow connection the whole show waits, and goes on when the film is ready. */
  private waitForFilm() {
    this.hold();
    this.enter("loading");
    this.film.addEventListener(
      "canplay",
      () => {
        if (this.state === "loading") this.play();
      },
      { once: true },
    );
  }

  private draw() {
    const { assets, script, timeline } = this.reel;
    const now = this.now();
    const { film } = this;
    const filmFrame = () => {
      if (this.still) return this.still;
      return film.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
        ? film
        : null;
    };
    drawReel(this.ctx, { ...assets, filmFrame }, script, timeline, now);
    this.events.onProgress(Math.min(1, now / timeline.duration));
  }
}

function copyOf(film: HTMLVideoElement) {
  const copy = document.createElement("canvas");
  copy.width = film.videoWidth;
  copy.height = film.videoHeight;
  copy.getContext("2d")?.drawImage(film, 0, 0);
  return copy;
}
