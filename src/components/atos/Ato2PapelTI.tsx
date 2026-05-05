"use client";

import { useAtoControl } from "@/components/controls/AtoControlContext";
import styles from "./overlay-chrome.module.css";

const PAPEIS: Record<string, { title: string; subtitle: string }> = {
  Sistemas: {
    title: "Construo sistemas",
    subtitle: "Financeiro, Administração, Suprimentos — código que substitui planilhas.",
  },
  Slack: {
    title: "Automatizo o Slack",
    subtitle:
      "Agentes que respondem dúvidas, enviam alertas, processam pedidos sem ninguém abrir um ticket.",
  },
  "Novos negócios": {
    title: "Estruturo novos negócios com IA",
    subtitle: "Iniciativas onde IA é o produto — não um adicional.",
  },
};

export default function Ato2PapelTI() {
  const { beat } = useAtoControl();
  const papelKey = beat?.data?.papel;
  const papel = papelKey ? PAPEIS[papelKey] : undefined;

  return (
    <div className={`${styles.overlay} ${styles.bottom}`}>
      <header>
        <p className={styles.tag}>ATO 2 / 6</p>
        {papel ? (
          <>
            <h2 className={`${styles.papelLabel} ${styles.fadeIn}`} key={papelKey}>
              {papel.title}
            </h2>
            <p className={`${styles.subtitle} ${styles.fadeIn}`} key={papelKey + "-sub"}>
              {papel.subtitle}
            </p>
          </>
        ) : (
          <>
            <h2 className={styles.title}>O papel da TI</h2>
            <p className={styles.subtitle}>
              Três frentes que fazem a tecnologia entregar valor todo dia.
            </p>
          </>
        )}
      </header>
    </div>
  );
}
