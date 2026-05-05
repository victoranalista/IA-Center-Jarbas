"use client";

import { Canvas } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useJarbas } from "./JarbasStateContext";
import JarbasOrb from "./JarbasOrb";

/**
 * Canvas do Jarbas. Câmera fixa, dpr conservador, bloom suave.
 * Antialias on para esferas mais limpas em qualquer DPR.
 */
export default function JarbasScene() {
  const { state, micRMSRef, outputRMSRef } = useJarbas();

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
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
        }}
        dpr={[1, 1.25]}
        camera={{ position: [0, 0, 4], fov: 50, near: 0.1, far: 100 }}
        style={{ background: "#04020a" }}
      >
        <JarbasOrb state={state} micRMSRef={micRMSRef} outputRMSRef={outputRMSRef} />
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.45} luminanceThreshold={0.55} luminanceSmoothing={0.85} mipmapBlur />
          <Vignette eskil={false} offset={0.2} darkness={0.7} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
