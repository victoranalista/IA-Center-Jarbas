/**
 * RealtimeClient — wrapper sobre a OpenAI Realtime API com WebRTC.
 *
 * Usa endpoints estáveis e formato canônico documentado:
 *  - Mint:  POST /v1/realtime/sessions
 *  - SDP:   POST /v1/realtime?model=...
 *
 * Envia logs detalhados ao console (prefixo [rt]) para debug ao vivo.
 * Tudo passa pelo proxy local em :3001 (que injeta o Authorization).
 */

import { JARBAS_SYSTEM_PROMPT } from "./system-prompt";
import { REALTIME_TOOLS, type SectionId } from "./tools";

const PROXY_BASE =
  typeof window !== "undefined" && window.location?.hostname
    ? `http://${window.location.hostname}:3001`
    : "http://localhost:3001";

/**
 * Modelo conservador e bem testado. Pode ser sobrescrito por
 * NEXT_PUBLIC_REALTIME_MODEL (.env.local) caso a sua conta tenha
 * acesso a um modelo mais novo.
 */
const REALTIME_MODEL =
  process.env.NEXT_PUBLIC_REALTIME_MODEL || "gpt-4o-realtime-preview-2024-12-17";

/**
 * Vozes garantidamente disponíveis: alloy, ash, ballad, coral, echo,
 * sage, shimmer, verse. Override via NEXT_PUBLIC_REALTIME_VOICE.
 */
const VOICE = process.env.NEXT_PUBLIC_REALTIME_VOICE || "alloy";

const log = (...args: unknown[]) => console.log("[rt]", ...args);
const warn = (...args: unknown[]) => console.warn("[rt]", ...args);
const err = (...args: unknown[]) => console.error("[rt]", ...args);

export type RealtimeState =
  | "idle"
  | "connecting"
  | "listening"
  | "thinking"
  | "speaking"
  | "error"
  | "disconnected";

export type TranscriptTurn = {
  id: string;
  role: "user" | "jarbas";
  text: string;
  done: boolean;
  timestamp: number;
};

export type ToolCallEvent = {
  callId: string;
  name: string;
  arguments: Record<string, unknown>;
};

export type DebugEvent = {
  ts: number;
  type: string;
  detail?: string;
};

type Callbacks = {
  onState?: (state: RealtimeState) => void;
  onTranscriptUpdate?: (turns: TranscriptTurn[]) => void;
  onToolCall?: (e: ToolCallEvent) => void;
  onError?: (msg: string) => void;
  onOutputStream?: (stream: MediaStream) => void;
  onDebugEvent?: (e: DebugEvent) => void;
};

export class RealtimeClient {
  private apiKey: string;
  private pc?: RTCPeerConnection;
  private dc?: RTCDataChannel;
  private localStream?: MediaStream;
  private audioEl?: HTMLAudioElement;
  private state: RealtimeState = "idle";
  private turns: TranscriptTurn[] = [];
  private currentJarbasTurnId: string | null = null;
  private currentUserTurnId: string | null = null;
  private cb: Callbacks;

  constructor(apiKey: string, callbacks: Callbacks = {}) {
    this.apiKey = apiKey;
    this.cb = callbacks;
    log("modelo:", REALTIME_MODEL, "voz:", VOICE);
  }

  getState() {
    return this.state;
  }

  private setState(next: RealtimeState) {
    if (this.state === next) return;
    log("state:", this.state, "→", next);
    this.state = next;
    this.cb.onState?.(next);
  }

  private debug(type: string, detail?: string) {
    this.cb.onDebugEvent?.({ ts: Date.now(), type, detail });
  }

  private updateTurn(
    id: string,
    role: "user" | "jarbas",
    patch: (t: TranscriptTurn) => TranscriptTurn,
  ) {
    const idx = this.turns.findIndex((t) => t.id === id);
    if (idx === -1) {
      const t: TranscriptTurn = patch({
        id,
        role,
        text: "",
        done: false,
        timestamp: Date.now(),
      });
      this.turns.push(t);
    } else {
      this.turns[idx] = patch(this.turns[idx]);
    }
    this.cb.onTranscriptUpdate?.([...this.turns]);
  }

