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
  document.documentElement.dataset.lang === "hi" ? "hi" : "en";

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
  useSyncExternalStore(subscribe, current, (): Language => "en");

/** Runs before the first paint, so a reader of Hindi never sees English flash by. */
export const REMEMBER_LANGUAGE = `try{if(localStorage.getItem("${KEY}")==="hi"){document.documentElement.dataset.lang="hi";document.documentElement.lang="hi"}}catch{}`;
