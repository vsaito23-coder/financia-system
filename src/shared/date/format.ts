/**
 * Datas "de negócio" (vencimento, competência) são `Date` sem hora, armazenadas como UTC
 * meia-noite. Formatar sempre com timeZone: "UTC" evita o bug de fuso na virada do dia
 * (docs/02-modelo-de-dados.md §1).
 */
export function formatDateBR(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(date);
}

/** "AAAA-MM" -> "Julho de 2026". */
export function monthLabelBR(month: string): string {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, m - 1, 1));
  const raw = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}
