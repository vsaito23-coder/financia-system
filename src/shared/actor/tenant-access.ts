import "server-only";
import { notFound } from "next/navigation";
import { prisma } from "@/shared/db/prisma";

/**
 * SUPERADMIN enxerga qualquer tenant (acesso de plataforma). Os demais papéis só acessam
 * tenants com um UserTenant ativo — a "carteira" do usuário (regra 4, docs/03-matriz-permissoes.md).
 */
export async function assertTenantAccess(userId: string, tenantId: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!user) notFound();
  if (user.role === "SUPERADMIN") return;

  const membership = await prisma.userTenant.findUnique({
    where: { userId_tenantId: { userId, tenantId } },
  });
  if (!membership || membership.status !== "ACTIVE") notFound();
}
