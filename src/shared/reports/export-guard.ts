import { prisma } from "@/shared/db/prisma";
import { getCurrentUserId } from "@/shared/actor/current-user";

/**
 * Mesma regra de acesso de `assertTenantAccess`, mas segura para Route Handlers — `notFound()`
 * (usado na versão de página) só funciona dentro da árvore de renderização, não em route handlers.
 */
export async function requireExportAccess(tenantId: string): Promise<{ userId: string } | Response> {
  const userId = await getCurrentUserId();
  if (!userId) return new Response("Não autenticado.", { status: 401 });

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!user) return new Response("Não autenticado.", { status: 401 });
  if (user.role === "SUPERADMIN") return { userId };

  const membership = await prisma.userTenant.findUnique({
    where: { userId_tenantId: { userId, tenantId } },
  });
  if (!membership || membership.status !== "ACTIVE") {
    return new Response("Acesso negado.", { status: 404 });
  }
  return { userId };
}
