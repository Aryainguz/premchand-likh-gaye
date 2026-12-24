"use client";

import { type RefObject, useRef } from "react";
import { lookFrom } from "@/components/paper/gaze";
import { PaperCanvas } from "@/components/paper/paper-canvas";
import { type Puppet, puppetPieces } from "@/lib/reel/kit";
import { drawPuppet } from "@/lib/reel/puppet";
import type { Mood } from "@/lib/reel/vocabulary";
import styles from "./hero.module.css";

interface Member {
  who: Puppet;
  /** Across the stage, from 0 to 1: where the page is wide, and where it is narrow. */
  wide: number;
  narrow?: number;
  size: number;
  /** Hides behind the card, and comes up to look over it when something is being said. */
  peeps?: true;
  mood: Mood;
}

/** People of today standing among people from the stories. */
const CAST: Member[] = [
  { who: "rider", wide: 0.29, size: 0.92, peeps: true, mood: "calm" },
  { who: "babu", wide: 0.71, size: 0.92, peeps: true, mood: "calm" },
  { who: "halku", wide: 0.17, narrow: 0.37, size: 1, mood: "calm" },
  { who: "kaki", wide: 0.83, narrow: 0.64, size: 0.96, mood: "calm" },
  { who: "woman", wide: 0.07, narrow: 0.12, size: 1.06, mood: "happy" },
  { who: "hamid", wide: 0.93, narrow: 0.89, size: 0.86, mood: "happy" },
];

const HOP = 1.6;
/** From the feet of a puppet to the top of its head. */
const TALL = 790;

interface CastProps {
  /** Somebody is writing or speaking. */
  attentive: boolean;
  listening: boolean;
  level: RefObject<() => number>;
}

/** The whole cast watches the pointer, and leans in when the visitor speaks. */
export function Cast({ attentive, listening, level }: CastProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const risen = useRef(0);

  return (
    <PaperCanvas
      canvasRef={ref}
      className={styles.cast}
      pieces={CAST.flatMap(({ who }) => puppetPieces(who))}
      draw={(ctx, { kit, t, width, height }) => {
        const narrow = width < 880;
        const heard = listening ? level.current() : 0;
        risen.current += ((attentive ? 1 : 0) - risen.current) * 0.34;
        const members = CAST.filter((member) => !narrow || member.narrow);
        // One of them hops every few seconds, never the same one twice in a row.
        const turn = Math.floor(t / 3.4);
        const hopper = (turn * 5) % members.length;
        const hopping = t - turn * 3.4;

        members.forEach((member, i) => {
          const { who, mood, wide, peeps } = member;
          const y = height * (1.12 - (peeps ? 0.21 * risen.current : 0.12));
          const x = width * (narrow ? (member.narrow ?? wide) : wide);
          const scale = ((height * 0.94) / TALL) * member.size;
          const jumps = !listening && i === hopper && hopping < HOP;
          const towardsCard = x < width / 2 ? 1 : -1;
          drawPuppet(ctx, kit, {
            who,
            x: x + (listening ? towardsCard * 10 : 0),
            y: y - (i % 2) * 6,
            scale: scale * (1 + heard * 0.035),
            mood: listening ? (heard > 0.35 ? "shocked" : "calm") : mood,
            act: jumps ? "jump" : "stand",
            since: jumps ? hopping : t + i * 1.7,
            look: listening
              ? [towardsCard * 0.9, -0.25]
              : lookFrom(ref.current, x, y - 610 * scale),
          });
        });
      }}
    />
  );
}
