"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  RealtimeClient,
  type DebugEvent,
  type RealtimeState,
  type ToolCallEvent,
  type TranscriptTurn,
} from "./RealtimeClient";

export type UseRealtimeOptions = {
  /** Chamado quando Jarbas invoca uma tool. */
  onToolCall?: (e: ToolCallEvent) => void;
  /** Stream de áudio do Jarbas, para audio-reactive do orbe. */
  onOutputStream?: (stream: MediaStream) => void;
};

export type UseRealtimeReturn = {
  state: RealtimeState;
  turns: TranscriptTurn[];
  error: string | null;
  /** Últimos eventos do data channel para debug visual. */
  events: DebugEvent[];
  /** API key atual (lê de localStorage; null se ausente). */
  apiKey: string | null;
  setApiKey: (key: string | null) => void;
  connect: () => Promise<void>;
  disconnect: () => void;
  /** Pede ao Jarbas para falar uma frase específica. */
  sendUserText: (text: string) => void;
  /** Manda a saudação inicial de abertura. */
  triggerGreeting: () => void;
};

const KEY_STORAGE = "centro-nervoso.openai-key";

export function useRealtime(opts: UseRealtimeOptions = {}): UseRealtimeReturn {
  const [state, setState] = useState<RealtimeState>("idle");
  const [turns, setTurns] = useState<TranscriptTurn[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<DebugEvent[]>([]);
  const [apiKey, setApiKeyState] = useState<string | null>(null);
  const clientRef = useRef<RealtimeClient | null>(null);
  const optsRef = useRef(opts);
  optsRef.current = opts;

  // Hidrata API key: localStorage primeiro, env var como fallback.
  // Env var permite que a chave seja embutida no build via .env.local
  // sem o usuário precisar colar no warm-up toda vez.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = window.localStorage.getItem(KEY_STORAGE);
    if (stored) {
      setApiKeyState(stored);
      return;
    }
    const fromEnv = process.env.NEXT_PUBLIC_OPENAI_KEY;
    if (fromEnv && fromEnv.startsWith("sk-")) {
      setApiKeyState(fromEnv);
    }
  }, []);

  const setApiKey = useCallback((key: string | null) => {
    setApiKeyState(key);
    if (typeof window !== "undefined") {
      if (key) window.localStorage.setItem(KEY_STORAGE, key);
      else window.localStorage.removeItem(KEY_STORAGE);
    }
  }, []);

  const connect = useCallback(async () => {
    if (!apiKey) {
      setError("API key ausente");
      return;
    }
    if (clientRef.current) {
      clientRef.current.disconnect();
    }
    setError(null);
    setEvents([]);
    const client = new RealtimeClient(apiKey, {
      onState: (s) => setState(s),
      onTranscriptUpdate: (t) => setTurns(t),
      onToolCall: (e) => optsRef.current.onToolCall?.(e),
      onError: (msg) => setError(msg),
      onOutputStream: (s) => optsRef.current.onOutputStream?.(s),
      onDebugEvent: (e) => setEvents((prev) => [...prev.slice(-49), e]),
    });
    clientRef.current = client;
    try {
      await client.connect();
    } catch {
      // erro já reportado por onError
    }
  }, [apiKey]);

  const disconnect = useCallback(() => {
    clientRef.current?.disconnect();
    clientRef.current = null;
  }, []);

  const sendUserText = useCallback((text: string) => {
    clientRef.current?.sendUserText(text);
  }, []);

  const triggerGreeting = useCallback(() => {
    clientRef.current?.triggerGreeting();
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      clientRef.current?.disconnect();
    };
  }, []);

  return {
    state,
    turns,
    error,
    events,
    apiKey,
    setApiKey,
    connect,
    disconnect,
    sendUserText,
    triggerGreeting,
  };
}
