"use client";

/**
 * Overlay DOM dos atos. Renderiza por cima do SceneRoot que vive em
 * ato/layout.tsx. Substituído gradualmente em U5-U8 com conteúdo
 * narrativo específico de cada ato.
 */
export default function AtoView({ atoId }: { atoId: number }) {
  return (
    <main
      style={{
        position: "absolute",
        inset: 0,
        display: "grid",
        placeItems: "end center",
        padding: "0 0 6vh 0",
      }}
    >
      <div style={{ textAlign: "center", maxWidth: "60ch" }}>
        <p
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.7rem",
            letterSpacing: "0.4em",
            textTransform: "uppercase",
            color: "var(--text-dim)",
            opacity: 0.6,
            marginBottom: "0.75rem",
          }}
        >
          ATO {atoId} / 6
        </p>
        <h2
          style={{
            fontSize: "clamp(1.6rem, 3.5vw, 2.6rem)",
            fontWeight: 200,
            letterSpacing: "-0.03em",
            opacity: 0.9,
            background: "linear-gradient(135deg, var(--neon-lavender) 0%, var(--neon-magenta) 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          {ATO_TITLES[atoId - 1]}
        </h2>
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
