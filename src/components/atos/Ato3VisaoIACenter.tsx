"use client";

import { useAtoControl } from "@/components/controls/AtoControlContext";
import styles from "./overlay-chrome.module.css";

export default function Ato3VisaoIACenter() {
  const { beat } = useAtoControl();
  const showAntesDepois = beat?.data?.showAntesDepois ?? false;
  const showWave = beat?.data?.showWaveTransition ?? false;

  if (showAntesDepois) {
    return (
      <div className={`${styles.overlay} ${styles.center}`}>
        <div className={styles.dualPanel}>
          <div className={styles.dualSide}>
            <span className={`${styles.dualLabel} ${styles.dualLabelGrey}`}>Hoje</span>
            <span className={`${styles.dualMetric} ${styles.dualMetricGrey}`}>
              2 áreas tocadas por IA
            </span>
            <span className={styles.dualText}>Financeiro · Slack</span>
          </div>
          <div className={`${styles.dualSide} ${styles.dualSideRight}`}>
            <span className={`${styles.dualLabel} ${styles.dualLabelGold}`}>
              Em 12 meses
            </span>
            <span className={`${styles.dualMetric} ${styles.dualMetricGold}`}>
              7 áreas vivas
            </span>
            <span className={styles.dualText}>
              + RH, Administrativo, Marketing, Suprimentos, Engenharia Solar
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (showWave) {
    return (
      <div className={`${styles.overlay} ${styles.bottom}`}>
        <header>
          <p className={styles.tag}>VISÃO IA CENTER</p>
          <h2 className={`${styles.title} ${styles.fadeIn}`}>Cada processo, uma sinapse.</h2>
          <p className={`${styles.subtitle} ${styles.fadeIn}`}>
            Não é substituir pessoas — é devolver tempo das tarefas que ninguém deveria estar
            fazendo manualmente.
          </p>
        </header>
      </div>
    );
  }

  return (
    <div className={`${styles.overlay} ${styles.bottom}`}>
      <header>
        <p className={styles.tag}>ATO 3 / 6</p>
        <h2 className={styles.title}>A Visão IA Center</h2>
      </header>
    </div>
  );
}
