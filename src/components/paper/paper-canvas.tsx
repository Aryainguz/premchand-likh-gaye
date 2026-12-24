"use client";

import { type RefObject, useEffect, useRef } from "react";
import { loadKit } from "@/lib/browser/kit";
import type { Canvas2D } from "@/lib/reel/draw";
import type { Kit, PieceName } from "@/lib/reel/kit";
import { POSES_PER_SECOND } from "@/lib/reel/motion";

export interface Moment {
  kit: Kit;
  /** Seconds since the page opened. */
  t: number;
  /** The canvas's own size, in CSS pixels. */
  width: number;
  height: number;
}

interface PaperCanvasProps {
  pieces: readonly PieceName[];
  draw: (ctx: Canvas2D, moment: Moment) => void;
  className?: string;
  canvasRef?: RefObject<HTMLCanvasElement | null>;
}

const stillness = "(prefers-reduced-motion: reduce)";

/**
 * A canvas of live cut-outs. It moves in twelve poses a second like the reels do,
 * and only while it can be seen.
 */
export function PaperCanvas({
  pieces,
  draw,
  className,
  canvasRef,
}: PaperCanvasProps) {
  const own = useRef<HTMLCanvasElement>(null);
  const ref = canvasRef ?? own;
  const latest = useRef(draw);
  const names = pieces.join();

  useEffect(() => {
    latest.current = draw;
  });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let kit: Kit | undefined;
    let frame = 0;
    let shown = -1;
    let seen = false;
    let size = { width: 0, height: 0 };

    const paint = (now: number) => {
      if (!kit || !size.width) return;
      const ratio = canvas.width / size.width;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, size.width, size.height);
      latest.current(ctx, { kit, t: now / 1000, ...size });
    };
    const tick = (now: number) => {
      const pose = Math.floor((now / 1000) * POSES_PER_SECOND);
      if (pose !== shown) paint(now);
      shown = pose;
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (!seen || !kit) return;
      if (window.matchMedia(stillness).matches) paint(1000);
      else frame = requestAnimationFrame(tick);
    };

    const resized = new ResizeObserver(([{ contentRect }]) => {
      size = { width: contentRect.width, height: contentRect.height };
      const ratio = Math.min(2, window.devicePixelRatio);
      canvas.width = Math.round(size.width * ratio);
      canvas.height = Math.round(size.height * ratio);
      shown = -1;
      start();
    });
    const visible = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      start();
    });
    resized.observe(canvas);
    visible.observe(canvas);
    loadKit(names.split(",") as PieceName[])
      .then((loaded) => {
        kit = loaded;
        start();
      })
      .catch((error) => console.error("The puppets did not load", error));

    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      visible.disconnect();
    };
  }, [names, ref]);

  // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas with no tabindex cannot take focus
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
