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

const PRESETS: Record<Tier, TierConfig> = {
  ultra: {
    particleCount: 400_000,
    enableBloom: true,
    enableChromaticAberration: true,
    dpr: [1, 2],
  },
  standard: {
    particleCount: 150_000,
    enableBloom: true,
    enableChromaticAberration: false,
    dpr: [1, 1.5],
  },
  safe: {
    particleCount: 40_000,
    enableBloom: false,
    enableChromaticAberration: false,
    dpr: [1, 1],
  },
};

type Ctx = {
  tier: Tier;
  config: TierConfig;
  /** Permite override manual em ensaio (Ctrl+1/2/3 ou via dev tools). */
  setTier: (t: Tier) => void;
};

const PerfTierContext = createContext<Ctx | null>(null);

export function PerfTierProvider({ children }: { children: ReactNode }) {
  const [tier, setTier] = useState<Tier>("standard");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await getGPUTier();
        if (cancelled) return;
        // detect-gpu retorna tier 0..3 (3 = topo)
        if (result.tier >= 3) setTier("ultra");
        else if (result.tier >= 2) setTier("standard");
        else setTier("safe");
      } catch {
        if (!cancelled) setTier("standard");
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
    // Default seguro caso usado fora do provider — não falha no SSR.
    return { tier: "standard", config: PRESETS.standard, setTier: () => {} };
  }
  return v;
}

export { PRESETS };
