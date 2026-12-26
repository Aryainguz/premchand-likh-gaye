"use client";

import { useState } from "react";
import { Say } from "@/components/language/say";
import { useLanguage } from "@/components/language/use-language";
import type { Reel } from "@/lib/browser/open-reel";
import { captionFor } from "./caption";
import styles from "./screen.module.css";

/** Instagram takes the video from the phone, but not the words. They go by hand. */
export function CaptionButton({ reel }: { reel: Reel }) {
  const [copied, setCopied] = useState(false);
  const language = useLanguage();
  return (
    <p className={styles.caption}>
      <Say
        hi="इंस्टाग्राम, व्हाट्सऐप और शॉर्ट्स के नाप का वीडियो।"
        en="Sized for Instagram, WhatsApp and Shorts."
      />{" "}
      <button
        type="button"
        onClick={() =>
          navigator.clipboard
            .writeText(captionFor(reel, language))
            .then(() => setCopied(true))
            .catch(() => {})
        }
      >
        {copied ? (
          <Say hi="कैप्शन कॉपी हो गया" en="Caption copied" />
        ) : (
          <Say hi="कैप्शन कॉपी कीजिए" en="Copy a caption" />
        )}
      </button>
    </p>
  );
}
