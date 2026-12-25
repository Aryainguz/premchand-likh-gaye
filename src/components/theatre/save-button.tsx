"use client";

import { useEffect, useRef, useState } from "react";
import { Say } from "@/components/language/say";
import { type Language, useLanguage } from "@/components/language/use-language";
import type { Reel } from "@/lib/browser/open-reel";
import styles from "./screen.module.css";

type Saving =
  | { step: "idle" }
  | { step: "drawing"; percent: number }
  | { step: "drawn"; file: File }
  | { step: "failed" };

/** Phones hand the video to WhatsApp or Instagram; computers put it in Downloads. */
const canHandOver = (file: File) =>
  window.matchMedia("(pointer: coarse)").matches &&
  Boolean(navigator.canShare?.({ files: [file] }));

function download(file: File) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

const MESSAGE: Record<Language, string> = {
  hi: "आज जो मेरे साथ हुआ, प्रेमचंद पहले ही लिख गए।",
  en: "What happened to me today, Premchand already wrote it.",
};

async function handOver(file: File, message: string) {
  try {
    await navigator.share({
      files: [file],
      text: `${message} ${window.location.origin}`,
    });
  } catch (error) {
    // Closing the share sheet is not a problem; anything else falls back to a file.
    if (!(error instanceof DOMException && error.name === "AbortError"))
      download(file);
  }
}

interface SaveButtonProps {
  reel: Reel;
  onStart: () => void;
}

export function SaveButton({ reel, onStart }: SaveButtonProps) {
  const [saving, setSaving] = useState<Saving>({ step: "idle" });
  const language = useLanguage();
  const abort = useRef<AbortController>(null);
  useEffect(() => () => abort.current?.abort(), []);

  async function draw() {
    onStart();
    abort.current = new AbortController();
    const { signal } = abort.current;
    setSaving({ step: "drawing", percent: 0 });
    try {
      const { canSave, saveReel } = await import("@/lib/browser/save-reel");
      if (!(await canSave())) throw new Error("No video encoder here");
      const file = await saveReel(
        reel,
        (progress) =>
          setSaving({ step: "drawing", percent: Math.round(progress * 100) }),
        signal,
      );
      setSaving({ step: "drawn", file });
      if (!canHandOver(file)) download(file);
    } catch (error) {
      if (signal.aborted) return;
      console.error("The reel could not be saved", error);
      setSaving({ step: "failed" });
    }
  }

  switch (saving.step) {
    case "drawing":
      return (
        <output
          className={styles.save}
          style={{ "--drawn": `${saving.percent}%` } as React.CSSProperties}
        >
          <Say
            hi={`वीडियो बन रहा है, ${saving.percent}%`}
            en={`Drawing the video, ${saving.percent}%`}
          />
        </output>
      );
    case "drawn":
      return canHandOver(saving.file) ? (
        <button
          type="button"
          className={styles.save}
          onClick={() => handOver(saving.file, MESSAGE[language])}
        >
          <Say hi="तैयार है, भेजिए" en="Ready, share it" />
        </button>
      ) : (
        <button
          type="button"
          className={styles.save}
          onClick={() => download(saving.file)}
        >
          <Say hi="वीडियो आ गया। फिर से लीजिए" en="Saved. Download again" />
        </button>
      );
    case "failed":
      return (
        <p className={styles.sorry} role="alert">
          <Say
            hi="यह ब्राउज़र वीडियो नहीं बना पाया। Chrome या नई Safari में कोशिश कीजिए।"
            en="This browser could not make the video. Try Chrome, or a newer Safari."
          />
        </p>
      );
    default:
      return (
        <button type="button" className={styles.save} onClick={draw}>
          <Say hi="रील सेव कीजिए" en="Save the reel" />
        </button>
      );
  }
}
