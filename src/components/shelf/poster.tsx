"use client";

import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useRef } from "react";
import styles from "./shelf.module.css";

interface PosterProps {
  href: string;
  title: ReactNode;
  year: number;
  hook: ReactNode;
  film: string;
  poster: string;
}

/** A still that starts to move, without sound, while it is pointed at. */
export function Poster({ href, title, year, hook, film, poster }: PosterProps) {
  const video = useRef<HTMLVideoElement>(null);
  const play = () => void video.current?.play().catch(() => {});
  const stop = () => video.current?.pause();
  return (
    <li className={styles.peg}>
      <Link
        href={href}
        className={styles.poster}
        onPointerEnter={(event) => event.pointerType === "mouse" && play()}
        onPointerLeave={stop}
        onFocus={play}
        onBlur={stop}
      >
        <span className={styles.still}>
          <Image
            src={poster}
            alt=""
            fill
            sizes="(max-width: 44rem) 62vw, 17rem"
          />
          <video
            ref={video}
            src={film}
            preload="none"
            muted
            loop
            playsInline
            onPlaying={(event) => {
              event.currentTarget.dataset.playing = "true";
            }}
          />
        </span>
        <span className={styles.label}>
          <strong>
            {title}, {year}
          </strong>
          <span>{hook}</span>
        </span>
      </Link>
    </li>
  );
}
