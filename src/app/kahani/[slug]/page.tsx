import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/footer/footer";
import { Afterword } from "@/components/reader/afterword";
import { Cover } from "@/components/reader/cover";
import { Sheet } from "@/components/reader/sheet";
import styles from "@/components/reader/story.module.css";
import { Walk } from "@/components/reader/walk";
import { SITE_URL } from "@/lib/site";
import { STORIES, STORY_IDS, storyBySlug } from "@/lib/stories/catalog";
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
  const { id, title, year, hook } = story;
  return {
    title: `${title}, ${year}`,
    description: `${hook} मुंशी प्रेमचंद की पूरी कहानी पढ़िए, और काग़ज़ की कठपुतलियों वाली उसकी छोटी फ़िल्म देखिए।`,
    openGraph: {
      images: [{ url: `/cards/${story.slug}.jpg`, width: 1200, height: 630 }],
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
