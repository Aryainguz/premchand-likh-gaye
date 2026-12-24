"use client";

import { useRef } from "react";
import { lookFrom } from "@/components/paper/gaze";
import { PaperCanvas } from "@/components/paper/paper-canvas";
import { type Puppet, puppetPieces } from "@/lib/reel/kit";
import { drawPuppet } from "@/lib/reel/puppet";
import styles from "./footer.module.css";

/** Friends who could not stay apart, taking the last bow. */
const PAIRS: [Puppet, Puppet][] = [
  ["mother", "kaki"],
  ["man", "bhaisahab"],
  ["heera", "moti"],
  ["algu", "jumman"],
  ["hamid", "elder"],
];
const SMALL = new Set<Puppet>(["hamid"]);

export function FooterCast() {
  const ref = useRef<HTMLCanvasElement>(null);
  return (
    <PaperCanvas
      canvasRef={ref}
      className={styles.cast}
      pieces={PAIRS.flat().flatMap(puppetPieces)}
      draw={(ctx, { kit, t, width, height }) => {
        const room = Math.max(
          1,
          Math.min(PAIRS.length, Math.floor(width / 270)),
        );
        const pairs = PAIRS.slice(Math.floor((PAIRS.length - room) / 2)).slice(
          0,
          room,
        );
        const scale = Math.min(height / 830, width / room / 620);
        pairs.forEach((pair, p) => {
          const middle = (width * (p + 0.5)) / room;
          pair.forEach((who, i) => {
            const x = middle + (i ? 1 : -1) * 128 * scale;
            drawPuppet(ctx, kit, {
              who,
              x,
              y: height,
              scale: scale * (SMALL.has(who) ? 0.8 : 1),
              mood: "happy",
              act: Math.floor(t / 4) % room === p ? "dance" : "stand",
              since: t + p,
              look: lookFrom(ref.current, x, height - 600 * scale),
            });
          });
        });
      }}
    />
  );
}
