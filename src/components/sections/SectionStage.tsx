"use client";

import { useEffect, useState } from "react";
import { useJarbas } from "@/components/jarbas/JarbasStateContext";
import type { SectionId } from "@/realtime/tools";
import styles from "./section.module.css";

/**
 * Painel de seção que Jarbas invoca via tool call. Aparece no topo da
 * tela, deixa o orbe central + transcript intactos. Slide-down + fade.
 */
export default function SectionStage() {
  const { activeSection } = useJarbas();
  const [visible, setVisible] = useState<SectionId | null>(null);

  // Transição animada — espera o fade-out antes de trocar conteúdo
  useEffect(() => {
    if (activeSection === visible) return;
    if (activeSection === null) {
      setVisible(null);
      return;
    }
    if (visible === null) {
      setVisible(activeSection);
    } else {
      // Fade-out → swap
      const t = setTimeout(() => setVisible(activeSection), 250);
      return () => clearTimeout(t);
    }
  }, [activeSection, visible]);

  if (!visible) return null;

  const data = SECTIONS[visible];
  if (!data) return null;

  return (
    <div className={styles.stage}>
      <header className={styles.header}>
        <p className={styles.kicker}>{data.kicker}</p>
        <h3 className={styles.title}>{data.title}</h3>
      </header>
      <div className={styles.body}>{data.body}</div>
    </div>
  );
}

type SectionData = {
  kicker: string;
  title: string;
  body: React.ReactNode;
};

const SECTIONS: Partial<Record<SectionId, SectionData>> = {
  financeiro: {
    kicker: "CASO REAL · ENTREGUE",
    title: "Banco do Brasil + ISSNet",
    body: (
      <div className={styles.dualGrid}>
        <DualCard label="Antes" tone="grey" metric="3 dias" sub="Planilha · SOAP feio · ligar pro banco · conferir" />
        <DualCard label="Depois" tone="gold" metric="segundos" sub="API REST do BB + ISSNet automatizado · zero clique humano" />
      </div>
    ),
  },
  rh: {
    kicker: "RECURSOS HUMANOS",
    title: "Triagem que devolve um dia",
    body: (
      <RepetitiveCard
        before="47 currículos · 6 min cada · 1 dia inteiro lendo PDF"
        after="12 finalistas qualificados em 4 segundos"
      />
    ),
  },
  admin: {
    kicker: "GESTÃO ADMINISTRATIVA",
    title: "Aprovações inteligentes",
    body: (
      <RepetitiveCard
        before="230 NFs · aprovação manual por valor + projeto + fornecedor"
        after="230 roteadas · 14 sinalizadas para revisão humana"
      />
    ),
  },
  marketing: {
    kicker: "MARKETING",
    title: "Conteúdo que se multiplica",
    body: (
      <RepetitiveCard
        before="32 posts · 3 canais · reescrever cada um manualmente"
        after="32 variantes adaptadas em 8 segundos"
      />
    ),
  },
  seguranca: {
    kicker: "SEGURANÇA DO TRABALHO",
    title: "NR-10 sob controle · risco previsto",
    body: (
      <RepetitiveCard
        before="planilha de NR-10 · vencimento na sorte · acidente vira surpresa"
        after="IA monitora cada certificado · alerta antes de vencer · prevê risco no canteiro"
      />
    ),
  },
  suprimentos: {
    kicker: "SUPRIMENTOS",
    title: "Cotação automática",
    body: (
      <RepetitiveCard
        before="8 e-mails manuais · 3 dias de follow-up por item"
        after="8 cotações + comparativo + melhor preço destacado"
      />
    ),
  },
  solar: {
    kicker: "ENGENHARIA · USINAS SOLARES",
    title: "SCADA + IA preditiva",
    body: (
      <RepetitiveCard
        before="SCADA mostra tudo · alguém precisa olhar · falha vira surpresa"
        after="IA lê o SCADA 24/7 · prediz inversor caindo · OS antes do problema"
      />
    ),
  },
  visao: {
    kicker: "VISÃO IA CENTER",
    title: "Cada processo, uma sinapse",
    body: (
      <div className={styles.dualGrid}>
        <DualCard label="Hoje" tone="grey" metric="2 áreas" sub="Financeiro · Slack" />
        <DualCard
          label="Em 12 meses"
          tone="gold"
          metric="7 áreas vivas"
          sub="+ RH · Administrativo · Marketing · Suprimentos · Engenharia Solar"
        />
      </div>
    ),
  },
  fechamento: {
    kicker: "",
    title: "",
    body: (
      <div className={styles.fraseFinalBox}>
        <p className={styles.fraseFinal}>
          Não vendemos software.
          <br />
          Devolvemos tempo.
        </p>
      </div>
    ),
  },
};

function DualCard({
  label,
  metric,
  sub,
  tone,
}: {
  label: string;
  metric: string;
  sub: string;
  tone: "grey" | "gold";
}) {
  return (
    <div className={`${styles.dualCard} ${tone === "gold" ? styles.gold : styles.grey}`}>
      <span className={styles.dualLabel}>{label}</span>
      <span className={styles.dualMetric}>{metric}</span>
      <span className={styles.dualSub}>{sub}</span>
    </div>
  );
}

function RepetitiveCard({ before, after }: { before: string; after: string }) {
  return (
    <div className={styles.repetitive}>
      <div className={styles.repBefore}>
        <span className={styles.repTag}>HOJE · MANUAL</span>
        <p>{before}</p>
      </div>
      <div className={styles.repArrow} aria-hidden>
        →
      </div>
      <div className={styles.repAfter}>
        <span className={styles.repTagGold}>COM IA</span>
        <p>{after}</p>
      </div>
    </div>
  );
}
