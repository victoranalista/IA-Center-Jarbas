/**
 * RealtimeClient — wrapper sobre a OpenAI Realtime API com WebRTC.
 *
 * Endpoints GA (validados em maio/2026):
 *  - Mint:  POST /v1/realtime/client_secrets
 *           body:    { session: { type:"realtime", model, audio:{output:{voice}} } }
 *           returns: { value: "ek_..." }   ← TOP-LEVEL value, sem wrapper
 *  - SDP:   POST /v1/realtime/calls?model=gpt-realtime
 *           auth:    Bearer ${ephemeral}
 *           ctype:   application/sdp
 *
 * session.update GA usa shape NESTED em audio.{input,output}.{format,voice,...}
 * e a chave é `output_modalities`, não `modalities`. Tudo o resto não-default
 * precisa estar nesse formato pra a API aceitar.
 */

import { JARBAS_SYSTEM_PROMPT } from "./system-prompt";
import { REALTIME_TOOLS, type SectionId } from "./tools";

const PROXY_BASE =
  typeof window !== "undefined" && window.location?.hostname
    ? `http://${window.location.hostname}:3001`
    : "http://localhost:3001";

const REALTIME_MODEL =
  process.env.NEXT_PUBLIC_REALTIME_MODEL || "gpt-realtime";

// Voz masculina grave (PT-BR). Override via NEXT_PUBLIC_REALTIME_VOICE.
// Opções masculinas/neutras-graves: cedar, ash, echo, verse, ballad.
const VOICE = process.env.NEXT_PUBLIC_REALTIME_VOICE || "cedar";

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
    log("init · model:", REALTIME_MODEL, "voice:", VOICE);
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
   * Mint efêmero — POST /v1/realtime/client_secrets
   * Body NESTED: { session: { type:"realtime", model, audio:{output:{voice}} } }
   * Response: { value: "ek_..." } — campo top-level value, NÃO client_secret.value.
   */
  private async mintEphemeralKey(): Promise<string> {
    const body = JSON.stringify({
      session: {
        type: "realtime",
        model: REALTIME_MODEL,
        audio: { output: { voice: VOICE } },
      },
    });

    log("mint POST /v1/realtime/client_secrets");
    const r = await fetch(`${PROXY_BASE}/v1/realtime/client_secrets`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-openai-key": this.apiKey,
      },
      body,
    });

    if (!r.ok) {
      const text = await r.text();
      throw new Error(`mint failed (${r.status}): ${text}`);
    }

    const data = await r.json();
    log("mint resposta:", data);

    // GA: { value: "ek_..." } direto. Suporta também { client_secret: { value }}
    // como fallback caso a API mude novamente.
    const ephemeral =
      data?.value ?? data?.client_secret?.value ?? data?.client_secret ?? "";
    if (!ephemeral || typeof ephemeral !== "string") {
      throw new Error(
        "ephemeral não encontrado na resposta: " + JSON.stringify(data),
      );
    }
    log("ephemeral OK · len " + ephemeral.length);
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
      log("getUserMedia ...");
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
      });
      this.localStream = stream;
      log("mic OK · tracks:", stream.getAudioTracks().length);
      this.debug("mic_ok");

      // 3. Peer connection — data channel ANTES do createOffer
      const pc = new RTCPeerConnection();
      this.pc = pc;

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

      // Output audio stream
      this.audioEl = new Audio();
      this.audioEl.autoplay = true;
      pc.ontrack = (e) => {
        log("pc.ontrack — output stream recebido");
        if (this.audioEl) this.audioEl.srcObject = e.streams[0];
        this.cb.onOutputStream?.(e.streams[0]);
        this.debug("output_track");
      };

      // Data channel — nome DEVE ser exatamente "oai-events"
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
      };
      dc.onmessage = (e) => this.handleEvent(e.data);

      // Adiciona faixa de áudio do mic ANTES do createOffer
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));

      // 4. SDP — POST /v1/realtime/calls?model=...
      log("createOffer ...");
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      log("POST /v1/realtime/calls?model=" + REALTIME_MODEL);

      const sdpResp = await fetch(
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

      if (!sdpResp.ok) {
        const text = await sdpResp.text();
        throw new Error(`SDP failed (${sdpResp.status}): ${text}`);
      }

      const answerSDP = await sdpResp.text();
      await pc.setRemoteDescription({ type: "answer", sdp: answerSDP });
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

  /**
   * session.update no FORMATO GA (nested em audio.{input,output}).
   * - output_modalities (não 'modalities')
   * - voice em audio.output.voice (não session.voice)
   * - turn_detection em audio.input.turn_detection com semantic_vad +
   *   create_response: true + interrupt_response: true (obrigatórios)
   * - format como objeto {type, rate}, não string
   */
  private configureSession() {
    if (!this.dc || this.dc.readyState !== "open") {
      warn("configureSession: dc não está open");
      return;
    }
    const update = {
      type: "session.update",
      session: {
        type: "realtime",
        model: REALTIME_MODEL,
        instructions: JARBAS_SYSTEM_PROMPT,
        output_modalities: ["audio"],
        audio: {
          input: {
            format: { type: "audio/pcm", rate: 24000 },
            transcription: { model: "whisper-1" },
            turn_detection: {
              type: "semantic_vad",
              create_response: true,
              interrupt_response: true,
            },
          },
          output: {
            // GA exige rate no output.format também (não só no input).
            // Sem ele a OpenAI rejeita o session.update inteiro com
            // missing_required_parameter e a sessão cai pros defaults
            // (prompt genérico em inglês, zero tools).
            format: { type: "audio/pcm", rate: 24000 },
            voice: VOICE,
          },
        },
        tools: REALTIME_TOOLS,
        tool_choice: "auto",
      },
    };
    log("session.update");
    this.dc.send(JSON.stringify(update));
    this.debug("session_update");
    // Greeting dispara no evento session.updated (mais confiável que setTimeout)
  }

  private greetingFired = false;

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

    log("evt:", ev.type);
    this.debug(ev.type);

    switch (ev.type) {
      case "session.created":
        log("session.created:", ev.session);
        break;

      case "session.updated":
        log("session.updated — config aplicada");
        // Auto-greeting na primeira confirmação de configuração
        if (!this.greetingFired) {
          this.greetingFired = true;
          log("disparando saudação inicial");
          setTimeout(() => this.triggerGreeting(), 200);
        }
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

      // GA: response.output_audio.delta (renomeado do beta response.audio.delta)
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
        const errObj = ev["error"] as
          | { message?: string; type?: string; code?: string }
          | undefined;
        const msg = errObj?.message ?? "erro desconhecido";
        err("ERROR event:", errObj);
        this.cb.onError?.(`${errObj?.code ?? "?"}: ${msg}`);
        break;
      }

      default:
        break;
    }
  }

  triggerGreeting(extra?: string) {
    this.sendUserText(
      extra ??
        "Jarbas, se apresenta em UMA frase curta e diga que vai esperar eu te chamar. Nada mais — não faça pergunta, não dê introdução longa.",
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
