/**
 * Helpers para state-in-URL: /ato/N#beat-M
 *
 * Usar replaceState (não pushState) ao mudar beats — não queremos
 * cada beat poluir o histórico do browser; só mudanças de ato vão
 * para histórico via Next router.
 */

export function parseBeatFromHash(hash: string | undefined): number | null {
  if (!hash) return null;
  const match = hash.match(/beat-(\d+)/);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isFinite(n) && n >= 1 ? n : null;
}

export function readBeatFromWindow(): number | null {
  if (typeof window === "undefined") return null;
  return parseBeatFromHash(window.location.hash);
}

export function writeBeatToWindow(beatId: number): void {
  if (typeof window === "undefined") return;
  const url = `${window.location.pathname}${window.location.search}#beat-${beatId}`;
  window.history.replaceState(window.history.state, "", url);
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}
