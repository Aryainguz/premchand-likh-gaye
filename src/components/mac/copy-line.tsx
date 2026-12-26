"use client";

import { useState } from "react";
import { Say } from "@/components/language/say";
import styles from "./mac.module.css";

/** One line for the Terminal, and a button that copies it. */
export function CopyLine({ line }: { line: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className={styles.command}>
      <code>{line}</code>
      <button
        type="button"
        onClick={() =>
          navigator.clipboard
            .writeText(line)
            .then(() => setCopied(true))
            .catch(() => {})
        }
      >
        {copied ? <Say hi="हो गया" en="Copied" /> : <Say hi="कॉपी" en="Copy" />}
      </button>
    </span>
  );
}
