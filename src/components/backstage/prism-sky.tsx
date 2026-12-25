import { chance } from "@/lib/reel/motion";
import { romanTitle, STORIES, type StoryId } from "@/lib/stories/catalog";
import styles from "./backstage.module.css";

interface PrismSkyProps {
  odds: { id: string; story: string; share: number }[];
  winner: StoryId;
}

const SKY = { width: 640, height: 380 };
const CENTRE = { x: 300, y: 190 };
const GOLDEN_ANGLE = 2.39996;

/** Every angle Prism weighed, as a star. Its size is its probability. */
export function PrismSky({ odds, winner }: PrismSkyProps) {
  const [best, ...others] = odds;
  const percent = Math.round(best.share * 100);
  return (
    <svg
      viewBox={`0 0 ${SKY.width} ${SKY.height}`}
      className={styles.prism}
      role="img"
      aria-label={`${romanTitle(winner)}: ${percent}%`}
    >
      {others.map(({ id, story, share }, i) => {
        const turn = (i + 1) * GOLDEN_ANGLE;
        const far = 0.55 + 0.45 * Math.sqrt((i + 1) / others.length);
        const x = Math.round(CENTRE.x + Math.cos(turn) * 290 * far);
        const y = Math.round(CENTRE.y + Math.sin(turn) * 178 * far);
        const r = 3.5 + Math.sqrt(share) * 60 + chance(i) * 1.5;
        return (
          <g key={id}>
            <line x1={CENTRE.x} y1={CENTRE.y} x2={x} y2={y} />
            <circle cx={x} cy={y} r={r.toFixed(1)}>
              <title>
                {`${romanTitle(story as StoryId)}: ${(share * 100).toFixed(1)}%`}
              </title>
            </circle>
          </g>
        );
      })}
      <circle
        className={styles.brightest}
        cx={CENTRE.x}
        cy={CENTRE.y}
        r={62 + 34 * best.share}
      />
      <text x={CENTRE.x} y={CENTRE.y - 4} className={styles.starName}>
        <tspan data-say="hi">{STORIES[winner].title}</tspan>
        <tspan data-say="en">{romanTitle(winner)}</tspan>
      </text>
      <text x={CENTRE.x} y={CENTRE.y + 38} className={styles.starShare}>
        {percent}%
      </text>
    </svg>
  );
}
