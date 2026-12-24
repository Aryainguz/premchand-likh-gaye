"use client";

import { useRef } from "react";
import { at } from "@/lib/reel/draw";
import { type Puppet, puppetPieces } from "@/lib/reel/kit";
import { drawHead } from "@/lib/reel/puppet";
import type { Mood } from "@/lib/reel/vocabulary";
import { lookFrom } from "./gaze";
import { PaperCanvas } from "./paper-canvas";

interface FaceProps {
  who: Puppet;
  mood?: Mood;
  className?: string;
}

/** Just a head: small enough to stand in a line of text, and it still looks at you. */
export function Face({ who, mood = "calm", className }: FaceProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  return (
    <PaperCanvas
      canvasRef={ref}
      className={className}
      pieces={puppetPieces(who)}
      draw={(ctx, { kit, t, width, height }) => {
        const scale = height / 336;
        const x = width / 2;
        const y = height * 0.92;
        const look = lookFrom(ref.current, x, y - 110 * scale);
        const rotate = 5 * Math.sin(t * 1.7 + who.length);
        at(ctx, { x, y, scale, rotate }, () =>
          drawHead(ctx, kit, { who, mood, since: t, look }),
        );
      }}
    />
  );
}
