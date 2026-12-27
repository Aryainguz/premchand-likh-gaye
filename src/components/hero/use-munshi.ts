"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { askMunshi, Stopped } from "@/lib/browser/ask";
import { decode, fetchSound, fromBase64, wakeAudio } from "@/lib/browser/audio";
import { type Speech, speakAloud } from "@/lib/browser/speech";
import { dayOf, dueOn, knows, type Verdict } from "@/lib/munshi/memory";
import { MEMORY, type Silence, type Turn } from "@/lib/munshi/script";
import type { Saying } from "@/lib/reel/saying";
import type { StoryId } from "@/lib/stories/catalog";
import { LINES, type Line, lineFor, voiceOf } from "@/lib/stories/lines";
import { askedAloud, RECALL } from "@/lib/stories/recall";
import { rememberAnswer, rememberTelling, toldStories } from "./use-memory";

/** What is in his speech bubble. */
export interface Said extends Saying {
  /** It was about the visitor's day, so there is a reel in it. */
  happened: boolean;
  /** He told this story just now, so he can be asked to come back tomorrow. */
  told?: boolean;
  /** The story he is asking about. The next message is taken as the answer. */
  asking?: StoryId;
  /** How well the visitor remembered it. */
  verdict?: Verdict;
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

const question = (story: StoryId): Said => ({
  hindi: RECALL[story].hi,
  english: RECALL[story].en,
  story,
  asking: story,
  happened: false,
  voice: () => fetchSound(askedAloud(story)),
});

/** A conversation with Munshi ji. It lives in this tab only; which
 * stories he told is kept in the browser, so that he can ask about them another day.
 */
export function useMunshi(onDanger: () => void) {
  const [said, setSaid] = useState<Said>();
  const [doing, setDoing] = useState<Doing>("listening");
  const [trouble, setTrouble] = useState<Exclude<Silence, "danger">>();
  const past = useRef<Turn[]>([]);
  const heard = useRef<StoryId[]>([]);
  const asking = useRef<StoryId>(undefined);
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
    const now = new Date();
    const due = dueOn(toldStories(), dayOf(now));
    heard.current = toldStories().map(({ story }) => story);
    asking.current = due;
    setSaid(due ? question(due) : quote(lineFor(now)));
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
      const message = {
        words,
        past: past.current,
        heard: heard.current,
        asking: asking.current,
      };
      let answered = false;
      try {
        const recording = askMunshi(message, signal, (answer) => {
          if (signal.aborted) return;
          answered = true;
          const { story, told, verdict } = answer;
          // Whoever has forgotten may try again. Anything else closes the question.
          asking.current = verdict && !knows(verdict) ? story : undefined;
          if (story && verdict) rememberAnswer(story, verdict);
          else if (story && told) rememberTelling(story);
          setSaid({ ...answer, asked: words, voice: () => voice });
          past.current = [
            ...past.current,
            { role: "user" as const, text: words },
            {
              role: "assistant" as const,
              text: `Hindi: ${answer.hindi}\nEnglish: ${answer.english}`,
            },
          ].slice(-MEMORY);
          if (story) heard.current = [...new Set([...heard.current, story])];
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

  /** Tomorrow, without the wait: he comes back and asks about the story. */
  const comeBack = useCallback(
    (story: StoryId) => {
      hush();
      wakeAudio();
      const said = question(story);
      asking.current = story;
      setSaid(said);
      speak(said.voice).catch((error) => console.error("No voice", error));
    },
    [hush, speak],
  );

  const another = useCallback(() => {
    hush();
    asking.current = undefined;
    setSaid((now) => {
      const at = now?.line ? LINES.indexOf(now.line) : 0;
      return quote(LINES[(at + 1) % LINES.length]);
    });
  }, [hush]);

  const level = useCallback(() => speech.current?.level() ?? 0, []);

  return { said, doing, trouble, ask, hear, hush, another, comeBack, level };
}
