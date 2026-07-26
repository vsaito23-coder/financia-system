import { prisma } from "@/shared/db/prisma";

export function listSuppliers(tenantId: string) {
  return prisma.supplier.findMany({
    where: { tenantId, deletedAt: null },
    orderBy: { name: "asc" },
  });
}

export function getSupplierById(id: string) {
  return prisma.supplier.findUnique({ where: { id } });
}
