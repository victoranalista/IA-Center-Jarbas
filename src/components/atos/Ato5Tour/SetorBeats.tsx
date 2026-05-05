"use client";

import styles from "../overlay-chrome.module.css";

export type SetorBeatPhase = "drudgery" | "intervention" | "acceleration";

export type SetorBeatsContent = {
  badge: string;
  drudgery: {
    title: string;
    ghostUI: string;
    description: string;
  };
  intervention: {
    description: string;
  };
  acceleration: {
    result: string;
    metric?: string;
  };
};

type Props = {
  content: SetorBeatsContent;
  phase: SetorBeatPhase;
};

/**
 * Shell narrativo de cada setor no ATO 5. Os 3 beats
 * (drudgery → intervention → acceleration) seguem o mesmo padrão
 * visual em todos os 5 setores; só o conteúdo muda.
 */
export default function SetorBeats({ content, phase }: Props) {
  return (
    <div className={`${styles.overlay} ${styles.center}`}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "1.5rem",
          maxWidth: "920px",
          padding: "0 4rem",
        }}
      >
        <span className={styles.setorBadge}>{content.badge}</span>

        {phase === "drudgery" && (
          <>
            <h3
              className={`${styles.title} ${styles.fadeIn}`}
              style={{ fontSize: "clamp(1.4rem, 2.5vw, 2rem)" }}
            >
              {content.drudgery.title}
            </h3>
            <pre className={`${styles.ghostUI} ${styles.fadeIn}`}>{content.drudgery.ghostUI}</pre>
            <p
              className={styles.dualText}
              style={{ textAlign: "center", maxWidth: "48ch" }}
            >
              {content.drudgery.description}
            </p>
          </>
        )}

        {phase === "intervention" && (
          <>
            <pre className={`${styles.ghostUI} ${styles.ghostUIIntervened}`}>
              {content.drudgery.ghostUI}
            </pre>
            <p
              className={`${styles.subtitle} ${styles.fadeIn}`}
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.95rem",
                letterSpacing: "0.05em",
                color: "var(--neon-cyan)",
              }}
            >
              {content.intervention.description}
            </p>
          </>
        )}

        {phase === "acceleration" && (
          <>
            <p className={styles.acceleratedResult}>{content.acceleration.result}</p>
            {content.acceleration.metric && (
              <p
                className={styles.dualText}
                style={{
                  fontFamily: "var(--font-mono)",
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  fontSize: "0.7rem",
                  marginTop: "1rem",
                }}
              >
                {content.acceleration.metric}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
