import { prisma } from "@/shared/db/prisma";
import { toDecimal } from "@/shared/money/money";
import {
  buildDayBuckets,
  buildWeekBuckets,
  buildMonthBuckets,
  buildYearBuckets,
  type Bucket,
} from "@/modules/cash-flow/domain/buckets";

export type CashFlowGranularity = "dia" | "semana" | "mes" | "ano";

export interface CashFlowRow {
  label: string;
  entradaRealizada: string;
  saidaRealizada: string;
  saldoRealizado: string;
  entradaPrevista: string;
  saidaPrevista: string;
  saldoProjetado: string;
}

export interface CashFlowView {
  granularity: CashFlowGranularity;
  rows: CashFlowRow[];
  saldoInicialRealizado: string;
  saldoInicialProjetado: string;
  saldoFinalRealizado: string;
  saldoFinalProjetado: string;
  totalEntradaRealizada: string;
  totalSaidaRealizada: string;
  totalEntradaPrevista: string;
  totalSaidaPrevista: string;
}

function buildBuckets(granularity: CashFlowGranularity, month: string, year: string): Bucket[] {
  switch (granularity) {
    case "dia":
      return buildDayBuckets(month);
    case "semana":
      return buildWeekBuckets(month);
    case "ano":
      return buildYearBuckets();
    case "mes":
    default:
      return buildMonthBuckets(year);
  }
}

/** Janela [start, end) da granularidade/âncora escolhida — reaproveitado por getCashFlowView e getCashFlowLedger. */
export function resolveWindow(
  granularity: CashFlowGranularity,
  month: string,
  year: string
): { start: Date; end: Date } {
  const buckets = buildBuckets(granularity, month, year);
  return { start: buckets[0].start, end: buckets[buckets.length - 1].end };
}

const OPEN_PAYABLE_STATUSES = ["PENDING", "PARTIALLY_PAID", "OVERDUE"] as const;
const OPEN_RECEIVABLE_STATUSES = ["PENDING", "PARTIALLY_RECEIVED", "OVERDUE"] as const;

/**
 * Fluxo de caixa (regime de caixa), realizado (Payment/Receipt) + previsto (saldo em aberto de
 * parcelas ainda não liquidadas). Complementar ao DRE (regime de competência).
 */
export async function getCashFlowView(
  tenantId: string,
  { granularity, month, year }: { granularity: CashFlowGranularity; month: string; year: string }
): Promise<CashFlowView> {
  const buckets = buildBuckets(granularity, month, year);
  const windowStart = buckets[0].start;

  const [financialAccounts, payments, receipts, openPayables, openReceivables] = await Promise.all([
    prisma.financialAccount.findMany({
      where: { tenantId, deletedAt: null },
      select: { openingBalance: true },
    }),
    prisma.payment.findMany({ where: { tenantId }, select: { amount: true, paidAt: true } }),
    prisma.receipt.findMany({ where: { tenantId }, select: { amount: true, receivedAt: true } }),
    prisma.payableInstallment.findMany({
      where: { tenantId, status: { in: [...OPEN_PAYABLE_STATUSES] } },
      select: { netAmount: true, paidAmount: true, dueDate: true },
    }),
    prisma.receivableInstallment.findMany({
      where: { tenantId, status: { in: [...OPEN_RECEIVABLE_STATUSES] } },
      select: { netAmount: true, receivedAmount: true, dueDate: true },
    }),
  ]);

  const openingBalanceSum = financialAccounts.reduce(
    (sum, a) => sum.plus(toDecimal(a.openingBalance)),
    toDecimal(0)
  );

  const paidBefore = payments
    .filter((p) => p.paidAt < windowStart)
    .reduce((sum, p) => sum.plus(toDecimal(p.amount)), toDecimal(0));
  const receivedBefore = receipts
    .filter((r) => r.receivedAt < windowStart)
    .reduce((sum, r) => sum.plus(toDecimal(r.amount)), toDecimal(0));
  const saldoRealizadoInicial = openingBalanceSum.minus(paidBefore).plus(receivedBefore);

  const previstoSaidaAntes = openPayables
    .filter((i) => i.dueDate < windowStart)
    .reduce((sum, i) => sum.plus(toDecimal(i.netAmount).minus(toDecimal(i.paidAmount))), toDecimal(0));
  const previstoEntradaAntes = openReceivables
    .filter((i) => i.dueDate < windowStart)
    .reduce((sum, i) => sum.plus(toDecimal(i.netAmount).minus(toDecimal(i.receivedAmount))), toDecimal(0));
  const saldoProjetadoInicial = saldoRealizadoInicial.minus(previstoSaidaAntes).plus(previstoEntradaAntes);

  let runningRealizado = saldoRealizadoInicial;
  let runningProjetado = saldoProjetadoInicial;
  let totalEntradaRealizada = toDecimal(0);
  let totalSaidaRealizada = toDecimal(0);
  let totalEntradaPrevista = toDecimal(0);
  let totalSaidaPrevista = toDecimal(0);

  const rows: CashFlowRow[] = buckets.map((bucket) => {
    const entradaRealizada = receipts
      .filter((r) => r.receivedAt >= bucket.start && r.receivedAt < bucket.end)
      .reduce((sum, r) => sum.plus(toDecimal(r.amount)), toDecimal(0));
    const saidaRealizada = payments
      .filter((p) => p.paidAt >= bucket.start && p.paidAt < bucket.end)
      .reduce((sum, p) => sum.plus(toDecimal(p.amount)), toDecimal(0));
    const entradaPrevista = openReceivables
      .filter((i) => i.dueDate >= bucket.start && i.dueDate < bucket.end)
      .reduce((sum, i) => sum.plus(toDecimal(i.netAmount).minus(toDecimal(i.receivedAmount))), toDecimal(0));
    const saidaPrevista = openPayables
      .filter((i) => i.dueDate >= bucket.start && i.dueDate < bucket.end)
      .reduce((sum, i) => sum.plus(toDecimal(i.netAmount).minus(toDecimal(i.paidAmount))), toDecimal(0));

    runningRealizado = runningRealizado.plus(entradaRealizada).minus(saidaRealizada);
    runningProjetado = runningProjetado
      .plus(entradaRealizada)
      .plus(entradaPrevista)
      .minus(saidaRealizada)
      .minus(saidaPrevista);

    totalEntradaRealizada = totalEntradaRealizada.plus(entradaRealizada);
    totalSaidaRealizada = totalSaidaRealizada.plus(saidaRealizada);
    totalEntradaPrevista = totalEntradaPrevista.plus(entradaPrevista);
    totalSaidaPrevista = totalSaidaPrevista.plus(saidaPrevista);

    return {
      label: bucket.label,
      entradaRealizada: entradaRealizada.toString(),
      saidaRealizada: saidaRealizada.toString(),
      saldoRealizado: runningRealizado.toString(),
      entradaPrevista: entradaPrevista.toString(),
      saidaPrevista: saidaPrevista.toString(),
      saldoProjetado: runningProjetado.toString(),
    };
  });

  return {
    granularity,
    rows,
    saldoInicialRealizado: saldoRealizadoInicial.toString(),
    saldoInicialProjetado: saldoProjetadoInicial.toString(),
    saldoFinalRealizado: runningRealizado.toString(),
    saldoFinalProjetado: runningProjetado.toString(),
    totalEntradaRealizada: totalEntradaRealizada.toString(),
    totalSaidaRealizada: totalSaidaRealizada.toString(),
    totalEntradaPrevista: totalEntradaPrevista.toString(),
    totalSaidaPrevista: totalSaidaPrevista.toString(),
  };
}

