import Link from "next/link";
import { Say } from "@/components/language/say";
import { REPO_URL } from "@/lib/site";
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
        <ul className={styles.books} lang="hi">
          {STORY_IDS.map((id) => (
            <li key={id}>
              <Link href={`/kahani/${STORIES[id].slug}`}>
                {STORIES[id].title}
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
          <Say
            hi={
              <>
                काग़ज़ और कैंची <a href={REPO_URL}>inguz</a> की।
              </>
            }
            en={
              <>
                Paper and scissors by <a href={REPO_URL}>inguz</a>.
              </>
            }
          />
        </p>
      </div>
    </footer>
  );
}
