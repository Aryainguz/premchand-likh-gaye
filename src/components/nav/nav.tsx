import Link from "next/link";
import { LanguageSwitch } from "@/components/language/language-switch";
import { Say } from "@/components/language/say";
import { HangingBoard } from "./hanging-board";
import styles from "./nav.module.css";

/** A small signboard on two strings, always within reach. */
export function Nav() {
  return (
    <HangingBoard>
      <Link href="/" className={styles.name}>
        <span className={styles.sun} aria-hidden="true" />
        <span lang="hi">पहले ही लिख गए</span>
      </Link>
      <span className={styles.links}>
        <Link href="/#reels">
          <Say hi="रील" en="Reels" />
        </Link>
        <Link href="/#mac">
          <Say hi="Mac ऐप" en="Mac app" />
        </Link>
        <Link href="/#parde-ke-peeche">
          <Say hi="पर्दे के पीछे" en="Backstage" />
        </Link>
        <Link href="/#sawaal">
          <Say hi="सवाल" en="Questions" />
        </Link>
      </span>
      <LanguageSwitch />
    </HangingBoard>
  );
}
