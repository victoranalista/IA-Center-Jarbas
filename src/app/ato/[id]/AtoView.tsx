"use client";

/**
 * Placeholder — substituído por <Scene /> + <CameraTimeline /> em U2-U4.
 * Por enquanto serve apenas para validar que o roteamento + URL state
 * funciona com static export.
 */
export default function AtoView({ atoId }: { atoId: number }) {
  return (
    <main
      style={{
        position: "fixed",
        inset: 0,
        display: "grid",
        placeItems: "center",
        background: "var(--bg-deep)",
        color: "var(--text-primary)",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <p
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.75rem",
            letterSpacing: "0.3em",
            textTransform: "uppercase",
            color: "var(--text-dim)",
            marginBottom: "1rem",
          }}
        >
          ATO {atoId} / 6
        </p>
        <h2
          style={{
            fontSize: "clamp(2rem, 5vw, 3.5rem)",
            fontWeight: 200,
            letterSpacing: "-0.03em",
            opacity: 0.7,
          }}
        >
          {ATO_TITLES[atoId - 1]}
        </h2>
        <p
          style={{
            marginTop: "2rem",
            fontFamily: "var(--font-mono)",
            fontSize: "0.85rem",
            color: "var(--text-dim)",
          }}
        >
          Cena 3D em construção (U2-U8)
        </p>
      </div>
    </main>
  );
}

const ATO_TITLES = [
  "O Despertar",
  "O Papel da TI",
  "A Visão IA Center",
  "A Região Financeira Acordou",
  "As Cinco Regiões",
  "Não Vendemos Software. Devolvemos Tempo.",
];
