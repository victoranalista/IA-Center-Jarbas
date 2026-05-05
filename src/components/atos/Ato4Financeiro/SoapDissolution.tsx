"use client";

import { useEffect, useState } from "react";
import styles from "../overlay-chrome.module.css";

/**
 * Bloco SOAP feio que aparece, gira/dissolve, e cede lugar a JSON chips
 * limpos. O efeito de "particle dissolution" acontece via CSS (filter
 * blur + transform). Para algo mais elaborado em 3D, U7 pode evoluir
 * para THREE.Points com aLifetime — mas o efeito DOM já vende o ponto.
 */
const SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:nfs="http://issnetonline.com.br/webservice/nfse">
  <soap:Body>
    <nfs:RecepcionarLoteRpsRequest>
      <nfs:cabecalho versao="2.04">
        <nfs:versaoDados>2.04</nfs:versaoDados>
      </nfs:cabecalho>
      <nfs:loteRps Id="lote_001" versao="2.04">
        <nfs:NumeroLote>0000001</nfs:NumeroLote>
        <nfs:Cnpj>00000000000000</nfs:Cnpj>
        ...
      </nfs:loteRps>
    </nfs:RecepcionarLoteRpsRequest>
  </soap:Body>
</soap:Envelope>`;

const JSON_CHIPS = [
  '{ "boleto": "000.123" }',
  '{ "valor": 1842.55 }',
  '{ "vencimento": "2026-05-12" }',
  '{ "nfse": "emitida" }',
  '{ "tempo": "0.4s" }',
];

type Props = {
  /** "show" = aparece estático, "dissolve" = animação de dissolução, "json" = chips emergentes */
  phase: "show" | "dissolve" | "json";
};

export default function SoapDissolution({ phase }: Props) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "1.5rem",
      }}
    >
      {phase !== "json" && (
        <pre
          className={`${styles.soapBlock} ${phase === "dissolve" ? styles.soapDissolve : ""}`}
        >
          {SAMPLE}
        </pre>
      )}
      {phase === "json" && <JsonChipsRow />}
    </div>
  );
}

function JsonChipsRow() {
  const [visible, setVisible] = useState<number>(0);

  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setVisible(i);
      if (i >= JSON_CHIPS.length) clearInterval(interval);
    }, 250);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className={styles.jsonChips}>
      {JSON_CHIPS.slice(0, visible).map((chip, idx) => (
        <span
          key={idx}
          className={styles.jsonChip}
          style={{ animationDelay: `${idx * 80}ms` }}
        >
          {chip}
        </span>
      ))}
    </div>
  );
}
