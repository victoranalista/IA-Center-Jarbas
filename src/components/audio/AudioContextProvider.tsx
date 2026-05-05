"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

export type AudioSource = "idle" | "mic" | "lfo";

export type AudioState = {
  rms: number;
  bands: [number, number, number]; // low, mid, high (0..1)
  source: AudioSource;
};

type Ctx = {
  /** Ref atualizada por frame com o estado de áudio. NUNCA causa re-render. */
  audioRef: React.MutableRefObject<AudioState>;
  /** Alterna entre mic e LFO. Tecla M dispara isso (ver U4). */
  toggleSource: () => void;
  /** Estado leve só para UI (ex: indicador de modo no warm-up); muda raramente. */
  source: AudioSource;
};

const AudioCtx = createContext<Ctx | null>(null);

const RMS_GATE_LINEAR = 0.0056; // ~ -45 dB
const SMOOTHING = 0.85;

type Props = {
  children: ReactNode;
  /** Se true, força LFO ao invés de tentar mic. */
  forceLFO?: boolean;
};

export function AudioContextProvider({ children, forceLFO = false }: Props) {
  const audioRef = useRef<AudioState>({ rms: 0, bands: [0, 0, 0], source: "idle" });
  const [source, setSource] = useState<AudioSource>("idle");

  // Refs internas que sobrevivem a remounts mas isolam por instância
  const internals = useRef<{
    ctx?: AudioContext;
    micStream?: MediaStream;
    analyzer?: AnalyserNode;
    rafId?: number;
    smoothedRMS: number;
    smoothedBands: [number, number, number];
    teardown?: () => void;
  }>({ smoothedRMS: 0, smoothedBands: [0, 0, 0] });

  // Boot do áudio: tenta mic (a menos que forceLFO), cai para LFO em qualquer falha.
  useEffect(() => {
    let cancelled = false;
    const inst = internals.current;

    async function startMic() {
      if (forceLFO) throw new Error("forceLFO");
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        throw new Error("no mediaDevices");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
      });
      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        throw new Error("cancelled");
      }
      const ctx = new AudioContext();
      // Resume é necessário em alguns browsers até o user gesture chegar.
      if (ctx.state === "suspended") await ctx.resume();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.7; // smoothing extra acima do nosso EMA
      src.connect(analyser);
      inst.ctx = ctx;
      inst.micStream = stream;
      inst.analyzer = analyser;
    }

    function loopMic() {
      const a = inst.analyzer;
      if (!a) return;
      const time = new Float32Array(a.fftSize);
      const freq = new Uint8Array(a.frequencyBinCount);

      const tick = () => {
        if (cancelled) return;
        a.getFloatTimeDomainData(time);
        // RMS no domínio do tempo
        let sum = 0;
        for (let i = 0; i < time.length; i++) sum += time[i] * time[i];
        let rms = Math.sqrt(sum / time.length);
        if (rms < RMS_GATE_LINEAR) rms = 0;
        rms = Math.min(rms * 4, 1); // headroom; mic costuma vir baixo

        a.getByteFrequencyData(freq);
        const n = freq.length;
        const lowEnd = Math.floor(n * 0.05);
        const midEnd = Math.floor(n * 0.25);
        let lo = 0, mi = 0, hi = 0;
        for (let i = 0; i < lowEnd; i++) lo += freq[i];
        for (let i = lowEnd; i < midEnd; i++) mi += freq[i];
        for (let i = midEnd; i < n; i++) hi += freq[i];
        lo = lo / (lowEnd * 255);
        mi = mi / ((midEnd - lowEnd) * 255);
        hi = hi / ((n - midEnd) * 255);

        // EMA smoothing
        inst.smoothedRMS = inst.smoothedRMS * SMOOTHING + rms * (1 - SMOOTHING);
        inst.smoothedBands[0] = inst.smoothedBands[0] * SMOOTHING + lo * (1 - SMOOTHING);
        inst.smoothedBands[1] = inst.smoothedBands[1] * SMOOTHING + mi * (1 - SMOOTHING);
        inst.smoothedBands[2] = inst.smoothedBands[2] * SMOOTHING + hi * (1 - SMOOTHING);

        audioRef.current.rms = inst.smoothedRMS;
        audioRef.current.bands = [...inst.smoothedBands] as [number, number, number];

        inst.rafId = requestAnimationFrame(tick);
      };
      inst.rafId = requestAnimationFrame(tick);
    }

    function startLFO() {
      const ctx = inst.ctx ?? new AudioContext();
      inst.ctx = ctx;
      const t0 = ctx.currentTime;
      const tick = () => {
        if (cancelled) return;
        const t = ctx.currentTime - t0;
        // Pseudo-respiração com batimento composto, evita ritmo metronômico
        const breath = (Math.sin(t * 0.45) * 0.5 + 0.5) * (Math.sin(t * 0.13 + 1.7) * 0.4 + 0.6);
        const rms = breath * 0.45;
        const lo = (Math.sin(t * 0.31) * 0.5 + 0.5) * 0.6;
        const mi = (Math.sin(t * 0.6 + 1.2) * 0.5 + 0.5) * 0.5;
        const hi = (Math.sin(t * 1.15 + 3.1) * 0.5 + 0.5) * 0.4;

        inst.smoothedRMS = inst.smoothedRMS * SMOOTHING + rms * (1 - SMOOTHING);
        inst.smoothedBands[0] = inst.smoothedBands[0] * SMOOTHING + lo * (1 - SMOOTHING);
        inst.smoothedBands[1] = inst.smoothedBands[1] * SMOOTHING + mi * (1 - SMOOTHING);
        inst.smoothedBands[2] = inst.smoothedBands[2] * SMOOTHING + hi * (1 - SMOOTHING);

        audioRef.current.rms = inst.smoothedRMS;
        audioRef.current.bands = [...inst.smoothedBands] as [number, number, number];

        inst.rafId = requestAnimationFrame(tick);
      };
      inst.rafId = requestAnimationFrame(tick);
    }

    inst.teardown = () => {
      if (inst.rafId) cancelAnimationFrame(inst.rafId);
      inst.rafId = undefined;
      inst.micStream?.getTracks().forEach((t) => t.stop());
      inst.micStream = undefined;
      inst.analyzer?.disconnect();
      inst.analyzer = undefined;
      inst.ctx?.close().catch(() => {});
      inst.ctx = undefined;
    };

    (async () => {
      try {
        await startMic();
        if (cancelled) return;
        audioRef.current.source = "mic";
        setSource("mic");
        loopMic();
      } catch {
        if (cancelled) return;
        // Fallback silencioso — sem mensagem de erro para o usuário
        startLFO();
        audioRef.current.source = "lfo";
        setSource("lfo");
      }
    })();

    return () => {
      cancelled = true;
      inst.teardown?.();
    };
  }, [forceLFO]);

  const ctxValue = useMemo<Ctx>(() => {
    return {
      audioRef,
      source,
      toggleSource: () => {
        // Restart com a fonte oposta. O cleanup do useEffect roda quando
        // forceLFO muda, então delegamos a alternância para um state externo.
        // Para alternância dentro do mesmo provider, basta despachar via state:
        const inst = internals.current;
        inst.teardown?.();
        const nextSource: AudioSource = source === "mic" ? "lfo" : "mic";
        setSource(nextSource);
        audioRef.current.source = nextSource;
        // Reinicia loop simples sem refazer o useEffect — usa LFO se nextSource==='lfo',
        // senão tenta mic novamente.
        // Reuso do mesmo padrão acima de forma compacta:
        const audio = inst;
        if (nextSource === "lfo") {
          const ctx = audio.ctx ?? new AudioContext();
          audio.ctx = ctx;
          const t0 = ctx.currentTime;
          const tick = () => {
            const t = ctx.currentTime - t0;
            const breath =
              (Math.sin(t * 0.45) * 0.5 + 0.5) * (Math.sin(t * 0.13 + 1.7) * 0.4 + 0.6);
            const rms = breath * 0.45;
            const lo = (Math.sin(t * 0.31) * 0.5 + 0.5) * 0.6;
            const mi = (Math.sin(t * 0.6 + 1.2) * 0.5 + 0.5) * 0.5;
            const hi = (Math.sin(t * 1.15 + 3.1) * 0.5 + 0.5) * 0.4;
            audio.smoothedRMS = audio.smoothedRMS * SMOOTHING + rms * (1 - SMOOTHING);
            audio.smoothedBands[0] = audio.smoothedBands[0] * SMOOTHING + lo * (1 - SMOOTHING);
            audio.smoothedBands[1] = audio.smoothedBands[1] * SMOOTHING + mi * (1 - SMOOTHING);
            audio.smoothedBands[2] = audio.smoothedBands[2] * SMOOTHING + hi * (1 - SMOOTHING);
            audioRef.current.rms = audio.smoothedRMS;
            audioRef.current.bands = [...audio.smoothedBands] as [number, number, number];
            audio.rafId = requestAnimationFrame(tick);
          };
          audio.rafId = requestAnimationFrame(tick);
        } else {
          // Tenta mic; se falhar, cai pra LFO.
          (async () => {
            try {
              const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                  echoCancellation: true,
                  noiseSuppression: true,
                  autoGainControl: false,
                },
              });
              const ctx = audio.ctx ?? new AudioContext();
              audio.ctx = ctx;
              if (ctx.state === "suspended") await ctx.resume();
              const src = ctx.createMediaStreamSource(stream);
              const analyser = ctx.createAnalyser();
              analyser.fftSize = 512;
              analyser.smoothingTimeConstant = 0.7;
              src.connect(analyser);
              audio.micStream = stream;
              audio.analyzer = analyser;
              const time = new Float32Array(analyser.fftSize);
              const freq = new Uint8Array(analyser.frequencyBinCount);
              const tick = () => {
                analyser.getFloatTimeDomainData(time);
                let sum = 0;
                for (let i = 0; i < time.length; i++) sum += time[i] * time[i];
                let rms = Math.sqrt(sum / time.length);
                if (rms < RMS_GATE_LINEAR) rms = 0;
                rms = Math.min(rms * 4, 1);
                analyser.getByteFrequencyData(freq);
                const n = freq.length;
                const lowEnd = Math.floor(n * 0.05);
                const midEnd = Math.floor(n * 0.25);
                let lo = 0, mi = 0, hi = 0;
                for (let i = 0; i < lowEnd; i++) lo += freq[i];
                for (let i = lowEnd; i < midEnd; i++) mi += freq[i];
                for (let i = midEnd; i < n; i++) hi += freq[i];
                lo = lo / (lowEnd * 255);
                mi = mi / ((midEnd - lowEnd) * 255);
                hi = hi / ((n - midEnd) * 255);
                audio.smoothedRMS = audio.smoothedRMS * SMOOTHING + rms * (1 - SMOOTHING);
                audio.smoothedBands[0] =
                  audio.smoothedBands[0] * SMOOTHING + lo * (1 - SMOOTHING);
                audio.smoothedBands[1] =
                  audio.smoothedBands[1] * SMOOTHING + mi * (1 - SMOOTHING);
                audio.smoothedBands[2] =
                  audio.smoothedBands[2] * SMOOTHING + hi * (1 - SMOOTHING);
                audioRef.current.rms = audio.smoothedRMS;
                audioRef.current.bands = [...audio.smoothedBands] as [number, number, number];
                audio.rafId = requestAnimationFrame(tick);
              };
              audio.rafId = requestAnimationFrame(tick);
            } catch {
              audioRef.current.source = "lfo";
              setSource("lfo");
            }
          })();
        }
      },
    };
  }, [source]);

  return <AudioCtx.Provider value={ctxValue}>{children}</AudioCtx.Provider>;
}

export function useAudio() {
  const v = useContext(AudioCtx);
  if (!v) throw new Error("useAudio must be used inside <AudioContextProvider>");
  return v;
}
