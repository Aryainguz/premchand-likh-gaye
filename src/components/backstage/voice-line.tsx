"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/language/use-language";
import styles from "./backstage.module.css";
import { IN_ENGLISH } from "./in-english";

interface VoiceLineProps {
  src: string;
  text: string;
  seconds: number;
  /** The recording's shape, from 0 to 1. */
  wave: number[];
}

/** A line you can hear, drawn as its own sound. */
export function VoiceLine({ src, text, seconds, wave }: VoiceLineProps) {
  const audio = useRef<HTMLAudioElement>(null);
  const [heard, setHeard] = useState(0);
  const [playing, setPlaying] = useState(false);
  const language = useLanguage();

  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function follow() {
      setHeard((audio.current?.currentTime ?? 0) / seconds);
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, seconds]);

  const toggle = () => {
    const { current } = audio;
    if (!current) return;
    if (current.paused) void current.play();
    else current.pause();
  };

  return (
    <div className={styles.voice}>
      <button
        type="button"
        className={styles.play}
        onClick={toggle}
        aria-label={
          playing
            ? { hi: "रोकिए", en: "Pause" }[language]
            : { hi: "सुनिए", en: "Listen" }[language]
        }
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d={playing ? "M6 5h4v14H6zM14 5h4v14h-4z" : "M8 5l11 7-11 7z"}
          />
        </svg>
      </button>
      <div className={styles.said}>
        <svg
          viewBox={`0 0 ${wave.length * 6} 48`}
          preserveAspectRatio="none"
          className={styles.wave}
          aria-hidden="true"
        >
          {wave.map((loud, i) => {
            const tall = Math.max(3, loud * 46);
            return (
              <rect
                // biome-ignore lint/suspicious/noArrayIndexKey: bars never move
                key={i}
                x={i * 6}
                y={24 - tall / 2}
                width={4}
                height={tall}
                rx={2}
                data-heard={i / wave.length < heard}
              />
            );
          })}
        </svg>
        <p lang="hi">{text}</p>
        <p className={styles.meaning} lang="en" data-say="en">
          {IN_ENGLISH[text]}
        </p>
      </div>
      {/* biome-ignore lint/a11y/useMediaCaption: the words are written beside it */}
      <audio
        ref={audio}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setHeard(0)}
      />
    </div>
  );
}
