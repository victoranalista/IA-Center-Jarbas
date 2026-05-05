"use client";

import { Canvas } from "@react-three/fiber";
import { useMemo } from "react";
import { useAudio } from "@/components/audio/AudioContextProvider";
import { useAtoControl } from "@/components/controls/AtoControlContext";
import { MOODS } from "@/components/centro-nervoso/moods";
import Organism from "@/components/centro-nervoso/Organism";
import { usePerfTier } from "@/components/perf/PerfTier";
import AdaptiveDPR from "@/components/perf/AdaptiveDPR";
import CameraTimeline from "./CameraTimeline";
import PostFX from "./PostFX";

/**
 * Canvas raiz, montado em app/ato/AtoLayoutClient.tsx (persistente
 * entre rotas-irmãs). Lê estado do AtoControlContext + PerfTier e
 * propaga para Organism / CameraTimeline / PostFX.
 */
export default function SceneRoot() {
  const { audioRef } = useAudio();
  const { atoId, beatId, beat, ato } = useAtoControl();
  const { config } = usePerfTier();

  const mood = useMemo(() => {
    const moodName = ato?.mood ?? "calm";
    return MOODS[moodName] ?? MOODS.calm;
  }, [ato]);

  const activeCluster = beat?.activeCluster ?? 0;
  const cacheKey = `${atoId}.${beatId}`;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
      }}
    >
      <Canvas
        gl={{
          antialias: false,
          alpha: false,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
        }}
        dpr={config.dpr}
        camera={{ position: [0, 0, 14], fov: 55, near: 0.1, far: 100 }}
        style={{ background: "#050409" }}
      >
        <Organism
          mood={mood}
          audioRef={audioRef}
          activeCluster={activeCluster}
          count={config.particleCount}
        />
        <CameraTimeline beat={beat} cacheKey={cacheKey} />
        <PostFX
          bloomIntensity={mood.bloomIntensity}
          enableBloom={config.enableBloom}
          enableChromaticAberration={config.enableChromaticAberration}
        />
        <AdaptiveDPR />
      </Canvas>
    </div>
  );
}
