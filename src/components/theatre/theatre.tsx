"use client";

import { useEffect, useRef } from "react";
import { Say } from "@/components/language/say";
import { useLanguage } from "@/components/language/use-language";
import { Screen } from "./screen";
import { Stop } from "./stop";
import styles from "./theatre.module.css";
import type { Show } from "./use-theatre";
import { Waiting } from "./waiting";

interface TheatreProps {
  show: Show;
  onClose: () => void;
}

/** The curtain falls over the page, and rises again when the reel is ready. */
export function Theatre({ show, onClose }: TheatreProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const language = useLanguage();
  const open = show.step !== "closed";

  useEffect(() => {
    const theatre = dialog.current;
    if (!open || !theatre) return;
    theatre.showModal();
    // Next keeps a page alive after you leave it. A window left open there would
    // block every tap on the page you went to.
    return () => theatre.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className={styles.theatre}
      data-step={show.step}
      aria-label={language === "hi" ? "थिएटर" : "The theatre"}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {show.step === "ready" && <Screen reel={show.reel} onAnother={onClose} />}
      <span className={`${styles.curtain} ${styles.left}`} aria-hidden="true" />
      <span
        className={`${styles.curtain} ${styles.right}`}
        aria-hidden="true"
      />
      <span className={styles.garland} aria-hidden="true" />
      {show.step === "waiting" && <Waiting script={show.script} />}
      {show.step === "stopped" && (
        <Stop reason={show.reason} onClose={onClose} />
      )}
      {open && (
        <button type="button" className={styles.leave} onClick={onClose}>
          <Say hi="बाहर चलिए" en="Leave" />
        </button>
      )}
    </dialog>
  );
}
