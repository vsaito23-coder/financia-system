/**
 * Regra 16 (docs/04-regras-financeiras.md): não lançar em conta sintética.
 * Vale para Payable/Receivable — chamado a partir de services/, nunca só validado na UI.
 */
export function assertAnalitica(account: { level: "SINTETICA" | "ANALITICA"; name: string }) {
  if (account.level !== "ANALITICA") {
    throw new Error(
      `A conta "${account.name}" é sintética (grupo) e não pode receber lançamentos diretamente.`
    );
  }
}
