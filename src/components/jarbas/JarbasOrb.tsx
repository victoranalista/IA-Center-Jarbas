"use client";

import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  Color,
  IcosahedronGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
} from "three";
import {
  HALO_FRAGMENT_SHADER,
  HALO_VERTEX_SHADER,
  ORB_FRAGMENT_SHADER,
  ORB_VERTEX_SHADER,
} from "./jarbas-shaders";
import type { RealtimeState } from "@/realtime/RealtimeClient";

type StateLook = {
  core: Color;
  glow: Color;
  speed: number;
  displace: number;
  intensity: number;
};

/**
 * Calibrado para SERENIDADE: amplitudes baixas, cores com bastante
 * contraste core/glow para a esfera nunca virar uma bolha disforme.
 */
const LOOKS: Record<RealtimeState | "default", StateLook> = {
  idle:         { core: new Color("#1a1430"), glow: new Color("#9a7bdc"), speed: 0.30, displace: 0.035, intensity: 0.85 },
  connecting:   { core: new Color("#101830"), glow: new Color("#6688c8"), speed: 0.45, displace: 0.030, intensity: 0.70 },
  listening:    { core: new Color("#0a2838"), glow: new Color("#5cf2ff"), speed: 0.45, displace: 0.050, intensity: 1.05 },
  thinking:     { core: new Color("#251e44"), glow: new Color("#c0c0ff"), speed: 1.10, displace: 0.030, intensity: 0.90 },
  speaking:     { core: new Color("#3a1228"), glow: new Color("#ff5cb6"), speed: 0.65, displace: 0.060, intensity: 1.15 },
  error:        { core: new Color("#260606"), glow: new Color("#ff6060"), speed: 0.35, displace: 0.025, intensity: 0.65 },
  disconnected: { core: new Color("#0c0a18"), glow: new Color("#3a3848"), speed: 0.18, displace: 0.020, intensity: 0.45 },
  default:      { core: new Color("#1a1430"), glow: new Color("#9a7bdc"), speed: 0.30, displace: 0.035, intensity: 0.85 },
};

type Props = {
  state: RealtimeState;
  micRMSRef: React.MutableRefObject<{ rms: number }>;
  outputRMSRef: React.MutableRefObject<{ rms: number }>;
};

/**
 * Orb central. Geometria detail=4 (~162 vértices) — 4x mais leve que
 * detail=5. Shader com 1 oitava de simplex noise. Halo plano radial
 * por trás. Audio reactive escolhe fonte por estado.
 */
export default function JarbasOrb({ state, micRMSRef, outputRMSRef }: Props) {
  const meshRef = useRef<Mesh>(null);
  const haloRef = useRef<Mesh>(null);

  const orbGeometry = useMemo(() => new IcosahedronGeometry(1, 4), []);
  const haloGeometry = useMemo(() => new PlaneGeometry(4.2, 4.2), []);

  const orbMaterial = useMemo(() => {
    const look = LOOKS.idle;
    return new ShaderMaterial({
      vertexShader: ORB_VERTEX_SHADER,
      fragmentShader: ORB_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: look.speed },
        uDisplaceAmp: { value: look.displace },
        uAudioRMS: { value: 0 },
        uIntensity: { value: look.intensity },
        uCoreColor: { value: look.core.clone() },
        uGlowColor: { value: look.glow.clone() },
      },
    });
  }, []);

  const haloMaterial = useMemo(() => {
    const look = LOOKS.idle;
    return new ShaderMaterial({
      vertexShader: HALO_VERTEX_SHADER,
      fragmentShader: HALO_FRAGMENT_SHADER,
      uniforms: {
        uColor: { value: look.glow.clone() },
        uIntensity: { value: look.intensity * 0.55 },
        uAudioRMS: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
  }, []);

  // Tween dos uniforms quando muda estado
  const lastState = useRef<string>("idle");
  useEffect(() => {
    const look = LOOKS[state] ?? LOOKS.default;
    if (lastState.current === state) return;
    lastState.current = state;

    const o = orbMaterial.uniforms;
    const h = haloMaterial.uniforms;
    const dur = 0.85;
    const ease = "power2.inOut";
    gsap.to(o.uSpeed,         { value: look.speed,     duration: dur, ease });
    gsap.to(o.uDisplaceAmp,   { value: look.displace,  duration: dur, ease });
    gsap.to(o.uIntensity,     { value: look.intensity, duration: dur, ease });
    tweenColor(o.uCoreColor.value as Color, look.core, dur);
    tweenColor(o.uGlowColor.value as Color, look.glow, dur);
    gsap.to(h.uIntensity, { value: look.intensity * 0.55, duration: dur, ease });
    tweenColor(h.uColor.value as Color, look.glow, dur);
  }, [state, orbMaterial, haloMaterial]);

  useFrame((three, delta) => {
    orbMaterial.uniforms.uTime.value += delta;

    let rms = 0;
    if (state === "speaking")       rms = outputRMSRef.current.rms;
    else if (state === "listening") rms = micRMSRef.current.rms;
    else if (state === "thinking")  rms = 0.18; // pulse de "processando"
    orbMaterial.uniforms.uAudioRMS.value = rms;
    haloMaterial.uniforms.uAudioRMS.value = rms;

    if (haloRef.current) haloRef.current.lookAt(three.camera.position);
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.06;
      meshRef.current.rotation.x += delta * 0.03;
    }
  });

  return (
    <group>
      <mesh ref={haloRef} geometry={haloGeometry} material={haloMaterial} />
      <mesh ref={meshRef} geometry={orbGeometry} material={orbMaterial} />
    </group>
  );
}

function tweenColor(target: Color, dest: Color, duration: number) {
  gsap.to(target, {
    r: dest.r, g: dest.g, b: dest.b,
    duration, ease: "power2.inOut",
  });
}
