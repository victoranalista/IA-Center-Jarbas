"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import styles from "./page.module.css";

const LandingScene = dynamic(
  () => import("@/components/landing/LandingScene"),
  { ssr: false },
);

const BOOT_LINES = [
  "> INIT NEURAL CORE",
  "> LOADING IA CENTER · v1.0",
  "> AUDIO BUS  ............ ONLINE",
  "> NEURAL ORB ............ ONLINE",
  "> JARBAS    ............ STANDBY",
  "> AGUARDANDO TOQUE",
];

export default function WarmupPage() {
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const [bootCount, setBootCount] = useState(0);
  // Mantém null no render server (evita hydration mismatch); preenche client-side
  const [nowText, setNowText] = useState<string>("--------------------");

  useEffect(() => {
    document.body.classList.add("show-cursor");
    return () => document.body.classList.remove("show-cursor");
  }, []);

  // Boot lines typing in — usa intervalo fixo (não Math.random) para evitar
  // qualquer chance de mismatch SSR/client com o componente sibling.
  useEffect(() => {
    if (bootCount >= BOOT_LINES.length) return;
    const t = setTimeout(() => setBootCount((c) => c + 1), 480);
    return () => clearTimeout(t);
  }, [bootCount]);

  // Live clock — start no client com useEffect, nunca no render inicial.
  useEffect(() => {
    const update = () =>
      setNowText(new Date().toISOString().replace("T", " ").slice(0, 19));
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, []);

  const enter = useCallback(() => {
    if (starting) return;
    if (bootCount < BOOT_LINES.length) return; // só permite click após boot completo
    setStarting(true);
    document.body.classList.remove("show-cursor");
    setTimeout(() => router.push("/apresentacao/"), 700);
  }, [router, starting, bootCount]);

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

  const ready = bootCount >= BOOT_LINES.length;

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

      {/* SCANLINE overlay */}
      <div className={styles.scanlines} aria-hidden />

      {/* HUD corners */}
      <div className={`${styles.hud} ${styles.hudTopLeft}`}>
        <div className={styles.hudLabel}>SYS::BOOT</div>
        <ul className={styles.bootList}>
          {BOOT_LINES.slice(0, bootCount).map((line, i) => (
            <li
              key={i}
              className={`${styles.bootLine} ${i === bootCount - 1 ? styles.bootLineLatest : ""}`}
            >
              {line}
            </li>
          ))}
          {bootCount < BOOT_LINES.length && <li className={styles.bootCaret}>▌</li>}
        </ul>
      </div>

      <div className={`${styles.hud} ${styles.hudTopRight}`}>
        <div className={styles.hudLabel}>NODE :: 0001</div>
        <div className={styles.hudValue}>
          <span className={styles.hudDot} data-status="ok" />
          OPERATIONAL
        </div>
      </div>

      {/* Faixas verticais nos cantos */}
      <div className={`${styles.dataStream} ${styles.streamLeft}`} aria-hidden>
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={i} style={{ animationDelay: `${i * 0.4}s` }} />
        ))}
      </div>
      <div className={`${styles.dataStream} ${styles.streamRight}`} aria-hidden>
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={i} style={{ animationDelay: `${i * 0.5 + 0.2}s` }} />
        ))}
      </div>

      {/* Centro */}
      <div className={styles.foreground}>
        <div className={`${styles.tag} ${ready ? styles.tagOn : ""}`}>
          <span className={styles.tagDot} />
          DEPARTAMENTO DE TI · IA CENTER
        </div>

        <h1 className={`${styles.title} ${ready ? styles.titleOn : ""}`}>
          <span aria-hidden className={styles.titleGhost}>Centro Nervoso</span>
          Centro Nervoso
        </h1>

        <p className={`${styles.subtitle} ${ready ? styles.subtitleOn : ""}`}>
          Toda automação que você não vê está aqui.
        </p>

        <div className={`${styles.cta} ${ready ? styles.ctaOn : ""}`}>
          <span className={styles.ctaPulse} />
          <span className={styles.ctaText}>Toque para iniciar</span>
        </div>
      </div>

      {/* HUD bottom */}
      <div className={`${styles.hud} ${styles.hudBottomLeft}`} suppressHydrationWarning>
        <div className={styles.hudValue}>
          {nowText} UTC
        </div>
      </div>
      <div className={`${styles.hud} ${styles.hudBottomRight}`}>
        <div className={styles.hudValue}>BUILD :: 2026.05 · LOCAL</div>
      </div>
    </main>
  );
}
