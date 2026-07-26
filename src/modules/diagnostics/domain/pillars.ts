import type { TemplateBlock, DiagnosticAnswers } from "./types";
import { blockScore, blockMaxScore, type PillarResult } from "./scoring";

/**
 * Os 5 pilares são os 5 blocos renomeados — mesma correspondência bloco→pilar do protótipo
 * do usuário (não é a ordem literal dos blocos).
 */
export const PILLARS_DEF = [
  { nome: "Governança e Estrutura", blockN: 3 },
  { nome: "Processos Financeiros", blockN: 4 },
  { nome: "Fluxo de Caixa", blockN: 2 },
  { nome: "Indicadores e Gestão", blockN: 1 },
  { nome: "Crescimento e Estratégia", blockN: 5 },
] as const;

export const PILLAR_ICONS: Record<string, string> = {
  "Governança e Estrutura": "🏛️",
  "Processos Financeiros": "⚙️",
  "Fluxo de Caixa": "💵",
  "Indicadores e Gestão": "📊",
  "Crescimento e Estratégia": "🚀",
};

/** Liga o pilar mais fraco de um diagnóstico aos itens do banco de plano de ação (ver action-plan.ts). */
export const PILLAR_ACTION_KEY: Record<string, string> = {
  "Indicadores e Gestão": "indicadores",
  "Fluxo de Caixa": "caixa",
  "Governança e Estrutura": "governanca",
  "Processos Financeiros": "processos",
  "Crescimento e Estratégia": "crescimento",
};

export function calcPillars(blocks: TemplateBlock[], answers: DiagnosticAnswers): PillarResult[] {
  return PILLARS_DEF.map((p) => {
    const block = blocks.find((b) => b.n === p.blockN);
    if (!block) {
      return { nome: p.nome, blockN: p.blockN, pontuacao: 0, maximo: 0, pct: 0, fonte: "" };
    }
    const raw = blockScore(block, answers);
    const max = blockMaxScore(block);
    return {
      nome: p.nome,
      blockN: p.blockN,
      pontuacao: raw,
      maximo: max,
      pct: max ? raw / max : 0,
      fonte: `Diagnóstico · Bloco ${block.n} (${block.title})`,
    };
  });
}

export function overallIndex(pillars: PillarResult[]): number {
  if (pillars.length === 0) return 0;
  return pillars.reduce((sum, p) => sum + p.pct, 0) / pillars.length;
}
