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
    ask: ["मुंशी जी असल में कौन हैं?", "Who is Munshi ji, really?"],
    answer: [
      "काग़ज़ की एक कठपुतली। असली प्रेमचंद 1936 में चले गए। कठपुतली के जवाब Sarvam का AI लिखता है, पर वह प्रेमचंद के नाम से वही पंक्ति सुना सकती है जो सच में उनकी किताब में है। हर जवाब इस बात पर जाँचा जाता है।",
      "A paper puppet. The real Premchand died in 1936. Sarvam’s AI writes the puppet’s answers, but it may only quote Premchand with a sentence that really stands in his stories. Every answer is checked for that before you see it.",
    ],
  },
  {
    ask: ["क्या कहानियाँ AI ने लिखी हैं?", "Did AI write the stories?"],
    answer: [
      "नहीं, कहानियाँ प्रेमचंद की हैं। चौदहों रील उनके मूल पाठ से पहले ही बनाई गई हैं। आपके दिन की रील में AI बस आपके दिन पर दो लाइनें लिखता है, और चुनता है कि कौन सी कहानी उससे मिलती है।",
      "No, the stories are Premchand’s. All fourteen reels were made in advance from his original text. For a reel of your own day, AI writes two lines about the day and picks the story that matches it.",
    ],
  },
  {
    ask: [
      "मेरी आवाज़ और चिट्ठी कहाँ जाती है?",
      "Where do my voice and my letter go?",
    ],
    answer: [
      "Sarvam AI के पास, ताकि आवाज़ लिखी जा सके और जवाब बन सके। मुंशी जी को बातें बस इसी टैब में याद रहती हैं। कौन सी कहानियाँ सुनीं, सिर्फ़ यह आपके अपने ब्राउज़र में लिखा रहता है, ताकि वे अगले दिन पूछ सकें। हम अपने पास न चिट्ठी रखते हैं, न आवाज़। वीडियो भी आपके ही फ़ोन में बनता है, इसलिए रील सिर्फ़ आपके पास होती है। Mac ऐप आवाज़ और सवाल सीधे Sarvam को भेजता है। हमारे पास सिर्फ़ एक छोटी लाइन आती है, जैसे “कल इंटरव्यू है, डर लग रहा है”, ताकि सही पन्ना मिल सके। जो बातें वे याद रखते हैं और जहाँ आप रुके थे, वह आपके Mac पर ही रहता है।",
      "To Sarvam AI, to turn your voice into words and to answer you. Munshi ji remembers the conversation only while this tab is open. Your own browser keeps the names of the stories you heard, so that he can ask about them another day. We keep neither the letter nor the voice. The video is made on your own phone, so the reel exists only with you. The Mac app sends your voice and questions straight to Sarvam. We only get one short line, such as “interview tomorrow, afraid”, to look up the right page. What he remembers about you, and where you stopped reading, stays on your Mac.",
    ],
  },
  {
    ask: [
      "क्या चिट्ठी किसी और भाषा में लिख सकते हैं?",
      "Can I write in another language?",
    ],
    answer: [
      "हाँ। हिंदी, বাংলা, தமிழ், తెలుగు, मराठी, ગુજરાતી, ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ, ଓଡ଼ିଆ, اردو या English। यहाँ मुंशी जी सब पढ़ लेते हैं और जवाब हिंदी में देते हैं। Mac पर किताब पढ़ते हुए टोकेंगे, तो वे उसी भाषा में बोलकर समझाते हैं (बस اردو अभी नहीं)।",
      "Yes. हिंदी, বাংলা, தமிழ், తెలుగు, मराठी, ગુજરાતી, ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ, ଓଡ଼ିଆ, اردو or English. Here Munshi ji reads them all and replies in Hindi. On your Mac, when you stop him while he reads the book, he explains it aloud in the language you asked in (all of these except اردو).",
    ],
  },
  {
    ask: ["क्या यह मुफ़्त है?", "Is it free?"],
    answer: [
      "हाँ। बात करने और रील बनाने की एक छोटी सी हद है, ताकि सबकी बारी आए। ज़्यादा बात करनी हो तो Mac ऐप लीजिए, वह आपकी अपनी Sarvam चाबी से चलता है। चौदहों रील और सब कहानियाँ जितनी बार चाहें देखिए, पढ़िए।",
      "Yes. The site has a small limit on talking and making reels, so that everyone gets a turn. If you want to talk more, take the Mac app, which runs on your own Sarvam key. All fourteen reels and every story are yours as often as you like.",
    ],
  },
  {
    ask: ["कहानी याद कैसे रहेगी?", "How does he help me remember a story?"],
    answer: [
      "वे लौटकर पूछते हैं। कहानी सुनने के अगले दिन एक सवाल, सही बताया तो तीन दिन बाद फिर, और फिर सात दिन बाद। भूल गए तो डाँटते नहीं, एक इशारा देते हैं। जो कहानी याद रह जाए, उस पर मुहर लग जाती है।",
      "He comes back and asks. One question the day after a story, another three days after you get it right, and the last one a week later. If you forgot, he gives you a hint, not a scolding. A story you remember gets a stamp on the washing line.",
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
