import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/footer/footer";
import { Afterword } from "@/components/reader/afterword";
import { Cover } from "@/components/reader/cover";
import { Sheet } from "@/components/reader/sheet";
import styles from "@/components/reader/story.module.css";
import { Walk } from "@/components/reader/walk";
import { StructuredData, shortStory } from "@/components/structured-data";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import {
  romanTitle,
  STORIES,
  STORY_IDS,
  storyBySlug,
} from "@/lib/stories/catalog";
import { filmOf } from "@/lib/stories/films";
import { readStory } from "@/lib/stories/text";

/** Every story is built ahead of time, and there is nothing to show before it. */
export const instant = false;

export const generateStaticParams = () =>
  STORY_IDS.map((id) => ({ slug: STORIES[id].slug }));

export async function generateMetadata({
  params,
}: PageProps<"/kahani/[slug]">): Promise<Metadata> {
  const story = storyBySlug((await params).slug);
  if (!story) return {};
  const { id, slug, title, year, hook } = story;
  const name = `${romanTitle(id)} (${title})`;
  const page = `/kahani/${slug}`;
  const card = {
    url: `/cards/${slug}.jpg`,
    width: 1200,
    height: 630,
    alt: `${name} by Munshi Premchand, ${year}: ${hook.en}`,
  };
  return {
    title: `${name}, the full story by Premchand`,
    description: `${hook.en} Read Munshi Premchand’s ${year} story in full, in Hindi, with old words explained on a tap, and watch its short film with paper puppets.`,
    alternates: { canonical: page },
    openGraph: {
      siteName: SITE_NAME,
      locale: "en_IN",
      type: "article",
      url: page,
      images: [card],
      videos: [`${SITE_URL}${filmOf(id).src}`],
    },
  };
}

export default async function StoryPage({
  params,
}: PageProps<"/kahani/[slug]">) {
  const story = storyBySlug((await params).slug);
  if (!story) notFound();
  const text = readStory(story.id);
  return (
    <>
      <StructuredData data={shortStory(story.id, text.minutes)} />
      <main className={styles.story} data-story={story.id}>
        <Cover id={story.id} minutes={text.minutes} />
        <Sheet id={story.id} text={text} />
        <Afterword id={story.id} />
        <Walk id={story.id} />
      </main>
      <Footer />
    </>
  );
}
