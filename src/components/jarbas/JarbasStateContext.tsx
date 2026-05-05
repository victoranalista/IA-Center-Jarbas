"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRealtime } from "@/realtime/useRealtime";
import type {
  DebugEvent,
  RealtimeState,
  ToolCallEvent,
  TranscriptTurn,
} from "@/realtime/RealtimeClient";
import type { SectionId } from "@/realtime/tools";

type AudioRef = React.MutableRefObject<{ rms: number }>;

type Ctx = {
  state: RealtimeState;
  turns: TranscriptTurn[];
  error: string | null;
  events: DebugEvent[];
  apiKey: string | null;
  setApiKey: (k: string | null) => void;
  connect: () => Promise<void>;
  disconnect: () => void;
  sendUserText: (s: string) => void;
  triggerGreeting: () => void;
  /** Seção que Jarbas pediu para mostrar. null = nenhuma. */
  activeSection: SectionId | null;
  /** Trigger manual via hotkey (mesmo destino que Jarbas). */
  showSection: (id: SectionId | null) => void;
  /** Refs que o orbe consulta por frame (sem re-render). */
  micRMSRef: AudioRef;
  outputRMSRef: AudioRef;
};

const Context = createContext<Ctx | null>(null);

const SMOOTHING = 0.85;
const RMS_GATE = 0.0056;

export function JarbasProvider({ children }: { children: ReactNode }) {
  const micRMSRef = useRef({ rms: 0 });
  const outputRMSRef = useRef({ rms: 0 });
  const [activeSection, setActiveSection] = useState<SectionId | null>(null);

  // Setup do mic: AnalyserNode só pra o orb pulsar quando user fala (Realtime
  // já consome o stream em paralelo via WebRTC).
  useEffect(() => {
    let cancelled = false;
    let raf = 0;
    let ctx: AudioContext | null = null;
    let stream: MediaStream | null = null;
    let analyser: AnalyserNode | null = null;
    let smoothed = 0;

    (async () => {
      try {
        if (typeof navigator === "undefined" || !navigator.mediaDevices) return;
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        ctx = new AudioContext();
        if (ctx.state === "suspended") await ctx.resume();
        const src = ctx.createMediaStreamSource(stream);
        analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.7;
        src.connect(analyser);

        const time = new Float32Array(analyser.fftSize);
        const tick = () => {
          if (cancelled || !analyser) return;
          analyser.getFloatTimeDomainData(time);
          let sum = 0;
          for (let i = 0; i < time.length; i++) sum += time[i] * time[i];
          let rms = Math.sqrt(sum / time.length);
          if (rms < RMS_GATE) rms = 0;
          rms = Math.min(rms * 4, 1);
          smoothed = smoothed * SMOOTHING + rms * (1 - SMOOTHING);
          micRMSRef.current.rms = smoothed;
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch {
        // Sem mic — orbe fica sem reatividade de mic, ainda funciona
      }
    })();

    return () => {
      cancelled = true;
      if (raf) cancelAnimationFrame(raf);
      analyser?.disconnect();
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => {});
    };
  }, []);

  // Quando Jarbas chama mostrar_secao, atualiza a seção ativa.
  const handleToolCall = useCallback((e: ToolCallEvent) => {
    if (e.name === "mostrar_secao") {
      const secao = (e.arguments?.secao as SectionId | undefined) ?? null;
      if (secao === "limpar" || !secao) {
        setActiveSection(null);
      } else {
        setActiveSection(secao);
      }
    }
  }, []);

  // Output stream do Jarbas → AnalyserNode separado
  const handleOutputStream = useCallback((stream: MediaStream) => {
    let smoothed = 0;
    try {
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.7;
      src.connect(analyser);
      // NÃO conectar ao destination — o <audio> do RealtimeClient já toca

      const time = new Float32Array(analyser.fftSize);
      const tick = () => {
        analyser.getFloatTimeDomainData(time);
        let sum = 0;
        for (let i = 0; i < time.length; i++) sum += time[i] * time[i];
        let rms = Math.sqrt(sum / time.length);
        if (rms < RMS_GATE) rms = 0;
        rms = Math.min(rms * 3, 1);
        smoothed = smoothed * SMOOTHING + rms * (1 - SMOOTHING);
        outputRMSRef.current.rms = smoothed;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } catch (err) {
      console.error("[jarbas] output stream analyser failed", err);
    }
  }, []);

  const realtime = useRealtime({
    onToolCall: handleToolCall,
    onOutputStream: handleOutputStream,
  });

  const showSection = useCallback((id: SectionId | null) => {
    setActiveSection(id === "limpar" ? null : id);
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      state: realtime.state,
      turns: realtime.turns,
      error: realtime.error,
      events: realtime.events,
      apiKey: realtime.apiKey,
      setApiKey: realtime.setApiKey,
      connect: realtime.connect,
      disconnect: realtime.disconnect,
      sendUserText: realtime.sendUserText,
      triggerGreeting: realtime.triggerGreeting,
      activeSection,
      showSection,
      micRMSRef,
      outputRMSRef,
    }),
    [realtime, activeSection, showSection],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useJarbas() {
  const v = useContext(Context);
  if (!v) throw new Error("useJarbas must be used inside <JarbasProvider>");
  return v;
}
