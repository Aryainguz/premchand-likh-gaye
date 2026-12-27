"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Say } from "@/components/language/say";
import { useLanguage } from "@/components/language/use-language";
import { Face } from "@/components/paper/face";
import { Theatre } from "@/components/theatre/theatre";
import { useTheatre } from "@/components/theatre/use-theatre";
import { openFilm, openSaying } from "@/lib/browser/open-reel";
import { STORIES } from "@/lib/stories/catalog";
import { Bubble } from "./bubble";
import styles from "./hero.module.css";
import { Munshi } from "./munshi";
import { Postcard } from "./postcard";
import { rememberTelling } from "./use-memory";
import { useMunshi } from "./use-munshi";

/** What people ask him first, in the reader's language. */
const OPENERS = [
  { hi: "कोई कहानी सुनाइए", en: "Tell me a story" },
  { hi: "थोड़ी हिम्मत चाहिए", en: "I need some courage" },
  { hi: "दोस्ती पर कुछ सुनाइए", en: "A line about friendship" },
  { hi: "आप कौन हैं?", en: "Who are you?" },
] as const;

export function Hero() {
  const theatre = useTheatre();
  const munshi = useMunshi(theatre.care);
  const [visitor, setVisitor] = useState<() => number>();
  const language = useLanguage();
  const answer = useRef<HTMLDivElement>(null);
  const { said, doing, trouble } = munshi;

  const { hush } = munshi;
  const { direct, play } = theatre;
  const sendDay = useCallback(
    (day: string) => {
      hush();
      void direct(day);
    },
    [hush, direct],
  );

  // On a phone he stands above the card, and his answer must not appear out of sight.
  useEffect(() => {
    if (doing === "thinking")
      answer.current?.scrollIntoView({ block: "nearest" });
  }, [doing]);

  return (
    <section className={styles.hero} id="chitthi">
      <div className={styles.sky} aria-hidden="true">
        <div className={styles.sun} data-listening={visitor !== undefined}>
          <span className={styles.rays} />
          <span className={styles.disc} />
        </div>
        <span className={`${styles.cloud} ${styles.cloudLeft}`} />
        <span className={`${styles.cloud} ${styles.cloudRight}`} />
        <span className={`${styles.hills} ${styles.far}`} />
        <span className={`${styles.hills} ${styles.mid}`} />
      </div>

      <div className={styles.words}>
        <h1 className={styles.title}>
          <Say
            hi={
              <>
                मुंशी जी से दिल की बात कीजिए।{" "}
                <Face who="munshi" mood="happy" className={styles.face} /> प्रेमचंद
                पहले ही लिख गए।
              </>
            }
            en={
              <>
                Tell Munshi ji about your day.{" "}
                <Face who="munshi" mood="happy" className={styles.face} />{" "}
                Premchand already wrote it.
              </>
            }
          />
        </h1>
        <p className={styles.lead}>
          <Say
            hi={
              <>
                काग़ज़ का एक साथी, जिसे प्रेमचंद याद हैं। यहाँ उनसे कहानी सुनिए या थोड़ी
                हिम्मत लीजिए। <a href="#mac">आपके Mac पर</a> वे किताब खोलकर आपके साथ
                पढ़ते हैं।
              </>
            }
            en={
              <>
                An AI companion made of paper, who knows his Premchand by heart.
                Ask him here for a story or a little courage.{" "}
                <a href="#mac">On your Mac</a> he opens the book and reads it
                with you.
              </>
            }
          />
        </p>
      </div>

      <div ref={answer} className={styles.company}>
        <Bubble
          said={said}
          doing={doing}
          trouble={trouble}
          onHear={munshi.hear}
          onHush={hush}
          onAnother={munshi.another}
          onDay={sendDay}
          onShare={(saying) => {
            hush();
            void play(async () => openSaying(saying, await saying.voice()));
          }}
          onFilm={({ story }) => {
            hush();
            if (!story) return;
            rememberTelling(story);
            void play(() => openFilm(story));
          }}
          onTomorrow={munshi.comeBack}
        />
        <Munshi
          doing={doing}
          voice={munshi.level}
          visitor={visitor}
          guest={said?.story && STORIES[said.story].puppet}
        />
      </div>

      <div className={styles.desk}>
        <Postcard
          sent={theatre.show.step !== "closed"}
          thinking={doing === "thinking"}
          answering={said?.asking !== undefined}
          onAsk={munshi.ask}
          onDay={sendDay}
          onListening={(level) => {
            hush();
            setVisitor(() => level);
          }}
        />
        <ul className={styles.openers}>
          {OPENERS.map((opener) => (
            <li key={opener.en}>
              <button
                type="button"
                disabled={doing === "thinking"}
                onClick={() => munshi.ask(opener[language])}
              >
                <Say {...opener} />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <span className={`${styles.hills} ${styles.near}`} aria-hidden="true" />
      <Theatre show={theatre.show} onClose={theatre.close} />
    </section>
  );
}
