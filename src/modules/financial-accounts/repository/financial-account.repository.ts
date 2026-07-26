import { prisma } from "@/shared/db/prisma";

export function listFinancialAccounts(tenantId: string) {
  return prisma.financialAccount.findMany({
    where: { tenantId, deletedAt: null },
    orderBy: { name: "asc" },
  });
}

export function getFinancialAccountById(id: string) {
  return prisma.financialAccount.findUnique({ where: { id } });
}
