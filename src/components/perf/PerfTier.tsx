"use client";

import { getGPUTier } from "detect-gpu";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Tier = "ultra" | "standard" | "safe";

export type TierConfig = {
  particleCount: number;
  enableBloom: boolean;
  enableChromaticAberration: boolean;
  /** [min, max] — passado para Canvas dpr={[]}. */
  dpr: [number, number];
};

/**
 * Counts radicalmente menores — calibrados para que iGPU típica
 * (Intel UHD, AMD Radeon Vega) rode 60fps. Hardware com GPU dedicada
 * sobe automaticamente para `ultra`. Mesmo `ultra` aqui é um quinto
 * do que era originalmente, porque additive blending com muitas
 * partículas estoura para branco.
 */
const PRESETS: Record<Tier, TierConfig> = {
  ultra: {
    particleCount: 80_000,
    enableBloom: true,
    enableChromaticAberration: true,
    dpr: [1, 1.5],
  },
  standard: {
    particleCount: 25_000,
    enableBloom: true,
    enableChromaticAberration: false,
    dpr: [1, 1.25],
  },
  safe: {
    particleCount: 8_000,
    enableBloom: false,
    enableChromaticAberration: false,
    dpr: [1, 1],
  },
};

type Ctx = {
  tier: Tier;
  config: TierConfig;
  setTier: (t: Tier) => void;
};

const PerfTierContext = createContext<Ctx | null>(null);

export function PerfTierProvider({ children }: { children: ReactNode }) {
  const [tier, setTier] = useState<Tier>("safe");

  useEffect(() => {
    let cancelled = false;
    // Override por URL: ?tier=safe|standard|ultra
    if (typeof window !== "undefined") {
      const forced = new URLSearchParams(window.location.search).get("tier");
      if (forced === "safe" || forced === "standard" || forced === "ultra") {
        setTier(forced);
        return;
      }
    }
    (async () => {
      try {
        const result = await getGPUTier();
        if (cancelled) return;
        // detect-gpu retorna tier 0..3 (3 = topo). Usamos só ultra para tier 3
        // confirmado e standard só para tier 2 dedicado — caso contrário, safe.
        if (result.tier >= 3 && result.gpu && !result.isMobile) setTier("ultra");
        else if (result.tier >= 2 && !result.isMobile) setTier("standard");
        else setTier("safe");
      } catch {
        if (!cancelled) setTier("safe");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<Ctx>(
    () => ({ tier, config: PRESETS[tier], setTier }),
    [tier],
  );

  return <PerfTierContext.Provider value={value}>{children}</PerfTierContext.Provider>;
}

export function usePerfTier(): Ctx {
  const v = useContext(PerfTierContext);
  if (!v) {
    return { tier: "safe", config: PRESETS.safe, setTier: () => {} };
  }
  return v;
}

export { PRESETS };