  /**
   * Cria sessão efêmera. Tenta /v1/realtime/sessions (estável) e cai
   * para /v1/realtime/client_secrets se a primeira não existir.
   */
  private async mintEphemeralKey(): Promise<string> {
    const body = JSON.stringify({
      model: REALTIME_MODEL,
      voice: VOICE,
    });
    const headers = {
      "Content-Type": "application/json",
      "x-openai-key": this.apiKey,
    };

    log("mint: tentando /v1/realtime/sessions ...");
    let r = await fetch(`${PROXY_BASE}/v1/realtime/sessions`, {
      method: "POST",
      headers,
      body,
    });

    if (!r.ok) {
      const text = await r.text();
      warn("mint /sessions falhou:", r.status, text);
      log("mint: tentando /v1/realtime/client_secrets ...");
      r = await fetch(`${PROXY_BASE}/v1/realtime/client_secrets`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          session: {
            type: "realtime",
            model: REALTIME_MODEL,
            audio: { output: { voice: VOICE } },
          },
        }),
      });
      if (!r.ok) {
        const text2 = await r.text();
        throw new Error(`mint failed (${r.status}): ${text2}`);
      }
    }

    const data = await r.json();
    log("mint resposta:", data);
    // Sessions: { client_secret: { value: 'ek_...' } }
    // Client_secrets: { value: 'ek_...' }
    const ephemeral = data?.client_secret?.value ?? data?.value ?? "";
    if (!ephemeral) {
      throw new Error("ephemeral key não encontrado na resposta: " + JSON.stringify(data));
    }
    log("ephemeral obtido (len " + ephemeral.length + ")");
    return ephemeral;
  }

  async connect(): Promise<void> {
    try {
      this.setState("connecting");
      this.debug("connect_start");

      // 1. Ephemeral
      const ephemeral = await this.mintEphemeralKey();
      this.debug("ephemeral_ok");

      // 2. Mic
      log("solicitando getUserMedia ...");
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
      });
      this.localStream = stream;
      log("mic obtido, tracks:", stream.getAudioTracks().length);
      this.debug("mic_ok");

      // 3. Peer connection
      const pc = new RTCPeerConnection();
      this.pc = pc;
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));

      pc.onconnectionstatechange = () => {
        log("pc.connectionState:", pc.connectionState);
        this.debug("pc_state", pc.connectionState);
        if (pc.connectionState === "failed") {
          this.cb.onError?.("Conexão WebRTC falhou");
          this.setState("error");
        }
      };
      pc.oniceconnectionstatechange = () => {
        log("pc.iceConnectionState:", pc.iceConnectionState);
      };

      // Áudio de saída
      this.audioEl = new Audio();
      this.audioEl.autoplay = true;
      pc.ontrack = (e) => {
        log("pc.ontrack — stream do modelo recebido");
        if (this.audioEl) this.audioEl.srcObject = e.streams[0];
        this.cb.onOutputStream?.(e.streams[0]);
        this.debug("output_track");
      };

      // Data channel
      const dc = pc.createDataChannel("oai-events");
      this.dc = dc;
      dc.onopen = () => {
        log("data channel ABERTO");
        this.debug("dc_open");
        this.configureSession();
      };
      dc.onclose = () => {
        log("data channel fechou");
        this.debug("dc_close");
      };
      dc.onerror = (e) => {
        err("data channel error:", e);
        this.debug("dc_error");
        this.cb.onError?.("Data channel erro");
      };
      dc.onmessage = (e) => this.handleEvent(e.data);

      // 4. SDP — endpoint estável /v1/realtime?model=...
      log("criando offer SDP ...");
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      log("enviando offer SDP para /v1/realtime?model=" + REALTIME_MODEL);

      const sdpResp = await fetch(
        `${PROXY_BASE}/v1/realtime?model=${REALTIME_MODEL}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/sdp",
            "x-openai-key": ephemeral,
          },
          body: offer.sdp ?? "",
        },
      );

      if (!sdpResp.ok) {
        const text = await sdpResp.text();
        // Fallback: tenta /v1/realtime/calls?model=...
        warn("SDP /v1/realtime falhou:", sdpResp.status, text);
        log("SDP: tentando /v1/realtime/calls ...");
        const sdpResp2 = await fetch(
          `${PROXY_BASE}/v1/realtime/calls?model=${REALTIME_MODEL}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/sdp",
              "x-openai-key": ephemeral,
            },
            body: offer.sdp ?? "",
          },
        );
        if (!sdpResp2.ok) {
          const text2 = await sdpResp2.text();
          throw new Error(`SDP failed (${sdpResp2.status}): ${text2}`);
        }
        const answerSDP = await sdpResp2.text();
        await pc.setRemoteDescription({ type: "answer", sdp: answerSDP });
      } else {
        const answerSDP = await sdpResp.text();
        await pc.setRemoteDescription({ type: "answer", sdp: answerSDP });
      }
      log("SDP exchange OK");
      this.debug("sdp_ok");

      this.setState("idle");
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      err("connect falhou:", msg);
      this.debug("connect_error", msg);
      this.setState("error");
      this.cb.onError?.(msg);
      throw e;
    }
  }

  private configureSession() {
    if (!this.dc || this.dc.readyState !== "open") {
      warn("configureSession: dc não está open");
      return;
    }
    // Formato canônico documentado da Realtime API
    const update = {
      type: "session.update",
      session: {
        modalities: ["text", "audio"],
        instructions: JARBAS_SYSTEM_PROMPT,
        voice: VOICE,
        input_audio_format: "pcm16",
        output_audio_format: "pcm16",
        input_audio_transcription: { model: "whisper-1" },
        turn_detection: {
          type: "server_vad",
          threshold: 0.5,
          prefix_padding_ms: 300,
          silence_duration_ms: 600,
          create_response: true,
        },
        tools: REALTIME_TOOLS,
        tool_choice: "auto",
        temperature: 0.8,
      },
    };
    log("enviando session.update");
    this.dc.send(JSON.stringify(update));
    this.debug("session_update");

    // Auto-greeting: pede para Jarbas se apresentar imediatamente.
    setTimeout(() => this.triggerGreeting(), 800);
  }

  sendUserText(text: string) {
    if (!this.dc || this.dc.readyState !== "open") {
      warn("sendUserText ignorado: dc não está open");
      return;
    }
    log("sendUserText:", text);
    this.dc.send(
      JSON.stringify({
        type: "conversation.item.create",
        item: {
          type: "message",
          role: "user",
          content: [{ type: "input_text", text }],
        },
      }),
    );
    this.dc.send(JSON.stringify({ type: "response.create" }));
  }

  sendToolResult(callId: string, output: unknown) {
    if (!this.dc || this.dc.readyState !== "open") return;
    this.dc.send(
      JSON.stringify({
        type: "conversation.item.create",
        item: {
          type: "function_call_output",
          call_id: callId,
          output: typeof output === "string" ? output : JSON.stringify(output),
        },
      }),
    );
    this.dc.send(JSON.stringify({ type: "response.create" }));
  }

  private handleEvent(raw: string) {
    let ev: { type: string; [k: string]: unknown };
    try {
      ev = JSON.parse(raw);
    } catch {
      return;
    }

    // Log de TODOS os tipos de evento (compacto)
    log("evt:", ev.type);
    this.debug(ev.type);

    switch (ev.type) {
      case "session.created":
      case "session.updated":
        log("session info:", ev.session);
        break;

      case "input_audio_buffer.speech_started": {
        this.setState("listening");
        const id = `user-${Date.now()}`;
        this.currentUserTurnId = id;
        this.updateTurn(id, "user", (t) => ({ ...t, text: "" }));
        break;
      }

      case "input_audio_buffer.speech_stopped":
        this.setState("thinking");
        break;

      case "conversation.item.input_audio_transcription.delta":
      case "conversation.item.input_audio_transcription.completed": {
        const id = this.currentUserTurnId ?? `user-${Date.now()}`;
        const text =
          (ev["transcript"] as string) ?? (ev["delta"] as string) ?? "";
        const done = ev.type.endsWith(".completed");
        this.updateTurn(id, "user", (t) => ({
          ...t,
          text: done ? text : t.text + text,
          done,
        }));
        break;
      }

      case "response.created": {
        const id = `jarbas-${Date.now()}`;
        this.currentJarbasTurnId = id;
        this.updateTurn(id, "jarbas", (t) => ({ ...t, text: "" }));
        break;
      }

      // Aceita ambos os nomes (legacy + GA)
      case "response.audio.delta":
      case "response.output_audio.delta":
        if (this.state !== "speaking") this.setState("speaking");
        break;

      case "response.audio_transcript.delta":
      case "response.output_audio_transcript.delta": {
        const id = this.currentJarbasTurnId ?? `jarbas-${Date.now()}`;
        const delta = (ev["delta"] as string) ?? "";
        this.updateTurn(id, "jarbas", (t) => ({ ...t, text: t.text + delta }));
        break;
      }

      case "response.audio_transcript.done":
      case "response.output_audio_transcript.done": {
        const id = this.currentJarbasTurnId;
        if (id) {
          this.updateTurn(id, "jarbas", (t) => ({ ...t, done: true }));
        }
        break;
      }

      case "response.function_call_arguments.done": {
        try {
          const args = JSON.parse((ev["arguments"] as string) ?? "{}");
          const callId = ev["call_id"] as string;
          const name = ev["name"] as string;
          log("tool call:", name, args);
          this.cb.onToolCall?.({ callId, name, arguments: args });
          this.sendToolResult(callId, { status: "ok" });
        } catch (e) {
          err("tool parse:", e);
        }
        break;
      }

      case "response.done":
        if (this.state === "speaking" || this.state === "thinking") {
          this.setState("idle");
        }
        break;

      case "error": {
        const errObj = ev["error"] as { message?: string; type?: string } | undefined;
        const msg = errObj?.message ?? "erro desconhecido";
        err("ERROR event:", errObj);
        this.cb.onError?.(msg);
        break;
      }

      default:
        // Outros eventos não tratados — só logam acima
        break;
    }
  }

  triggerGreeting(extra?: string) {
    this.sendUserText(
      extra ??
        "Olá Jarbas. Apresente-se brevemente em uma frase, depois pergunte como posso te ajudar a apresentar.",
    );
  }

  promptShowSection(section: SectionId) {
    this.sendUserText(
      `Mostre a seção '${section}' agora — fala uma frase curta de transição.`,
    );
  }

  disconnect() {
    log("disconnect");
    this.dc?.close();
    this.pc?.close();
    this.localStream?.getTracks().forEach((t) => t.stop());
    if (this.audioEl) {
      this.audioEl.srcObject = null;
      this.audioEl = undefined;
    }
    this.setState("disconnected");
  }
}
