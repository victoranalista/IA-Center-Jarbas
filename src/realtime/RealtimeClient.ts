/**
 * RealtimeClient — wrapper sobre a OpenAI Realtime API com WebRTC.
 *
 * Fluxo:
 *  1. mintEphemeralKey()  → POST /v1/realtime/client_secrets via proxy
 *  2. createPeerConnection() → RTCPeerConnection + mic track + data channel
 *  3. exchangeSDP() → POST /v1/realtime/calls com SDP offer
 *  4. configureSession() → session.update com instructions, voice, tools
 *  5. Eventos do data channel viram callbacks (onState, onTranscript, onTool)
 *  6. Áudio do modelo vem via pc.ontrack como MediaStreamTrack;
 *     conectamos um AnalyserNode para o orb pulsar com a voz do Jarbas.
 *
 * Proxy local em http://localhost:3001 (ver scripts/proxy.mjs) injeta o
 * Authorization Bearer; cliente envia API key como x-openai-key header.
 */

import { JARBAS_SYSTEM_PROMPT } from "./system-prompt";
import { REALTIME_TOOLS, type SectionId } from "./tools";

const PROXY_BASE =
  typeof window !== "undefined" && window.location?.hostname
    ? `http://${window.location.hostname}:3001`
    : "http://localhost:3001";

const REALTIME_MODEL = "gpt-realtime";
const VOICE = "marin"; // calorosa, brasileira ok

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

