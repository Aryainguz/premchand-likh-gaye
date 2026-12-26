"use client";

import { useEffect, useRef, useState } from "react";
import { PaperCanvas } from "@/components/paper/paper-canvas";
import { puppetPieces } from "@/lib/reel/kit";
import { smooth } from "@/lib/reel/motion";
import { drawPuppet } from "@/lib/reel/puppet";
import { LINES } from "@/lib/stories/lines";
import styles from "./mac.module.css";

/** Short ones, that can be read before he walks on. */
const SAID = LINES.filter(({ hi }) => hi.length < 48).slice(0, 6);
/** Seconds of walking, and then of standing still to say something. */
const WALK = 4;
const REST = 5;
const ROUND = WALK + REST;
/** Where he stops, across the Dock. */
const STOPS = [0.3, 0.66, 0.42, 0.74];

/** Where he is and what he is doing, at any moment since the page opened. */
function whereabouts(t: number) {
  const round = Math.floor(t / ROUND);
  const u = t % ROUND;
  const from = STOPS[round % STOPS.length];
  const to = STOPS[(round + 1) % STOPS.length];
  const x = from + (to - from) * smooth(u / WALK);
  return { round, x, walking: u < WALK, left: to < from, since: u };
}

/** A desktop made of paper, to show what the app does. */
export function Desktop() {
  const bubble = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  const line = SAID[round % SAID.length];
  const latest = useRef(0);
  useEffect(() => {
    latest.current = round;
  }, [round]);

  return (
    <div className={styles.desktop} aria-hidden="true">
      <div className={styles.menu}>
        <strong>Finder</strong>
        <span>File</span>
        <span>Edit</span>
        <span>View</span>
        <span className={styles.face} />
      </div>
      <div className={styles.window}>
        <span className={styles.lights} />
        <p>Q4 report, final, final 2</p>
        <i />
        <i />
        <i />
        <i />
      </div>
      <PaperCanvas
        className={styles.walker}
        pieces={puppetPieces("munshi")}
        draw={(ctx, { kit, t, width, height }) => {
          const { round, x, walking, left, since } = whereabouts(t);
          const box = bubble.current;
          if (box) {
            box.style.left = `${x * 100}%`;
            box.dataset.shown = String(!walking);
          }
          if (round !== latest.current) setRound(round);
          drawPuppet(ctx, kit, {
            who: "munshi",
            x: x * width,
            y: height - 2,
            scale: (height * 0.96) / 800,
            mood: walking ? "calm" : "happy",
            act: walking ? "walk" : "stand",
            since,
            look: walking ? [left ? -0.8 : 0.8, 0] : undefined,
          });
        }}
      />
      <div ref={bubble} className={styles.quote} data-shown="false">
        <p lang="hi">{line.hi}</p>
        <p lang="en">{line.en}</p>
      </div>
      <div className={styles.dock}>
        {["#5b6cff", "#ff7a1a", "#1f7a66", "#e0367a", "#ffc23a", "#8d99b8"].map(
          (color) => (
            <span key={color} style={{ background: color }} />
          ),
        )}
      </div>
    </div>
  );
}
