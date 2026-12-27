"use client";

import { rememberTelling, useToldStories } from "@/components/hero/use-memory";
import { Say } from "@/components/language/say";
import { Theatre } from "@/components/theatre/theatre";
import { useTheatre } from "@/components/theatre/use-theatre";
import { openFilm } from "@/lib/browser/open-reel";
import { STORY_IDS } from "@/lib/stories/catalog";
import { HangingLine } from "./hanging-line";
import { Poster } from "./poster";
import styles from "./shelf.module.css";

/** The story films, pegged on a washing line. Each opens in the theatre, to watch or to share. */
export function Shelf() {
  const { show, play, close } = useTheatre();
  const kept = useToldStories().filter(({ right }) => right > 0);
  return (
    <section className={styles.shelf} id="reels">
      <div className={styles.words}>
        <h2>
          <Say
            hi="चौदह कहानियाँ, चौदह रील"
            en="Fourteen stories, fourteen reels"
          />
        </h2>
        <p>
          <Say
            hi="इनमें कोई आपका अपना है। देखिए, इंस्टाग्राम पर डालिए, फिर वही कहानी प्रेमचंद के शब्दों में पढ़िए।"
            en="You know someone in here. Watch one, share it on Instagram, then read it in Premchand’s own words."
          />
        </p>
        {kept.length > 0 && (
          <p className={styles.kept}>
            <Say
              hi={`${kept.length} याद हैं, ${STORY_IDS.length} में से।`}
              en={`You remember ${kept.length} of ${STORY_IDS.length}.`}
            />
          </p>
        )}
      </div>
      <HangingLine>
        {STORY_IDS.map((id) => (
          <Poster
            key={id}
            story={id}
            remembered={kept.some(({ story }) => story === id)}
            onWatch={() => {
              rememberTelling(id);
              void play(() => openFilm(id));
            }}
          />
        ))}
      </HangingLine>
      <Theatre show={show} onClose={close} />
    </section>
  );
}
