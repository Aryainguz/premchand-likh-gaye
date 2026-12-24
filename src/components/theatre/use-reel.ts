"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { askDirector, Stopped } from "@/lib/browser/ask";
import { openReel, type Reel, setStage } from "@/lib/browser/open-reel";
import type { ReelScript, StopReason } from "@/lib/director/script";

/** Where the evening is: from the letter being posted to the reel being ready. */
export type Show =
  | { step: "closed" }
  | { step: "waiting"; script?: ReelScript }
  | { step: "ready"; reel: Reel }
  | { step: "stopped"; reason: StopReason };

/** The books need to hang long enough to be read, even when everything is fast. */
const READ_THE_BOOKS = 2900;

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export function useReel() {
  const [show, setShow] = useState<Show>({ step: "closed" });
  const running = useRef<AbortController>(null);

  const close = useCallback(() => {
    running.current?.abort();
    running.current = null;
    setShow({ step: "closed" });
  }, []);

  const send = useCallback(async (day: string) => {
    running.current?.abort();
    const abort = new AbortController();
    running.current = abort;
    setShow({ step: "waiting" });
    try {
      let stage: ReturnType<typeof setStage> | undefined;
      let books = Promise.resolve();
      const directions = await askDirector(day, abort.signal, (script) => {
        stage = setStage(script);
        books = wait(READ_THE_BOOKS);
        setShow({ step: "waiting", script });
      });
      if (!stage) throw new Stopped("failed");
      const [reel] = await Promise.all([openReel(directions, stage), books]);
      if (!abort.signal.aborted) setShow({ step: "ready", reel });
    } catch (error) {
      if (abort.signal.aborted) return;
      const known = error instanceof Stopped;
      if (!known) console.error("The reel could not be opened", error);
      setShow({ step: "stopped", reason: known ? error.reason : "failed" });
    }
  }, []);

  useEffect(() => () => running.current?.abort(), []);

  return { show, send, close };
}
