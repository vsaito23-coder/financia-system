import type { DiagnosticAnswers } from "./types";
import type { PillarResult } from "./scoring";

interface RiskRule {
  q: number;
  letra: string;
  titulo: string;
  texto: string;
}

/** Porte fiel de RISK_RULES do protótipo — combinações de resposta que sinalizam risco crítico. */
export const RISK_RULES: RiskRule[] = [
  { q: 8, letra: "A", titulo: "Ausência de reserva financeira", texto: "O escritório não possui reserva de capital de giro — qualquer imprevisto ou mês mais fraco de honorários pode comprometer o caixa." },
  { q: 7, letra: "A", titulo: "Mistura entre recursos pessoais e do escritório", texto: "As finanças pessoais dos sócios e as do escritório ainda estão misturadas, o que compromete a visão real de lucro e caixa." },
  { q: 5, letra: "A", titulo: "Falta de projeção de caixa", texto: "O escritório não projeta caixa para os próximos meses — decisões financeiras dependem apenas do saldo bancário do momento." },
  { q: 11, letra: "A", titulo: "Decisões baseadas apenas no saldo bancário", texto: "O desempenho financeiro é avaliado só pelo saldo em conta, sem visão de margem, despesas ou resultado real." },
  { q: 17, letra: "A", titulo: "Desconhecimento da margem de lucro", texto: "O escritório desconhece sua margem líquida real — pode estar faturando bem e lucrando pouco, sem perceber." },
  { q: 10, letra: "A", titulo: "Ausência de orçamento anual", texto: "Não existe orçamento anual — o planejamento financeiro é feito mês a mês, sem visão de médio prazo." },
];

export interface DetectedRisk {
  titulo: string;
  texto: string;
  critico: boolean;
}

export function detectarRiscoPrincipal(answers: DiagnosticAnswers, fraco: PillarResult): DetectedRisk {
  for (const rule of RISK_RULES) {
    if (answers[String(rule.q)] === rule.letra) {
      return { titulo: rule.titulo, texto: rule.texto, critico: true };
    }
  }
  return {
    titulo: `Baixa maturidade em ${fraco.nome}`,
    texto: `O ponto mais frágil identificado no diagnóstico é ${fraco.nome}, com apenas ${Math.round(fraco.pct * 100)}% de maturidade — é onde um imprevisto tem mais chance de gerar dor de cabeça financeira.`,
    critico: false,
  };
}
