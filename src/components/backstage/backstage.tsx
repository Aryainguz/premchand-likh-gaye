import type { ReactNode } from "react";
import { Say } from "@/components/language/say";
import kit from "@/lib/reel/kit.json";
import type { StoryId } from "@/lib/stories/catalog";
import styles from "./backstage.module.css";
import { ExplodedPuppet } from "./exploded-puppet";
import { IN_ENGLISH } from "./in-english";
import { PrismSky } from "./prism-sky";
import trace from "./trace.json";
import { VoiceLine } from "./voice-line";

const { ms, waves, script } = trace;
const total = Object.values(ms).reduce((sum, one) => sum + one, 0);
const seconds = (total / 1000).toFixed(1);

const PARTS = [
  { name: "Saaras", ms: ms.saaras },
  { name: "Prism", ms: ms.prism },
  { name: "105B", ms: ms.writer },
  { name: "Prism", ms: ms.judge },
  { name: "Bulbul", ms: ms.bulbul },
];

/** One real letter, followed through every Sarvam model. The numbers are measured. */
export function Backstage() {
  return (
    <section className={styles.backstage} id="parde-ke-peeche">
      <div className={styles.sky} aria-hidden="true">
        <span className={styles.stars} />
        <span className={styles.moon} />
      </div>

      <div className={styles.intro}>
        <h2>
          <Say
            hi={`चिट्ठी से जवाब तक, ${seconds} सेकंड`}
            en={`From letter to reply in ${seconds} seconds`}
          />
        </h2>
        <p>
          <Say
            hi="पर्दे के पीछे Sarvam के चार मॉडल हैं, और सौ कटे हुए काग़ज़। ये एक असली चिट्ठी का सफ़र है, नापे हुए समय के साथ।"
            en="Backstage there are four Sarvam models and a hundred pieces of paper. This is one real letter’s journey, with the time each step took."
          />
        </p>
        <ol className={styles.clock} aria-label={`${total} ms`}>
          {PARTS.map(({ name, ms }, i) => (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list
              key={i}
              data-who={name}
              style={{ flexGrow: ms }}
            >
              <span>{name}</span>
              <span>{ms} ms</span>
            </li>
          ))}
        </ol>
      </div>

      <ol className={styles.steps}>
        <Step
          name="Saaras"
          hi="सुनता है। आप जैसे बोलते हैं, वैसे ही लिख देता है।"
          en="Listens, and writes down what you said the way you said it."
        >
          <VoiceLine
            src="/backstage/letter.mp3"
            text={trace.heard}
            {...waves.letter}
          />
        </Step>

        <Step
          name="Prism"
          hi={`समझता है। ${trace.odds.length} मोड़ों में से वही चुनता है, जो आपके दिन जैसा है। साथ में जगह, लोग, चीज़ और मूड भी, सब एक ही सवाल में।`}
          en={`Understands. Out of ${trace.odds.length} turning points it picks the one like your day, along with the place, the people, the prop and the mood, all in one call.`}
        >
          <PrismSky odds={trace.odds} winner={script.story as StoryId} />
        </Step>

        <Step
          name="Sarvam 105B"
          hi={`लिखता है। आपके दिन पर एक साथ आठ मज़ाक़, और फिर Prism सबसे सच्चा और मज़ेदार वाला चुनता है। कहानी के शब्द वो नहीं छूता।`}
          en="Writes. Eight jokes about your day at once, in Hindi (put into English here), then Prism picks the truest and funniest. It never touches the words of the story."
        >
          <ul className={styles.drafts}>
            {trace.drafts.map(({ text, chosen }) => (
              <li key={text} data-chosen={chosen}>
                <Say hi={text} en={IN_ENGLISH[text]} />
              </li>
            ))}
          </ul>
        </Step>

        <Step
          name="Bulbul"
          hi="बोलता है। एक आवाज़ आपकी कठपुतली की, एक कहानी सुनाने वाले की।"
          en="Speaks. One voice for your puppet, one for the storyteller."
        >
          <div className={styles.voices}>
            <VoiceLine
              src="/backstage/day.mp3"
              text={script.lines.day.join(" ")}
              {...waves.day}
            />
            <VoiceLine
              src="/backstage/bridge.mp3"
              text={script.lines.bridge}
              {...waves.bridge}
            />
          </div>
        </Step>

        <Step
          name={<Say hi="काग़ज़" en="Paper" />}
          hi={`नाचता है। ${Object.keys(kit).length} कटे हुए काग़ज़, एक सेकंड में बारह तस्वीरें, सब आपके ही फ़ोन में। वीडियो बनाने वाला कोई मॉडल नहीं।`}
          en={`Dances. ${Object.keys(kit).length} cut-outs, twelve pictures a second, all drawn on your own phone. No video model anywhere.`}
        >
          <ExplodedPuppet />
        </Step>
      </ol>
      <span className={styles.hills} aria-hidden="true" />
    </section>
  );
}

interface StepProps {
  name: ReactNode;
  hi: string;
  en: string;
  children: ReactNode;
}

function Step({ name, hi, en, children }: StepProps) {
  return (
    <li className={styles.step}>
      <div className={styles.who}>
        <h3>{name}</h3>
        <p>
          <Say hi={hi} en={en} />
        </p>
      </div>
      <div>{children}</div>
    </li>
  );
}
