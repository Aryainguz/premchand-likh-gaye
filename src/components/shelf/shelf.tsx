import { Say } from "@/components/language/say";
import { StoryTitle } from "@/components/language/story-title";
import { STORIES, STORY_IDS } from "@/lib/stories/catalog";
import { filmOf } from "@/lib/stories/films";
import { HangingLine } from "./hanging-line";
import { Poster } from "./poster";
import styles from "./shelf.module.css";

/** The story films, pegged on a washing line. */
export function Shelf() {
  return (
    <section className={styles.shelf} id="kahaniyan">
      <div className={styles.words}>
        <h2>
          <Say hi="इनमें कोई आपका अपना है" en="You know someone in here" />
        </h2>
        <p>
          <Say
            hi="आठ कहानियाँ, काग़ज़ के थिएटर में। देखिए, फिर वही कहानी प्रेमचंद के शब्दों में पढ़िए।"
            en="Eight stories in a paper theatre. Watch one, then read it in Premchand’s own words."
          />
        </p>
      </div>
      <HangingLine>
        {STORY_IDS.map((id) => {
          const { slug, year, hook } = STORIES[id];
          const { src, poster } = filmOf(id);
          return (
            <Poster
              key={id}
              href={`/kahani/${slug}`}
              title={<StoryTitle id={id} />}
              year={year}
              hook={<Say {...hook} />}
              film={src}
              poster={poster}
            />
          );
        })}
      </HangingLine>
    </section>
  );
}
