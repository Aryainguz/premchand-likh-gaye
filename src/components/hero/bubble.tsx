"use client";

import { Say } from "@/components/language/say";
import { StoryTitle } from "@/components/language/story-title";
import { knows, PAUSES } from "@/lib/munshi/memory";
import { STORIES, type StoryId } from "@/lib/stories/catalog";
import styles from "./bubble.module.css";
import { useToldStories } from "./use-memory";
import type { Doing, Said } from "./use-munshi";

const TROUBLE = {
  busy: {
    hi: "अभी बहुत लोग आ गए हैं। दस मिनट बाद फिर आइए, या मुझे अपने Mac पर ले जाइए।",
    en: "Too many people are here just now. Come back in ten minutes, or take me home on your Mac.",
  },
  failed: {
    hi: "आपकी बात मुझ तक पहुँची नहीं। एक बार फिर कहिए।",
    en: "I did not catch that. Please say it once more.",
  },
} as const;

interface BubbleProps {
  said?: Said;
  doing: Doing;
  trouble?: keyof typeof TROUBLE;
  onHear: () => void;
  onHush: () => void;
  onAnother: () => void;
  onShare: (said: Said) => void;
  onFilm: (said: Said) => void;
  onDay: (day: string) => void;
  onTomorrow: (story: StoryId) => void;
}

/** What he makes of an answer, and when he will ask again. */
function Remembered({ story }: { story: StoryId }) {
  const times = useToldStories().find((told) => told.story === story)?.right;
  const days = PAUSES[times ?? 0];
  return (
    <p className={styles.remembered}>
      {days ? (
        <Say
          hi={`याद है! ${days} दिन बाद फिर पूछूँगा।`}
          en={`You remember! He will ask again in ${days} days.`}
        />
      ) : (
        <Say
          hi="याद है! यह कहानी अब आपकी हुई।"
          en="You remember! This story is yours now."
        />
      )}
    </p>
  );
}

/** What Munshi ji is saying, and everything that can be done with it. */
export function Bubble({
  said,
  doing,
  trouble,
  onHear,
  onHush,
  onAnother,
  onShare,
  onFilm,
  onDay,
  onTomorrow,
}: BubbleProps) {
  // Nothing to say yet: the page has only just arrived.
  if (!said) return <div className={styles.room} />;

  const { asked, hindi, english, story, line, happened } = said;
  const { told, asking, verdict } = said;
  const thinking = doing === "thinking";
  return (
    <div className={styles.room}>
      <output className={styles.bubble} data-doing={doing}>
        {trouble ? (
          <p className={styles.hindi}>
            <Say {...TROUBLE[trouble]} />
          </p>
        ) : thinking ? (
          <p className={styles.thinking}>
            <Say hi="मुंशी जी सोच रहे हैं" en="Munshi ji is thinking" />
            <i />
            <i />
            <i />
          </p>
        ) : (
          // A new saying is a new bubble, so it pops up again.
          <div key={hindi} className={styles.saying}>
            {asked ? (
              <p className={styles.asked}>{asked}</p>
            ) : (
              <p className={styles.asked}>
                {asking ? (
                  <Say hi="मुंशी जी लौट आए हैं" en="He is back, with a question" />
                ) : (
                  <Say hi="मुंशी जी की एक पंक्ति" en="A line he once wrote" />
                )}
              </p>
            )}
            <p className={styles.hindi} lang="hi">
              {hindi}
            </p>
            {english && (
              <p className={styles.english} lang="en">
                {english}
              </p>
            )}
            {line && (
              <p className={styles.source}>
                <StoryTitle id={line.story} />, {STORIES[line.story].year}
              </p>
            )}
            {story && verdict && knows(verdict) && <Remembered story={story} />}
            <div className={styles.actions}>
              {doing === "speaking" ? (
                <button type="button" onClick={onHush}>
                  <Say hi="रुकिए" en="Stop" />
                </button>
              ) : (
                <button type="button" onClick={onHear}>
                  <Say hi="सुनिए" en="Hear him" />
                </button>
              )}
              {happened && asked && (
                <button
                  type="button"
                  className={styles.strong}
                  onClick={() => onDay(asked)}
                >
                  <Say hi="मेरी रील बनाइए" en="Put my day in a reel" />
                </button>
              )}
              {told && story && (
                <button
                  type="button"
                  className={happened ? undefined : styles.strong}
                  onClick={() => onTomorrow(story)}
                >
                  <Say hi="कल पर चलिए" en="Skip to tomorrow" />
                </button>
              )}
              {!asking && !verdict && (
                <button type="button" onClick={() => onShare(said)}>
                  <Say hi="इसकी रील" en="Share as a reel" />
                </button>
              )}
              {story && (
                <button type="button" onClick={() => onFilm(said)}>
                  {asking ? (
                    <Say hi="याद नहीं, दिखाइए" en="I forgot, show me" />
                  ) : (
                    <Say hi="कहानी देखिए" en="Watch the story" />
                  )}
                </button>
              )}
              {!asked && (
                <button type="button" onClick={onAnother}>
                  {asking ? (
                    <Say hi="अभी नहीं" en="Not now" />
                  ) : (
                    <Say hi="दूसरी पंक्ति" en="Another line" />
                  )}
                </button>
              )}
            </div>
          </div>
        )}
      </output>
    </div>
  );
}
