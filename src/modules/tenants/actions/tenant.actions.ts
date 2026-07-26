"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createTenantWithDefaultCompany } from "@/modules/tenants/services/tenant.service";
import { requireCurrentUserId } from "@/shared/actor/current-user";
import { audit } from "@/shared/audit/log";

const createTenantSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome do escritório"),
  document: z.string().trim().min(1, "Informe o CNPJ ou CPF"),
});

export interface CreateTenantState {
  error?: string;
}

export async function createTenantAction(
  _prevState: CreateTenantState,
  formData: FormData
): Promise<CreateTenantState> {
  const parsed = createTenantSchema.safeParse({
    name: formData.get("name"),
    document: formData.get("document"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  try {
    const userId = await requireCurrentUserId();
    const { tenant } = await createTenantWithDefaultCompany(parsed.data);
    await audit({
      tenantId: tenant.id,
      userId,
      action: "TENANT_CREATE",
      entity: "Tenant",
      entityId: tenant.id,
      afterValue: { name: tenant.name },
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível criar o cliente." };
  }

  revalidatePath("/");
  return {};
}
