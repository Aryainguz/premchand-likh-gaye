import { AUTHOR, SITE_NAME, SITE_NAME_HINDI, SITE_URL } from "@/lib/site";
import { romanTitle, STORIES, type StoryId } from "@/lib/stories/catalog";
import { filmOf } from "@/lib/stories/films";

/** What a search engine should know about a page, in schema.org's words. */
export function StructuredData({ data }: { data: object }) {
  const json = JSON.stringify({ "@context": "https://schema.org", ...data });
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: our own data, with "<" escaped
      dangerouslySetInnerHTML={{ __html: json.replace(/</g, "\\u003c") }}
    />
  );
}

export const website = () => ({
  "@type": "WebSite",
  name: SITE_NAME,
  alternateName: [SITE_NAME_HINDI, "Premchand Pehle Hi Likh Gaye"],
  url: SITE_URL,
  inLanguage: ["en", "hi"],
  creator: { "@type": "Person", name: AUTHOR.name, url: AUTHOR.url },
});

export function shortStory(id: StoryId, minutes: number) {
  const { slug, title, year, hook, brief } = STORIES[id];
  const { src, poster, duration } = filmOf(id);
  return {
    "@type": "ShortStory",
    name: title,
    alternateName: romanTitle(id),
    url: `${SITE_URL}/kahani/${slug}`,
    image: `${SITE_URL}/cards/${slug}.jpg`,
    abstract: brief,
    inLanguage: "hi",
    datePublished: String(year),
    timeRequired: `PT${minutes}M`,
    isAccessibleForFree: true,
    author: {
      "@type": "Person",
      name: "मुंशी प्रेमचंद",
      alternateName: "Munshi Premchand",
      sameAs: "https://en.wikipedia.org/wiki/Premchand",
    },
    video: {
      "@type": "VideoObject",
      name: `${title} (${romanTitle(id)}), told by paper puppets`,
      description: hook.en,
      contentUrl: `${SITE_URL}${src}`,
      thumbnailUrl: `${SITE_URL}${poster}`,
      duration: `PT${Math.round(duration)}S`,
      uploadDate: "2026-12-25T00:00:00+05:30",
    },
  };
}
