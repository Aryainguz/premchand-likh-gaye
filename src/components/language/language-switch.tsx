"use client";

import styles from "./language-switch.module.css";
import { chooseLanguage, useLanguage } from "./use-language";

export function LanguageSwitch() {
  const language = useLanguage();
  const other = language === "hi" ? "en" : "hi";
  return (
    <button
      type="button"
      className={styles.switch}
      onClick={() => chooseLanguage(other)}
      lang={other}
      aria-label={other === "en" ? "Read in English" : "हिंदी में पढ़िए"}
    >
      <span className={styles.card} data-side={language}>
        <span className={styles.face}>EN</span>
        <span className={styles.face}>हिं</span>
      </span>
    </button>
  );
}
