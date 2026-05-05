"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";

const TARGET_FPS = 55;
const SUSTAINED_FRAMES = 60;
const MIN_DPR = 0.75;
const STEP = 0.25;

/**
 * Monitor de framerate dentro do Canvas. Se fps cai abaixo de 55 por 60
 * frames seguidos, reduz pixelRatio em 0.25 (até MIN_DPR). A redução
 * acontece em uma única chamada para minimizar visibilidade.
 */
export default function AdaptiveDPR() {
  const gl = useThree((s) => s.gl);
  const lowFrameCount = useRef(0);
  const currentDPR = useRef<number | null>(null);

  useFrame((_, delta) => {
    const fps = 1 / delta;
    if (currentDPR.current === null) {
      currentDPR.current = gl.getPixelRatio();
    }
    if (fps < TARGET_FPS) {
      lowFrameCount.current += 1;
    } else {
      lowFrameCount.current = Math.max(0, lowFrameCount.current - 1);
    }
    if (lowFrameCount.current >= SUSTAINED_FRAMES && currentDPR.current > MIN_DPR) {
      const next = Math.max(MIN_DPR, currentDPR.current - STEP);
      gl.setPixelRatio(next);
      currentDPR.current = next;
      lowFrameCount.current = 0;
    }
  });

  return null;
}
