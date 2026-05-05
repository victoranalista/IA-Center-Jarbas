"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";

// Canvas é client-only — ssr:false evita prerender de WebGL no build.
const SceneRoot = dynamic(() => import("@/components/canvas/SceneRoot"), {
  ssr: false,
});

/**
 * Wrapper client que monta SceneRoot persistente e os overlays DOM
 * dos atos por cima. Como layouts persistem entre rotas-irmãs no App
 * Router, navegar entre /ato/1 → /ato/2 não desmonta o Canvas: o
 * organismo neural fica vivo continuamente e o mood interpola.
 */
export default function AtoLayoutClient({ children }: { children: ReactNode }) {
  return (
    <>
      <SceneRoot />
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
    </>
  );
}
