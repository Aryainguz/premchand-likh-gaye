"use client";

import { useState } from "react";
import styles from "./sheet.module.css";

/** A word from a hundred years ago. Tap it and its meaning is written in beside it. */
export function HardWord({ word, meaning }: { word: string; meaning: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={styles.word}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {word}
      </button>
      {open && <span className={styles.meaning}> ({meaning})</span>}
    </>
  );
}
