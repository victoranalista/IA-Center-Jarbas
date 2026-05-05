"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  Color,
  IcosahedronGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  TorusGeometry,
} from "three";
import {
  HALO_FRAGMENT_SHADER,
  HALO_VERTEX_SHADER,
  ORB_FRAGMENT_SHADER,
  ORB_VERTEX_SHADER,
} from "../jarbas/jarbas-shaders";

/**
 * Cena 3D da landing. Núcleo orgânico ao centro, 3 anéis orbitais
 * inclinados, partículas finas drifting, halo radial atrás. Sem mic,
 * sem API, sem nada de rede — leve, autônoma, "vinda do futuro".
 */
export default function LandingScene() {
  return (
    <Canvas
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
        stencil: false,
        depth: true,
      }}
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.4, 5], fov: 48, near: 0.1, far: 100 }}
      style={{ background: "#04020a" }}
    >
      <Halo />
      <CoreOrb />
      <Ring radius={2.2} thickness={0.012} tilt={[Math.PI / 5, 0, 0]} hue="#c099ff" speed={0.15} />
      <Ring radius={2.65} thickness={0.008} tilt={[0, Math.PI / 6, Math.PI / 3]} hue="#5cf2ff" speed={-0.09} />
      <Ring radius={3.1} thickness={0.006} tilt={[Math.PI / 3.5, Math.PI / 4, 0]} hue="#ffc868" speed={0.06} />

      <Sparkles count={220} scale={[10, 7, 8]} size={2.4} speed={0.18} color="#c099ff" opacity={0.45} />
      <Sparkles count={120} scale={[14, 4, 14]} size={1.6} speed={0.25} color="#5cf2ff" opacity={0.32} />

      <EffectComposer multisampling={0}>
        <Bloom intensity={0.7} luminanceThreshold={0.45} luminanceSmoothing={0.85} mipmapBlur />
        <Vignette eskil={false} offset={0.2} darkness={0.85} />
      </EffectComposer>
    </Canvas>
  );
}

function CoreOrb() {
  const meshRef = useRef<Mesh>(null);
  const geometry = useMemo(() => new IcosahedronGeometry(1.05, 5), []);

  const material = useMemo(() => {
    return new ShaderMaterial({
      vertexShader: ORB_VERTEX_SHADER,
      fragmentShader: ORB_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: 0.45 },
        uDisplaceAmp: { value: 0.085 },
        uAudioRMS: { value: 0 },
        uIntensity: { value: 0.85 },
        uCoreColor: { value: new Color("#3b2a70") },
        uGlowColor: { value: new Color("#bd92ff") },
        uShimmerColor: { value: new Color("#ffc868") },
      },
    });
  }, []);

  useFrame((_, delta) => {
    material.uniforms.uTime.value += delta;
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.06;
      meshRef.current.rotation.x += delta * 0.03;
    }
  });

  return <mesh ref={meshRef} geometry={geometry} material={material} />;
}

function Halo() {
  const meshRef = useRef<Mesh>(null);
  const geometry = useMemo(() => new PlaneGeometry(7, 7), []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: HALO_VERTEX_SHADER,
        fragmentShader: HALO_FRAGMENT_SHADER,
        uniforms: {
          uColor: { value: new Color("#bd92ff") },
          uIntensity: { value: 0.55 },
          uAudioRMS: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [],
  );

  useFrame((three) => {
    if (meshRef.current) meshRef.current.lookAt(three.camera.position);
  });

  return <mesh ref={meshRef} geometry={geometry} material={material} />;
}

function Ring({
  radius,
  thickness,
  tilt,
  hue,
  speed,
}: {
  radius: number;
  thickness: number;
  tilt: [number, number, number];
  hue: string;
  speed: number;
}) {
  const meshRef = useRef<Mesh>(null);
  const geometry = useMemo(
    () => new TorusGeometry(radius, thickness, 24, 240),
    [radius, thickness],
  );
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform float uSpeed;
          varying float vBand;
          void main() {
            // Banda animada ao longo do anel para sensação de fluxo
            float a = atan(position.y, position.x);
            vBand = sin(a * 4.0 + uTime * uSpeed * 6.28318) * 0.5 + 0.5;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          precision highp float;
          uniform vec3 uColor;
          varying float vBand;
          void main() {
            float intensity = pow(vBand, 1.6) * 0.9 + 0.15;
            gl_FragColor = vec4(uColor * intensity, intensity);
          }
        `,
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: speed },
          uColor: { value: new Color(hue) },
        },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [hue, speed],
  );

  useFrame((_, delta) => {
    material.uniforms.uTime.value += delta;
    if (meshRef.current) {
      meshRef.current.rotation.x += delta * 0.04 * Math.sign(speed || 1);
      meshRef.current.rotation.y += delta * 0.03 * Math.sign(speed || 1);
    }
  });

  return <mesh ref={meshRef} geometry={geometry} material={material} rotation={tilt} />;
}
