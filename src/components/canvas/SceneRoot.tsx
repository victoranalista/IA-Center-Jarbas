"use client";

import { Canvas } from "@react-three/fiber";
import { useParams, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import Organism from "../centro-nervoso/Organism";
import { moodForAto } from "../centro-nervoso/moods";
import PostFX from "./PostFX";

/**
 * Canvas raiz, montado em app/ato/layout.tsx. Como layouts persistem
 * entre rotas-irmãs no App Router, o organismo NÃO desmonta ao trocar
 * de ato — apenas o mood interpola.
 */
export default function SceneRoot() {
  const params = useParams<{ id?: string }>();
  const search = useSearchParams();

  const atoId = useMemo(() => {
    const id = Number(params?.id ?? "1");
    return Number.isFinite(id) && id >= 1 && id <= 6 ? id : 1;
  }, [params?.id]);

  const mood = useMemo(() => moodForAto(atoId), [atoId]);

  // ?audio=lfo no URL (vem da warm-up "modo simulado") força LFO em U3.
  const audioMode = search?.get("audio") ?? "auto";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
      }}
      data-audio-mode={audioMode}
    >
      <Canvas
        gl={{
          antialias: false,
          alpha: false,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
        }}
        dpr={[1, 2]}
        camera={{ position: [0, 0, 8], fov: 55, near: 0.1, far: 100 }}
        style={{ background: "#050409" }}
      >
        <Organism mood={mood} />
        <PostFX bloomIntensity={mood.bloomIntensity} />
      </Canvas>
    </div>
  );
}
