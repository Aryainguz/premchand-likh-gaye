"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Say } from "@/components/language/say";
import styles from "./cover.module.css";

interface FilmFrameProps {
  src: string;
  poster: string;
  title: string;
  seconds: number;
}

/** The story's film, held up by two clothespins. One tap and it plays, with sound. */
export function FilmFrame({ src, poster, title, seconds }: FilmFrameProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  const play = () => {
    setStarted(true);
    void video.current?.play().catch(() => {});
  };

  return (
    <div className={styles.film}>
      <Image
        src={poster}
        alt=""
        fill
        priority
        sizes="(max-width: 52rem) 70vw, 20rem"
      />
      <video
        ref={video}
        src={src}
        preload="none"
        playsInline
        controls={started}
        data-started={started}
        aria-label={title}
      >
        {/* Every spoken line is drawn into the picture. */}
        <track kind="captions" />
      </video>
      {!started && (
        <button type="button" className={styles.play} onClick={play}>
          <span aria-hidden="true" />
          <Say hi={`${seconds} सेकंड की फ़िल्म`} en={`${seconds} second film`} />
        </button>
      )}
    </div>
  );
}
