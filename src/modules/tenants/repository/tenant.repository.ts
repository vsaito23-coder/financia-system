import { prisma } from "@/shared/db/prisma";

export function listTenants() {
  return prisma.tenant.findMany({
    where: { isEvoluiAdmin: false },
    orderBy: { name: "asc" },
    include: { companies: true },
  });
}

/** SUPERADMIN vê todos os tenants; os demais só os vinculados via UserTenant ativo (a "carteira"). */
export function listTenantsForUser(userId: string, isSuperAdmin: boolean) {
  return prisma.tenant.findMany({
    where: {
      isEvoluiAdmin: false,
      ...(isSuperAdmin ? {} : { userTenants: { some: { userId, status: "ACTIVE" } } }),
    },
    orderBy: { name: "asc" },
    include: { companies: true },
  });
}

export function getTenantById(tenantId: string) {
  return prisma.tenant.findUnique({
    where: { id: tenantId },
    include: { companies: true },
  });
}

export function getDefaultCompany(tenantId: string) {
  return prisma.company.findFirst({
    where: { tenantId },
    orderBy: { createdAt: "asc" },
  });
}
