import { prisma } from "@/shared/db/prisma";
import { toDecimal } from "@/shared/money/money";

const OPEN_PAYABLE_STATUSES = ["PENDING", "PARTIALLY_PAID", "OVERDUE"] as const;
const OPEN_RECEIVABLE_STATUSES = ["PENDING", "PARTIALLY_RECEIVED", "OVERDUE"] as const;

export async function getSummaryCards(tenantId: string) {
  const [openPayables, openReceivables, financialAccounts, payments, receipts] = await Promise.all([
    prisma.payableInstallment.findMany({
      where: { tenantId, status: { in: [...OPEN_PAYABLE_STATUSES] } },
      select: { netAmount: true, paidAmount: true },
    }),
    prisma.receivableInstallment.findMany({
      where: { tenantId, status: { in: [...OPEN_RECEIVABLE_STATUSES] } },
      select: { netAmount: true, receivedAmount: true },
    }),
    prisma.financialAccount.findMany({
      where: { tenantId, deletedAt: null },
      select: { id: true, openingBalance: true },
    }),
    prisma.payment.findMany({ where: { tenantId }, select: { amount: true, paidAt: true, financialAccountId: true } }),
    prisma.receipt.findMany({ where: { tenantId }, select: { amount: true, receivedAt: true, financialAccountId: true } }),
  ]);

  const openPayablesTotal = openPayables.reduce(
    (sum, i) => sum.plus(toDecimal(i.netAmount).minus(toDecimal(i.paidAmount))),
    toDecimal(0)
  );
  const openReceivablesTotal = openReceivables.reduce(
    (sum, i) => sum.plus(toDecimal(i.netAmount).minus(toDecimal(i.receivedAmount))),
    toDecimal(0)
  );

  const accountsBalance = financialAccounts.reduce((sum, acc) => {
    const paid = payments
      .filter((p) => p.financialAccountId === acc.id)
      .reduce((s, p) => s.plus(toDecimal(p.amount)), toDecimal(0));
    const received = receipts
      .filter((r) => r.financialAccountId === acc.id)
      .reduce((s, r) => s.plus(toDecimal(r.amount)), toDecimal(0));
    return sum.plus(toDecimal(acc.openingBalance)).minus(paid).plus(received);
  }, toDecimal(0));

  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const paidThisMonth = payments
    .filter((p) => p.paidAt >= monthStart)
    .reduce((s, p) => s.plus(toDecimal(p.amount)), toDecimal(0));
  const receivedThisMonth = receipts
    .filter((r) => r.receivedAt >= monthStart)
    .reduce((s, r) => s.plus(toDecimal(r.amount)), toDecimal(0));

  return {
    openPayablesTotal: openPayablesTotal.toString(),
    openReceivablesTotal: openReceivablesTotal.toString(),
    accountsBalance: accountsBalance.toString(),
    paidThisMonth: paidThisMonth.toString(),
    receivedThisMonth: receivedThisMonth.toString(),
  };
}

function monthKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" }).format(date);
}

/** Regra 1 (docs/04-regras-financeiras.md): fluxo de caixa usa regime de caixa (Payment/Receipt), nunca competência. */
export async function getCashFlowLast6Months(tenantId: string) {
  const since = new Date();
  since.setUTCMonth(since.getUTCMonth() - 5, 1);
  since.setUTCHours(0, 0, 0, 0);

  const [payments, receipts] = await Promise.all([
    prisma.payment.findMany({
      where: { tenantId, paidAt: { gte: since } },
      select: { amount: true, paidAt: true },
    }),
    prisma.receipt.findMany({
      where: { tenantId, receivedAt: { gte: since } },
      select: { amount: true, receivedAt: true },
    }),
  ]);

  const months: { key: string; label: string; date: Date }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setUTCMonth(d.getUTCMonth() - i, 1);
    months.push({ key: monthKey(d), label: monthLabel(d), date: d });
  }

  return months.map((m) => {
    const paid = payments
      .filter((p) => monthKey(p.paidAt) === m.key)
      .reduce((s, p) => s.plus(toDecimal(p.amount)), toDecimal(0));
    const received = receipts
      .filter((r) => monthKey(r.receivedAt) === m.key)
      .reduce((s, r) => s.plus(toDecimal(r.amount)), toDecimal(0));
    return { mes: m.label, pago: paid.toNumber(), recebido: received.toNumber() };
  });
}

const PAYABLE_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Rascunho",
  PENDING: "Pendente",
  AWAITING_APPROVAL: "Aguardando aprovação",
  APPROVED: "Aprovado",
  SCHEDULED: "Agendado",
  PAID: "Pago",
  PARTIALLY_PAID: "Parcialmente pago",
  OVERDUE: "Vencido",
  CANCELED: "Cancelado",
};

export async function getPayablesByStatus(tenantId: string) {
  const payables = await prisma.payable.findMany({
    where: { tenantId, deletedAt: null },
    select: { status: true },
  });
  const counts = new Map<string, number>();
  for (const p of payables) counts.set(p.status, (counts.get(p.status) ?? 0) + 1);
  return Array.from(counts.entries()).map(([status, count]) => ({
    status: PAYABLE_STATUS_LABELS[status] ?? status,
    quantidade: count,
  }));
}

const AGING_BUCKETS = ["A vencer", "1-30 dias", "31-60 dias", "61-90 dias", "90+ dias"] as const;

export async function getReceivablesAging(tenantId: string) {
  const installments = await prisma.receivableInstallment.findMany({
    where: { tenantId, status: { in: [...OPEN_RECEIVABLE_STATUSES] } },
    select: { dueDate: true, netAmount: true, receivedAmount: true },
  });

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const buckets = new Map<string, number>(AGING_BUCKETS.map((b) => [b, 0]));

  for (const i of installments) {
    const open = toDecimal(i.netAmount).minus(toDecimal(i.receivedAmount)).toNumber();
    const diffDays = Math.floor((today.getTime() - i.dueDate.getTime()) / (1000 * 60 * 60 * 24));
    let bucket: (typeof AGING_BUCKETS)[number];
    if (diffDays <= 0) bucket = "A vencer";
    else if (diffDays <= 30) bucket = "1-30 dias";
    else if (diffDays <= 60) bucket = "31-60 dias";
    else if (diffDays <= 90) bucket = "61-90 dias";
    else bucket = "90+ dias";
    buckets.set(bucket, (buckets.get(bucket) ?? 0) + open);
  }

  return AGING_BUCKETS.map((b) => ({ faixa: b, valor: Math.round((buckets.get(b) ?? 0) * 100) / 100 }));
}

const PROVISION_STATUS_LABELS: Record<string, string> = {
  PROVISIONED: "Provisionado",
  PAYABLE_GENERATED: "Conta a pagar gerada",
  PAID: "Pago",
};

export async function getRepasseProvisionsByStatus(tenantId: string) {
  const provisions = await prisma.repasseProvision.findMany({
    where: { tenantId },
    select: { status: true, calculatedAmount: true },
  });
  const totals = new Map<string, number>();
  for (const p of provisions) {
    totals.set(p.status, (totals.get(p.status) ?? 0) + toDecimal(p.calculatedAmount).toNumber());
  }
  return Array.from(totals.entries()).map(([status, valor]) => ({
    status: PROVISION_STATUS_LABELS[status] ?? status,
    valor: Math.round(valor * 100) / 100,
  }));
}
