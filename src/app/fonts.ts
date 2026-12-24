import {
  Anek_Devanagari,
  Kalam,
  Rozha_One,
  Tiro_Devanagari_Hindi,
} from "next/font/google";

/** Signboards and headlines: fat, high-contrast letters, like a painted shop sign. */
const sign = Rozha_One({
  weight: "400",
  subsets: ["devanagari", "latin"],
  variable: "--font-sign",
});

/** Everything that is read quickly: buttons, captions, notes. */
const body = Anek_Devanagari({
  subsets: ["devanagari", "latin"],
  variable: "--font-body",
});

/** The visitor's own handwriting, on the postcard. */
const hand = Kalam({
  weight: "400",
  subsets: ["devanagari", "latin"],
  variable: "--font-hand",
});

/** Premchand's own pages. */
const book = Tiro_Devanagari_Hindi({
  weight: "400",
  subsets: ["devanagari", "latin"],
  variable: "--font-book",
  preload: false,
});

export const fontVariables = [sign, body, hand, book]
  .map(({ variable }) => variable)
  .join(" ");
