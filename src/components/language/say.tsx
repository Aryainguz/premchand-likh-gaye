import type { ReactNode } from "react";

/** The same thing in Hindi and in English. CSS shows the one the reader has chosen. */
export function Say({ hi, en }: { hi: ReactNode; en: ReactNode }) {
  return (
    <>
      <span lang="hi" data-say="hi">
        {hi}
      </span>
      <span lang="en" data-say="en">
        {en}
      </span>
    </>
  );
}
