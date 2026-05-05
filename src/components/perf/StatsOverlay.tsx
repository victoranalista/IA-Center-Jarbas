"use client";

import { useEffect, useRef, useState } from "react";
import { useAtoControl } from "@/components/controls/AtoControlContext";
import { useAudio } from "@/components/audio/AudioContextProvider";
import { usePerfTier } from "./PerfTier";

type Props = { visible: boolean };

/**
 * Painel diagnóstico para Victor durante ensaio. Mostra FPS, ato/beat,
 * tier de GPU, fonte de áudio, e RMS. Toggle por Shift+F. Não aparece
 * em apresentação real a menos que Victor abra explicitamente.
 */
export default function StatsOverlay({ visible }: Props) {
  const { atoId, beatId } = useAtoControl();
  const { source, audioRef } = useAudio();
  const { tier } = usePerfTier();
  const [fps, setFps] = useState(0);
  const [rms, setRms] = useState(0);
  const lastTime = useRef(performance.now());
  const frames = useRef(0);

  useEffect(() => {
    if (!visible) return;
    let raf = 0;
    const loop = () => {
      const now = performance.now();
      frames.current += 1;
      if (now - lastTime.current > 500) {
        setFps(Math.round((frames.current * 1000) / (now - lastTime.current)));
        frames.current = 0;
        lastTime.current = now;
        setRms(audioRef.current.rms);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [visible, audioRef]);

  if (!visible) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 16,
        right: 16,
        padding: "0.75rem 1rem",
        background: "rgba(8, 6, 16, 0.85)",
        border: "1px solid rgba(192, 153, 255, 0.2)",
        borderRadius: 8,
        font: "11px ui-monospace, Menlo, Consolas, monospace",
        color: "var(--text-primary)",
        zIndex: 999,
        minWidth: 180,
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        pointerEvents: "none",
      }}
    >
      <div style={{ display: "grid", gridTemplateColumns: "auto auto", gap: "0.25rem 0.75rem" }}>
        <span style={{ opacity: 0.5 }}>FPS</span>
        <span style={{ color: fps < 50 ? "#ff5cb6" : fps < 55 ? "#ffc868" : "#5cf2ff" }}>
          {fps}
        </span>
        <span style={{ opacity: 0.5 }}>ato/beat</span>
        <span>
          {atoId}.{beatId}
        </span>
        <span style={{ opacity: 0.5 }}>tier</span>
        <span style={{ textTransform: "uppercase" }}>{tier}</span>
        <span style={{ opacity: 0.5 }}>audio</span>
        <span style={{ textTransform: "uppercase" }}>{source}</span>
        <span style={{ opacity: 0.5 }}>rms</span>
        <span>{rms.toFixed(3)}</span>
      </div>
    </div>
  );
}
