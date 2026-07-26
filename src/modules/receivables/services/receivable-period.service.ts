import {
  listReceivableInstallmentsForPeriod,
  listReceivableInstallmentsForCustomer,
} from "@/modules/receivables/repository/receivable.repository";
import { toDecimal, formatBRL } from "@/shared/money/money";

export interface PeriodSummary {
  overdue: string;
  dueToday: string;
  upcoming: string;
  settled: string;
  total: string;
}

type Installment = Awaited<ReturnType<typeof listReceivableInstallmentsForPeriod>>[number];

export interface ReceivablePeriodView {
  rows: Installment[];
  summary: PeriodSummary;
  totalCount: number;
}

/** Busca por cliente, descrição ou valor da parcela — feito em memória, volume por consulta é pequeno. */
function matchesSearch(installment: Installment, search?: string): boolean {
  if (!search) return true;
  const q = search.trim().toLowerCase();
  if (!q) return true;
  return (
    installment.receivable.description.toLowerCase().includes(q) ||
    installment.receivable.customer.name.toLowerCase().includes(q) ||
    installment.netAmount.toString().includes(q) ||
    formatBRL(installment.netAmount).toLowerCase().includes(q)
  );
}

function summarize(installments: Installment[]): PeriodSummary {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  let overdue = toDecimal(0);
  let dueToday = toDecimal(0);
  let upcoming = toDecimal(0);
  let settled = toDecimal(0);

  for (const installment of installments) {
    if (installment.status === "RECEIVED") {
      settled = settled.plus(toDecimal(installment.netAmount));
      continue;
    }
    const balance = toDecimal(installment.netAmount).minus(toDecimal(installment.receivedAmount));
    if (installment.dueDate < today) overdue = overdue.plus(balance);
    else if (installment.dueDate.getTime() === today.getTime()) dueToday = dueToday.plus(balance);
    else upcoming = upcoming.plus(balance);
  }

  const total = overdue.plus(dueToday).plus(upcoming).plus(settled);

  return {
    overdue: overdue.toString(),
    dueToday: dueToday.toString(),
    upcoming: upcoming.toString(),
    settled: settled.toString(),
    total: total.toString(),
  };
}

function paginate(all: Installment[], page: number, pageSize: number): ReceivablePeriodView {
  const start = (page - 1) * pageSize;
  return {
    rows: all.slice(start, start + pageSize),
    totalCount: all.length,
    summary: summarize(all),
  };
}

/** month no formato "AAAA-MM". Cards de resumo somam exatamente as parcelas retornadas (ver plano). */
export async function getReceivablesPeriodView(
  tenantId: string,
  { month, search, page, pageSize }: { month: string; search?: string; page: number; pageSize: number }
): Promise<ReceivablePeriodView> {
  const [year, m] = month.split("-").map(Number);
  const monthStart = new Date(Date.UTC(year, m - 1, 1));
  const monthEnd = new Date(Date.UTC(year, m, 1));

  const all = await listReceivableInstallmentsForPeriod(tenantId, { monthStart, monthEnd });
  const filtered = all.filter((installment) => matchesSearch(installment, search));

  return paginate(filtered, page, pageSize);
}

/** Todos os lançamentos de um cliente, sem recorte de mês — tela "lançamentos do cliente". */
export async function getReceivablesViewForCustomer(
  tenantId: string,
  customerId: string,
  { search, page, pageSize }: { search?: string; page: number; pageSize: number }
): Promise<ReceivablePeriodView> {
  const all = await listReceivableInstallmentsForCustomer(tenantId, customerId);
  const filtered = all.filter((installment) => matchesSearch(installment, search));

  return paginate(filtered, page, pageSize);
}
