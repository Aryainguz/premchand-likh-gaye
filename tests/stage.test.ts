import { createCanvas, loadImage } from "@napi-rs/canvas";
import { beforeAll, describe, expect, it } from "vitest";
import type { Canvas2D } from "@/lib/reel/draw";
import { type Kit, openKit } from "@/lib/reel/kit";
import { POSES_PER_SECOND } from "@/lib/reel/motion";
import { STAGE } from "@/lib/reel/set";
import { drawReel, piecesFor, type Show } from "@/lib/reel/stage";
import { buildTimeline, sceneAt } from "@/lib/reel/timeline";
import { hum } from "./voices";

const show: Show = {
  story: "poos",
  title: "सैलरी डे",
  tender: false,
  scene: {
    place: "office",
    hero: "man",
    other: "boss",
    prop: "money",
    mood: "sad",
  },
};
const lines = {
  day: ["आज सैलरी आई।", "शाम तक चली भी गई।"] as [string, string],
  bridge: "यही तो हल्कू के साथ हुआ था।",
  aside: "भाई, मेरी भी सुनो।",
  ending: "चलो, नींद तो आएगी।",
};
const voices = {
  day: hum(1, -0.2, 1.4),
  bridge: hum(-0.1, 1.5),
  aside: hum(1.2),
  ending: hum(1.4),
};
const film = { src: "", duration: 10, pauseAt: 4 };
const timeline = buildTimeline({ lines }, voices, film);

describe("the timeline", () => {
  it("stops the film in the last picture before its next shot", () => {
    const aside = timeline.scenes.find(({ kind }) => kind === "aside");
    if (aside?.kind !== "aside") throw new Error("There is no aside");
    const picture = Math.floor(aside.frozenAt * POSES_PER_SECOND);
    expect(picture).toBe(film.pauseAt * POSES_PER_SECOND - 1);
  });

  it("plays the scenes one after another, with nothing in between", () => {
    const { scenes, duration } = timeline;
    expect(scenes.map(({ kind }) => kind)).toEqual([
      "opening",
      "film",
      "aside",
      "film",
      "ending",
    ]);
    scenes.reduce((end, scene) => {
      expect(scene.start).toBe(end);
      return scene.end;
    }, 0);
    expect(scenes[4].end).toBe(duration);
  });

  it("never has two people talking at once", () => {
    const { lines } = timeline;
    lines.slice(1).forEach((line, i) => {
      expect(line.start).toBeGreaterThanOrEqual(lines[i].end);
    });
  });

  it("plays the whole film, less half a picture at the stop", () => {
    const films = timeline.scenes.filter(({ kind }) => kind === "film");
    const played = films.reduce((sum, s) => sum + s.end - s.start, 0);
    expect(played).toBeCloseTo(film.duration - 0.5 / POSES_PER_SECOND);
  });

  it("starts the joke with the second sentence", () => {
    const opening = sceneAt(timeline, 0);
    if (opening.kind !== "opening") throw new Error("no opening");
    expect(opening.turn).toBeGreaterThan(1);
    expect(opening.turn).toBeLessThan(1.6);
  });
});

describe("the stage", () => {
  let kit: Kit;
  beforeAll(async () => {
    kit = await openKit(
      piecesFor(show),
      (name) =>
        loadImage(`public/kit/${name}.webp`) as unknown as Promise<ImageBitmap>,
    );
  });

  function photograph(time: number) {
    const canvas = createCanvas(STAGE.width / 8, STAGE.height / 8);
    const ctx = canvas.getContext("2d") as unknown as Canvas2D;
    ctx.scale(1 / 8, 1 / 8);
    const font = { family: "sans-serif", weight: 400 };
    const assets = {
      kit,
      fonts: { sign: font, caption: font },
      filmFrame: () => null,
    };
    drawReel(ctx, assets, show, timeline, time);
    return canvas.data();
  }

  it("draws the same picture for the same moment", () => {
    expect(photograph(1.3).equals(photograph(1.3))).toBe(true);
  });

  it("covers the whole frame in every scene", () => {
    for (const { start, end } of timeline.scenes) {
      const pixels = photograph((start + end) / 2);
      for (let i = 3; i < pixels.length; i += 4) expect(pixels[i]).toBe(255);
    }
  });

  it("moves", () => {
    expect(photograph(0.4).equals(photograph(1.6))).toBe(false);
  });
});
