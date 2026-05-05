"use client";

import { useEffect, useState } from "react";
import { useAtoControl } from "@/components/controls/AtoControlContext";
import CounterDisplay from "@/components/counters/CounterDisplay";
import styles from "./overlay-chrome.module.css";

/**
 * Métricas placeholder cinemáticas. Victor injeta valores reais antes
 * do dia substituindo esses constantes (ou via env var futura).
 */
const COUNTERS = {
  automations: 47382,
  hoursReturned: 1892,
};

export default function Ato1Despertar() {
  const { beat } = useAtoControl();
  const showCounters = beat?.data?.showCounters ?? false;

  // Quando showCounters fica true, NumberFlow vai animar de 0 → target.
  // Para isso passamos value condicional.
  const [revealedAuto, setRevealedAuto] = useState(0);
  const [revealedHours, setRevealedHours] = useState(0);

  useEffect(() => {
    if (showCounters) {
      setRevealedAuto(COUNTERS.automations);
      setRevealedHours(COUNTERS.hoursReturned);
    } else {
      setRevealedAuto(0);
      setRevealedHours(0);
    }
  }, [showCounters]);

  return (
    <div className={`${styles.overlay} ${styles.bottom}`}>
      <header>
        <p className={styles.tag}>ATO 1 / 6</p>
        <h2 className={styles.title}>O Despertar</h2>
        {!showCounters && (
          <p className={styles.subtitle}>
            Toda automação que você não vê está aqui.
          </p>
        )}
      </header>

      {showCounters && (
        <section className={`${styles.counters} ${styles.fadeIn}`}>
          <CounterDisplay value={revealedAuto} label="automações rodando agora" />
          <CounterDisplay
            value={revealedHours}
            label="horas devolvidas esta semana"
          />
        </section>
      )}
    </div>
  );
}
