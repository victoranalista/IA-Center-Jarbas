"use client";

import { useEffect, useState } from "react";

/**
 * Handler global de webglcontextlost. Quando o contexto WebGL é
 * perdido (raro mas possível em GPU drivers, cabo HDMI mal conectado,
 * etc.), exibe um overlay neutro e tenta restoreContext em background.
 *
 * Não evita 100% — em casos extremos, Victor recorre ao pendrive +
 * PDF fallback (ver docs/README-ensaio.md).
 */
export default function WebGLContextLost() {
  const [lost, setLost] = useState(false);

  useEffect(() => {
    let canvas: HTMLCanvasElement | null = null;

    function attach() {
      canvas = document.querySelector<HTMLCanvasElement>("canvas");
      if (!canvas) {
        // Canvas pode demorar para montar; re-tenta em 100ms
        setTimeout(attach, 100);
        return;
      }
      const onLost = (e: Event) => {
        e.preventDefault(); // requerido para tentar restoreContext depois
        setLost(true);
      };
      const onRestored = () => setLost(false);
      canvas.addEventListener("webglcontextlost", onLost);
      canvas.addEventListener("webglcontextrestored", onRestored);
    }

    attach();

    return () => {
      // Não desfazemos o binding intencionalmente — handler é process-wide.
    };
  }, []);

  // Tenta restoreContext após delay quando lost=true
  useEffect(() => {
    if (!lost) return;
    const timer = setTimeout(() => {
      const canvas = document.querySelector<HTMLCanvasElement>("canvas");
      if (!canvas) return;
      try {
        const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
        const ext = gl?.getExtension("WEBGL_lose_context") as
          | WEBGL_lose_context
          | null;
        ext?.restoreContext();
      } catch {
        // ignorar — overlay continua até user recarregar
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [lost]);

  if (!lost) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "var(--bg-deep)",
        display: "grid",
        placeItems: "center",
        animation: "fadeIn 400ms ease",
        pointerEvents: "all",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            width: 48,
            height: 48,
            border: "2px solid rgba(192, 153, 255, 0.2)",
            borderTopColor: "var(--neon-magenta)",
            borderRadius: "50%",
            margin: "0 auto 1.5rem",
            animation: "spin 1.2s linear infinite",
          }}
        />
        <p
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.75rem",
            letterSpacing: "0.3em",
            textTransform: "uppercase",
            color: "var(--text-dim)",
          }}
        >
          retomando…
        </p>
      </div>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
