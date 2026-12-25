import Link from "next/link";
import { Say } from "@/components/language/say";
import { StoryTitle } from "@/components/language/story-title";
import { AUTHOR, REPO_URL } from "@/lib/site";
import { STORIES, STORY_IDS } from "@/lib/stories/catalog";
import styles from "./footer.module.css";
import { FooterCast } from "./footer-cast";

/** The night is over. The show ends where it should: at the books. */
export function Footer() {
  return (
    <footer className={styles.footer}>
      <span className={styles.sun} aria-hidden="true" />
      <div className={styles.words}>
        <h2>
          <Say
            hi="रील ख़त्म। अब किताब खोलिए।"
            en="The reel is over. Open the book."
          />
        </h2>
        <ul className={styles.books}>
          {STORY_IDS.map((id) => (
            <li key={id}>
              <Link href={`/kahani/${STORIES[id].slug}`}>
                <StoryTitle id={id} />
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <FooterCast />
      <div className={styles.credits}>
        <p>
          <Say
            hi="कहानियाँ मुंशी प्रेमचंद की (1880 से 1936)।"
            en="Stories by Munshi Premchand (1880 to 1936)."
          />
        </p>
        <p>
          <Say
            hi={
              <>
                कान, दिमाग़ और आवाज़ <a href="https://www.sarvam.ai">Sarvam AI</a>{" "}
                की।
              </>
            }
            en={
              <>
                Ears, mind and voice by{" "}
                <a href="https://www.sarvam.ai">Sarvam AI</a>.
              </>
            }
          />
        </p>
        <p>
          <a href={REPO_URL}>
            <Say hi="पूरा कोड GitHub पर" en="All the code is on GitHub" />
          </a>
        </p>
        <p className={styles.maker} lang="en">
          Built with{" "}
          <span className={styles.heart} role="img" aria-label="love">
            ❤️
          </span>{" "}
          by <a href={AUTHOR.url}>{AUTHOR.name}</a>
        </p>
      </div>
    </footer>
  );
}
