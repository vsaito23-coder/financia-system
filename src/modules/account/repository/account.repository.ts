import { prisma } from "@/shared/db/prisma";

export function listUsersWithAccess() {
  return prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      userTenants: {
        where: { status: "ACTIVE" },
        include: { tenant: { select: { id: true, name: true } } },
      },
    },
  });
}

export function getUserById(userId: string) {
  return prisma.user.findUnique({ where: { id: userId } });
}

export function findUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email } });
}
