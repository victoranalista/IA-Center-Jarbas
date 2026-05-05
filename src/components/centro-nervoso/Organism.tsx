"use client";

import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Points,
  ShaderMaterial,
} from "three";
import {
  ORGANISM_FRAGMENT_SHADER,
  ORGANISM_VERTEX_SHADER,
} from "./shaders";
import type { Mood } from "./moods";
import { MOODS } from "./moods";
import type { AudioState } from "@/components/audio/AudioContextProvider";

type Props = {
  mood: Mood;
  /** Quantidade de partículas. Tier-tunada em U9. */
  count?: number;
  /** Cluster ativo no ATO 2 (1=sistemas, 2=Slack, 3=novos negócios). 0 = todos. */
  activeCluster?: number;
  /** Ref de estado de áudio fornecida pelo AudioContextProvider. */
  audioRef?: React.MutableRefObject<AudioState>;
};

/**
 * Organismo neural persistente do site. ~200k partículas instanciadas
 * com curl-noise + iridescent shader. Mood transitions via GSAP tween.
 */
export default function Organism({
  mood,
  count = 200_000,
  activeCluster = 0,
  audioRef,
}: Props) {
  const pointsRef = useRef<Points>(null);

  // Geometria gerada uma vez. Posições em esfera + atributos auxiliares.
  const geometry = useMemo(() => {
    const geo = new BufferGeometry();
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    const clusters = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Distribuição esférica balanceada (Marsaglia)
      let u: number, v: number, s: number;
      do {
        u = Math.random() * 2 - 1;
        v = Math.random() * 2 - 1;
        s = u * u + v * v;
      } while (s >= 1 || s === 0);
      const factor = Math.sqrt(1 - s);
      const x = 2 * u * factor;
      const y = 2 * v * factor;
      const z = 1 - 2 * s;

      // Raio com bias central (mais denso no miolo)
      const r = Math.pow(Math.random(), 0.6) * 3.5;

      positions[i * 3] = x * r;
      positions[i * 3 + 1] = y * r;
      positions[i * 3 + 2] = z * r;

      seeds[i * 3] = Math.random() * 2 - 1;
      seeds[i * 3 + 1] = Math.random() * 2 - 1;
      seeds[i * 3 + 2] = Math.random() * 2 - 1;

      // Cluster atribuído por região: 0/1/2 (3 papéis em ATO 2)
      // Heurística simples: hemisfério Y + sinal X
      clusters[i] = y > 0 ? 0 : x > 0 ? 1 : 2;
    }

    geo.setAttribute("position", new BufferAttribute(positions, 3));
    geo.setAttribute("aSeed", new BufferAttribute(seeds, 3));
    geo.setAttribute("aCluster", new BufferAttribute(clusters, 1));
    return geo;
  }, [count]);

  // Material com uniforms tweenable
  const material = useMemo(() => {
    return new ShaderMaterial({
      vertexShader: ORGANISM_VERTEX_SHADER,
      fragmentShader: ORGANISM_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uMoodSpeed: { value: mood.speed },
        uMoodDisplace: { value: mood.displace },
        uMoodDensity: { value: mood.density },
        uMoodHueShift: { value: mood.hueShift },
        uMoodOpacity: { value: mood.opacity },
        uMoodColorA: { value: mood.colorA.clone() },
        uMoodColorB: { value: mood.colorB.clone() },
        uMoodColorC: { value: mood.colorC.clone() },
        uActiveCluster: { value: activeCluster },
        uAudioRMS: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    // Materializa só uma vez por vida do componente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tween dos uniforms quando o mood muda. Duração 1.5s power2.inOut.
  const lastMoodName = useRef<string>(mood.name);
  if (lastMoodName.current !== mood.name) {
    lastMoodName.current = mood.name;
    const u = material.uniforms;
    gsap.to(u.uMoodSpeed, { value: mood.speed, duration: 1.5, ease: "power2.inOut" });
    gsap.to(u.uMoodDisplace, { value: mood.displace, duration: 1.5, ease: "power2.inOut" });
    gsap.to(u.uMoodDensity, { value: mood.density, duration: 1.5, ease: "power2.inOut" });
    gsap.to(u.uMoodHueShift, { value: mood.hueShift, duration: 1.5, ease: "power2.inOut" });
    gsap.to(u.uMoodOpacity, { value: mood.opacity, duration: 1.5, ease: "power2.inOut" });
    tweenColor(u.uMoodColorA.value as Color, mood.colorA);
    tweenColor(u.uMoodColorB.value as Color, mood.colorB);
    tweenColor(u.uMoodColorC.value as Color, mood.colorC);
  }

  // Tween dos parâmetros não-mood (cluster) — mais rápido para resposta vívida.
  if (material.uniforms.uActiveCluster.value !== activeCluster) {
    gsap.to(material.uniforms.uActiveCluster, {
      value: activeCluster,
      duration: 0.6,
      ease: "power2.out",
    });
  }

  // Loop por frame: avança uTime, lê audio do ref (já suavizado pelo provider)
  useFrame((_, delta) => {
    material.uniforms.uTime.value += delta;
    if (audioRef) material.uniforms.uAudioRMS.value = audioRef.current.rms;
  });

  return <points ref={pointsRef} geometry={geometry} material={material} frustumCulled={false} />;
}

function tweenColor(target: Color, dest: Color) {
  gsap.to(target, {
    r: dest.r,
    g: dest.g,
    b: dest.b,
    duration: 1.5,
    ease: "power2.inOut",
  });
}

// Re-exporta para conveniência
export { MOODS };
