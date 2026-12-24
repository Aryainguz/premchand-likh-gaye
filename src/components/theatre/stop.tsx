"use client";

import { Say } from "@/components/language/say";
import type { StopReason } from "@/lib/director/script";
import styles from "./stop.module.css";

const MESSAGES = {
  unclear: {
    hi: [
      "चिट्ठी में दिन नहीं मिला",
      "बस एक बात लिखिए, जो आज हुई। जैसे: “ऑटो वाले ने छुट्टे नहीं दिए।”",
    ],
    en: [
      "There was no day in the letter",
      "Write one thing that happened today. For example: “The auto driver had no change.”",
    ],
  },
  busy: {
    hi: [
      "डाकघर में भीड़ है",
      "एक साथ बहुत सी चिट्ठियाँ आ गई हैं। दस मिनट बाद फिर भेजिए।",
    ],
    en: [
      "The post office is crowded",
      "Too many letters came in at once. Send yours again in ten minutes.",
    ],
  },
  failed: {
    hi: ["चिट्ठी रास्ते में अटक गई", "आपका लिखा वहीं कार्ड पर है। एक बार फिर भेजिए।"],
    en: [
      "The letter got stuck on the way",
      "What you wrote is still on the card. Send it once more.",
    ],
  },
} as const;

interface StopProps {
  reason: StopReason;
  onClose: () => void;
}

export function Stop({ reason, onClose }: StopProps) {
  if (reason === "danger") return <Care onClose={onClose} />;
  const { hi, en } = MESSAGES[reason];
  return (
    <div className={styles.sheet} role="alert">
      <h2>
        <Say hi={hi[0]} en={en[0]} />
      </h2>
      <p>
        <Say hi={hi[1]} en={en[1]} />
      </p>
      <button type="button" className={styles.back} onClick={onClose}>
        <Say hi="कार्ड पर लौटिए" en="Back to the card" />
      </button>
    </div>
  );
}

/** No theatre, no jokes. Only a number that someone answers. */
function Care({ onClose }: { onClose: () => void }) {
  return (
    <div className={styles.sheet} role="alert">
      <h2>
        <Say hi="ये बात रील से बड़ी है" en="This matters more than a reel" />
      </h2>
      <p>
        <Say
          hi="आप जो झेल रहे हैं, उसे अकेले मत झेलिए। टेली-मानस पर अभी कोई आपसे बात करेगा: मुफ़्त, दिन-रात, आपकी भाषा में।"
          en="You do not have to carry this alone. Someone at Tele-MANAS will talk to you right now: free, day and night, in your language."
        />
      </p>
      <a className={styles.call} href="tel:14416">
        <Say hi="14416 पर फ़ोन कीजिए" en="Call 14416" />
      </a>
      <p>
        <Say
          hi={
            <>
              जान का ख़तरा हो, तो तुरंत <a href="tel:112">112</a> पर।
            </>
          }
          en={
            <>
              If your life is in danger, call <a href="tel:112">112</a> now.
            </>
          }
        />
      </p>
      <button type="button" className={styles.quiet} onClick={onClose}>
        <Say hi="लौट चलिए" en="Go back" />
      </button>
    </div>
  );
}
