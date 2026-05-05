"use client";

import { useEffect } from "react";
import { useAtoControl } from "./AtoControlContext";
import { useAudio } from "@/components/audio/AudioContextProvider";

type Options = {
  onToggleStats?: () => void;
};

/**
 * Liga as hotkeys globais aos controles de ato e áudio. Deve ser chamado
 * uma vez no layout dos atos (AtoLayoutClient) — DENTRO de ambos os
 * Providers.
 */
export function useKeyboardControl(opts: Options = {}) {
  const { next, prev, restartAto, goToAto, goHome, goEnd, atoId } = useAtoControl();
  const audio = useAudio();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      // Ignorar se houver foco em input/textarea
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        prev();
      } else if (e.key === "[") {
        e.preventDefault();
        goToAto(Math.max(1, atoId - 1));
      } else if (e.key === "]") {
        e.preventDefault();
        goToAto(Math.min(6, atoId + 1));
      } else if (e.key === "r" || e.key === "R") {
        if (e.ctrlKey || e.metaKey) return; // não interceptar reload
        e.preventDefault();
        restartAto();
      } else if (e.key === "Home") {
        e.preventDefault();
        goHome();
      } else if (e.key === "End") {
        e.preventDefault();
        goEnd();
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        audio.toggleSource();
      } else if ((e.key === "f" || e.key === "F") && e.shiftKey) {
        e.preventDefault();
        opts.onToggleStats?.();
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, restartAto, goToAto, goHome, goEnd, atoId, audio, opts]);
}
