interface ActionItem {
  key: string;
  texto: string;
}

interface ActionPeriod {
  periodo: string;
  itens: ActionItem[];
}

/** Porte fiel de PLANO_ACAO do protótipo — banco fixo de itens, priorizados pelo pilar mais fraco. */
export const PLANO_ACAO: ActionPeriod[] = [
  {
    periodo: "0 a 30 dias",
    itens: [
      { key: "processos", texto: "Organizar contas a pagar e receber em uma única planilha ou sistema." },
      { key: "governanca", texto: "Separar finanças pessoais dos sócios e do escritório." },
      { key: "processos2", texto: "Criar rotina fixa de conciliação bancária." },
      { key: "indicadores", texto: "Levantar todos os custos fixos mensais do escritório." },
    ],
  },
  {
    periodo: "31 a 60 dias",
    itens: [
      { key: "caixa", texto: "Implantar fluxo de caixa projetado para os próximos 90 dias." },
      { key: "governanca2", texto: "Definir pró-labore fixo para os sócios." },
      { key: "indicadores2", texto: "Calcular o ponto de equilíbrio mensal do escritório." },
      { key: "caixa2", texto: "Estabelecer uma reserva mínima de capital de giro." },
    ],
  },
  {
    periodo: "61 a 90 dias",
    itens: [
      { key: "crescimento", texto: "Criar orçamento anual de receitas e despesas." },
      { key: "crescimento2", texto: "Definir metas financeiras trimestrais." },
      { key: "indicadores3", texto: "Acompanhar indicadores financeiros mensalmente." },
      { key: "governanca3", texto: "Revisar o processo de decisão para investimentos e contratações." },
    ],
  },
];
