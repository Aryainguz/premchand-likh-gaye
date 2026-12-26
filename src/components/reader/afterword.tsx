import Link from "next/link";
import { Say } from "@/components/language/say";
import { StoryTitle } from "@/components/language/story-title";
import { REPO_URL } from "@/lib/site";
import { STORIES, STORY_IDS, type StoryId } from "@/lib/stories/catalog";
import styles from "./sheet.module.css";

/** Which volume of Hindikosh's Mansarovar a story was taken from. */
const VOLUME: Partial<Record<StoryId, number>> = {
  poos: 1,
  idgah: 1,
  nasha: 1,
  bail: 2,
  panch: 7,
  kaki: 8,
  daroga: 8,
  pariksha: 8,
};
/** The rest come from the pages of Hindi Wikisource. */
const PAGE: Partial<Record<StoryId, string>> = {
  bhai: "विषयसूची:मानसरोवर_१.pdf",
  shatranj: "प्रेम-द्वादशी/१०_शतरंज_के_खिलाड़ी",
  gehun: "प्रेमचंद_की_सर्वश्रेष्ठ_कहानियां/सवा_सेर_गेहूँ",
  beti: "प्रेम-द्वादशी/५_बड़े_घर_की_बेटी",
  gulli: "प्रेमचंद_की_सर्वश्रेष्ठ_कहानियां/गुल्ली-डण्डा",
  mantra: "पाँच_फूल/⁠मंत्र",
};

/** What to do with a finished story: write to Premchand, or open the next one. */
export function Afterword({ id }: { id: StoryId }) {
  const next = STORY_IDS[(STORY_IDS.indexOf(id) + 1) % STORY_IDS.length];
  const volume = VOLUME[id];
  const source = volume
    ? `https://archive.org/details/MansarovarPart${volume}-Hindi-MunshiPremchand`
    : `https://hi.wikisource.org/wiki/${PAGE[id]}`;
  return (
    <aside className={styles.after}>
      <h2>
        <Say hi="आपके साथ आज क्या हुआ?" en="And what happened to you today?" />
      </h2>
      <p className={styles.ways}>
        <Link href="/#chitthi" className={styles.write}>
          <Say hi="प्रेमचंद को चिट्ठी लिखिए" en="Write to Premchand" />
        </Link>
        <Link href={`/kahani/${STORIES[next].slug}`}>
          <Say hi="अगली कहानी" en="Next story" />: <StoryTitle id={next} />
        </Link>
      </p>
      <p className={styles.source}>
        <Say
          hi={
            <>
              कहानी अब सबकी है (पब्लिक डोमेन)। पाठ{" "}
              <a href={source}>{volume ? "हिंदीकोश के मानसरोवर" : "विकिस्रोत"}</a>{" "}
              से लिया है। टाइपिंग की ग़लतियाँ Sarvam 105B से पकड़वाईं और देखकर सुधारीं। कोई
              छूट गई हो तो <a href={`${REPO_URL}/issues`}>बताइए</a>।
            </>
          }
          en={
            <>
              The story is in the public domain. The text comes from{" "}
              <a href={source}>
                {volume ? "Hindikosh’s Mansarovar" : "Hindi Wikisource"}
              </a>
              . Sarvam 105B pointed out the typing slips, and each one was
              checked before it was corrected. Found another?{" "}
              <a href={`${REPO_URL}/issues`}>Tell us</a>.
            </>
          }
        />
      </p>
    </aside>
  );
}
