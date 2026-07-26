import { prisma } from "@/shared/db/prisma";

export async function closePeriod(tenantId: string, companyId: string, yearMonth: string, userId: string) {
  const existing = await prisma.periodClosing.findUnique({
    where: { tenantId_companyId_yearMonth: { tenantId, companyId, yearMonth } },
  });
  if (existing) return existing;

  return prisma.periodClosing.create({
    data: { tenantId, companyId, yearMonth, closedById: userId },
  });
}

/** Reabrir = apagar a linha de fechamento (auditado via audit(), não guarda histórico no próprio model). */
export async function reopenPeriod(tenantId: string, companyId: string, yearMonth: string) {
  await prisma.periodClosing.deleteMany({ where: { tenantId, companyId, yearMonth } });
}
