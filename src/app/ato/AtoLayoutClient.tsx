"use client";

import dynamic from "next/dynamic";
import {
  Suspense,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { AudioContextProvider } from "@/components/audio/AudioContextProvider";
import { AtoControlProvider } from "@/components/controls/AtoControlContext";
import { useKeyboardControl } from "@/components/controls/useKeyboardControl";
import { PerfTierProvider } from "@/components/perf/PerfTier";
import StatsOverlay from "@/components/perf/StatsOverlay";
import WebGLContextLost from "@/components/failsafe/WebGLContextLost";

// Canvas é client-only — ssr:false evita prerender de WebGL no build.
const SceneRoot = dynamic(() => import("@/components/canvas/SceneRoot"), {
  ssr: false,
});

/**
 * Wrapper client que monta SceneRoot persistente, Providers, hotkeys
 * globais, painel de stats e failsafe de WebGL context loss.
 */
export default function AtoLayoutClient({ children }: { children: ReactNode }) {
  const [forceLFO, setForceLFO] = useState(false);
  const [statsVisible, setStatsVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("audio") === "lfo") setForceLFO(true);
    // Permite habilitar stats com ?stats=1 também
    if (params.get("stats") === "1") setStatsVisible(true);
  }, []);

  const toggleStats = useCallback(() => setStatsVisible((v) => !v), []);

  return (
    <PerfTierProvider>
      <AudioContextProvider forceLFO={forceLFO}>
        <AtoControlProvider>
          <KeyboardControlBinder onToggleStats={toggleStats} />
          <Suspense fallback={null}>
            <SceneRoot />
          </Suspense>
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 1,
              pointerEvents: "none",
            }}
          >
            {children}
          </div>
          <StatsOverlay visible={statsVisible} />
          <WebGLContextLost />
        </AtoControlProvider>
      </AudioContextProvider>
    </PerfTierProvider>
  );
}

function KeyboardControlBinder({ onToggleStats }: { onToggleStats: () => void }) {
  useKeyboardControl({ onToggleStats });
  return null;
}
