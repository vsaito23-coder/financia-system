import { prisma } from "@/shared/db/prisma";

export function listCustomers(tenantId: string) {
  return prisma.customer.findMany({
    where: { tenantId, deletedAt: null },
    orderBy: { name: "asc" },
  });
}

export function getCustomerById(id: string) {
  return prisma.customer.findUnique({ where: { id } });
}
