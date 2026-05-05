"use client";

import { Canvas, useFrame } from "@react-three/fiber";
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
 * Cena 3D da landing — versão LEVE. Sem postprocessing, sem Sparkles
 * (cada Sparkle = um drawcall + textura), apenas: orb central + 3 anéis.
 * Halo radial atrás. Bloom é simulado pelas próprias cores emissivas
 * do shader. Hardware fraco roda 60fps tranquilo.
 */
export default function LandingScene() {
  return (
    <Canvas
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "low-power",
        stencil: false,
        depth: false,
      }}
      dpr={[1, 1]}
      camera={{ position: [0, 0.4, 5], fov: 48, near: 0.1, far: 100 }}
      style={{ background: "#04020a" }}
    >
      <Halo />
      <CoreOrb />
      <Ring radius={2.0} thickness={0.012} tilt={[Math.PI / 5, 0, 0]} hue="#c099ff" speed={0.15} />
      <Ring radius={2.45} thickness={0.008} tilt={[0, Math.PI / 6, Math.PI / 3]} hue="#5cf2ff" speed={-0.09} />
      <Ring radius={2.85} thickness={0.006} tilt={[Math.PI / 3.5, Math.PI / 4, 0]} hue="#ffc868" speed={0.06} />
    </Canvas>
  );
}

function CoreOrb() {
  const meshRef = useRef<Mesh>(null);
  const geometry = useMemo(() => new IcosahedronGeometry(1.0, 4), []);

  const material = useMemo(() => {
    return new ShaderMaterial({
      vertexShader: ORB_VERTEX_SHADER,
      fragmentShader: ORB_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: 0.4 },
        uDisplaceAmp: { value: 0.06 },
        uAudioRMS: { value: 0 },
        uIntensity: { value: 1.0 },
        uCoreColor: { value: new Color("#2c1f54") },
        uGlowColor: { value: new Color("#bd92ff") },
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
  const geometry = useMemo(() => new PlaneGeometry(5, 5), []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: HALO_VERTEX_SHADER,
        fragmentShader: HALO_FRAGMENT_SHADER,
        uniforms: {
          uColor: { value: new Color("#bd92ff") },
          uIntensity: { value: 0.7 },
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
    () => new TorusGeometry(radius, thickness, 16, 120),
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
