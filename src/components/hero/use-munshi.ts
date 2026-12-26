"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { askMunshi, Stopped } from "@/lib/browser/ask";
import { decode, fetchSound, fromBase64, wakeAudio } from "@/lib/browser/audio";
import { type Speech, speakAloud } from "@/lib/browser/speech";
import { MEMORY, type Silence, type Turn } from "@/lib/munshi/script";
import type { Saying } from "@/lib/reel/saying";
import type { StoryId } from "@/lib/stories/catalog";
import { LINES, type Line, lineFor, voiceOf } from "@/lib/stories/lines";

/** What is in his speech bubble. */
export interface Said extends Saying {
  /** It was about the visitor's day, so there is a reel in it. */
  happened: boolean;
  /** His recording of it. For an answer it is still on its way at first. */
  voice: () => Promise<Float32Array<ArrayBuffer>>;
}

export type Doing = "listening" | "thinking" | "speaking";

const quote = (line: Line): Said => ({
  hindi: line.hi,
  english: line.en,
  story: line.story,
  line,
  happened: false,
  voice: () => fetchSound(voiceOf(line)),
});

/** A conversation with Munshi ji. It lives in this tab only, and nowhere else. */
export function useMunshi(onDanger: () => void) {
  const [said, setSaid] = useState<Said>();
  const [doing, setDoing] = useState<Doing>("listening");
  const [trouble, setTrouble] = useState<Exclude<Silence, "danger">>();
  const past = useRef<Turn[]>([]);
  const heard = useRef<StoryId[]>([]);
  const speech = useRef<Speech>(null);
  const running = useRef<AbortController>(null);

  /** Everything he was doing stops, because something new begins. */
  const hush = useCallback(() => {
    running.current?.abort();
    running.current = new AbortController();
    speech.current?.stop();
    speech.current = null;
    setDoing("listening");
    setTrouble(undefined);
    return running.current.signal;
  }, []);

  // The day is only known in the browser: the page itself is built once for everyone.
  useEffect(() => {
    setSaid(quote(lineFor(new Date())));
    return () => {
      running.current?.abort();
      speech.current?.stop();
    };
  }, []);

  const speak = useCallback(async (voice: Said["voice"]) => {
    const signal = running.current?.signal;
    const samples = await voice();
    if (signal?.aborted) return;
    setDoing("speaking");
    speech.current = speakAloud(samples, () => {
      speech.current = null;
      setDoing("listening");
    });
  }, []);

  /** Resolves to true when he has answered. */
  const ask = useCallback(
    async (words: string) => {
      const signal = hush();
      wakeAudio();
      setDoing("thinking");
      const message = { words, past: past.current, heard: heard.current };
      let answered = false;
      try {
        const recording = askMunshi(message, signal, (answer) => {
          if (signal.aborted) return;
          answered = true;
          setSaid({ ...answer, asked: words, voice: () => voice });
          past.current = [
            ...past.current,
            { role: "user" as const, text: words },
            {
              role: "assistant" as const,
              text: `Hindi: ${answer.hindi}\nEnglish: ${answer.english}`,
            },
          ].slice(-MEMORY);
          if (answer.story)
            heard.current = [...new Set([...heard.current, answer.story])];
        });
        const voice = recording.then(fromBase64).then(decode);
        await speak(() => voice);
      } catch (error) {
        if (signal.aborted) return answered;
        setDoing("listening");
        const reason = error instanceof Stopped ? error.reason : "failed";
        if (reason === "danger") onDanger();
        else if (!answered) setTrouble(reason === "busy" ? "busy" : "failed");
        if (!(error instanceof Stopped)) console.error("No answer", error);
      }
      return answered;
    },
    [hush, onDanger, speak],
  );

  const hear = useCallback(() => {
    if (!said) return;
    hush();
    wakeAudio();
    speak(said.voice).catch((error) => console.error("No voice", error));
  }, [hush, said, speak]);

  const another = useCallback(() => {
    hush();
    setSaid((now) => {
      const at = now?.line ? LINES.indexOf(now.line) : 0;
      return quote(LINES[(at + 1) % LINES.length]);
    });
  }, [hush]);

  const level = useCallback(() => speech.current?.level() ?? 0, []);

  return { said, doing, trouble, ask, hear, hush, another, level };
}
