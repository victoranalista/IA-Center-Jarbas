import { Color } from "three";

export type Mood = {
  name: string;
  /** velocidade do uTime (0.1..2). */
  speed: number;
  /** amplitude do curl-noise displacement (0..0.6). */
  displace: number;
  /** densidade visual (point size multiplier, 0..3). */
  density: number;
  /** três cores que se misturam pela displaceMagnitude (HEX/Color). */
  colorA: Color;
  colorB: Color;
  colorC: Color;
  /** offset de fase na mistura iridescente. */
  hueShift: number;
  /** intensidade do bloom no PostFX (0..2). */
  bloomIntensity: number;
  /** opacidade base das partículas (0..1). */
  opacity: number;
};

const palette = {
  lavender: new Color("#c099ff"),
  magenta: new Color("#ff5cb6"),
  amber: new Color("#ffc868"),
  cyan: new Color("#5cf2ff"),
  golden: new Color("#ffb24d"),
  rose: new Color("#ff8da1"),
  sage: new Color("#9eccae"),
  ash: new Color("#5a5470"),
  warm: new Color("#ff9a76"),
  electric: new Color("#a78bfa"),
};

/**
 * Seis presets que o organismo atravessa nos atos 1-6. Cada um carrega
 * uma identidade visual distinta mas coerente. Trocas entre presets são
 * interpoladas em ~1.5s pelo SceneRoot via GSAP.
 */
export const MOODS: Record<string, Mood> = {
  // ATO 1 — Despertar: rede neural quase morta acordando
  calm: {
    name: "calm",
    speed: 0.35,
    displace: 0.15,
    density: 1.4,
    colorA: palette.lavender,
    colorB: palette.magenta,
    colorC: palette.amber,
    hueShift: 0,
    bloomIntensity: 0.55,
    opacity: 0.45,
  },
  // ATO 2 — Papel da TI: 3 papéis revelando-se
  reveal: {
    name: "reveal",
    speed: 0.55,
    displace: 0.22,
    density: 1.65,
    colorA: palette.lavender,
    colorB: palette.cyan,
    colorC: palette.magenta,
    hueShift: 0.3,
    bloomIntensity: 0.7,
    opacity: 0.5,
  },
  // ATO 3 — Visão IA Center: contraste antes/depois (inerte vs vivo)
  contrast: {
    name: "contrast",
    speed: 0.7,
    displace: 0.28,
    density: 1.8,
    colorA: palette.ash,
    colorB: palette.amber,
    colorC: palette.magenta,
    hueShift: 0.6,
    bloomIntensity: 0.85,
    opacity: 0.55,
  },
  // ATO 4 — Financeiro: dourado focalizado (BB API + ISSNet)
  surgical: {
    name: "surgical",
    speed: 0.8,
    displace: 0.2,
    density: 1.9,
    colorA: palette.golden,
    colorB: palette.amber,
    colorC: palette.warm,
    hueShift: 0.15,
    bloomIntensity: 1.0,
    opacity: 0.6,
  },
  // ATO 5 — Tour 5 setores: paleta diversa que muda por sub-cena
  diverse: {
    name: "diverse",
    speed: 0.65,
    displace: 0.25,
    density: 1.7,
    colorA: palette.electric,
    colorB: palette.rose,
    colorC: palette.sage,
    hueShift: 0.4,
    bloomIntensity: 0.8,
    opacity: 0.55,
  },
  // ATO 6 — Fechamento: tudo pulsando em sincronia
  pulse: {
    name: "pulse",
    speed: 1.1,
    displace: 0.35,
    density: 2.1,
    colorA: palette.lavender,
    colorB: palette.magenta,
    colorC: palette.amber,
    hueShift: 0.2,
    bloomIntensity: 1.2,
    opacity: 0.7,
  },
};

/** Mapa direto de ato (1-6) para mood. Ajustável em U4 via atos-config.ts. */
export const MOOD_BY_ATO: Record<number, Mood> = {
  1: MOODS.calm,
  2: MOODS.reveal,
  3: MOODS.contrast,
  4: MOODS.surgical,
  5: MOODS.diverse,
  6: MOODS.pulse,
};

export function moodForAto(atoId: number): Mood {
  return MOOD_BY_ATO[atoId] ?? MOODS.calm;
}
