import type { MaturityLevelInfo } from "./scoring";

export interface EvoluiPlan {
  nome: string;
  tagline: string;
  preco: string;
  precoNota: string;
  idealPara: string;
  features: string[];
}

/**
 * Porte fiel de PLANOS_EVOLUI do protótipo. Preços/escopo são os do protótipo do usuário —
 * conferir com o comercial antes de exibir a clientes reais (o protótipo já sinalizava isso).
 */
export const PLANOS_EVOLUI: Record<"essencial" | "estrategico" | "360", EvoluiPlan> = {
  essencial: {
    nome: "Evolui Essencial",
    tagline: "Operação Financeira Jurídica",
    preco: "R$ 1.290/mês",
    precoNota: "conforme volume de movimentação",
    idealPara: "Escritórios que precisam organizar o financeiro e ter visibilidade imediata de honorários e custas.",
    features: [
      "Fluxo de Caixa e Conciliação Bancária",
      "Contas a Pagar e a Receber de Honorários",
      "Controle de Custas Processuais",
      "Relatórios Mensais Padronizados",
      "Emissão de boletos e cobrança de honorários",
      "Bônus: Raio-X Financeiro gratuito",
    ],
  },
  estrategico: {
    nome: "Evolui Estratégico",
    tagline: "Operação + Análise",
    preco: "R$ 1.990/mês",
    precoNota: "conforme volume de movimentação",
    idealPara: "Escritórios que buscam crescimento sustentável com dados de rentabilidade por área de prática e por sócio.",
    features: [
      "Tudo do Essencial, mais:",
      "Análise de KPIs Jurídicos e Relatórios Personalizados",
      "DRE Gerencial",
      "Margem por Área de Prática e Ticket Médio",
      "Projeções de Caixa (30 dias)",
      "Reuniões Quinzenais",
    ],
  },
  "360": {
    nome: "Evolui 360°",
    tagline: "CFO Jurídico Externo",
    preco: "Sob consulta",
    precoNota: "definido após o Raio-X Financeiro",
    idealPara: "Bancas em expansão ou multissocietárias que precisam de visão estratégica completa e suporte de nível CFO.",
    features: [
      "Tudo do Estratégico, mais:",
      "Planejamento Estratégico (curto, médio e longo prazo)",
      "Governança Societária",
      "Análise de Cenários e Viabilidade",
      "Suporte em Negociações com clientes e parceiros",
      "Acesso Prioritário — atendimento em até 2h",
    ],
  },
};

const PLANO_RECOMENDADO_MAP: Record<string, { plano: EvoluiPlan; motivo: string }> = {
  "Inicial / Crítico": {
    plano: PLANOS_EVOLUI.essencial,
    motivo: "A prioridade é organizar a base — contas a pagar/receber, conciliação bancária e controle de custas — antes de qualquer análise avançada.",
  },
  "Em Estruturação": {
    plano: PLANOS_EVOLUI.essencial,
    motivo: "Já existe alguma rotina financeira, mas os processos básicos ainda precisam ser consolidados antes de avançar para indicadores e KPIs.",
  },
  "Em Desenvolvimento": {
    plano: PLANOS_EVOLUI.estrategico,
    motivo: "A operação já está organizada; o próximo passo é rentabilidade por área de prática, KPIs jurídicos e DRE gerencial.",
  },
  Consolidado: {
    plano: PLANOS_EVOLUI["360"],
    motivo: "Maturidade financeira elevada — o escritório está pronto para governança societária, planejamento estratégico e suporte de CFO externo.",
  },
};

export function planoRecomendado(nivel: MaturityLevelInfo) {
  return PLANO_RECOMENDADO_MAP[nivel.nome] ?? PLANO_RECOMENDADO_MAP["Inicial / Crítico"];
}
