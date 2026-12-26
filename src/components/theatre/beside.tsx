"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Say } from "@/components/language/say";
import { StoryTitle } from "@/components/language/story-title";
import type { Reel } from "@/lib/browser/open-reel";
import { romanTitle, STORIES, type StoryId } from "@/lib/stories/catalog";
import styles from "./screen.module.css";

interface BesideProps {
  reel: Reel;
  onAnother: () => void;
  /** The buttons that save and share. */
  children: ReactNode;
}

/** What stands beside the picture: where the reel comes from, and where to go next. */
export function Beside({ reel, onAnother, children }: BesideProps) {
  switch (reel.kind) {
    case "day": {
      const { story, title, matches } = reel.script;
      return (
        <>
          <h2 className={styles.title} lang="hi">
            {title}
          </h2>
          <Hook story={story} />
          <ul className={styles.matches}>
            {matches.slice(0, 3).map(({ story, share }) => (
              <li
                key={story}
                style={{ "--share": share } as React.CSSProperties}
              >
                <StoryTitle id={story} />
                <span>{Math.round(share * 100)}%</span>
              </li>
            ))}
          </ul>
          {children}
          <Read story={story} />
          <button type="button" className={styles.another} onClick={onAnother}>
            <Say hi="एक और चिट्ठी" en="Write another letter" />
          </button>
        </>
      );
    }
    case "saying": {
      const { story, english } = reel.saying;
      return (
        <>
          <h2 className={styles.title}>
            <Say hi="मुंशी जी कहते हैं" en="Munshi ji says" />
          </h2>
          <p lang="en">{english}</p>
          {children}
          {story && <Read story={story} />}
          <button type="button" className={styles.another} onClick={onAnother}>
            <Say hi="मुंशी जी के पास लौटिए" en="Back to Munshi ji" />
          </button>
        </>
      );
    }
    case "film":
      return (
        <>
          <h2 className={styles.title}>
            <StoryTitle id={reel.story} />
          </h2>
          <p>
            {STORIES[reel.story].year}. <Say {...STORIES[reel.story].hook} />
          </p>
          {children}
          <Read story={reel.story} />
          <Link className={styles.another} href="/#chitthi" onClick={onAnother}>
            <Say hi="अपने दिन की रील बनाइए" en="Make one with you in it" />
          </Link>
        </>
      );
  }
}

const Hook = ({ story }: { story: StoryId }) => {
  const { title, year, hook } = STORIES[story];
  return (
    <p>
      <Say
        hi={`${title}, ${year}। ${hook.hi}`}
        en={`From “${romanTitle(story)}”, ${year}. ${hook.en}`}
      />
    </p>
  );
};

const Read = ({ story }: { story: StoryId }) => (
  <Link className={styles.read} href={`/kahani/${STORIES[story].slug}`}>
    <Say hi="पूरी कहानी पढ़िए" en="Read the whole story" />
  </Link>
);
