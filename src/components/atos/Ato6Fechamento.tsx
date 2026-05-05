"use client";

import { useAtoControl } from "@/components/controls/AtoControlContext";
import styles from "./overlay-chrome.module.css";

const FRASE_FINAL = "Não vendemos software. Devolvemos tempo.";

export default function Ato6Fechamento() {
  const { beat } = useAtoControl();
  const showFrase = beat?.data?.showFraseFinal ?? false;

  if (showFrase) {
    return (
      <div className={`${styles.overlay} ${styles.center}`}>
        <h1 className={`${styles.fraseFinal} ${styles.fadeIn}`}>{FRASE_FINAL}</h1>
      </div>
    );
  }

  return (
    <div className={`${styles.overlay} ${styles.bottom}`}>
      <header>
        <p className={styles.tag}>ATO 6 / 6</p>
        <h2 className={styles.title}>Fechamento</h2>
      </header>
    </div>
  );
}
