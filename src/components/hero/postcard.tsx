"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Say } from "@/components/language/say";
import { type Language, useLanguage } from "@/components/language/use-language";
import { askSaaras } from "@/lib/browser/ask";
import {
  LONGEST_RECORDING,
  type Recording,
  record,
  whyNoMicrophone,
} from "@/lib/browser/microphone";
import { DAY_LIMIT } from "@/lib/day";
import { WORDS_LIMIT } from "@/lib/munshi/script";
import styles from "./postcard.module.css";
import { Stamp } from "./stamp";

/** Any language may be posted, so each list has a few others in it. */
const EXAMPLES: Record<Language, string[]> = {
  en: [
    "Salary came today. By evening it was gone.",
    "भाई ने फिर लेक्चर दिया, ख़ुद तीन सब्जेक्ट में फ़ेल है।",
    "Boss said on Friday night, it’s just a small task.",
    "দিদার জন্য প্রথম মাইনে দিয়ে চশমা কিনলাম।",
    "Dost ne udhaar liya, ab phone nahi uthata.",
  ],
  hi: [
    "आज सैलरी आई, और शाम तक चली भी गई।",
    "भाई ने फिर लेक्चर दिया, ख़ुद तीन सब्जेक्ट में फ़ेल है।",
    "দিদার জন্য প্রথম মাইনে দিয়ে চশমা কিনলাম।",
    "बॉस ने शुक्रवार रात को बोला, बस छोटा सा काम है।",
    "இன்று சம்பளம் வந்தது, மாலைக்குள் போய்விட்டது.",
  ],
};
const ANSWER: Record<Language, string> = {
  en: "Because… (say it aloud, or write it)",
  hi: "क्योंकि… (बोलकर या लिखकर बताइए)",
};
const LISTENING: Record<Language, string> = {
  en: "Listening…",
  hi: "सुन रहे हैं…",
};

const NOTES = {
  denied: {
    hi: "माइक की इजाज़त नहीं है। ब्राउज़र की सेटिंग में दीजिए, या लिखकर बताइए।",
    en: "The microphone is blocked. Allow it in your browser settings, or write it instead.",
  },
  inApp: {
    hi: "इस ऐप के अंदर माइक नहीं चलता। Chrome या Safari में खोलिए, या लिखकर बताइए।",
    en: "The microphone does not work inside this app. Open the page in Chrome or Safari, or write it instead.",
  },
  unavailable: {
    hi: "माइक चालू नहीं हुआ। फिर से दबाइए, या लिखकर बताइए।",
    en: "The microphone did not start. Tap it again, or write it instead.",
  },
  silent: {
    hi: "कुछ सुनाई नहीं दिया। थोड़ा पास आकर फिर बोलिए।",
    en: "Nothing was heard. Come a little closer and try again.",
  },
  failed: {
    hi: "आवाज़ पहुँच नहीं पाई। फिर से बोलिए, या लिखकर बताइए।",
    en: "Your voice did not get through. Try again, or write it.",
  },
} as const;

interface PostcardProps {
  /** A letter has just left for the theatre. */
  sent: boolean;
  thinking: boolean;
  /** He has just asked a question about a story. */
  answering: boolean;
  /** Resolves to true once he has answered, and the card can be wiped clean. */
  onAsk: (words: string) => Promise<boolean>;
  onDay: (day: string) => void;
  /** Gives Munshi ji something to listen to, and undefined when it is over. */
  onListening: (level?: () => number) => void;
}

/** The Mac app sends people here with their day already written in the address. */
const FROM_THE_MAC = "#din=";

export function Postcard({
  sent,
  thinking,
  answering,
  onAsk,
  onDay,
  onListening,
}: PostcardProps) {
  const field = useId();
  const language = useLanguage();
  const examples = EXAMPLES[language];
  const [day, setDay] = useState("");
  const [example, setExample] = useState(0);
  const [mic, setMic] = useState<"off" | "on" | "reading">("off");
  const [note, setNote] = useState<keyof typeof NOTES>();
  const recording = useRef<Recording>(null);
  const text = useRef<HTMLTextAreaElement>(null);
  const written = day.trim().length;
  const free = !sent && !thinking && mic === "off";

  useEffect(() => {
    const change = setInterval(() => setExample((shown) => shown + 1), 3600);
    return () => clearInterval(change);
  }, []);

  useEffect(() => () => recording.current?.cancel(), []);

  useEffect(() => {
    const { hash } = window.location;
    if (!hash.startsWith(FROM_THE_MAC)) return;
    // The browser keeps the part after "#" to itself: no server sees these words.
    window.history.replaceState(null, "", window.location.pathname);
    try {
      const words = decodeURIComponent(hash.slice(FROM_THE_MAC.length));
      setDay(words.slice(0, DAY_LIMIT.max));
    } catch {
      return;
    }
    text.current?.focus();
  }, []);

  async function ask() {
    if (written < WORDS_LIMIT.min || !free) return;
    const words = day.trim();
    if (await onAsk(words)) setDay((now) => (now.trim() === words ? "" : now));
  }

  async function startListening() {
    setNote(undefined);
    try {
      recording.current = await record();
    } catch (error) {
      setNote(whyNoMicrophone(error));
      return;
    }
    setMic("on");
    onListening(recording.current.level);
  }

  async function stopListening() {
    const tape = recording.current;
    recording.current = null;
    onListening();
    if (!tape) return;
    setMic("reading");
    try {
      const words = await askSaaras(
        await tape.stop(),
        AbortSignal.timeout(20_000),
      );
      if (words.trim()) setDay(words.trim().slice(0, DAY_LIMIT.max));
      else setNote("silent");
    } catch {
      setNote("failed");
    }
    setMic("off");
    text.current?.focus();
  }

  return (
    <form
      className={styles.card}
      data-sent={sent}
      onSubmit={(event) => {
        event.preventDefault();
        void ask();
      }}
    >
      <div className={styles.letter}>
        <label className={styles.greeting} htmlFor={field}>
          <Say hi="प्रिय मुंशी जी," en="Dear Munshi ji," />
        </label>
        <textarea
          ref={text}
          id={field}
          className={styles.lines}
          rows={3}
          maxLength={DAY_LIMIT.max}
          value={day}
          placeholder={
            mic === "on"
              ? LISTENING[language]
              : answering
                ? ANSWER[language]
                : examples[example % examples.length]
          }
          onChange={(event) => setDay(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey) return;
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }}
        />
      </div>

      <div className={styles.address}>
        <Stamp
          state={mic}
          level={() => recording.current?.level() ?? 0}
          longest={LONGEST_RECORDING}
          disabled={sent || thinking}
          onPress={mic === "on" ? stopListening : startListening}
        />
        <p className={styles.to} lang="hi">
          <span>मुंशी प्रेमचंद</span>
          <span>गाँव लमही</span>
          <span>बनारस</span>
        </p>
      </div>

      <div className={styles.foot}>
        <output className={styles.note}>{note && NOTES[note][language]}</output>
        <button
          type="button"
          className={styles.reel}
          disabled={written < DAY_LIMIT.min || !free}
          onClick={() => onDay(day.trim())}
        >
          <Say hi="मेरी रील बनाइए" en="Make my reel" />
        </button>
        <button
          type="submit"
          className={styles.post}
          disabled={written < WORDS_LIMIT.min || !free}
        >
          <Say hi="मुंशी जी से कहिए" en="Ask Munshi ji" />
        </button>
      </div>
    </form>
  );
}
