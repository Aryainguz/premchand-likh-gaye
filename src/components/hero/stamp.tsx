"use client";

import { useEffect, useRef } from "react";
import { Say } from "@/components/language/say";
import styles from "./stamp.module.css";

interface StampProps {
  state: "off" | "on" | "reading";
  level: () => number;
  /** Seconds after which the recording stops by itself. */
  longest: number;
  disabled: boolean;
  onPress: () => void;
}

/** The postage stamp is the microphone. */
export function Stamp({
  state,
  level,
  longest,
  disabled,
  onPress,
}: StampProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const latest = useRef({ level, onPress });
  useEffect(() => {
    latest.current = { level, onPress };
  });

  useEffect(() => {
    if (state !== "on") return;
    const began = performance.now();
    let frame = requestAnimationFrame(function follow(now) {
      ref.current?.style.setProperty(
        "--level",
        latest.current.level().toFixed(3),
      );
      ref.current?.style.setProperty(
        "--spent",
        ((now - began) / 1000 / longest).toFixed(3),
      );
      if (now - began > longest * 1000) latest.current.onPress();
      else frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, [state, longest]);

  return (
    <button
      ref={ref}
      type="button"
      className={styles.stamp}
      data-state={state}
      disabled={disabled || state === "reading"}
      aria-pressed={state === "on"}
      onClick={onPress}
    >
      <span className={styles.picture} aria-hidden="true">
        <svg viewBox="0 0 64 64" className={styles.mic} aria-hidden="true">
          <rect x="23" y="8" width="18" height="30" rx="9" />
          <path d="M15 30c0 10 7 17 17 17s17-7 17-17M32 47v9M22 57h20" />
        </svg>
      </span>
      <span className={styles.label}>
        {state === "off" && <Say hi="बोलकर बताइए" en="Say it aloud" />}
        {state === "on" && <Say hi="हो गया, रोकिए" en="Done, stop" />}
        {state === "reading" && <Say hi="लिख रहे हैं…" en="Writing it down…" />}
      </span>
    </button>
  );
}
