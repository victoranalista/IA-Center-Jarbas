"use client";

import { useEffect, useMemo, useRef } from "react";
import { useJarbas } from "@/components/jarbas/JarbasStateContext";
import styles from "./transcript.module.css";

/**
 * Transcrição live da conversa. Bottom-anchored, fundo translúcido
 * escuro, fontes grandes para legibilidade no telão. Auto-scroll
 * para o último turno. Limita histórico a últimos 6 turnos para
 * não cansar a vista da plateia.
 */
export default function Transcript() {
  const { turns, state } = useJarbas();
  const containerRef = useRef<HTMLDivElement>(null);

  const visible = useMemo(() => turns.slice(-6), [turns]);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.scrollTop = containerRef.current.scrollHeight;
  }, [visible]);

  return (
    <div className={styles.wrap}>
      <div className={styles.glow} aria-hidden />
      <div className={styles.scroll} ref={containerRef}>
        {visible.length === 0 && (
          <p className={styles.placeholder}>
            {state === "idle"
              ? "Diga algo para começar — ou aperte espaço pra Jarbas se apresentar."
              : state === "connecting"
                ? "Conectando ao Jarbas…"
                : state === "error"
                  ? "Erro de conexão. Tecle R para tentar de novo."
                  : ""}
          </p>
        )}
        {visible.map((t) => (
          <div
            key={t.id}
            className={`${styles.turn} ${
              t.role === "user" ? styles.user : styles.jarbas
            } ${t.done ? styles.done : styles.streaming}`}
          >
            <span className={styles.who}>
              {t.role === "user" ? "Você" : "Jarbas"}
            </span>
            <p className={styles.text}>{t.text || "…"}</p>
          </div>
        ))}
      </div>
      <StateIndicator state={state} />
    </div>
  );
}

function StateIndicator({ state }: { state: string }) {
  const label =
    state === "idle"
      ? "Pronto"
      : state === "connecting"
        ? "Conectando"
        : state === "listening"
          ? "Ouvindo você"
          : state === "thinking"
            ? "Pensando"
            : state === "speaking"
              ? "Jarbas falando"
              : state === "error"
                ? "Erro"
                : "Desconectado";
  return (
    <div className={styles.state} data-state={state}>
      <span className={styles.statePulse} />
      <span>{label}</span>
    </div>
  );
}
