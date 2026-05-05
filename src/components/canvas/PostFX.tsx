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
  enableChromaticAberration?: boolean;
};

const CA_OFFSET = new Vector2(0.0008, 0.0012);

/**
 * Pós-processamento do Centro Nervoso. Combinação calibrada para
 * sensação iridescente sem virar "festival" — bloom moderado, CA sutil,
 * vignette para focar o olhar no centro.
 */
export default function PostFX({
  bloomIntensity = 0.7,
  enableChromaticAberration = true,
}: Props) {
  return (
    <EffectComposer multisampling={0}>
      <Bloom
        intensity={bloomIntensity}
        luminanceThreshold={0.2}
        luminanceSmoothing={0.95}
        mipmapBlur
      />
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
