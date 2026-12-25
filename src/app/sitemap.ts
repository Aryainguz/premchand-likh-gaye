import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { STORIES, STORY_IDS } from "@/lib/stories/catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, priority: 1 },
    ...STORY_IDS.map((id) => ({
      url: `${SITE_URL}/kahani/${STORIES[id].slug}`,
      priority: 0.8,
    })),
  ];
}
