"use client";

import dynamic from "next/dynamic";
import { useEffect, type ReactNode } from "react";
import { JarbasProvider, useJarbas } from "@/components/jarbas/JarbasStateContext";
import Transcript from "@/components/transcript/Transcript";
import SectionStage from "@/components/sections/SectionStage";
import DebugPanel from "@/components/jarbas/DebugPanel";
import type { SectionId } from "@/realtime/tools";

const JarbasScene = dynamic(() => import("@/components/jarbas/JarbasScene"), {
  ssr: false,
});

/**
 * Wrapper client da rota /apresentacao. Monta JarbasProvider, cena 3D
 * persistente, transcript live, section stage (invocada por tool call
 * ou hotkey), painel de debug, e binda hotkeys de controle.
 */
export default function ApresentacaoClient({ children }: { children: ReactNode }) {
  return (
    <JarbasProvider>
      <JarbasScene />
      <SectionStage />
      <Transcript />
      <DebugPanel />
      <HotkeysBinder />
      {children}
    </JarbasProvider>
  );
}

const SECTION_HOTKEYS: Record<string, SectionId> = {
  "1": "financeiro",
  "2": "rh",
  "3": "admin",
  "4": "marketing",
  "5": "suprimentos",
  "6": "solar",
  "7": "seguranca",
  q: "visao",
  w: "fechamento",
  "0": "limpar",
};

function HotkeysBinder() {
  const { connect, state, sendUserText, showSection, triggerGreeting } = useJarbas();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      // Espaço = força saudação
      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        triggerGreeting();
        return;
      }

      // R = reconectar
      if ((e.key === "r" || e.key === "R") && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        connect().catch(() => {});
        return;
      }

      // Esc = limpar seção visível
      if (e.key === "Escape") {
        e.preventDefault();
        showSection(null);
        return;
      }

      const id = SECTION_HOTKEYS[e.key.toLowerCase()];
      if (id) {
        e.preventDefault();
        if (id === "limpar") showSection(null);
        else showSection(id);
      }

      if ((e.key === "f" || e.key === "F") && !e.ctrlKey) {
        e.preventDefault();
        sendUserText("Mostre a seção 'fechamento' e diga a frase final.");
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [connect, state, sendUserText, showSection, triggerGreeting]);

  return null;
}
