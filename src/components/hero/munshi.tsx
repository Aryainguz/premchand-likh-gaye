"use client";

import { useRef } from "react";
import { lookFrom } from "@/components/paper/gaze";
import { PaperCanvas } from "@/components/paper/paper-canvas";
import { type Puppet, puppetPieces } from "@/lib/reel/kit";
import { lerp, smooth } from "@/lib/reel/motion";
import { drawPuppet } from "@/lib/reel/puppet";
import styles from "./hero.module.css";
import type { Doing } from "./use-munshi";

/** From the feet of a puppet to the top of its head. */
const TALL = 800;
const SMALL = new Set<Puppet>(["hamid", "chhota", "champion"]);

interface MunshiProps {
  doing: Doing;
  /** How loud he is, while he speaks. */
  voice: () => number;
  /** How loud the visitor is, while they talk into the microphone. */
  visitor?: () => number;
  /** Somebody from the story he is talking about. */
  guest?: Puppet;
}

/** Munshi ji himself, and whoever has come along out of the story. */
export function Munshi({ doing, voice, visitor, guest }: MunshiProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const entrance = useRef<{ who?: Puppet; at: number }>({ at: 0 });
  const act = useRef<{ doing: Doing; at: number }>({ doing, at: 0 });

  return (
    <PaperCanvas
      canvasRef={ref}
      className={styles.munshi}
      pieces={[
        ...puppetPieces("munshi"),
        ...(guest ? puppetPieces(guest) : []),
      ]}
      draw={(ctx, { kit, t, width, height }) => {
        if (entrance.current.who !== guest)
          entrance.current = { who: guest, at: t };
        if (act.current.doing !== doing) act.current = { doing, at: t };
        const since = t - act.current.at;
        const scale = (height * 0.97) / TALL;
        const x = width * 0.4;
        const eyes = height - 610 * scale;
        const heard = visitor?.() ?? 0;

        if (guest) {
          const walked = smooth((t - entrance.current.at) / 0.9);
          drawPuppet(ctx, kit, {
            who: guest,
            x: lerp(width * 1.2, width * 0.8, walked),
            y: height,
            scale: scale * (SMALL.has(guest) ? 0.6 : 0.74),
            mood: "calm",
            act: walked < 1 ? "walk" : "stand",
            since: t,
            look:
              doing === "speaking"
                ? [-0.8, -0.3]
                : lookFrom(ref.current, width * 0.8, eyes),
          });
        }
        drawPuppet(ctx, kit, {
          who: "munshi",
          x,
          y: height,
          scale: scale * (1 + heard * 0.03),
          mood:
            heard > 0.4 ? "shocked" : doing === "speaking" ? "calm" : "happy",
          act: doing === "speaking" ? "shrug" : "stand",
          since: doing === "speaking" ? since : t,
          talk: doing === "speaking" ? voice() : 0,
          // He looks up when he has to think.
          look:
            doing === "thinking"
              ? [0.5 * Math.sin(since * 1.6), -0.9]
              : visitor
                ? [-0.8, 0.2]
                : lookFrom(ref.current, x, eyes),
        });
      }}
    />
  );
}
