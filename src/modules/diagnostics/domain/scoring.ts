import type { TemplateBlock, DiagnosticAnswers } from "./types";

/** Porte fiel do protótipo do usuário (Evolui_Finance_-_Sistema_DiagnosticoFinanceiro.html). */

export function letterPoints(question: TemplateBlock["questions"][number], letter: string | undefined): number {
  if (!letter) return 0;
  return question.options.find((o) => o.letter === letter)?.points ?? 0;
}

export function blockScore(block: TemplateBlock, answers: DiagnosticAnswers): number {
  return block.questions.reduce((sum, q) => sum + letterPoints(q, answers[String(q.n)]), 0);
}

export function blockMaxScore(block: TemplateBlock): number {
  return block.questions.length * 4;
}

export function blockAnswered(block: TemplateBlock, answers: DiagnosticAnswers): number {
  return block.questions.filter((q) => answers[String(q.n)]).length;
}

export function totalScore(blocks: TemplateBlock[], answers: DiagnosticAnswers): number {
  return blocks.reduce((sum, b) => sum + blockScore(b, answers), 0);
}

export function totalQuestions(blocks: TemplateBlock[]): number {
  return blocks.reduce((sum, b) => sum + b.questions.length, 0);
}

export function totalAnswered(blocks: TemplateBlock[], answers: DiagnosticAnswers): number {
  return blocks.reduce((sum, b) => sum + blockAnswered(b, answers), 0);
}

export interface BehaviorProfileInfo {
  key: "OPERADOR" | "TATICO" | "ESTRATEGICO" | "DECISOR";
  emoji: string;
  nome: string;
  servico: string;
}

/** Limiares idênticos ao protótipo (perfilInfo), sobre pontuação total 0-80. */
export function behaviorProfileInfo(total: number): BehaviorProfileInfo {
  if (total >= 68) {
    return { key: "DECISOR", emoji: "🚀", nome: "Decisor", servico: "Consultoria Estratégica / CFO as a Service" };
  }
  if (total >= 52) {
    return { key: "ESTRATEGICO", emoji: "📊", nome: "Estratégico", servico: "Gestão Financeira Empresarial (GFE)" };
  }
  if (total >= 36) {
    return { key: "TATICO", emoji: "⚙️", nome: "Tático", servico: "BPO Financeiro ou GFE" };
  }
  return { key: "OPERADOR", emoji: "🔧", nome: "Operador", servico: "Implantação de Processos + BPO" };
}

export interface MaturityLevelInfo {
  key: "INICIAL_CRITICO" | "EM_ESTRUTURACAO" | "EM_DESENVOLVIMENTO" | "CONSOLIDADO";
  emoji: string;
  nome: string;
  color: string;
  bg: string;
}

/** Limiares idênticos ao protótipo (nivelInfo), sobre percentual 0-1. */
export function maturityLevelInfo(pct: number): MaturityLevelInfo {
  if (pct >= 0.81) {
    return { key: "CONSOLIDADO", emoji: "🚀", nome: "Consolidado", color: "var(--chart-3)", bg: "var(--accent)" };
  }
  if (pct >= 0.61) {
    return {
      key: "EM_DESENVOLVIMENTO",
      emoji: "📊",
      nome: "Em Desenvolvimento",
      color: "var(--chart-3)",
      bg: "var(--accent)",
    };
  }
  if (pct >= 0.41) {
    return { key: "EM_ESTRUTURACAO", emoji: "⚙️", nome: "Em Estruturação", color: "var(--chart-4)", bg: "#fbf1df" };
  }
  return { key: "INICIAL_CRITICO", emoji: "🔧", nome: "Inicial / Crítico", color: "var(--chart-5)", bg: "#fdebea" };
}

export interface PillarResult {
  nome: string;
  blockN: number;
  pontuacao: number;
  maximo: number;
  pct: number;
  fonte: string;
}
