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

type Props = {
  mood: Mood;
  /** Quantidade de partículas. Tier-tunada em U9. */
  count?: number;
  /** Cluster ativo no ATO 2 (1=sistemas, 2=Slack, 3=novos negócios). 0 = todos. */
  activeCluster?: number;
  /** Audio RMS suavizado vindo do mic ou LFO (0..1). Provido por U3. */
  audioRMS?: number;
};

/**
 * Organismo neural persistente do site. ~500k partículas instanciadas
 * com curl-noise + iridescent shader. Mood transitions via GSAP tween.
 */
export default function Organism({
  mood,
  count = 200_000,
  activeCluster = 0,
  audioRMS = 0,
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
        uAudioRMS: { value: audioRMS },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    // O eslint-disable é proposital — só queremos um material por vida do componente.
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

  // Tween dos parâmetros não-mood (cluster, audio) — mais rápido para resposta vívida.
  if (material.uniforms.uActiveCluster.value !== activeCluster) {
    gsap.to(material.uniforms.uActiveCluster, {
      value: activeCluster,
      duration: 0.6,
      ease: "power2.out",
    });
  }
  // Audio é atualizado por frame (sem tween — vem já suavizado de U3)
  material.uniforms.uAudioRMS.value = audioRMS;

  useFrame((_, delta) => {
    material.uniforms.uTime.value += delta;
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

// Exporta MOODS para conveniência (evita import adicional em SceneRoot)
export { MOODS };
