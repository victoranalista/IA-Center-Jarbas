"use client";

import { Canvas } from "@react-three/fiber";
import { useJarbas } from "./JarbasStateContext";
import JarbasOrb from "./JarbasOrb";

/**
 * Canvas do Jarbas — minimalista. SEM postprocessing (bloom causa
 * pressão de memória GPU que pode disparar context-lost em hardware
 * fraco/HMR). Visual depende do shader emissivo + halo + alpha.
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
          powerPreference: "low-power",
          stencil: false,
          depth: false,
          preserveDrawingBuffer: false,
        }}
        dpr={[1, 1]}
        camera={{ position: [0, 0, 4], fov: 50, near: 0.1, far: 100 }}
        style={{ background: "#04020a" }}
      >
        <JarbasOrb state={state} micRMSRef={micRMSRef} outputRMSRef={outputRMSRef} />
      </Canvas>
    </div>
  );
}
