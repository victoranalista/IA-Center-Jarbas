"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import styles from "./page.module.css";

const LandingScene = dynamic(
  () => import("@/components/landing/LandingScene"),
  { ssr: false },
);

export default function WarmupPage() {
  const router = useRouter();
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    document.body.classList.add("show-cursor");
    return () => document.body.classList.remove("show-cursor");
  }, []);

  const enter = useCallback(() => {
    if (starting) return;
    setStarting(true);
    document.body.classList.remove("show-cursor");
    // Pequeno delay pra a animação de fade dar conta antes da troca de rota
    setTimeout(() => router.push("/ato/1/"), 650);
  }, [router, starting]);

  // Atalho de teclado: qualquer tecla também entra
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
        e.preventDefault();
        enter();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enter]);

  return (
    <main
      className={`${styles.main} ${starting ? styles.exiting : ""}`}
      onClick={enter}
      role="button"
      tabIndex={0}
      aria-label="Iniciar apresentação"
    >
      <div className={styles.canvas}>
        <LandingScene />
      </div>

      <div className={styles.foreground}>
        <div className={styles.tag}>
          <span className={styles.tagDot} />
          DEPARTAMENTO DE TI · IA CENTER
        </div>

        <h1 className={styles.title}>Centro Nervoso</h1>

        <p className={styles.subtitle}>Toda automação que você não vê está aqui.</p>

        <div className={styles.cta}>
          <span className={styles.ctaPulse} />
          <span className={styles.ctaText}>Toque para iniciar</span>
        </div>

        <div className={styles.foot}>
          <span>v1.0 · 2026</span>
          <span className={styles.footSep} aria-hidden>
            ·
          </span>
          <span>17–22 min · ao vivo</span>
        </div>
      </div>
    </main>
  );
}
