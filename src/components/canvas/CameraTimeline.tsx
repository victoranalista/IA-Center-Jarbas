"use client";

import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useRef } from "react";
import { Vector3 } from "three";
import type { Beat } from "@/lib/atos-config";

type Props = {
  beat?: Beat;
  /** Composta a partir do (atoId, beatId) — força re-tween a cada mudança. */
  cacheKey: string;
};

/**
 * Anima a câmera entre waypoints via GSAP. Deve ser renderizado dentro
 * do Canvas (usa useThree). Tween dura `beat.duration` com easing
 * `beat.ease`. Sem roll — só posição + lookAt para evitar motion sickness.
 */
export default function CameraTimeline({ beat, cacheKey }: Props) {
  const camera = useThree((s) => s.camera);
  const lookAtRef = useRef(new Vector3(0, 0, 0));
  const lastKey = useRef<string>("");
  const initialized = useRef(false);

  useEffect(() => {
    if (!beat) return;
    if (lastKey.current === cacheKey) return;
    lastKey.current = cacheKey;

    if (!initialized.current) {
      // Primeiro beat: snap (sem tween) para evitar voo do default 0,0,8
      camera.position.set(...beat.cameraPos);
      lookAtRef.current.set(...beat.lookAt);
      camera.lookAt(lookAtRef.current);
      initialized.current = true;
      return;
    }

    gsap.to(camera.position, {
      x: beat.cameraPos[0],
      y: beat.cameraPos[1],
      z: beat.cameraPos[2],
      duration: beat.duration,
      ease: beat.ease,
      overwrite: "auto",
    });
    gsap.to(lookAtRef.current, {
      x: beat.lookAt[0],
      y: beat.lookAt[1],
      z: beat.lookAt[2],
      duration: beat.duration,
      ease: beat.ease,
      overwrite: "auto",
    });
  }, [beat, cacheKey, camera]);

  // Aplica lookAt a cada frame (gsap só atualiza lookAtRef.current — precisamos chamar lookAt)
  useFrame(() => {
    camera.lookAt(lookAtRef.current);
  });

  return null;
}
