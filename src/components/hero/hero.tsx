"use client";

import { useRef, useState } from "react";
import { Say } from "@/components/language/say";
import { Face } from "@/components/paper/face";
import { Theatre } from "@/components/theatre/theatre";
import { useReel } from "@/components/theatre/use-reel";
import { Cast } from "./cast";
import styles from "./hero.module.css";
import { Postcard } from "./postcard";

export function Hero() {
  const { show, send, close } = useReel();
  const [writing, setWriting] = useState(false);
  const [listening, setListening] = useState(false);
  const level = useRef<() => number>(() => 0);

  return (
    <section className={styles.hero} id="chitthi">
      <div className={styles.sky} aria-hidden="true">
        <div className={styles.sun} data-listening={listening}>
          <span className={styles.rays} />
          <span className={styles.disc} />
        </div>
        <span className={`${styles.cloud} ${styles.cloudLeft}`} />
        <span className={`${styles.cloud} ${styles.cloudRight}`} />
        <span className={`${styles.hills} ${styles.far}`} />
        <span className={`${styles.hills} ${styles.mid}`} />
      </div>

      <div className={styles.words}>
        <h1 className={styles.title}>
          <Say
            hi={
              <>
                आज जो <Face who="man" mood="shocked" className={styles.face} />{" "}
                आपके साथ हुआ,
                <br />
                प्रेमचंद <Face who="halku" className={styles.face} /> पहले ही लिख
                गए।
              </>
            }
            en={
              <>
                Whatever happened{" "}
                <Face who="man" mood="shocked" className={styles.face} /> to you
                today,
                <br />
                Premchand <Face who="halku" className={styles.face} /> already
                wrote it.
              </>
            }
          />
        </h1>
        <p className={styles.lead}>
          <Say
            hi="उन्हें एक चिट्ठी डालिए। जवाब में रील आएगी, जिसमें आप भी होंगे और उनकी वो कहानी भी, जिसमें यही सब हो चुका है।"
            en="Post him a letter. He replies with a reel: you are in it, and so is the story where all of this has happened before."
          />
        </p>
      </div>

      <Postcard
        busy={show.step !== "closed"}
        onSend={send}
        onWriting={setWriting}
        onListening={(meter) => {
          level.current = meter ?? (() => 0);
          setListening(Boolean(meter));
        }}
      />
      <Cast
        attentive={writing || listening}
        listening={listening}
        level={level}
      />
      <span className={`${styles.hills} ${styles.near}`} aria-hidden="true" />
      <Theatre show={show} onClose={close} />
    </section>
  );
}
