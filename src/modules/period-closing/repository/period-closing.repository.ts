import { prisma } from "@/shared/db/prisma";

export async function listClosedMonths(tenantId: string, companyId: string): Promise<Set<string>> {
  const closings = await prisma.periodClosing.findMany({
    where: { tenantId, companyId },
    select: { yearMonth: true },
  });
  return new Set(closings.map((c) => c.yearMonth));
}

export function getClosing(tenantId: string, companyId: string, yearMonth: string) {
  return prisma.periodClosing.findUnique({
    where: { tenantId_companyId_yearMonth: { tenantId, companyId, yearMonth } },
  });
}
