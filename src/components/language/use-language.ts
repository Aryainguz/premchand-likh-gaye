"use client";

import { useSyncExternalStore } from "react";

export type Language = "hi" | "en";

const KEY = "language";
const CHANGED = "languagechosen";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

const current = (): Language =>
  document.documentElement.dataset.lang === "en" ? "en" : "hi";

export function chooseLanguage(language: Language) {
  document.documentElement.dataset.lang = language;
  document.documentElement.lang = language;
  try {
    localStorage.setItem(KEY, language);
  } catch {
    // Private windows may refuse; the choice then lasts for this page only.
  }
  window.dispatchEvent(new Event(CHANGED));
}

export const useLanguage = () =>
  useSyncExternalStore(subscribe, current, (): Language => "hi");

/** Runs before the first paint, so a reader of English never sees Hindi flash by. */
export const REMEMBER_LANGUAGE = `try{if(localStorage.getItem("${KEY}")==="en"){document.documentElement.dataset.lang="en";document.documentElement.lang="en"}}catch{}`;
