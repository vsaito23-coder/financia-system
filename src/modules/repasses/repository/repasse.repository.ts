import { prisma } from "@/shared/db/prisma";

export function listRepasseRules(tenantId: string) {
  return prisma.repasseRule.findMany({
    where: { tenantId },
    include: { receivable: true, supplier: true, provisions: true },
    orderBy: { createdAt: "desc" },
  });
}

/** Receivables elegíveis para receber uma regra de repasse (ainda sem regra ativa). */
export function listReceivablesWithoutRule(tenantId: string) {
  return prisma.receivable.findMany({
    where: { tenantId, deletedAt: null, repasseRules: { none: {} } },
    include: { customer: true },
    orderBy: { competenceDate: "desc" },
  });
}
