"use client";

import { type ReactNode, useEffect, useRef } from "react";
import styles from "./shelf.module.css";

const STIFF = 0.05;
const DAMP = 0.9;

/**
 * Everything on the line sways when the line or the page is moved. It is one small
 * spring, pushed by the scrolling and pulled back by its own weight.
 */
export function HangingLine({ children }: { children: ReactNode }) {
  const line = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = line.current;
    if (!list || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    let [angle, speed, frame] = [0, 0, 0];
    let [left, top] = [list.scrollLeft, window.scrollY];

    const swing = () => {
      speed = (speed - angle * STIFF) * DAMP;
      angle += speed;
      list.style.setProperty("--sway", `${angle.toFixed(2)}deg`);
      const still = Math.abs(speed) < 0.01 && Math.abs(angle) < 0.02;
      frame = still ? 0 : requestAnimationFrame(swing);
    };
    const push = () => {
      const moved =
        (list.scrollLeft - left) * 0.02 + (window.scrollY - top) * 0.006;
      [left, top] = [list.scrollLeft, window.scrollY];
      speed = Math.max(-1.6, Math.min(1.6, speed + moved));
      frame ||= requestAnimationFrame(swing);
    };
    list.addEventListener("scroll", push, { passive: true });
    window.addEventListener("scroll", push, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      list.removeEventListener("scroll", push);
      window.removeEventListener("scroll", push);
    };
  }, []);

  return (
    <ul ref={line} className={styles.line}>
      {children}
    </ul>
  );
}
