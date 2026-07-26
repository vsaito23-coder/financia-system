import { prisma } from "@/shared/db/prisma";

export function listChartOfAccounts(tenantId: string) {
  return prisma.chartOfAccount.findMany({
    where: { tenantId, deletedAt: null },
    orderBy: { code: "asc" },
  });
}

export function getAnaliticaAccounts(tenantId: string) {
  return prisma.chartOfAccount.findMany({
    where: { tenantId, deletedAt: null, level: "ANALITICA", status: "ACTIVE" },
    orderBy: { code: "asc" },
  });
}

export function getChartOfAccountById(id: string) {
  return prisma.chartOfAccount.findUnique({ where: { id } });
}

export function hasDefaultTemplate() {
  return prisma.chartOfAccount.findFirst({ where: { isDefault: true } });
}
