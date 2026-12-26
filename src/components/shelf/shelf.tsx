"use client";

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
      </div>
      <HangingLine>
        {STORY_IDS.map((id) => (
          <Poster
            key={id}
            story={id}
            onWatch={() => void play(() => openFilm(id))}
          />
        ))}
      </HangingLine>
      <Theatre show={show} onClose={close} />
    </section>
  );
}
