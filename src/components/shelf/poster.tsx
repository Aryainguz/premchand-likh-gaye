"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { Say } from "@/components/language/say";
import { StoryTitle } from "@/components/language/story-title";
import { useLanguage } from "@/components/language/use-language";
import { romanTitle, STORIES, type StoryId } from "@/lib/stories/catalog";
import { filmOf } from "@/lib/stories/films";
import styles from "./shelf.module.css";

interface PosterProps {
  story: StoryId;
  /** The visitor could answer his question about it. */
  remembered: boolean;
  onWatch: () => void;
}

/** A still that starts to move, without sound, while it is pointed at. */
export function Poster({ story, remembered, onWatch }: PosterProps) {
  const video = useRef<HTMLVideoElement>(null);
  const language = useLanguage();
  const { slug, title, year, hook } = STORIES[story];
  const { src, poster } = filmOf(story);
  const play = () => void video.current?.play().catch(() => {});
  const stop = () => video.current?.pause();
  return (
    <li className={styles.peg}>
      <article className={styles.poster}>
        <button
          type="button"
          className={styles.still}
          aria-label={
            language === "hi" ? `${title} देखिए` : `Watch ${romanTitle(story)}`
          }
          onClick={() => {
            stop();
            onWatch();
          }}
          onPointerEnter={(event) => event.pointerType === "mouse" && play()}
          onPointerLeave={stop}
          onFocus={play}
          onBlur={stop}
        >
          <Image
            src={poster}
            alt=""
            fill
            sizes="(max-width: 44rem) 62vw, 17rem"
          />
          <video
            ref={video}
            src={src}
            preload="none"
            muted
            loop
            playsInline
            onPlaying={(event) => {
              event.currentTarget.dataset.playing = "true";
            }}
          />
          <svg className={styles.play} viewBox="0 0 64 64" aria-hidden="true">
            <path d="M20 12 L52 32 L20 52 Z" />
          </svg>
        </button>
        {remembered && (
          <span className={styles.stamp}>
            <Say hi="याद है" en="Remembered" />
          </span>
        )}
        <div className={styles.label}>
          <strong>
            <StoryTitle id={story} />, {year}
          </strong>
          <span>
            <Say {...hook} />
          </span>
          <Link href={`/kahani/${slug}`}>
            <Say hi="कहानी पढ़िए" en="Read the story" />
          </Link>
        </div>
      </article>
    </li>
  );
}
