import type { SetorBeatsContent } from "./SetorBeats";

/**
 * Conteúdo placeholder dos 5 setores. Victor pode substituir as
 * tarefas concretas por casos reais que ele queira mostrar — basta
 * editar este arquivo. Estrutura mantém-se: 3 beats por setor.
 */
export const SETOR_CONTENT: Record<string, SetorBeatsContent> = {
  rh: {
    badge: "RH",
    drudgery: {
      title: "47 currículos novos hoje",
      ghostUI: `> abrir currículo_001.pdf
> ler resumo + experiência
> comparar com job description
> anotar score em planilha
> próximo`,
      description:
        "Cada currículo dá 6 min de leitura manual. 47 candidatos viram um dia inteiro só lendo PDFs.",
    },
    intervention: {
      description: "IA classificando perfil + extraindo competências…",
    },
    acceleration: {
      result: "12 finalistas qualificados em 4 segundos",
      metric: "8H DEVOLVIDAS · POR VAGA",
    },
  },

  admin: {
    badge: "Gestão Administrativa",
    drudgery: {
      title: "230 notas fiscais aguardando aprovação",
      ghostUI: `> abrir NF #28140
> conferir centro de custo
> conferir orçamento do projeto
> assinar planilha de aprovação
> próximo`,
      description: "Aprovações manuais por valor, projeto, fornecedor. Pilha cresce todo dia.",
    },
    intervention: {
      description: "IA roteando por valor + projeto + histórico do fornecedor…",
    },
    acceleration: {
      result: "230 NFs roteadas · 14 sinalizadas pra revisão humana",
      metric: "VALOR ALTO · CC NOVO · FORNECEDOR PRIMEIRA-VEZ",
    },
  },

  marketing: {
    badge: "Marketing",
    drudgery: {
      title: "32 posts pra adaptar — Instagram, LinkedIn, e-mail",
      ghostUI: `> reescrever copy do post_pdv.docx
> adaptar para Instagram (caption + hashtags)
> adaptar para LinkedIn (tom corporativo)
> adaptar para e-mail (subject + preview)
> próximo`,
      description: "Mesmo conteúdo, três tons, três formatos. Repetição que mata criatividade.",
    },
    intervention: {
      description: "IA reescrevendo no tom de cada canal + sugerindo segmentação…",
    },
    acceleration: {
      result: "32 variantes geradas · 3 canais · 8 segundos",
      metric: "MARCA CONSISTENTE · LIBERA TEMPO PRA ESTRATÉGIA",
    },
  },

  suprimentos: {
    badge: "Suprimentos",
    drudgery: {
      title: "Cotação de 8 fornecedores pra um único item",
      ghostUI: `> abrir e-mail novo
> escrever pedido de cotação
> copiar/colar para fornecedor 1
> aguardar resposta...
> repetir x8`,
      description:
        "Cada cotação é um e-mail manual + follow-up de 3 dias. Comprador vira atendente.",
    },
    intervention: {
      description: "IA disparando cotações + comparando + lembrete inteligente…",
    },
    acceleration: {
      result: "8 cotações chegam, comparativo pronto, melhor preço destacado",
      metric: "DECISÃO EM HORAS · NÃO EM SEMANAS",
    },
  },

  solar: {
    badge: "Engenharia Elétrica · Usinas Solares",
    drudgery: {
      title: "12 inversores monitorados manualmente",
      ghostUI: `> abrir dashboard inversor_03
> verificar tensão de saída
> conferir histórico de alarmes
> ligar pro técnico se anomalia
> repetir para os 11 outros`,
      description:
        "Falha só aparece depois que ela já aconteceu. Manutenção é sempre reativa.",
    },
    intervention: {
      description:
        "IA detectando padrão de degradação · alerta proativo · ordem de serviço gerada…",
    },
    acceleration: {
      result: "Manutenção preditiva agendada · perda de geração evitada",
      metric: "ANTES DA FALHA · NÃO DEPOIS",
    },
  },
};
