import type { Vector3Tuple } from "three";

export type BeatData = {
  // Visualizações específicas (consumidas pelos overlays dos atos)
  showCounters?: boolean;
  showAntesDepois?: boolean;
  showWaveTransition?: boolean;
  dive?: boolean;
  showAntes?: boolean;
  showSoap?: boolean;
  showFunnel?: boolean;
  showJsonChips?: boolean;
  syncPulse?: boolean;
  showFraseFinal?: boolean;
  papel?: "Sistemas" | "Slack" | "Novos negócios";
  setor?: "rh" | "admin" | "marketing" | "suprimentos" | "solar";
  setorBeat?: "drudgery" | "intervention" | "acceleration";
};

export type Beat = {
  /** Numeração 1-based dentro do ato. Estável (use em URL hash). */
  id: number;
  cameraPos: Vector3Tuple;
  lookAt: Vector3Tuple;
  /** Duração da transição entrando nesse beat (segundos). */
  duration: number;
  ease: string;
  /** Cluster ativo no organismo (1-3). 0 = todos visíveis. */
  activeCluster?: number;
  data?: BeatData;
};

export type AtoConfig = {
  id: number;
  name: string;
  /** Nome do mood preset (ver moods.ts). */
  mood: string;
  beats: Beat[];
};

const ease = "power2.inOut";

/**
 * Definição completa dos 6 atos × beats. Câmera nunca rola (só translação +
 * lookAt), max 30°/s angular implícito pelas duraçõesNão muito curtas.
 * Ajustes finos dos waypoints e dados acontecem em U5-U8.
 */
