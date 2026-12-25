import { Fragment } from "react";
import { Face } from "@/components/paper/face";
import { STORIES, type StoryId } from "@/lib/stories/catalog";
import type { Paragraph, StoryText } from "@/lib/stories/text";
import { HardWord } from "./hard-word";
import styles from "./sheet.module.css";

/** Premchand's own words, start to finish. */
export function Sheet({ id, text }: { id: StoryId; text: StoryText }) {
  return (
    <article className={styles.sheet} id="kahani" lang="hi">
      <p className={styles.help}>जिस शब्द के नीचे बिंदियाँ हैं, उसे छूकर मतलब देखिए।</p>
      {text.parts.map((part) => (
        <section key={part[0].id} className={styles.part}>
          {part.map((paragraph) => (
            <Fragment key={paragraph.id}>
              {paragraph.stop && (
                <p className={styles.stop}>
                  <Face
                    who={STORIES[id].puppet}
                    mood="shocked"
                    className={styles.face}
                  />
                  फ़िल्म यहीं रुकती है, और आप बोल पड़ते हैं।
                </p>
              )}
              <Lines spans={paragraph.spans} />
            </Fragment>
          ))}
        </section>
      ))}
    </article>
  );
}

function Lines({ spans }: Pick<Paragraph, "spans">) {
  return (
    <p>
      {spans.map((span) =>
        typeof span === "string" ? (
          span
        ) : (
          <HardWord key={span.word} {...span} />
        ),
      )}
    </p>
  );
}
