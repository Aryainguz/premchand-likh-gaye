import { at, type Canvas2D, put } from "./draw";
import { drawFace } from "./face";
import type { Kit, PieceName, Puppet } from "./kit";
import { chance, POSES_PER_SECOND, smooth } from "./motion";
import type { Mood } from "./vocabulary";

/** What a puppet can be made to do. Each one is a pose that changes with time. */
export type Act =
  | "stand"
  | "walk"
  | "jump"
  | "shake"
  | "slump"
  | "dance"
  | "point"
  | "shrug";

interface Pose {
  lift: number;
  lean: number;
  nod: number;
  /** Degrees away from hanging straight down, outwards. */
  arms: [left: number, right: number];
}

const wave = (t: number, perSecond: number) =>
  Math.sin(t * perSecond * Math.PI * 2);

/** The pose of an act, `t` seconds after it began. */
export function poseOf(act: Act, t: number): Pose {
  const sway = wave(t, 0.4);
  switch (act) {
    case "stand":
      return {
        lift: 0,
        lean: sway,
        nod: 1.6 * wave(t, 0.55),
        arms: [13 + sway, 13 - sway],
      };
    case "walk":
      return {
        lift: 14 * Math.abs(wave(t, 1.6)),
        lean: 4 * wave(t, 1.6),
        nod: -3 * wave(t, 1.6),
        arms: [10 + 24 * wave(t, 1.6), 10 - 24 * wave(t, 1.6)],
      };
    case "jump": {
      const hop = Math.max(0, wave(t, 1.3)) * Math.exp(-0.5 * t);
      return {
        lift: 120 * hop,
        lean: 0,
        nod: -5 * hop,
        arms: [22 + 105 * hop, 22 + 105 * hop],
      };
    }
    case "shake": {
      const tremble = Math.round(t * POSES_PER_SECOND) % 2 ? 1 : -1;
      return {
        lift: 0,
        lean: 1.4 * tremble,
        nod: 2.4 * tremble,
        arms: [30 + 5 * tremble, 30 - 5 * tremble],
      };
    }
    case "slump": {
      const k = smooth(t / 0.7);
      return {
        lift: -10 * k,
        lean: 5 * k,
        nod: 15 * k + sway,
        arms: [-3 * k, 14 * k],
      };
    }
    case "dance":
      return {
        lift: 22 * Math.abs(wave(t, 1.1)),
        lean: 7 * wave(t, 1.1),
        nod: -8 * wave(t, 1.1),
        arms: [95 + 38 * wave(t, 1.1), 95 - 38 * wave(t, 1.1)],
      };
    case "point":
      return {
        lift: 0,
        lean: -2,
        nod: -4 + sway,
        arms: [8, 98 + 7 * wave(t, 1.6) * Math.exp(-t)],
      };
    case "shrug": {
      const k = smooth(t / 0.3);
      return {
        lift: 0,
        lean: sway,
        nod: 9 * k * wave(t, 0.7),
        arms: [42 * k, 42 * k],
      };
    }
  }
}

export interface PuppetState {
  who: Puppet;
  /** Where its feet are. */
  x: number;
  y: number;
  scale?: number;
  mood: Mood;
  act: Act;
  /** Seconds since the act began. */
  since: number;
  talk?: number;
  look?: [x: number, y: number];
  flip?: boolean;
}

// Joints of the body in art/people.ts, measured from the feet.
const NECK = -500;
const SHOULDER = { x: 74, y: -468 };

const lastsAPose = (t: number) => Math.floor(t * POSES_PER_SECOND);

/** Blinks for one pose, every two seconds or so, each puppet at its own time. */
function blinks(who: Puppet, t: number) {
  const beat = lastsAPose(t) + who.length * 7;
  return beat % 30 === Math.floor(chance(Math.floor(beat / 30)) * 28);
}

export type HeadState = Pick<
  PuppetState,
  "who" | "mood" | "since" | "talk" | "look"
>;

/** A head with its live face, its neck at 0,0. */
export function drawHead(
  ctx: Canvas2D,
  kit: Kit,
  { who, mood, since, talk = 0, look }: HeadState,
) {
  put(ctx, kit, `${who}-head`, { x: 0, y: 0 });
  drawFace(ctx, { mood, talk, look, blink: blinks(who, since) });
}

export function drawPuppet(ctx: Canvas2D, kit: Kit, state: PuppetState) {
  const { who, x, y, scale = 1, act, since, talk = 0, flip } = state;
  const { lift, lean, nod, arms } = poseOf(act, since);
  const piece = (part: string) => `${who}-${part}` as PieceName;

  at(ctx, { x, y: y - lift * scale, rotate: lean, scale, flip }, () => {
    const arm = (side: -1 | 1, angle: number) =>
      put(ctx, kit, piece("arm"), {
        x: side * SHOULDER.x,
        y: SHOULDER.y,
        rotate: -side * angle,
        flip: side < 0,
      });
    // An arm that hangs goes behind the body; one that is raised goes in front.
    if (arms[0] <= 60) arm(-1, arms[0]);
    if (arms[1] <= 60) arm(1, arms[1]);
    put(ctx, kit, piece("body"), { x: 0, y: 0 });
    if (arms[0] > 60) arm(-1, arms[0]);
    if (arms[1] > 60) arm(1, arms[1]);
    at(ctx, { x: 0, y: NECK - talk * 5, rotate: nod }, () => {
      drawHead(ctx, kit, state);
    });
  });
}
