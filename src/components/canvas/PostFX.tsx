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

const CA_OFFSET = new Vector2(0.0006, 0.0009);

/**
 * Post-processamento. Bloom calibrado bem baixo + threshold alto para
 * só os picos brilharem (não a cena inteira). Chromatic aberration
 * sutil só em hardware top.
 */
export default function PostFX({
  bloomIntensity = 0.25,
  enableBloom = true,
  enableChromaticAberration = false,
}: Props) {
  if (!enableBloom && !enableChromaticAberration) {
    return (
      <EffectComposer multisampling={0}>
        <Vignette eskil={false} offset={0.15} darkness={0.85} />
      </EffectComposer>
    );
  }

  return (
    <EffectComposer multisampling={0}>
      {enableBloom ? (
        <Bloom
          intensity={bloomIntensity}
          luminanceThreshold={0.7}
          luminanceSmoothing={0.6}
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
      <Vignette eskil={false} offset={0.15} darkness={0.85} />
    </EffectComposer>
  );
}
