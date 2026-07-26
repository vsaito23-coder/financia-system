/** "AAAA-MM" a partir de uma data — mesma convenção usada em ?month= nas telas de pagar/receber. */
export function yearMonthOf(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/**
 * Regra de fechamento mensal: bloqueia criação/cancelamento de lançamento cuja competência
 * caia num mês já fechado. Baixa/recebimento (regime de caixa) nunca passa por aqui.
 */
export function assertPeriodOpen(closedMonths: Set<string>, competenceDate: Date) {
  const ym = yearMonthOf(competenceDate);
  if (closedMonths.has(ym)) {
    throw new Error(
      `O mês ${ym} está fechado para lançamentos. Reabra o período no DRE para continuar.`
    );
  }
}
