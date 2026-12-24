"use client";

import { useRef, useState } from "react";
import { Say } from "@/components/language/say";
import { PaperCanvas } from "@/components/paper/paper-canvas";
import { at, put } from "@/lib/reel/draw";
import { type Puppet, puppetPieces } from "@/lib/reel/kit";
import { drawHead, drawPuppet } from "@/lib/reel/puppet";
import styles from "./backstage.module.css";

const TROUPE: Puppet[] = ["halku", "woman", "vanshidhar", "rider", "kaki"];

/** Four pieces of paper on a table, until you press the button. */
export function ExplodedPuppet() {
  const [who, setWho] = useState(0);
  const [together, setTogether] = useState(false);
  const joined = useRef(0);
  const name = TROUPE[who];

  return (
    <div className={styles.table}>
      <PaperCanvas
        className={styles.pieces}
        pieces={TROUPE.flatMap(puppetPieces)}
        draw={(ctx, { kit, t, width, height }) => {
          joined.current += ((together ? 1 : 0) - joined.current) * 0.4;
          const apart = 1 - joined.current;
          const scale = (height * 0.92) / 800;
          const [x, y] = [width / 2, height * 0.97];
          if (apart < 0.04) {
            drawPuppet(ctx, kit, {
              who: name,
              x,
              y,
              scale,
              mood: "happy",
              act: "dance",
              since: t,
            });
            return;
          }
          const spread = Math.min(width * 0.34, 250) / scale;
          const wobble = Math.sin(t * 2) * 2 * apart;
          at(ctx, { x, y, scale }, () => {
            for (const side of [-1, 1]) {
              put(ctx, kit, `${name}-arm` as never, {
                x: side * (74 + spread * apart),
                y: -468 + 60 * apart,
                rotate: -side * (13 + 26 * apart) + wobble,
                flip: side < 0,
              });
            }
            put(ctx, kit, `${name}-body` as never, { x: 0, y: 30 * apart });
            const head = { x: 0, y: -500 - 34 * apart, rotate: -wobble };
            at(ctx, head, () =>
              drawHead(ctx, kit, {
                who: name,
                mood: apart > 0.5 ? "shocked" : "happy",
                since: t,
              }),
            );
          });
        }}
      />
      <div className={styles.hands}>
        <button type="button" onClick={() => setTogether(!together)}>
          {together ? (
            <Say hi="खोल दीजिए" en="Take apart" />
          ) : (
            <Say hi="जोड़ दीजिए" en="Put together" />
          )}
        </button>
        <button type="button" onClick={() => setWho((who + 1) % TROUPE.length)}>
          <Say hi="अगली कठपुतली" en="Next puppet" />
        </button>
      </div>
    </div>
  );
}
