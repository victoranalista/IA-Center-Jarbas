"use client";

import { useAtoControl } from "@/components/controls/AtoControlContext";
import styles from "../overlay-chrome.module.css";
import SoapDissolution from "./SoapDissolution";

export default function Ato4Financeiro() {
  const { beat } = useAtoControl();
  const data = beat?.data ?? {};

  if (data.showSoap) {
    return (
      <div className={`${styles.overlay} ${styles.center}`}>
        <SoapDissolution phase="show" />
      </div>
    );
  }

  if (data.showFunnel) {
    return (
      <div className={`${styles.overlay} ${styles.center}`}>
        <SoapDissolution phase="dissolve" />
      </div>
    );
  }

  if (data.showJsonChips) {
    return (
      <div className={`${styles.overlay} ${styles.center}`}>
        <SoapDissolution phase="json" />
      </div>
    );
  }

  if (data.showAntes) {
    return (
      <div className={`${styles.overlay} ${styles.center}`}>
        <div className={styles.dualPanel}>
          <div className={styles.dualSide}>
            <span className={`${styles.dualLabel} ${styles.dualLabelGrey}`}>Antes</span>
            <span className={`${styles.dualMetric} ${styles.dualMetricGrey}`}>
              3 dias por boleto
            </span>
            <span className={styles.dualText}>
              Planilha → SOAP do ISSNet → ligar pro banco → conferir manualmente.
            </span>
          </div>
          <div className={`${styles.dualSide} ${styles.dualSideRight}`}>
            <span className={`${styles.dualLabel} ${styles.dualLabelGold}`}>Depois</span>
            <span className={`${styles.dualMetric} ${styles.dualMetricGold}`}>
              segundos
            </span>
            <span className={styles.dualText}>
              API do Banco do Brasil + integração ISSNet automatizada. Sem clique humano.
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (data.dive) {
    return (
      <div className={`${styles.overlay} ${styles.bottom}`}>
        <header>
          <p className={styles.tag}>CASO REAL · ENTREGUE</p>
          <h2 className={`${styles.title} ${styles.titleGolden} ${styles.fadeIn}`}>
            A região financeira acordou
          </h2>
          <p className={`${styles.subtitle} ${styles.fadeIn}`}>
            Integração com Banco do Brasil + ISSNet rodando há meses.
          </p>
        </header>
      </div>
    );
  }

  return (
    <div className={`${styles.overlay} ${styles.bottom}`}>
      <header>
        <p className={styles.tag}>ATO 4 / 6</p>
        <h2 className={`${styles.title} ${styles.titleGolden}`}>
          A Região Financeira Acordou
        </h2>
      </header>
    </div>
  );
}
