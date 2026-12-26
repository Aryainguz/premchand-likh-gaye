import { speak, type Voice } from "@/lib/sarvam";

/** The same voice in answers, in the recorded lines and in the Mac app. */
export const MUNSHI: Voice = {
  speaker: "ratan_hi_latenight_warm",
  pace: 0.78,
};

/** He is telling a story, not reading the news: an empty line is a breath to Bulbul. */
export const unhurried = (hindi: string) =>
  hindi.replace(/([।?!])\s+(?=\S)/g, "$1\n\n");

export const sayAloud = (hindi: string, signal?: AbortSignal) =>
  speak(unhurried(hindi), MUNSHI, signal);
