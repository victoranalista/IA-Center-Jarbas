"use client";

import { useAtoControl } from "@/components/controls/AtoControlContext";
import styles from "../overlay-chrome.module.css";
import SetorBeats, { type SetorBeatPhase } from "./SetorBeats";
import { SETOR_CONTENT } from "./setor-content";

export default function Ato5Tour() {
  const { beat } = useAtoControl();
  const setor = beat?.data?.setor;
  const setorBeat = beat?.data?.setorBeat as SetorBeatPhase | undefined;

  if (!setor || !setorBeat) {
    return (
      <div className={`${styles.overlay} ${styles.bottom}`}>
        <header>
          <p className={styles.tag}>ATO 5 / 6</p>
          <h2 className={styles.title}>As Cinco Regiões</h2>
          <p className={styles.subtitle}>
            Cada setor é um pedaço do cérebro. Cada um vai ganhar IA.
          </p>
        </header>
      </div>
    );
  }

  const content = SETOR_CONTENT[setor];
  if (!content) return null;

  return <SetorBeats content={content} phase={setorBeat} />;
}
