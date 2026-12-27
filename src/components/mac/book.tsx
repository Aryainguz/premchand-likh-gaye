import type { ReactNode } from "react";
import { Say } from "@/components/language/say";
import styles from "./book.module.css";

interface Moment {
  id: string;
  /** What the visitor said, and in which language they said it. */
  said: string;
  lang: string;
  hi: ReactNode;
  en: ReactNode;
  alt: string;
}

/** One real sitting with the app. Only the picture changes, the page stays open. */
const MOMENTS: Moment[] = [
  {
    id: "opening",
    said: "My interview is tomorrow and I am so scared",
    lang: "en",
    hi: "वे वही पन्ना खोलते हैं जिस पर प्रेमचंद ने ऐसा ही दिन लिखा है, और पढ़कर सुनाते हैं।",
    en: "He finds the page where Premchand wrote about a day like yours, and reads it aloud.",
    alt: "Munshi ji stands on an open book and reads a page of Patni Se Pati, about a man who is afraid of his boss. A note says that he will ask how the interview went.",
  },
  {
    id: "english",
    said: "Why is he so scared of the sahib?",
    lang: "en",
    hi: "बीच में टोकिए। वे रुकते हैं, समझाते हैं, और उसी लाइन से आगे पढ़ते हैं।",
    en: "Stop him with a doubt. He explains, then picks up from the same line.",
    alt: "The same page. Munshi ji explains in English why he is afraid.",
  },
  {
    id: "tamil",
    said: "இவர் ஏன் பயப்படுகிறார்?",
    lang: "ta",
    hi: "अपनी भाषा में पूछिए। किताब हिंदी की ही रहती है, समझाते वे आपकी भाषा में हैं।",
    en: "Ask in your own language. The book stays in Premchand’s Hindi, and he explains it in yours.",
    alt: "The same page. Munshi ji explains it in Tamil.",
  },
];

/** The book he opens on the desktop. Works without a line of JavaScript. */
export function Book() {
  return (
    <div className={styles.book}>
      <div className={styles.words}>
        <h2>
          <Say
            hi="अपना दिन बताइए। वे किताब खोलेंगे।"
            en="Tell him about your day. He opens the book."
          />
        </h2>
        <p className={styles.lead}>
          <Say
            hi="Mac पर मुंशी जी के पास प्रेमचंद की 77 पूरी कहानियाँ हैं।"
            en="On your Mac, Munshi ji carries 77 of Premchand’s stories, complete."
          />
        </p>
        <fieldset className={styles.moments}>
          <legend>
            <Say hi="उनसे कुछ कहिए" en="Say something to him" />
          </legend>
          {MOMENTS.map(({ id, said, lang, hi, en }, i) => (
            <label key={id}>
              <input
                type="radio"
                name="moment"
                value={id}
                defaultChecked={i === 0}
              />
              <span className={styles.said} lang={lang}>
                {said}
              </span>
              <span className={styles.then}>
                <Say hi={hi} en={en} />
              </span>
            </label>
          ))}
        </fieldset>
        <p className={styles.tomorrow}>
          <Say
            hi="अगले दिन वे पूछते हैं कि इंटरव्यू कैसा रहा, और किताब वहीं से खोलते हैं जहाँ आप रुके थे।"
            en="The next day he asks how the interview went, and opens the book where you stopped."
          />
        </p>
      </div>
      <div className={styles.pages}>
        {MOMENTS.map(({ id, alt }) => (
          // biome-ignore lint/performance/noImgElement: already the right size, and see-through
          <img
            key={id}
            data-moment={id}
            src={`/site/book-${id}.webp`}
            alt={alt}
            width={1580}
            height={1362}
            loading="lazy"
          />
        ))}
      </div>
    </div>
  );
}
