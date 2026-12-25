import type { ReactNode } from "react";
import { Say } from "@/components/language/say";
import { Face } from "@/components/paper/face";
import { REPO_URL } from "@/lib/site";
import styles from "./questions.module.css";

interface Question {
  ask: [hi: string, en: string];
  answer: [hi: ReactNode, en: ReactNode];
}

const QUESTIONS: Question[] = [
  {
    ask: ["क्या कहानी AI ने लिखी है?", "Did AI write the story?"],
    answer: [
      "नहीं, कहानी प्रेमचंद की है। रील में जो सुनते हैं, वो उनके मूल पाठ से पहले ही तैयार किया गया है। AI आपके आने पर बस दो काम करता है: आपके दिन पर दो लाइनें लिखता है, और चुनता है कि कौन सी कहानी उससे मिलती है।",
      "No, the story is Premchand’s. What you hear in the reel was prepared in advance from his original text. When you arrive, AI does only two things: it writes two lines about your day, and it picks the story that matches.",
    ],
  },
  {
    ask: [
      "मेरी आवाज़ और चिट्ठी कहाँ जाती है?",
      "Where do my voice and my letter go?",
    ],
    answer: [
      "Sarvam AI के पास, ताकि आवाज़ लिखी जा सके और कहानी चुनी जा सके। हम अपने पास न चिट्ठी रखते हैं, न आवाज़। वीडियो भी आपके ही फ़ोन में बनता है, इसलिए रील सिर्फ़ आपके पास होती है।",
      "To Sarvam AI, to turn your voice into words and to pick the story. We keep neither the letter nor the voice. The video is made on your own phone, so the reel exists only with you.",
    ],
  },
  {
    ask: [
      "क्या चिट्ठी किसी और भाषा में लिख सकते हैं?",
      "Can I write in another language?",
    ],
    answer: [
      "हाँ। हिंदी, বাংলা, தமிழ், తెలుగు, मराठी, ગુજરાતી, ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ, ଓଡ଼ିଆ, اردو या English। मुंशी जी सब पढ़ लेते हैं, पर जवाब हिंदी में देते हैं।",
      "Yes. हिंदी, বাংলা, தமிழ், తెలుగు, मराठी, ગુજરાતી, ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ, ଓଡ଼ିଆ, اردو or English. Munshi ji reads them all, but he replies in Hindi.",
    ],
  },
  {
    ask: ["सिर्फ़ प्रेमचंद ही क्यों?", "Why only Premchand?"],
    answer: [
      "क्योंकि उनके लोग राजा या परी नहीं हैं। कर्ज़ में डूबा किसान, फ़ेल होता बड़ा भाई, भूखी काकी, रिश्वत ठुकराता दारोग़ा। सौ साल में उनके कपड़े बदले हैं, दिन नहीं।",
      "Because his people are not kings or fairies. A farmer in debt, a big brother who keeps failing, a hungry old aunt, an officer who turns down a bribe. In a hundred years their clothes have changed. Their days have not.",
    ],
  },
  {
    ask: ["क्या मैं रील कहीं भी डाल सकता हूँ?", "Can I post my reel anywhere?"],
    answer: [
      "बिल्कुल। इंस्टाग्राम, यूट्यूब, व्हाट्सऐप, जहाँ मन हो। प्रेमचंद की कहानियाँ भारत में सबकी हैं, उन पर अब कोई कॉपीराइट नहीं।",
      "Of course. Instagram, YouTube, WhatsApp, wherever you like. Premchand’s stories belong to everyone in India now; their copyright has ended.",
    ],
  },
  {
    ask: ["इसका कोड देख सकते हैं?", "Can I see the code?"],
    answer: [
      <>
        हाँ, सब <a href={REPO_URL}>GitHub पर खुला है</a>। काग़ज़ के पुतले, संगीत, थिएटर,
        सब।
      </>,
      <>
        Yes, all of it is <a href={REPO_URL}>open on GitHub</a>: the paper
        puppets, the music, the theatre.
      </>,
    ],
  },
];

export function Questions() {
  return (
    <section className={styles.questions} id="sawaal">
      <div className={styles.asker}>
        <h2>
          <Say hi="पूछिए, डाँट नहीं पड़ेगी" en="Go on, ask" />
        </h2>
        <Face who="bhaisahab" mood="proud" className={styles.face} />
      </div>
      <div className={styles.list}>
        {QUESTIONS.map(({ ask, answer }) => (
          <details key={ask[1]} name="question" className={styles.question}>
            <summary>
              <Say hi={ask[0]} en={ask[1]} />
              <span className={styles.sign} aria-hidden="true" />
            </summary>
            <p>
              <Say hi={answer[0]} en={answer[1]} />
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
