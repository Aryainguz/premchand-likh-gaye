"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { askDirector, Stopped } from "@/lib/browser/ask";
import { wakeAudio } from "@/lib/browser/audio";
import { openDay, type Reel, setStage } from "@/lib/browser/open-reel";
import type { ReelScript, StopReason } from "@/lib/director/script";

/** Where the evening is: from the curtain falling to the reel being ready. */
export type Show =
  | { step: "closed" }
  /** The curtain is down for a moment, with nothing to wait for. */
  | { step: "opening" }
  /** A letter is on its way, and the story is not known until `script` is there. */
  | { step: "waiting"; script?: ReelScript }
  | { step: "ready"; reel: Reel }
  | { step: "stopped"; reason: StopReason };

/** The books need to hang long enough to be read, even when everything is fast. */
const READ_THE_BOOKS = 2900;
/** The curtains need this long to meet. */
const CURTAIN = 900;

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

type Open = (
  signal: AbortSignal,
  onScript: (script: ReelScript) => void,
) => Promise<Reel>;

/** From a day in someone's life to a reel: the director, the voices, the stage. */
const directed =
  (day: string): Open =>
  async (signal, onScript) => {
    let stage: ReturnType<typeof setStage> | undefined;
    let books = Promise.resolve();
    const directions = await askDirector(day, signal, (script) => {
      stage = setStage(script);
      books = wait(READ_THE_BOOKS);
      onScript(script);
    });
    if (!stage) throw new Stopped("failed");
    const [reel] = await Promise.all([openDay(directions, stage), books]);
    return reel;
  };

export function useTheatre() {
  const [show, setShow] = useState<Show>({ step: "closed" });
  const running = useRef<AbortController>(null);

  const close = useCallback(() => {
    running.current?.abort();
    running.current = null;
    setShow({ step: "closed" });
  }, []);

  const run = useCallback(async (first: Show, open: Open) => {
    // Sound may only start from a tap, and this still is one.
    wakeAudio();
    running.current?.abort();
    const abort = new AbortController();
    running.current = abort;
    setShow(first);
    try {
      const [reel] = await Promise.all([
        open(abort.signal, (script) => setShow({ step: "waiting", script })),
        wait(CURTAIN),
      ]);
      if (!abort.signal.aborted) setShow({ step: "ready", reel });
    } catch (error) {
      if (abort.signal.aborted) return;
      const known = error instanceof Stopped;
      if (!known) console.error("The reel could not be opened", error);
      setShow({ step: "stopped", reason: known ? error.reason : "failed" });
    }
  }, []);

  /** Posts the visitor's day, and shows the reel that comes back. */
  const direct = useCallback(
    (day: string) => run({ step: "waiting" }, directed(day)),
    [run],
  );
  /** Shows a reel that needs nobody's help. */
  const play = useCallback(
    (open: () => Promise<Reel>) => run({ step: "opening" }, open),
    [run],
  );
  /** Somebody needs a helpline, not a theatre. */
  const care = useCallback(
    () => setShow({ step: "stopped", reason: "danger" }),
    [],
  );

  useEffect(() => () => running.current?.abort(), []);

  return { show, direct, play, care, close };
}
