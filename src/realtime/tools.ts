/**
 * Tool definitions enviadas para a Realtime API via session.update.
 * Quando Jarbas decide invocar uma tool, recebemos
 * `response.function_call_arguments.done` com call_id + name + arguments.
 */

export type SectionId =
  | "financeiro"
  | "rh"
  | "admin"
  | "marketing"
  | "seguranca"
  | "suprimentos"
  | "solar"
  | "visao"
  | "fechamento"
  | "limpar";

export const SECTION_IDS: SectionId[] = [
  "financeiro",
  "rh",
  "admin",
  "marketing",
  "seguranca",
  "suprimentos",
  "solar",
  "visao",
  "fechamento",
  "limpar",
];

/**
 * Tools definidas no formato flat da Realtime API (não tem o wrapper
 * `function:{}` do Chat Completions).
 */
export const REALTIME_TOOLS = [
  {
    type: "function" as const,
    name: "mostrar_secao",
    description:
      "Exibe uma seção visual na tela enquanto Jarbas fala. Use sempre que Victor pedir para mostrar, exibir, apresentar, falar sobre ou demonstrar algum dos tópicos. Use 'limpar' para esconder a seção atual e voltar só ao orbe central.",
    parameters: {
      type: "object",
      properties: {
        secao: {
          type: "string",
          enum: SECTION_IDS,
          description:
            "Identificador da seção a exibir. 'limpar' fecha qualquer seção aberta.",
        },
      },
      required: ["secao"],
    },
  },
];

export const SECTION_TITLES: Record<SectionId, string> = {
  financeiro: "Caso real · Banco do Brasil + ISSNet",
  rh: "Recursos Humanos",
  admin: "Gestão Administrativa",
  marketing: "Marketing",
  seguranca: "Segurança do Trabalho",
  suprimentos: "Suprimentos",
  solar: "Engenharia · Usinas Solares",
  visao: "Visão IA Center · Hoje vs em 12 meses",
  fechamento: "",
  limpar: "",
};
