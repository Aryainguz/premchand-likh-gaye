import type { Language } from "@/components/language/use-language";
import type { Reel } from "@/lib/browser/open-reel";
import { romanTitle, STORIES, type StoryId } from "@/lib/stories/catalog";

const TAGS = "#Premchand #HindiSahitya #HindiKahani #Reels";

const DAY: Record<Language, string> = {
  hi: "आज जो मेरे साथ हुआ, प्रेमचंद पहले ही लिख गए।",
  en: "What happened to me today, Premchand already wrote it.",
};
const FILM: Record<Language, (story: StoryId) => string> = {
  hi: (id) =>
    `${STORIES[id].hook.hi} प्रेमचंद की “${STORIES[id].title}”, ${STORIES[id].year}।`,
  en: (id) =>
    `${STORIES[id].hook.en} “${romanTitle(id)}” by Premchand, ${STORIES[id].year}.`,
};

function words(reel: Reel, language: Language) {
  if (reel.kind === "day") return DAY[language];
  if (reel.kind === "film") return FILM[language](reel.story);
  const { line, hindi } = reel.saying;
  // Only Premchand's own sentences carry his name.
  return line
    ? `“${line.hi}”\nप्रेमचंद, ${STORIES[line.story].title} (${STORIES[line.story].year})`
    : `मुंशी जी की कठपुतली: “${hindi}”`;
}

/** What to write under the reel where it is posted. */
export const captionFor = (reel: Reel, language: Language) =>
  `${words(reel, language)}\n${window.location.origin}\n${TAGS}`;
