import type { Metadata } from "next";
import Link from "next/link";
import { Say } from "@/components/language/say";
import { StoryTitle } from "@/components/language/story-title";
import { Lead } from "@/components/reader/lead";
import { STORIES, STORY_IDS } from "@/lib/stories/catalog";
import styles from "./not-found.module.css";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className={styles.lost}>
      <div className={styles.words}>
        <h1>
          <Say
            hi="ये पन्ना प्रेमचंद ने नहीं लिखा।"
            en="Premchand never wrote this page."
          />
        </h1>
        <p>
          <Say
            hi="पता ग़लत है, या पन्ना फट गया है। ये चौदह कहानियाँ उन्होंने सच में लिखी हैं:"
            en="The address is wrong, or the page is torn. These fourteen stories he really did write:"
          />
        </p>
        <ul>
          {STORY_IDS.map((id) => (
            <li key={id}>
              <Link href={`/kahani/${STORIES[id].slug}`}>
                <StoryTitle id={id} />
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/" className={styles.home}>
          <Say hi="पहले पन्ने पर चलिए" en="Go to the first page" />
        </Link>
      </div>
      <Lead who="bhaisahab" mood="angry" />
    </main>
  );
}
