"use client";

import NumberFlow from "@number-flow/react";
import styles from "../atos/overlay-chrome.module.css";

type Props = {
  /** Valor final a animar até. */
  value: number;
  label: string;
  /** Sufixo opcional (ex: "min", "%", etc.). */
  suffix?: string;
};

export default function CounterDisplay({ value, label, suffix }: Props) {
  return (
    <div className={styles.counter}>
      <div className={styles.counterValue}>
        <NumberFlow
          value={value}
          format={{ useGrouping: true, maximumFractionDigits: 0 }}
        />
        {suffix && <span style={{ marginLeft: "0.3rem" }}>{suffix}</span>}
      </div>
      <div className={styles.counterLabel}>{label}</div>
    </div>
  );
}
