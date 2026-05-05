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
  Vector3,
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
  shimmer: Color;
  speed: number;
  displace: number;
  intensity: number;
};

const LOOKS: Record<RealtimeState | "default", StateLook> = {
  idle: {
    core: new Color("#3b2860"),
    glow: new Color("#9a7bdc"),
    shimmer: new Color("#c099ff"),
    speed: 0.35,
    displace: 0.06,
    intensity: 0.65,
  },
  connecting: {
    core: new Color("#2a3a5e"),
    glow: new Color("#7090c8"),
    shimmer: new Color("#a0c0e0"),
    speed: 0.5,
    displace: 0.05,
    intensity: 0.5,
  },
  listening: {
    core: new Color("#1a4858"),
    glow: new Color("#5cf2ff"),
    shimmer: new Color("#a0fff8"),
    speed: 0.55,
    displace: 0.09,
    intensity: 0.85,
  },
  thinking: {
    core: new Color("#4a3878"),
    glow: new Color("#c0c0ff"),
    shimmer: new Color("#ffffff"),
    speed: 1.6,
    displace: 0.05,
    intensity: 0.75,
  },
  speaking: {
    core: new Color("#682040"),
    glow: new Color("#ff5cb6"),
    shimmer: new Color("#ffc868"),
    speed: 0.8,
    displace: 0.13,
    intensity: 1.05,
  },
  error: {
    core: new Color("#3a0a0a"),
    glow: new Color("#ff5050"),
    shimmer: new Color("#ff8888"),
    speed: 0.4,
    displace: 0.04,
    intensity: 0.5,
  },
  disconnected: {
    core: new Color("#1a1825"),
    glow: new Color("#3a3848"),
    shimmer: new Color("#5a5870"),
    speed: 0.2,
    displace: 0.03,
    intensity: 0.35,
  },
  default: {
    core: new Color("#3b2860"),
    glow: new Color("#9a7bdc"),
    shimmer: new Color("#c099ff"),
    speed: 0.35,
    displace: 0.06,
    intensity: 0.65,
  },
};

type Props = {
  state: RealtimeState;
  /** Ref do RMS de mic (para listening). */
  micRMSRef: React.MutableRefObject<{ rms: number }>;
  /** Ref do RMS de output (para speaking). */
  outputRMSRef: React.MutableRefObject<{ rms: number }>;
};

/**
 * Orb central — esfera ondulada que "respira" e reage à voz. Estado
 * controla cor + velocidade + amplitude de displacement.
 */
export default function JarbasOrb({ state, micRMSRef, outputRMSRef }: Props) {
  const meshRef = useRef<Mesh>(null);
  const haloRef = useRef<Mesh>(null);

  const orbGeometry = useMemo(() => new IcosahedronGeometry(1, 5), []);
  const haloGeometry = useMemo(() => new PlaneGeometry(6, 6), []);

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
        uShimmerColor: { value: look.shimmer.clone() },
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
        uIntensity: { value: look.intensity * 0.6 },
        uAudioRMS: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
  }, []);

  // Tween dos uniforms quando o estado muda.
  const lastState = useRef<string>("idle");
  useEffect(() => {
    const look = LOOKS[state] ?? LOOKS.default;
    if (lastState.current === state) return;
    lastState.current = state;

    const o = orbMaterial.uniforms;
    const h = haloMaterial.uniforms;
    const dur = 0.8;
    const ease = "power2.out";
    gsap.to(o.uSpeed, { value: look.speed, duration: dur, ease });
    gsap.to(o.uDisplaceAmp, { value: look.displace, duration: dur, ease });
    gsap.to(o.uIntensity, { value: look.intensity, duration: dur, ease });
    tweenColor(o.uCoreColor.value as Color, look.core, dur);
    tweenColor(o.uGlowColor.value as Color, look.glow, dur);
    tweenColor(o.uShimmerColor.value as Color, look.shimmer, dur);
    gsap.to(h.uIntensity, { value: look.intensity * 0.6, duration: dur, ease });
    tweenColor(h.uColor.value as Color, look.glow, dur);
  }, [state, orbMaterial, haloMaterial]);

  // Frame loop: avança uTime, lê RMS do source apropriado por estado.
  const cameraDir = useMemo(() => new Vector3(), []);
  useFrame((three, delta) => {
    orbMaterial.uniforms.uTime.value += delta;
    let rms = 0;
    if (state === "speaking") rms = outputRMSRef.current.rms;
    else if (state === "listening") rms = micRMSRef.current.rms;
    else if (state === "thinking") rms = 0.15; // pseudo-pulso de "processando"
    orbMaterial.uniforms.uAudioRMS.value = rms;
    haloMaterial.uniforms.uAudioRMS.value = rms;

    // Halo sempre encara a câmera
    if (haloRef.current) {
      haloRef.current.lookAt(three.camera.position);
    }
    // Orbe rotaciona devagar (sensação de vida)
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.08;
      meshRef.current.rotation.x += delta * 0.04;
      void cameraDir;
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
    r: dest.r,
    g: dest.g,
    b: dest.b,
    duration,
    ease: "power2.inOut",
  });
}