export const ATOS: AtoConfig[] = [
  {
    id: 1,
    name: "Despertar",
    mood: "calm",
    beats: [
      { id: 1, cameraPos: [0, 0, 14], lookAt: [0, 0, 0], duration: 1.0, ease },
      { id: 2, cameraPos: [0, 1.2, 10], lookAt: [0, 0, 0], duration: 2.5, ease },
      {
        id: 3,
        cameraPos: [0, 2, 7],
        lookAt: [0, 0, 0],
        duration: 2.2,
        ease,
        data: { showCounters: true },
      },
    ],
  },
  {
    id: 2,
    name: "Papel da TI",
    mood: "reveal",
    beats: [
      { id: 1, cameraPos: [0, 3, 9], lookAt: [0, 0, 0], duration: 1.8, ease },
      {
        id: 2,
        cameraPos: [-2.5, 2, 7],
        lookAt: [-1, 1, 0],
        duration: 1.5,
        ease,
        activeCluster: 1,
        data: { papel: "Sistemas" },
      },
      {
        id: 3,
        cameraPos: [2.5, 2, 7],
        lookAt: [1, 1, 0],
        duration: 1.5,
        ease,
        activeCluster: 2,
        data: { papel: "Slack" },
      },
      {
        id: 4,
        cameraPos: [0, -2.5, 7],
        lookAt: [0, -1, 0],
        duration: 1.5,
        ease,
        activeCluster: 3,
        data: { papel: "Novos negócios" },
      },
    ],
  },
  {
    id: 3,
    name: "Visão IA Center",
    mood: "contrast",
    beats: [
      { id: 1, cameraPos: [0, 4, 14], lookAt: [0, 0, 0], duration: 2.5, ease },
      {
        id: 2,
        cameraPos: [0, 5, 16],
        lookAt: [0, 0, 0],
        duration: 2.0,
        ease,
        data: { showAntesDepois: true },
      },
      {
        id: 3,
        cameraPos: [0, 3, 12],
        lookAt: [0, 0, 0],
        duration: 2.0,
        ease,
        data: { showWaveTransition: true },
      },
    ],
  },
  {
    id: 4,
    name: "Financeiro",
    mood: "surgical",
    beats: [
      {
        id: 1,
        cameraPos: [2.5, 1, 5],
        lookAt: [1.5, 0, 0],
        duration: 2.5,
        ease,
        data: { dive: true },
      },
      {
        id: 2,
        cameraPos: [2.5, 0.5, 4],
        lookAt: [1.5, 0, 0],
        duration: 1.5,
        ease,
        data: { showAntes: true },
      },
      {
        id: 3,
        cameraPos: [2.5, 0.5, 4],
        lookAt: [1.5, 0, 0],
        duration: 1.0,
        ease,
        data: { showSoap: true },
      },
      {
        id: 4,
        cameraPos: [2.5, 0.5, 4],
        lookAt: [1.5, 0, 0],
        duration: 1.0,
        ease,
        data: { showFunnel: true },
      },
      {
        id: 5,
        cameraPos: [2.5, 0.5, 4],
        lookAt: [1.5, 0, 0],
        duration: 1.0,
        ease,
        data: { showJsonChips: true },
      },
    ],
  },
  {
    id: 5,
    name: "Tour 5 setores",
    mood: "diverse",
    beats: [
      // RH
      {
        id: 1,
        cameraPos: [-3, 2, 6],
        lookAt: [-2, 1, 0],
        duration: 1.8,
        ease,
        data: { setor: "rh", setorBeat: "drudgery" },
      },
      {
        id: 2,
        cameraPos: [-3, 2, 6],
        lookAt: [-2, 1, 0],
        duration: 0.8,
        ease,
        data: { setor: "rh", setorBeat: "intervention" },
      },
      {
        id: 3,
        cameraPos: [-3, 2, 6],
        lookAt: [-2, 1, 0],
        duration: 0.8,
        ease,
        data: { setor: "rh", setorBeat: "acceleration" },
      },
      // Admin
      {
        id: 4,
        cameraPos: [-3, -2, 6],
        lookAt: [-2, -1, 0],
        duration: 1.8,
        ease,
        data: { setor: "admin", setorBeat: "drudgery" },
      },
      {
        id: 5,
        cameraPos: [-3, -2, 6],
        lookAt: [-2, -1, 0],
        duration: 0.8,
        ease,
        data: { setor: "admin", setorBeat: "intervention" },
      },
      {
        id: 6,
        cameraPos: [-3, -2, 6],
        lookAt: [-2, -1, 0],
        duration: 0.8,
        ease,
        data: { setor: "admin", setorBeat: "acceleration" },
      },
      // Marketing
      {
        id: 7,
        cameraPos: [3, 2, 6],
        lookAt: [2, 1, 0],
        duration: 1.8,
        ease,
        data: { setor: "marketing", setorBeat: "drudgery" },
      },
      {
        id: 8,
        cameraPos: [3, 2, 6],
        lookAt: [2, 1, 0],
        duration: 0.8,
        ease,
        data: { setor: "marketing", setorBeat: "intervention" },
      },
      {
        id: 9,
        cameraPos: [3, 2, 6],
        lookAt: [2, 1, 0],
        duration: 0.8,
        ease,
        data: { setor: "marketing", setorBeat: "acceleration" },
      },
      // Suprimentos
      {
        id: 10,
        cameraPos: [3, -2, 6],
        lookAt: [2, -1, 0],
        duration: 1.8,
        ease,
        data: { setor: "suprimentos", setorBeat: "drudgery" },
      },
      {
        id: 11,
        cameraPos: [3, -2, 6],
        lookAt: [2, -1, 0],
        duration: 0.8,
        ease,
        data: { setor: "suprimentos", setorBeat: "intervention" },
      },
      {
        id: 12,
        cameraPos: [3, -2, 6],
        lookAt: [2, -1, 0],
        duration: 0.8,
        ease,
        data: { setor: "suprimentos", setorBeat: "acceleration" },
      },
      // Solar
      {
        id: 13,
        cameraPos: [0, 4, 6],
        lookAt: [0, 2, 0],
        duration: 1.8,
        ease,
        data: { setor: "solar", setorBeat: "drudgery" },
      },
      {
        id: 14,
        cameraPos: [0, 4, 6],
        lookAt: [0, 2, 0],
        duration: 0.8,
        ease,
        data: { setor: "solar", setorBeat: "intervention" },
      },
      {
        id: 15,
        cameraPos: [0, 4, 6],
        lookAt: [0, 2, 0],
        duration: 0.8,
        ease,
        data: { setor: "solar", setorBeat: "acceleration" },
      },
    ],
  },
  {
    id: 6,
    name: "Fechamento",
    mood: "pulse",
    beats: [
      {
        id: 1,
        cameraPos: [0, 0, 12],
        lookAt: [0, 0, 0],
        duration: 3.0,
        ease,
        data: { syncPulse: true },
      },
      {
        id: 2,
        cameraPos: [0, 0, 14],
        lookAt: [0, 0, 0],
        duration: 2.0,
        ease,
        data: { showFraseFinal: true },
      },
    ],
  },
];

export function getAto(id: number): AtoConfig | undefined {
  return ATOS.find((a) => a.id === id);
}

export function getBeat(atoId: number, beatId: number): Beat | undefined {
  return getAto(atoId)?.beats.find((b) => b.id === beatId);
}

export function getLastBeat(atoId: number): number {
  return getAto(atoId)?.beats.length ?? 1;
}

export const ATO_TITLES = [
  "O Despertar",
  "O Papel da TI",
  "A Visão IA Center",
  "A Região Financeira Acordou",
  "As Cinco Regiões",
  "Não Vendemos Software. Devolvemos Tempo.",
];
