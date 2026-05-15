"use client";

import { useEffect, useRef } from "react";
import { useJarbas } from "@/components/jarbas/JarbasStateContext";

/**
 * Barra de status canto-superior esquerdo. Mostra estado de conexão,
 * apresenta botão "Conectar Jarbas" caso ainda não conectado.
 *
 * Conecta automaticamente quando entra na rota se já houver API key
 * salva (UX: você abriu o site, ele já tá pronto pra falar).
 */
export default function StatusBar() {
  const { state, error, apiKey, connect } = useJarbas();

  // apiKey é hidratado em um useEffect dentro de useRealtime, então no
  // primeiro render aqui ele ainda é null. Reagir à transição null→key
  // garante que conectamos assim que a chave fica disponível.
  const triedRef = useRef(false);
  useEffect(() => {
    if (
      !triedRef.current &&
      apiKey &&
      (state === "idle" || state === "disconnected")
    ) {
      triedRef.current = true;
      connect().catch(() => {});
    }
  }, [apiKey, state, connect]);

  if (state === "error") {
    return (
      <div
        style={{
          position: "fixed",
          top: 24,
          left: 24,
          padding: "0.6rem 1rem",
          background: "rgba(60, 10, 10, 0.7)",
          border: "1px solid rgba(255, 80, 80, 0.4)",
          borderRadius: 8,
          fontSize: "0.8rem",
          fontFamily: "var(--font-mono)",
          color: "#ff8a8a",
          backdropFilter: "blur(8px)",
          zIndex: 50,
          maxWidth: 480,
          pointerEvents: "auto",
        }}
      >
        <div style={{ marginBottom: "0.4rem", fontWeight: 600 }}>Erro de conexão</div>
        <div style={{ opacity: 0.85 }}>{error}</div>
        <div style={{ marginTop: "0.5rem", opacity: 0.7, fontSize: "0.7rem" }}>
          Tecla <kbd>R</kbd> para tentar novamente.
        </div>
      </div>
    );
  }

  return null;
}
