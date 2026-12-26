"use client";

import { useEffect, useRef } from "react";
import { PaperCanvas } from "@/components/paper/paper-canvas";
import { type Puppet, puppetPieces } from "@/lib/reel/kit";
import { lerp } from "@/lib/reel/motion";
import { drawPuppet } from "@/lib/reel/puppet";
import { STORIES, type StoryId } from "@/lib/stories/catalog";
import styles from "./walk.module.css";

/** Who is waiting where the story ends. */
const WAITING: Record<StoryId, Puppet> = {
  poos: "woman",
  idgah: "elder",
  kaki: "mother",
  bhai: "chhota",
  daroga: "alopidin",
  bail: "jhuri",
  nasha: "ishwari",
  panch: "jumman",
  shatranj: "mir",
  gehun: "halku",
  pariksha: "jhuri",
  beti: "lalbihari",
  gulli: "babu",
  mantra: "chaddha",
};
const HEIGHT = 900;
/** Seconds the legs keep going after the page stops moving. */
const STRIDE = 0.35;

/** The story's puppet walks along the foot of the page, exactly as far as you have read. */
export function Walk({ id }: { id: StoryId }) {
  const strip = useRef<HTMLDivElement>(null);
  const read = useRef(0);
  const movedAt = useRef(-1);
  const { puppet } = STORIES[id];
  const friend = WAITING[id];

  useEffect(() => {
    const page = document.getElementById("kahani");
    if (!page) return;
    const follow = () => {
      const { top, height } = page.getBoundingClientRect();
      const screen = window.innerHeight;
      const now = Math.min(1, Math.max(0, (screen * 0.6 - top) / height));
      if (now !== read.current) movedAt.current = performance.now() / 1000;
      read.current = now;
      const here = top < screen * 0.6 && top + height > screen * 0.75;
      strip.current?.setAttribute("data-here", String(here));
    };
    follow();
    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("resize", follow);
    return () => {
      window.removeEventListener("scroll", follow);
      window.removeEventListener("resize", follow);
    };
  }, []);

  return (
    <div ref={strip} className={styles.walk} aria-hidden="true">
      <PaperCanvas
        className={styles.path}
        pieces={[puppet, friend].flatMap(puppetPieces)}
        draw={(ctx, { kit, t, width, height }) => {
          const scale = (height - 10) / HEIGHT;
          const ground = height - 6;
          const edge = 230 * scale;
          const arrived = read.current > 0.97;
          const x = lerp(edge, width - edge - 330 * scale, read.current);
          const act = arrived
            ? "dance"
            : t - movedAt.current < STRIDE
              ? "walk"
              : "stand";
          drawPuppet(ctx, kit, {
            who: friend,
            x: width - edge,
            y: ground,
            scale,
            mood: arrived ? "happy" : "calm",
            act: arrived ? "dance" : "stand",
            since: t + 0.4,
            look: [-1, 0],
          });
          drawPuppet(ctx, kit, {
            who: puppet,
            x,
            y: ground,
            scale,
            mood: arrived ? "happy" : "calm",
            act,
            since: t,
            look: [0.8, act === "stand" ? -0.6 : 0],
          });
        }}
      />
    </div>
  );
}
