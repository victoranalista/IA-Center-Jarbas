"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import styles from "./page.module.css";

type MicStatus = "idle" | "granted" | "denied" | "unavailable";

export default function WarmupPage() {
  const router = useRouter();
  const [micStatus, setMicStatus] = useState<MicStatus>("idle");
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    document.body.classList.add("show-cursor");
    return () => document.body.classList.remove("show-cursor");
  }, []);

  async function requestMic() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setMicStatus("unavailable");
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
      });
      stream.getTracks().forEach((t) => t.stop());
      setMicStatus("granted");
      return true;
    } catch {
      setMicStatus("denied");
      return false;
    }
  }

  async function startWithMic() {
    setStarting(true);
    await requestMic();
    document.body.classList.remove("show-cursor");
    router.push("/ato/1/");
  }

  function startWithLFO() {
    setStarting(true);
    setMicStatus("denied");
    document.body.classList.remove("show-cursor");
    router.push("/ato/1/?audio=lfo");
  }

  return (
    <main className={styles.main}>
      <div className={styles.glow} aria-hidden />
      <div className={styles.content}>
        <p className={styles.tag}>Departamento de TI · IA Center</p>
        <h1 className={styles.title}>Centro Nervoso</h1>
        <p className={styles.subtitle}>
          Toda automação que você não vê está aqui.
        </p>

        <div className={styles.actions}>
          <button
            className={styles.primaryButton}
            onClick={startWithMic}
            disabled={starting}
          >
            {starting ? "Iniciando…" : "Iniciar apresentação"}
          </button>
          <button
            className={styles.secondaryButton}
            onClick={startWithLFO}
            disabled={starting}
          >
            Modo simulado (sem microfone)
          </button>
        </div>

        <p className={styles.hint}>
          {micStatus === "denied"
            ? "Microfone negado — usando pulso simulado."
            : micStatus === "unavailable"
              ? "Microfone indisponível neste navegador — usando pulso simulado."
              : "Recomenda-se conceder permissão de microfone para reatividade ao vivo."}
        </p>

        <ul className={styles.hotkeys}>
          <li>
            <kbd>→</kbd>
            <kbd>←</kbd>
            <span>avança / volta beat</span>
          </li>
          <li>
            <kbd>[</kbd>
            <kbd>]</kbd>
            <span>pula ato anterior / próximo</span>
          </li>
          <li>
            <kbd>R</kbd>
            <span>reinicia ato</span>
          </li>
          <li>
            <kbd>Home</kbd>
            <kbd>End</kbd>
            <span>primeiro / último</span>
          </li>
          <li>
            <kbd>M</kbd>
            <span>alterna mic ↔ simulado</span>
          </li>
          <li>
            <kbd>Shift</kbd>+<kbd>F</kbd>
            <span>painel de performance</span>
          </li>
        </ul>
      </div>
    </main>
  );
}
