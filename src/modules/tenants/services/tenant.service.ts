import { prisma } from "@/shared/db/prisma";

export interface CreateTenantInput {
  name: string;
  document: string;
}

/** Cria o tenant (cliente Evolui) e já cria uma Company padrão para ele — a maioria dos
 * escritórios tem um único CNPJ, então não forçamos um passo extra de "criar empresa". */
export function createTenantWithDefaultCompany(input: CreateTenantInput) {
  return prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: { name: input.name },
    });
    const company = await tx.company.create({
      data: {
        tenantId: tenant.id,
        legalName: input.name,
        document: input.document,
      },
    });
    return { tenant, company };
  });
}