export interface CashFlowLedgerEntry {
  date: Date;
  counterparty: string;
  description: string;
  entrada: string | null;
  saida: string | null;
  status: "REALIZADO" | "PREVISTO";
}

/** Extrato linha a linha da mesma janela usada por getCashFlowView — quem, o quê, realizado ou previsto. */
export async function getCashFlowLedger(
  tenantId: string,
  { granularity, month, year }: { granularity: CashFlowGranularity; month: string; year: string }
): Promise<CashFlowLedgerEntry[]> {
  const { start, end } = resolveWindow(granularity, month, year);

  const [receipts, payments, openReceivables, openPayables] = await Promise.all([
    prisma.receipt.findMany({
      where: { tenantId, receivedAt: { gte: start, lt: end } },
      include: { receivableInstallment: { include: { receivable: { include: { customer: true } } } } },
    }),
    prisma.payment.findMany({
      where: { tenantId, paidAt: { gte: start, lt: end } },
      include: { payableInstallment: { include: { payable: { include: { supplier: true } } } } },
    }),
    prisma.receivableInstallment.findMany({
      where: { tenantId, status: { in: [...OPEN_RECEIVABLE_STATUSES] }, dueDate: { gte: start, lt: end } },
      include: { receivable: { include: { customer: true } } },
    }),
    prisma.payableInstallment.findMany({
      where: { tenantId, status: { in: [...OPEN_PAYABLE_STATUSES] }, dueDate: { gte: start, lt: end } },
      include: { payable: { include: { supplier: true } } },
    }),
  ]);

  const entries: CashFlowLedgerEntry[] = [];

  for (const r of receipts) {
    entries.push({
      date: r.receivedAt,
      counterparty: r.receivableInstallment.receivable.customer.name,
      description: r.receivableInstallment.receivable.description,
      entrada: toDecimal(r.amount).toString(),
      saida: null,
      status: "REALIZADO",
    });
  }
  for (const p of payments) {
    entries.push({
      date: p.paidAt,
      counterparty: p.payableInstallment.payable.supplier.name,
      description: p.payableInstallment.payable.description,
      entrada: null,
      saida: toDecimal(p.amount).toString(),
      status: "REALIZADO",
    });
  }
  for (const i of openReceivables) {
    const balance = toDecimal(i.netAmount).minus(toDecimal(i.receivedAmount));
    entries.push({
      date: i.dueDate,
      counterparty: i.receivable.customer.name,
      description: i.receivable.description,
      entrada: balance.toString(),
      saida: null,
      status: "PREVISTO",
    });
  }
  for (const i of openPayables) {
    const balance = toDecimal(i.netAmount).minus(toDecimal(i.paidAmount));
    entries.push({
      date: i.dueDate,
      counterparty: i.payable.supplier.name,
      description: i.payable.description,
      entrada: null,
      saida: balance.toString(),
      status: "PREVISTO",
    });
  }

  entries.sort((a, b) => a.date.getTime() - b.date.getTime());
  return entries;
}
