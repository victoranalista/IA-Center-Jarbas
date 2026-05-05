"use client";

import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  Vignette,
} from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { Vector2 } from "three";

type Props = {
  bloomIntensity?: number;
  enableBloom?: boolean;
  enableChromaticAberration?: boolean;
};

const CA_OFFSET = new Vector2(0.0008, 0.0012);

/**
 * Post-processamento. Bloom + CA controláveis via tier (U9 desliga
 * em hardware fraco). Vignette sempre on (custo mínimo, vende foco).
 */
export default function PostFX({
  bloomIntensity = 0.7,
  enableBloom = true,
  enableChromaticAberration = true,
}: Props) {
  if (!enableBloom && !enableChromaticAberration) {
    // Tier safe — só Vignette
    return (
      <EffectComposer multisampling={0}>
        <Vignette eskil={false} offset={0.1} darkness={0.85} />
      </EffectComposer>
    );
  }

  return (
    <EffectComposer multisampling={0}>
      {enableBloom ? (
        <Bloom
          intensity={bloomIntensity}
          luminanceThreshold={0.2}
          luminanceSmoothing={0.95}
          mipmapBlur
        />
      ) : (
        <></>
      )}
      {enableChromaticAberration ? (
        <ChromaticAberration
          blendFunction={BlendFunction.NORMAL}
          offset={CA_OFFSET}
          radialModulation={true}
          modulationOffset={0.5}
        />
      ) : (
        <></>
      )}
      <Vignette eskil={false} offset={0.1} darkness={0.85} />
    </EffectComposer>
  );
}
