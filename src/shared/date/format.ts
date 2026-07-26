/**
 * Datas "de negócio" (vencimento, competência) são `Date` sem hora, armazenadas como UTC
 * meia-noite. Formatar sempre com timeZone: "UTC" evita o bug de fuso na virada do dia
 * (docs/02-modelo-de-dados.md §1).
 */
export function formatDateBR(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(date);
}
