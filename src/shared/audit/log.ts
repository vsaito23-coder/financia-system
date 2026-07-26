import { prisma } from "@/shared/db/prisma";

interface AuditParams {
  tenantId: string;
  userId: string;
  action: string;
  entity: string;
  entityId: string;
  beforeValue?: unknown;
  afterValue?: unknown;
  justification?: string;
}

/** Apêndice, nunca editável/apagável pela aplicação (docs/02-modelo-de-dados.md §2, regra 15). */
export function audit(params: AuditParams) {
  return prisma.auditLog.create({
    data: {
      tenantId: params.tenantId,
      userId: params.userId,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      beforeValue: params.beforeValue as never,
      afterValue: params.afterValue as never,
      justification: params.justification,
    },
  });
}
