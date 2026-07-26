import { prisma } from "@/shared/db/prisma";
import type { AccountKind, AccountNature, AccountLevel } from "@/generated/prisma/enums";

export interface CreateAccountInput {
  tenantId: string;
  code: string;
  name: string;
  kind: AccountKind;
  nature: AccountNature;
  level: AccountLevel;
  parentId?: string | null;
}

export function createAccount(input: CreateAccountInput) {
  return prisma.chartOfAccount.create({ data: input });
}

/** Clona o plano de contas padrão Evolui (isDefault: true) para um novo tenant, preservando a hierarquia. */
export async function cloneDefaultChartOfAccounts(targetTenantId: string) {
  const defaults = await prisma.chartOfAccount.findMany({
    where: { isDefault: true },
    orderBy: { code: "asc" },
  });

  const oldToNewId = new Map<string, string>();
  for (const account of defaults) {
    const newParentId = account.parentId ? oldToNewId.get(account.parentId) : undefined;
    const created = await prisma.chartOfAccount.create({
      data: {
        tenantId: targetTenantId,
        parentId: newParentId,
        code: account.code,
        name: account.name,
        kind: account.kind,
        nature: account.nature,
        level: account.level,
        isDefault: false,
      },
    });
    oldToNewId.set(account.id, created.id);
  }
}
