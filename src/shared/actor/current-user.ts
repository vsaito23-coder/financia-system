import "server-only";
import { auth } from "@/auth";
import { prisma } from "@/shared/db/prisma";

export async function getCurrentUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

export async function getCurrentUser() {
  const userId = await getCurrentUserId();
  if (!userId) return null;
  return prisma.user.findUnique({ where: { id: userId } });
}

/** Usado nas Server Actions quando um createdById é obrigatório. */
export async function requireCurrentUserId(): Promise<string> {
  const userId = await getCurrentUserId();
  if (!userId) {
    throw new Error("Não autenticado. Faça login para continuar.");
  }
  return userId;
}
