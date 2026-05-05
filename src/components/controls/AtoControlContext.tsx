"use client";

import { useRouter, useParams } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ATOS, getAto, getBeat, getLastBeat, type AtoConfig, type Beat } from "@/lib/atos-config";
import { clamp, readBeatFromWindow, writeBeatToWindow } from "@/lib/url-state";

type Ctx = {
  atoId: number;
  beatId: number;
  ato: AtoConfig | undefined;
  beat: Beat | undefined;
  next: () => void;
  prev: () => void;
  restartAto: () => void;
  goToAto: (id: number) => void;
  goToBeat: (id: number) => void;
  goHome: () => void;
  goEnd: () => void;
};

const AtoControlContext = createContext<Ctx | null>(null);

export function AtoControlProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const atoId = clamp(Number(params?.id ?? "1") || 1, 1, ATOS.length);

  const [beatId, setBeatIdState] = useState<number>(() => 1);

  // Hidrata beat do URL hash quando atoId muda
  useEffect(() => {
    const fromHash = readBeatFromWindow();
    const last = getLastBeat(atoId);
    setBeatIdState(clamp(fromHash ?? 1, 1, last));
    // popstate (botão voltar do browser) — re-hidratar
    const onPop = () => {
      const id = readBeatFromWindow();
      if (id !== null) setBeatIdState(clamp(id, 1, getLastBeat(atoId)));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [atoId]);

  const setBeat = useCallback((id: number) => {
    setBeatIdState(id);
    writeBeatToWindow(id);
  }, []);

  const goToAto = useCallback(
    (id: number) => {
      const target = clamp(id, 1, ATOS.length);
      if (target === atoId) return;
      router.push(`/ato/${target}/`);
    },
    [router, atoId],
  );

  const next = useCallback(() => {
    const last = getLastBeat(atoId);
    if (beatId < last) {
      setBeat(beatId + 1);
    } else if (atoId < ATOS.length) {
      goToAto(atoId + 1);
    }
    // else: no último beat do último ato — fica
  }, [atoId, beatId, goToAto, setBeat]);

  const prev = useCallback(() => {
    if (beatId > 1) {
      setBeat(beatId - 1);
    } else if (atoId > 1) {
      const prevLast = getLastBeat(atoId - 1);
      // Próxima navegação carrega beat = prevLast via hash
      writeBeatToWindow(prevLast);
      goToAto(atoId - 1);
    }
  }, [atoId, beatId, goToAto, setBeat]);

  const restartAto = useCallback(() => setBeat(1), [setBeat]);
  const goHome = useCallback(() => {
    writeBeatToWindow(1);
    if (atoId !== 1) router.push(`/ato/1/`);
    else setBeat(1);
  }, [atoId, router, setBeat]);
  const goEnd = useCallback(() => {
    const last = ATOS[ATOS.length - 1];
    const lastBeat = last.beats[last.beats.length - 1].id;
    writeBeatToWindow(lastBeat);
    if (atoId !== last.id) router.push(`/ato/${last.id}/`);
    else setBeat(lastBeat);
  }, [atoId, router, setBeat]);

  const goToBeat = useCallback(
    (id: number) => setBeat(clamp(id, 1, getLastBeat(atoId))),
    [atoId, setBeat],
  );

  const value = useMemo<Ctx>(() => {
    return {
      atoId,
      beatId,
      ato: getAto(atoId),
      beat: getBeat(atoId, beatId),
      next,
      prev,
      restartAto,
      goToAto,
      goToBeat,
      goHome,
      goEnd,
    };
  }, [atoId, beatId, next, prev, restartAto, goToAto, goToBeat, goHome, goEnd]);

  return <AtoControlContext.Provider value={value}>{children}</AtoControlContext.Provider>;
}

export function useAtoControl() {
  const v = useContext(AtoControlContext);
  if (!v) throw new Error("useAtoControl must be used inside <AtoControlProvider>");
  return v;
}
