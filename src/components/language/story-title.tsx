import { romanTitle, STORIES, type StoryId } from "@/lib/stories/catalog";
import { Say } from "./say";

/** A story's name, in the letters the reader is reading. */
export const StoryTitle = ({ id }: { id: StoryId }) => (
  <Say hi={STORIES[id].title} en={romanTitle(id)} />
);
