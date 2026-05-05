"use client";

import { useEffect, useRef, useState } from "react";
import { useJarbas } from "./JarbasStateContext";

/**
 * Painel de debug visível no canto superior-direito durante o desenvolvimento.
 * Mostra: estado, último erro, últimos eventos, RMS de mic e output.
 * Toggle com Ctrl+D.
 */
export default function DebugPanel() {
  const { state, error, events, micRMSRef, outputRMSRef } = useJarbas();
  const [visible, setVisible] = useState(true);
  const [micRMS, setMicRMS] = useState(0);
  const [outRMS, setOutRMS] = useState(0);
  const rafRef = useRef(0);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.key === "d" || e.key === "D") && e.ctrlKey) {
        e.preventDefault();
        setVisible((v) => !v);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!visible) return;
    let last = 0;
    const tick = (t: number) => {
      if (t - last > 100) {
        last = t;
        setMicRMS(micRMSRef.current.rms);
        setOutRMS(outputRMSRef.current.rms);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [visible, micRMSRef, outputRMSRef]);

  if (!visible) return null;

  const lastEvents = events.slice(-8).reverse();

  return (
    <div
      style={{
        position: "fixed",
        top: 16,
        right: 16,
        width: 360,
        padding: "0.85rem 1rem",
        background: "rgba(8, 6, 18, 0.85)",
        border: "1px solid rgba(192, 153, 255, 0.25)",
        borderRadius: 10,
        font: "11px ui-monospace, Menlo, Consolas, monospace",
        color: "var(--text-primary)",
        zIndex: 999,
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        pointerEvents: "auto",
        userSelect: "text",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "0.5rem",
          fontSize: "0.65rem",
          letterSpacing: "0.3em",
          color: "var(--neon-lavender)",
        }}
      >
        <span>JARBAS · DEBUG</span>
        <span style={{ opacity: 0.6 }}>Ctrl+D oculta</span>
      </div>

      <Row label="state" value={state} valueColor={stateColor(state)} />
      <Bar label="mic" value={micRMS} color="#5cf2ff" />
      <Bar label="out" value={outRMS} color="#ff5cb6" />

      {error && (
        <div
          style={{
            marginTop: "0.5rem",
            padding: "0.5rem 0.6rem",
            background: "rgba(80, 8, 12, 0.4)",
            border: "1px solid rgba(255, 90, 90, 0.4)",
            borderRadius: 6,
            color: "#ff8a8a",
            fontSize: "0.7rem",
            wordBreak: "break-word",
            maxHeight: 80,
            overflow: "auto",
          }}
        >
          ERR: {error}
        </div>
      )}

      <div style={{ marginTop: "0.6rem" }}>
        <div
          style={{
            fontSize: "0.6rem",
            letterSpacing: "0.3em",
            color: "var(--text-dim)",
            marginBottom: "0.3rem",
          }}
        >
          EVENTOS ({events.length})
        </div>
        {lastEvents.length === 0 && (
          <div style={{ color: "var(--text-dim)", opacity: 0.6 }}>(nenhum)</div>
        )}
        {lastEvents.map((e, i) => (
          <div
            key={`${e.ts}-${i}`}
            style={{
              fontSize: "0.68rem",
              opacity: 1 - i * 0.08,
              padding: "0.12rem 0",
              borderBottom: "1px solid rgba(192, 153, 255, 0.05)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            <span style={{ color: "var(--neon-cyan)" }}>{e.type}</span>
            {e.detail && (
              <span style={{ color: "var(--text-dim)", marginLeft: "0.5rem" }}>
                {e.detail.length > 40 ? e.detail.slice(0, 40) + "…" : e.detail}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor: string;
}) {
  return (
    <div style={{ display: "flex", gap: "0.6rem", padding: "0.15rem 0" }}>
      <span style={{ color: "var(--text-dim)", width: 36 }}>{label}</span>
      <span style={{ color: valueColor, fontWeight: 600 }}>{value}</span>
    </div>
  );
}

function Bar({ label, value, color }: { label: string; value: number; color: string }) {
  const pct = Math.min(100, Math.round(value * 100));
  return (
    <div style={{ display: "flex", gap: "0.6rem", padding: "0.15rem 0", alignItems: "center" }}>
      <span style={{ color: "var(--text-dim)", width: 36 }}>{label}</span>
      <div
        style={{
          flex: 1,
          height: 6,
          background: "rgba(192, 153, 255, 0.08)",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background: color,
            transition: "width 100ms linear",
          }}
        />
      </div>
      <span style={{ color: "var(--text-dim)", width: 36, textAlign: "right" }}>
        {value.toFixed(2)}
      </span>
    </div>
  );
}

function stateColor(state: string): string {
  switch (state) {
    case "listening":
      return "#5cf2ff";
    case "thinking":
      return "#c0c0ff";
    case "speaking":
      return "#ff5cb6";
    case "error":
      return "#ff5050";
    case "connecting":
      return "#ffc868";
    case "disconnected":
      return "#808090";
    default:
      return "var(--text-primary)";
  }
}
