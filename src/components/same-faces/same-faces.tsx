"use client";

import { useCallback, useRef, useState } from "react";
import { Say } from "@/components/language/say";
import { PaperCanvas } from "@/components/paper/paper-canvas";
import { useScrollProgress } from "@/components/scroll-progress";
import { type Puppet, puppetPieces } from "@/lib/reel/kit";
import { clamp, lerp, smooth } from "@/lib/reel/motion";
import { drawPuppet } from "@/lib/reel/puppet";
import type { Mood } from "@/lib/reel/vocabulary";
import styles from "./same-faces.module.css";

interface Pair {
  today: Puppet;
  before: Puppet;
  year: number;
  mood: [today: Mood, before: Mood];
  hi: string;
  en: string;
}

const TODAY = 2026;

const PAIRS: Pair[] = [
  {
    today: "man",
    before: "bhaisahab",
    year: 1934,
    mood: ["sleepy", "angry"],
    hi: "बड़े भाई का लेक्चर वही है।",
    en: "Big brother’s lecture is the same.",
  },
  {
    today: "woman",
    before: "halku",
    year: 1930,
    mood: ["worried", "worried"],
    hi: "महीने का आख़िरी हफ़्ता वही है।",
    en: "The last week of the month is the same.",
  },
  {
    today: "boss",
    before: "alopidin",
    year: 1913,
    mood: ["proud", "proud"],
    hi: "पैसे वालों का रौब वही है।",
    en: "The swagger of the rich is the same.",
  },
  {
    today: "kid",
    before: "hamid",
    year: 1933,
    mood: ["happy", "happy"],
    hi: "दादी की फ़िक्र वही है।",
    en: "Worrying about grandma is the same.",
  },
];

/** The pairs, and one more stop for the last line. */
const STOPS = PAIRS.length + 1;
const SMALL = new Set<Puppet>(["kid", "hamid"]);

/** Scrolling turns people of today over, like cards, into people from the stories. */
export function SameFaces() {
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const year = useRef<HTMLSpanElement>(null);
  const [stop, setStop] = useState(0);

  const follow = useCallback((value: number) => {
    const place = Math.min(value * STOPS, STOPS - 0.001);
    progress.current = place;
    const now = Math.floor(place);
    setStop(now);
    const pair = PAIRS[Math.min(now, PAIRS.length - 1)];
    const turned = now < PAIRS.length ? turn(place - now) : 1;
    if (year.current) {
      const shown = Math.round(lerp(TODAY, pair.year, turned));
      year.current.textContent = String(shown);
    }
  }, []);
  useScrollProgress(section, follow);

  return (
    <section
      ref={section}
      className={styles.section}
      style={{ "--stops": STOPS } as React.CSSProperties}
    >
      <div className={styles.view}>
        <div className={styles.lines}>
          {PAIRS.map(({ hi, en, year }, i) => (
            <p key={year} data-said={i <= stop} data-now={i === stop}>
              <Say hi={hi} en={en} />
            </p>
          ))}
          <p data-said={stop >= PAIRS.length} data-now={stop >= PAIRS.length}>
            <Say hi="बस तारीख़ बदली है।" en="Only the date has changed." />
          </p>
        </div>

        <div className={styles.stage} aria-hidden="true">
          <span className={styles.spot} />
          <p className={styles.year}>
            <span ref={year}>{TODAY}</span>
          </p>
          <PaperCanvas
            className={styles.puppet}
            pieces={PAIRS.flatMap(({ today, before }) => [
              ...puppetPieces(today),
              ...puppetPieces(before),
            ])}
            draw={(ctx, { kit, t, width, height }) => {
              const place = progress.current;
              if (place >= PAIRS.length) {
                bow(ctx, kit, t, width, height, place - PAIRS.length);
                return;
              }
              const i = Math.floor(place);
              const u = place - i;
              const last = i === PAIRS.length - 1;
              // One goes down through the floor as the next one comes up.
              const swap = last ? 0 : smooth((u - 0.82) / 0.18);
              const stand = (pair: Pair, turned: number, away: number) => {
                const side = turned < 0.5 ? 0 : 1;
                const who = side ? pair.before : pair.today;
                ctx.save();
                ctx.translate(width * (0.5 + away * 0.3), 0);
                ctx.scale(
                  Math.max(0.03, Math.abs(Math.cos(turned * Math.PI))),
                  1,
                );
                drawPuppet(ctx, kit, {
                  who,
                  x: 0,
                  y: height * (1 + Math.abs(away)),
                  scale: (height / 800) * (SMALL.has(who) ? 0.84 : 1),
                  mood: pair.mood[side],
                  act: "stand",
                  since: t,
                });
                ctx.restore();
              };
              if (swap > 0) stand(PAIRS[i + 1], 0, 1 - swap);
              stand(PAIRS[i], turn(u), -swap);
            }}
          />
        </div>
      </div>
    </section>
  );
}

/** Each card is turned over in the middle of its stop. */
const turn = (u: number) => smooth(clamp((u - 0.34) / 0.26));

/** At the end all four come back for a bow. */
function bow(
  ctx: Parameters<typeof drawPuppet>[0],
  kit: Parameters<typeof drawPuppet>[1],
  t: number,
  width: number,
  height: number,
  u: number,
) {
  PAIRS.forEach(({ before }, i) => {
    const scale =
      (Math.min(height, width * 1.15) / 800) * (SMALL.has(before) ? 0.6 : 0.72);
    const up = smooth((u - i * 0.07) / 0.2);
    drawPuppet(ctx, kit, {
      who: before,
      x: width * (0.14 + i * 0.24),
      y: height + (1 - up) * height,
      scale,
      mood: "happy",
      act: "dance",
      since: t + i * 0.5,
    });
  });
}
