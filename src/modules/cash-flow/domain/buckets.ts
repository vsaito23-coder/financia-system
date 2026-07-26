/**
 * Todos os buckets usam métodos UTC (setUTCDate/setUTCMonth) — nunca métodos locais aqui.
 * Datas de negócio neste app são sempre UTC-midnight; um servidor fora de UTC (ex.: America/Sao_Paulo)
 * desalinha o dia se usar setMonth/getMonth locais (mesmo bug já corrigido em payables/domain/rules.ts).
 */
export interface Bucket {
  label: string;
  start: Date;
  end: Date;
}

function fmtDayMonth(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(date);
}

export function buildDayBuckets(month: string): Bucket[] {
  const [year, m] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const buckets: Bucket[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const start = new Date(Date.UTC(year, m - 1, day));
    const end = new Date(Date.UTC(year, m - 1, day + 1));
    buckets.push({ label: fmtDayMonth(start), start, end });
  }
  return buckets;
}

/** Semanas civis (segunda a domingo) que cruzam o mês selecionado. */
export function buildWeekBuckets(month: string): Bucket[] {
  const [year, m] = month.split("-").map(Number);
  const monthStart = new Date(Date.UTC(year, m - 1, 1));
  const monthEnd = new Date(Date.UTC(year, m, 1));

  const dow = monthStart.getUTCDay();
  const diffToMonday = (dow + 6) % 7;
  const cursor = new Date(monthStart);
  cursor.setUTCDate(cursor.getUTCDate() - diffToMonday);

  const buckets: Bucket[] = [];
  while (cursor < monthEnd) {
    const start = new Date(cursor);
    const end = new Date(cursor);
    end.setUTCDate(end.getUTCDate() + 7);
    const lastDay = new Date(end);
    lastDay.setUTCDate(lastDay.getUTCDate() - 1);
    buckets.push({ label: `${fmtDayMonth(start)} – ${fmtDayMonth(lastDay)}`, start, end });
    cursor.setUTCDate(cursor.getUTCDate() + 7);
  }
  return buckets;
}

export function buildMonthBuckets(year: string): Bucket[] {
  const y = Number(year);
  const buckets: Bucket[] = [];
  for (let m = 0; m < 12; m++) {
    const start = new Date(Date.UTC(y, m, 1));
    const end = new Date(Date.UTC(y, m + 1, 1));
    const raw = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" }).format(start);
    const label = (raw.charAt(0).toUpperCase() + raw.slice(1)).replace(".", "");
    buckets.push({ label, start, end });
  }
  return buckets;
}

/** Janela fixa de 4 anos (atual −2 a +1) — corte de escopo deliberado, ver plano. */
export function buildYearBuckets(): Bucket[] {
  const currentYear = new Date().getUTCFullYear();
  const buckets: Bucket[] = [];
  for (let y = currentYear - 2; y <= currentYear + 1; y++) {
    buckets.push({
      label: String(y),
      start: new Date(Date.UTC(y, 0, 1)),
      end: new Date(Date.UTC(y + 1, 0, 1)),
    });
  }
  return buckets;
}
