"use client";

import dynamic from "next/dynamic";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { AudioContextProvider } from "@/components/audio/AudioContextProvider";
import { AtoControlProvider } from "@/components/controls/AtoControlContext";
import { useKeyboardControl } from "@/components/controls/useKeyboardControl";

// Canvas é client-only — ssr:false evita prerender de WebGL no build.
const SceneRoot = dynamic(() => import("@/components/canvas/SceneRoot"), {
  ssr: false,
});

/**
 * Wrapper client que monta SceneRoot persistente e os overlays DOM
 * dos atos por cima. Layouts persistem entre rotas-irmãs no App
 * Router, então /ato/1 → /ato/2 NÃO desmonta o Canvas: organismo
 * neural fica vivo continuamente e o mood interpola via GSAP.
 */
export default function AtoLayoutClient({ children }: { children: ReactNode }) {
  // Leitura do ?audio=lfo direto do window (evita Suspense com static export)
  const [forceLFO, setForceLFO] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("audio") === "lfo") setForceLFO(true);
  }, []);

  return (
    <AudioContextProvider forceLFO={forceLFO}>
      <AtoControlProvider>
        <KeyboardControlBinder />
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
      </AtoControlProvider>
    </AudioContextProvider>
  );
}

function KeyboardControlBinder() {
  // Hotkeys globais: ←→, [], R, Home/End, M (mic toggle).
  // Stats overlay (Shift+F) chega em U9.
  useKeyboardControl();
  return null;
}
