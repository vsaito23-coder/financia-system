import { prisma } from "@/shared/db/prisma";

export function getInstallmentWithPayable(installmentId: string) {
  return prisma.payableInstallment.findUnique({
    where: { id: installmentId },
    include: { payable: true },
  });
}

/** Uma linha por parcela (não agrupado por título) — usado na listagem estilo Conta Azul. */
export function listPayableInstallmentsForPeriod(
  tenantId: string,
  { monthStart, monthEnd }: { monthStart: Date; monthEnd: Date }
) {
  return prisma.payableInstallment.findMany({
    where: {
      tenantId,
      dueDate: { gte: monthStart, lt: monthEnd },
      status: { not: "CANCELED" },
      payable: { deletedAt: null, status: { not: "CANCELED" } },
    },
    include: {
      payable: { include: { supplier: true, chartOfAccount: true } },
      payments: { orderBy: { paidAt: "desc" }, take: 1 },
    },
    orderBy: { dueDate: "asc" },
  });
}

/** Todas as parcelas de um fornecedor, sem recorte de período — usado na tela "lançamentos do fornecedor". */
export function listPayableInstallmentsForSupplier(tenantId: string, supplierId: string) {
  return prisma.payableInstallment.findMany({
    where: {
      tenantId,
      status: { not: "CANCELED" },
      payable: { deletedAt: null, status: { not: "CANCELED" }, supplierId },
    },
    include: {
      payable: { include: { supplier: true, chartOfAccount: true } },
      payments: { orderBy: { paidAt: "desc" }, take: 1 },
    },
    orderBy: { dueDate: "desc" },
  });
}
