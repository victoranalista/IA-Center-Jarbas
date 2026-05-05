"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import styles from "./page.module.css";

const KEY_STORAGE = "centro-nervoso.openai-key";

export default function WarmupPage() {
  const router = useRouter();
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    document.body.classList.add("show-cursor");
    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem(KEY_STORAGE);
      if (stored) {
        setApiKey(stored);
      } else {
        // Fallback: chave de NEXT_PUBLIC_OPENAI_KEY (.env.local)
        const fromEnv = process.env.NEXT_PUBLIC_OPENAI_KEY;
        if (fromEnv && fromEnv.startsWith("sk-")) {
          setApiKey(fromEnv);
          window.localStorage.setItem(KEY_STORAGE, fromEnv);
        }
      }
    }
    return () => document.body.classList.remove("show-cursor");
  }, []);

  function persistKey(value: string) {
    setApiKey(value);
    if (typeof window !== "undefined") {
      if (value) window.localStorage.setItem(KEY_STORAGE, value);
      else window.localStorage.removeItem(KEY_STORAGE);
    }
  }

  async function startWithJarbas() {
    if (!apiKey.trim()) {
      alert("Cole a chave da OpenAI primeiro.");
      return;
    }
    setStarting(true);
    persistKey(apiKey.trim());

    // Pré-concede mic para que /apresentacao não pause
    try {
      if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      }
    } catch {
      // segue mesmo sem mic concedido — Jarbas pede de novo
    }

    document.body.classList.remove("show-cursor");
    router.push("/apresentacao/");
  }

  function startWithoutAI() {
    setStarting(true);
    document.body.classList.remove("show-cursor");
    router.push("/ato/1/?audio=lfo");
  }

  const keyValid = apiKey.trim().startsWith("sk-") && apiKey.trim().length > 20;

  return (
    <main className={styles.main}>
      <div className={styles.glow} aria-hidden />
      <div className={styles.content}>
        <p className={styles.tag}>Departamento de TI · IA Center</p>
        <h1 className={styles.title}>Centro Nervoso</h1>
        <p className={styles.subtitle}>
          Apresente com o Jarbas — ou sozinho, no modo cinemático.
        </p>

        <div className={styles.keyBlock}>
          <label className={styles.keyLabel}>
            <span>Chave OpenAI</span>
            <span className={styles.keyHint}>
              {keyValid
                ? "✓ guardada localmente neste notebook"
                : "começa com sk- · usada só pelo browser, não sai do notebook"}
            </span>
          </label>
          <div className={styles.keyRow}>
            <input
              className={styles.keyInput}
              type={showKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => persistKey(e.target.value)}
              placeholder="sk-..."
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="button"
              className={styles.keyToggle}
              onClick={() => setShowKey((v) => !v)}
              aria-label="alternar visibilidade"
            >
              {showKey ? "ocultar" : "ver"}
            </button>
          </div>
        </div>

        <div className={styles.actions}>
          <button
            className={styles.primaryButton}
            onClick={startWithJarbas}
            disabled={starting || !keyValid}
          >
            {starting ? "Iniciando…" : "Apresentar com o Jarbas"}
          </button>
          <button
            className={styles.secondaryButton}
            onClick={startWithoutAI}
            disabled={starting}
          >
            Modo cinemático (sem IA)
          </button>
        </div>

        <ul className={styles.hotkeys}>
          <li>
            <kbd>Espaço</kbd>
            <span>Jarbas se apresenta</span>
          </li>
          <li>
            <kbd>1</kbd>
            <span>Mostrar Financeiro · BB+ISSNet</span>
          </li>
          <li>
            <kbd>2</kbd>–<kbd>6</kbd>
            <span>RH · Admin · MKT · Sup. · Solar</span>
          </li>
          <li>
            <kbd>Q</kbd>
            <span>Visão IA Center</span>
          </li>
          <li>
            <kbd>F</kbd>
            <span>Frase final</span>
          </li>
          <li>
            <kbd>0</kbd> / <kbd>Esc</kbd>
            <span>Limpar seção</span>
          </li>
          <li>
            <kbd>R</kbd>
            <span>Reconectar Jarbas</span>
          </li>
        </ul>
      </div>
    </main>
  );
}
