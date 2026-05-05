"use client";

import dynamic from "next/dynamic";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { AudioContextProvider } from "@/components/audio/AudioContextProvider";

// Canvas é client-only — ssr:false evita prerender de WebGL no build.
const SceneRoot = dynamic(() => import("@/components/canvas/SceneRoot"), {
  ssr: false,
});

/**
 * Wrapper client que monta SceneRoot persistente e os overlays DOM
 * dos atos por cima. Como layouts persistem entre rotas-irmãs no App
 * Router, navegar entre /ato/1 → /ato/2 não desmonta o Canvas: o
 * organismo neural fica vivo continuamente e o mood interpola.
 *
 * O AudioContextProvider vive aqui (fora do Canvas) e é repassado para
 * o Organism via prop em SceneRoot — o Canvas do R3F isola contextos.
 */
export default function AtoLayoutClient({ children }: { children: ReactNode }) {
  // Leitura do ?audio=lfo direto do window (evita Suspense boundary com static export)
  const [forceLFO, setForceLFO] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("audio") === "lfo") setForceLFO(true);
  }, []);

  return (
    <AudioContextProvider forceLFO={forceLFO}>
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
    </AudioContextProvider>
  );
}
