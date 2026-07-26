import { prisma } from "@/shared/db/prisma";

export function listDiagnostics(tenantId: string) {
  return prisma.diagnostic.findMany({
    where: { tenantId, deletedAt: null },
    orderBy: { createdAt: "desc" },
  });
}

export function getDiagnosticById(id: string) {
  return prisma.diagnostic.findUnique({ where: { id } });
}

export function listTemplateBlocks() {
  return prisma.diagnosticTemplateBlock.findMany({
    orderBy: { n: "asc" },
    include: { questions: { orderBy: { n: "asc" } } },
  });
}
