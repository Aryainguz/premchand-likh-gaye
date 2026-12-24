"use client";

import { type ReactNode, useEffect, useState } from "react";
import styles from "./nav.module.css";

/** Pulled up out of the way while reading on, and let down again on the way back. */
export function HangingBoard({ children }: { children: ReactNode }) {
  const [away, setAway] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const follow = () => {
      const now = window.scrollY;
      if (Math.abs(now - last) < 6) return;
      setAway(now > last && now > 120);
      last = now;
    };
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  }, []);

  return (
    <header className={styles.hang} data-away={away}>
      <nav className={styles.board}>{children}</nav>
    </header>
  );
}