type Callbacks = {
  onState?: (state: RealtimeState) => void;
  onTranscriptUpdate?: (turns: TranscriptTurn[]) => void;
  onToolCall?: (e: ToolCallEvent) => void;
  onError?: (msg: string) => void;
  /** Stream de áudio do Jarbas para audio-reactive do orbe. */
  onOutputStream?: (stream: MediaStream) => void;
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
  }

  getState() {
    return this.state;
  }

  private setState(next: RealtimeState) {
    if (this.state === next) return;
    this.state = next;
    this.cb.onState?.(next);
  }

  private updateTurn(id: string, role: "user" | "jarbas", patch: (t: TranscriptTurn) => TranscriptTurn) {
    const idx = this.turns.findIndex((t) => t.id === id);
    if (idx === -1) {
      const t: TranscriptTurn = patch({ id, role, text: "", done: false, timestamp: Date.now() });
      this.turns.push(t);
    } else {
      this.turns[idx] = patch(this.turns[idx]);
    }
    this.cb.onTranscriptUpdate?.([...this.turns]);
  }

  /** Mint do ephemeral session token via proxy local. */
  private async mintEphemeralKey(): Promise<string> {
    const r = await fetch(`${PROXY_BASE}/v1/realtime/client_secrets`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-openai-key": this.apiKey,
      },
      body: JSON.stringify({
        session: {
          type: "realtime",
          model: REALTIME_MODEL,
          audio: {
            output: { voice: VOICE },
          },
        },
      }),
    });
    if (!r.ok) {
      const text = await r.text();
      throw new Error(`mint ephemeral failed (${r.status}): ${text}`);
    }
    const data = await r.json();
    // Resposta: { value: 'ek_...', expires_at: ... }
    return data.value ?? data.client_secret?.value ?? "";
  }

  async connect(): Promise<void> {
    try {
      this.setState("connecting");

      // 1. Mint ephemeral
      const ephemeral = await this.mintEphemeralKey();
      if (!ephemeral) throw new Error("ephemeral key vazio");

      // 2. Mic
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
      });
      this.localStream = stream;

      // 3. Peer connection
      const pc = new RTCPeerConnection();
      this.pc = pc;
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));

      // Áudio de saída — <audio> autoplay
      this.audioEl = new Audio();
      this.audioEl.autoplay = true;
      pc.ontrack = (e) => {
        if (this.audioEl) this.audioEl.srcObject = e.streams[0];
        this.cb.onOutputStream?.(e.streams[0]);
      };

      // Data channel
      const dc = pc.createDataChannel("oai-events");
      this.dc = dc;
      dc.onopen = () => this.configureSession();
      dc.onmessage = (e) => this.handleEvent(e.data);
      dc.onerror = () => this.cb.onError?.("data channel error");

      // 4. SDP
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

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
        throw new Error(`SDP exchange failed (${sdpResp.status}): ${text}`);
      }
      const answerSDP = await sdpResp.text();
      await pc.setRemoteDescription({ type: "answer", sdp: answerSDP });

      this.setState("idle");
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.setState("error");
      this.cb.onError?.(msg);
      throw err;
    }
  }

  private configureSession() {
    if (!this.dc || this.dc.readyState !== "open") return;
    const update = {
      type: "session.update",
      session: {
        type: "realtime",
        instructions: JARBAS_SYSTEM_PROMPT,
        audio: {
          output: { voice: VOICE },
          input: {
            transcription: { model: "whisper-1" },
            turn_detection: {
              type: "server_vad",
              threshold: 0.5,
              prefix_padding_ms: 300,
              silence_duration_ms: 600,
            },
          },
        },
        tools: REALTIME_TOOLS,
        tool_choice: "auto",
      },
    };
    this.dc.send(JSON.stringify(update));
  }

  /** Envia mensagem programática ao Jarbas (usado para greeting inicial). */
  sendUserText(text: string) {
    if (!this.dc || this.dc.readyState !== "open") return;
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

  /** Envia o resultado de uma tool de volta ao modelo. */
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
    let ev: { type: string;[key: string]: unknown };
    try {
      ev = JSON.parse(raw);
    } catch {
      return;
    }

    switch (ev.type) {
      case "input_audio_buffer.speech_started": {
        this.setState("listening");
        const id = `user-${Date.now()}`;
        this.currentUserTurnId = id;
        this.updateTurn(id, "user", (t) => ({ ...t, text: "" }));
        break;
      }
      case "input_audio_buffer.speech_stopped": {
        this.setState("thinking");
        break;
      }
      case "conversation.item.input_audio_transcription.delta":
      case "conversation.item.input_audio_transcription.completed": {
        const id = this.currentUserTurnId ?? `user-${Date.now()}`;
        const text = (ev["transcript"] as string) ?? (ev["delta"] as string) ?? "";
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
      case "response.output_audio.delta": {
        // Cobre primeiro pacote de áudio do modelo
        if (this.state !== "speaking") this.setState("speaking");
        break;
      }
      case "response.output_audio_transcript.delta": {
        const id = this.currentJarbasTurnId ?? `jarbas-${Date.now()}`;
        const delta = (ev["delta"] as string) ?? "";
        this.updateTurn(id, "jarbas", (t) => ({ ...t, text: t.text + delta }));
        break;
      }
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
          this.cb.onToolCall?.({
            callId: ev["call_id"] as string,
            name: ev["name"] as string,
            arguments: args,
          });
          // Devolve confirmação para o modelo (vazia, side-effect já aconteceu)
          this.sendToolResult(ev["call_id"] as string, { status: "ok" });
        } catch (err) {
          this.cb.onError?.(`tool parse: ${err instanceof Error ? err.message : err}`);
        }
        break;
      }
      case "response.done": {
        if (this.state === "speaking" || this.state === "thinking") {
          this.setState("idle");
        }
        break;
      }
      case "error": {
        const msg = ((ev["error"] as { message?: string })?.message) ?? "erro desconhecido";
        this.cb.onError?.(msg);
        break;
      }
      default:
        // Outros eventos ignorados; deixar logs para debug em desenvolvimento
        if (process.env.NODE_ENV !== "production") {
          // console.debug("[realtime]", ev.type);
        }
    }
  }

  /** Convenience: dispara hint para Jarbas se apresentar. */
  triggerGreeting(extra?: string) {
    this.sendUserText(
      extra ??
        "Apresente-se brevemente, em uma frase. Estamos no telão e a plateia está olhando.",
    );
  }

  /** Convenience: pede para Jarbas mostrar uma seção. */
  promptShowSection(section: SectionId) {
    this.sendUserText(`Mostre a seção '${section}' agora — fala uma frase curta de transição.`);
  }

  disconnect() {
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
