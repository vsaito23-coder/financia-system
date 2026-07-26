import { prisma } from "@/shared/db/prisma";

export function getInstallmentWithReceivable(installmentId: string) {
  return prisma.receivableInstallment.findUnique({
    where: { id: installmentId },
    include: { receivable: true },
  });
}

/** Uma linha por parcela (não agrupado por título) — usado na listagem estilo Conta Azul. */
export function listReceivableInstallmentsForPeriod(
  tenantId: string,
  { monthStart, monthEnd }: { monthStart: Date; monthEnd: Date }
) {
  return prisma.receivableInstallment.findMany({
    where: {
      tenantId,
      dueDate: { gte: monthStart, lt: monthEnd },
      status: { not: "CANCELED" },
      receivable: { deletedAt: null, status: { not: "CANCELED" } },
    },
    include: {
      receivable: { include: { customer: true, chartOfAccount: true } },
      receipts: { orderBy: { receivedAt: "desc" }, take: 1 },
    },
    orderBy: { dueDate: "asc" },
  });
}

/** Todas as parcelas de um cliente, sem recorte de período — usado na tela "lançamentos do cliente". */
export function listReceivableInstallmentsForCustomer(tenantId: string, customerId: string) {
  return prisma.receivableInstallment.findMany({
    where: {
      tenantId,
      status: { not: "CANCELED" },
      receivable: { deletedAt: null, status: { not: "CANCELED" }, customerId },
    },
    include: {
      receivable: { include: { customer: true, chartOfAccount: true } },
      receipts: { orderBy: { receivedAt: "desc" }, take: 1 },
    },
    orderBy: { dueDate: "desc" },
  });
}
