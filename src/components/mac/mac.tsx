import type { ReactNode } from "react";
import { Say } from "@/components/language/say";
import { SITE_URL } from "@/lib/site";
import { Book } from "./book";
import { CopyLine } from "./copy-line";
import { Desktop } from "./desktop";
import styles from "./mac.module.css";

const GUIDE =
  "https://github.com/Aryainguz/premchand-likh-gaye#set-him-up-step-by-step";

const STEPS: { hi: ReactNode; en: ReactNode }[] = [
  {
    hi: "Terminal खोलिए (⌘ और Space दबाकर “Terminal” लिखिए), यह लाइन डालिए और Return दबाइए।",
    en: "Open Terminal (press ⌘ Space and type “Terminal”), paste this line and press Return.",
  },
  {
    hi: "मुंशी जी Dock पर टहलते दिखेंगे। बीच-बीच में प्रेमचंद की पंक्तियाँ सुनाएँगे। इसके लिए कुछ नहीं चाहिए।",
    en: "He appears on your Dock, walks about, and shares a line of Premchand’s now and then. That needs nothing else.",
  },
  {
    hi: (
      <>
        बात करने के लिए <a href="https://dashboard.sarvam.ai">Sarvam की चाबी</a>{" "}
        लीजिए (नए खाते में मुफ़्त क्रेडिट मिलते हैं), मुंशी जी पर क्लिक करके उसे डालिए, और माइक
        की इजाज़त दीजिए। चाबी आपके Mac के Keychain में रहती है।
      </>
    ),
    en: (
      <>
        To talk, get a <a href="https://dashboard.sarvam.ai">Sarvam key</a> (new
        accounts have free credits), click him, paste it, and allow the
        microphone. The key stays in your Mac’s Keychain.
      </>
    ),
  },
];

/** Munshi ji as an app: he moves out of the page and onto the visitor's own desktop. */
export function Mac() {
  return (
    <section id="mac">
      <Book />
      <div className={styles.mac}>
        <div className={styles.words}>
          <h2>
            <Say hi="मुंशी जी को घर ले जाइए" en="Take Munshi ji home" />
          </h2>
          <p className={styles.lead}>
            <Say
              hi="Mac के लिए छोटा सा ऐप। वे आपके Dock पर रहते हैं, आपकी खिड़कियों पर चढ़ते हैं, थके हुए दिन में कुछ अच्छा सुना देते हैं, और कहिए तो किताब खोलकर बैठ जाते हैं।"
              en="A small app for your Mac. He lives on your Dock, climbs onto your windows, says something good on a tired day, and sits down with a book whenever you ask."
            />
          </p>
          <ol className={styles.steps}>
            {STEPS.map(({ hi, en }, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list
              <li key={i}>
                <Say hi={hi} en={en} />
                {i === 0 && (
                  <CopyLine line={`curl -fsSL ${SITE_URL}/munshi.sh | sh`} />
                )}
              </li>
            ))}
          </ol>
          <p className={styles.small}>
            <a href={GUIDE}>
              <Say
                hi="अटक गए? पूरा तरीक़ा यहाँ है"
                en="Stuck? Every step is explained here"
              />
            </a>
          </p>
          <p className={styles.small}>
            <Say
              hi={
                <>
                  macOS 14 या नया चाहिए। Terminal पसंद नहीं?{" "}
                  <a href="/download/Munshi-Ji.zip" download>
                    ऐप डाउनलोड कीजिए
                  </a>
                  , फिर पहली बार System Settings, Privacy & Security में जाकर
                  “Open Anyway” दबाइए। हमारे पास Apple का पैसों वाला खाता नहीं है,
                  इसलिए Mac एक बार पूछता है।
                </>
              }
              en={
                <>
                  Needs macOS 14 or newer. Not a Terminal person?{" "}
                  <a href="/download/Munshi-Ji.zip" download>
                    Download the app
                  </a>
                  , then the first time go to System Settings, Privacy &
                  Security and press “Open Anyway”. We have no paid Apple
                  account, so your Mac asks once.
                </>
              }
            />
          </p>
        </div>
        <Desktop />
      </div>
    </section>
  );
}
