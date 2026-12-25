"use client";

import { Say } from "@/components/language/say";
import { PaperCanvas } from "@/components/paper/paper-canvas";
import type { ReelScript } from "@/lib/director/script";
import { put } from "@/lib/reel/draw";
import { puppetPieces } from "@/lib/reel/kit";
import { drawPuppet } from "@/lib/reel/puppet";
import { romanTitle, STORIES } from "@/lib/stories/catalog";
import styles from "./waiting.module.css";

/** The postman runs while Prism reads the letter; then the books come down. */
export function Waiting({ script }: { script?: ReelScript }) {
  return (
    <output className={styles.waiting}>
      {script ? (
        <>
          <p className={styles.news}>
            <Say
              hi={`मिल गई! ये तो “${STORIES[script.story].title}” में हो चुका है।`}
              en={`Found it! This already happened in “${romanTitle(script.story)}”.`}
            />
          </p>
          <ol className={styles.books}>
            {script.matches.slice(0, 3).map(({ story, share }) => (
              <li key={story} className={styles.book}>
                <span className={styles.cover}>
                  <span lang="hi">{STORIES[story].title}</span>
                  <small lang="en" data-say="en">
                    {romanTitle(story)}
                  </small>
                </span>
                <span className={styles.share}>{Math.round(share * 100)}%</span>
              </li>
            ))}
          </ol>
          <p className={styles.small}>
            <Say
              hi="इतना मिलता है आपका दिन इन कहानियों से"
              en="How closely your day matches each story"
            />
          </p>
        </>
      ) : (
        <>
          <PaperCanvas
            className={styles.postman}
            pieces={[...puppetPieces("rider"), "prop-letter"]}
            draw={(ctx, { kit, t, width, height }) => {
              const scale = (height * 0.86) / 760;
              const stride = Math.sin(t * 3) * width * 0.12;
              drawPuppet(ctx, kit, {
                who: "rider",
                x: width / 2 + stride,
                y: height * 0.97,
                scale,
                mood: "happy",
                act: "walk",
                since: t * 1.25,
              });
              put(ctx, kit, "prop-letter", {
                x: width / 2 + stride + 150 * scale,
                y: height * 0.5 + 10 * Math.sin(t * 9),
                scale: scale * 0.62,
                rotate: 9 * Math.sin(t * 9),
              });
            }}
          />
          <p className={styles.news}>
            <Say
              hi="डाकिया चिट्ठी लेकर दौड़ रहा है"
              en="The postman is running with your letter"
            />
          </p>
        </>
      )}
    </output>
  );
}
