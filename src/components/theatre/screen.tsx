"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Say } from "@/components/language/say";
import { StoryTitle } from "@/components/language/story-title";
import { useLanguage } from "@/components/language/use-language";
import type { Reel } from "@/lib/browser/open-reel";
import { type PlayerState, ReelPlayer } from "@/lib/browser/player";
import { STAGE } from "@/lib/reel/stage";
import { romanTitle, STORIES } from "@/lib/stories/catalog";
import { SaveButton } from "./save-button";
import styles from "./screen.module.css";

/** The curtain needs this long to clear the screen. */
const CURTAIN = 750;

interface ScreenProps {
  reel: Reel;
  onAnother: () => void;
}

export function Screen({ reel, onAnother }: ScreenProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLInputElement>(null);
  const player = useRef<ReelPlayer>(null);
  const [state, setState] = useState<PlayerState>("paused");
  const language = useLanguage();
  const { story, matches, title } = reel.script;
  const { slug, title: storyTitle, year } = STORIES[story];

  useEffect(() => {
    if (!canvas.current) return;
    const current = new ReelPlayer(canvas.current, reel, {
      onState: setState,
      onProgress(progress) {
        if (!bar.current) return;
        bar.current.value = String(progress);
        bar.current.style.setProperty("--spent", `${progress * 100}%`);
      },
    });
    player.current = current;
    const curtain = setTimeout(() => current.play(), CURTAIN);
    return () => {
      clearTimeout(curtain);
      current.destroy();
    };
  }, [reel]);

  const playing = state === "playing";
  return (
    <div className={styles.screen} data-state={state}>
      <div className={styles.frame}>
        <canvas
          ref={canvas}
          className={styles.canvas}
          width={STAGE.width * 0.75}
          height={STAGE.height * 0.75}
        />
        <button
          type="button"
          className={styles.tap}
          onClick={() => player.current?.toggle()}
          aria-label={
            playing
              ? { hi: "रोकिए", en: "Pause" }[language]
              : { hi: "चलाइए", en: "Play" }[language]
          }
        >
          {!playing && (
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <path d="M20 12 L52 32 L20 52 Z" />
            </svg>
          )}
        </button>
        <input
          ref={bar}
          className={styles.bar}
          type="range"
          min={0}
          max={1}
          step={0.001}
          defaultValue={0}
          aria-label={{ hi: "रील में आगे-पीछे", en: "Position" }[language]}
          onChange={(event) =>
            player.current?.seek(Number(event.currentTarget.value))
          }
        />
      </div>

      <div className={styles.side}>
        <h2 className={styles.title} lang="hi">
          {title}
        </h2>
        <p>
          <Say
            hi={`${storyTitle}, ${year}। ${STORIES[story].hook.hi}`}
            en={`From “${romanTitle(story)}”, ${year}. ${STORIES[story].hook.en}`}
          />
        </p>
        <ul className={styles.matches}>
          {matches.slice(0, 3).map(({ story, share }) => (
            <li key={story} style={{ "--share": share } as React.CSSProperties}>
              <StoryTitle id={story} />
              <span>{Math.round(share * 100)}%</span>
            </li>
          ))}
        </ul>
        <SaveButton reel={reel} onStart={() => player.current?.pause()} />
        <Link className={styles.read} href={`/kahani/${slug}`}>
          <Say hi="पूरी कहानी पढ़िए" en="Read the whole story" />
        </Link>
        <button type="button" className={styles.another} onClick={onAnother}>
          <Say hi="एक और चिट्ठी" en="Write another letter" />
        </button>
      </div>
    </div>
  );
}
