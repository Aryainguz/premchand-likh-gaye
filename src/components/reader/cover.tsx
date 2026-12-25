import { Say } from "@/components/language/say";
import { romanTitle, STORIES, type StoryId } from "@/lib/stories/catalog";
import { filmOf } from "@/lib/stories/films";
import styles from "./cover.module.css";
import { FilmFrame } from "./film-frame";
import { Lead } from "./lead";

interface CoverProps {
  id: StoryId;
  minutes: number;
}

/** The top of a story's page: its name like a painted signboard, and its film. */
export function Cover({ id, minutes }: CoverProps) {
  const { title, year, hook, puppet } = STORIES[id];
  const { src, poster, duration } = filmOf(id);
  return (
    <header className={styles.cover}>
      <div className={styles.words}>
        <h1 lang="hi">{title}</h1>
        <p className={styles.hook}>
          <Say {...hook} />
        </p>
        <p className={styles.facts}>
          <Say
            hi={`मुंशी प्रेमचंद ने ${year} में लिखी। पूरी कहानी पढ़ने में ${minutes} मिनट।`}
            en={`${romanTitle(id)}, written by Munshi Premchand in ${year}. The full story, in Hindi, takes ${minutes} minutes.`}
          />
        </p>
        <a href="#kahani" className={styles.begin}>
          <Say hi="पढ़ना शुरू कीजिए" en="Start reading" />
        </a>
      </div>
      <Lead who={puppet} />
      <FilmFrame
        src={src}
        poster={poster}
        title={title}
        seconds={Math.round(duration)}
      />
    </header>
  );
}
