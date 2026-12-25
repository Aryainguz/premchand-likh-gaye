"use client";

import { useRef } from "react";
import { lookFrom } from "@/components/paper/gaze";
import { PaperCanvas } from "@/components/paper/paper-canvas";
import { type Puppet, puppetPieces } from "@/lib/reel/kit";
import { drawPuppet } from "@/lib/reel/puppet";
import type { Mood } from "@/lib/reel/vocabulary";
import styles from "./cover.module.css";

interface LeadProps {
  who: Puppet;
  mood?: Mood;
}

/** The one the story is about, standing on the edge of the page. */
export function Lead({ who, mood = "calm" }: LeadProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  return (
    <PaperCanvas
      canvasRef={ref}
      className={styles.lead}
      pieces={puppetPieces(who)}
      draw={(ctx, { kit, t, width, height }) => {
        const scale = height / 900;
        drawPuppet(ctx, kit, {
          who,
          x: width / 2,
          y: height,
          scale,
          mood,
          act: "stand",
          since: t,
          look: lookFrom(ref.current, width / 2, height * 0.3),
        });
      }}
    />
  );
}
