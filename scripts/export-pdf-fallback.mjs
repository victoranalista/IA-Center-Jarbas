#!/usr/bin/env node
/**
 * Esqueleto de gerador de PDF de emergência.
 *
 * Uso (esqueleto — Victor evolui perto do dia da apresentação):
 *
 *   1. npm run build
 *   2. npx serve out -p 3000  (em outra janela)
 *   3. node scripts/export-pdf-fallback.mjs
 *
 * Captura 30 keyframes-chave (5 por ato) usando Puppeteer headless,
 * gera um PDF de fallback que pode ser aberto em qualquer leitor caso
 * o site falhe completamente no dia.
 *
 * Dependência opcional (instalar quando for gerar):
 *   npm i -D puppeteer pdf-lib
 *
 * NOTA: este script é deliberadamente um stub porque as decisões finais
 * (resolução do screenshot, beats exatos, anotações textuais) dependem
 * do estado final do site e do equipamento real do dia.
 */

const KEYFRAMES = [
  // [atoId, beatId, narração curta para legenda]
  [1, 1, "Despertar — rede neural emergindo"],
  [1, 3, "Despertar — contadores: 47.382 automações"],
  [2, 1, "O papel da TI"],
  [2, 2, "Sistemas — fluxos que substituem planilhas"],
  [2, 3, "Slack — agentes respondendo sem ticket"],
  [2, 4, "Novos negócios — IA como produto"],
  [3, 1, "Visão IA Center — zoom out do organismo"],
  [3, 2, "Hoje 2 áreas vs Em 12 meses 7 áreas"],
  [3, 3, "Cada processo, uma sinapse"],
  [4, 1, "Caso real — A região financeira acordou"],
  [4, 2, "3 dias por boleto → segundos"],
  [4, 3, "ISSNet SOAP feio"],
  [4, 4, "Particle dissolution"],
  [4, 5, "JSON limpo emergente"],
  [5, 1, "RH — 47 currículos hoje"],
  [5, 3, "RH — 12 finalistas em 4s"],
  [5, 4, "Admin — 230 NFs em pilha"],
  [5, 6, "Admin — 230 NFs roteadas"],
  [5, 7, "Marketing — 32 posts pra adaptar"],
  [5, 9, "Marketing — 32 variantes em 8s"],
  [5, 10, "Suprimentos — 8 cotações manuais"],
  [5, 12, "Suprimentos — comparativo automático"],
  [5, 13, "Solar — 12 inversores monitorados"],
  [5, 15, "Solar — manutenção preditiva"],
  [6, 1, "Fechamento — pulso sincronizado"],
  [6, 2, "Não vendemos software. Devolvemos tempo."],
];

console.log("[PDF Fallback] Stub — implementar com puppeteer perto do dia.");
console.log(`[PDF Fallback] Capturaria ${KEYFRAMES.length} keyframes:`);
for (const [ato, beat, label] of KEYFRAMES) {
  console.log(`  /ato/${ato}/#beat-${beat}  →  ${label}`);
}
console.log("");
console.log("Próximos passos:");
console.log("  1. npm i -D puppeteer pdf-lib");
console.log("  2. Substituir este stub pela lógica de captura real");
console.log("  3. Salvar em docs/PDF-fallback.pdf (já no .gitignore)");
