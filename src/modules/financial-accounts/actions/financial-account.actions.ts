"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/shared/db/prisma";
import { requireCurrentUserId } from "@/shared/actor/current-user";
import { audit } from "@/shared/audit/log";
import { getDefaultCompany } from "@/modules/tenants/repository/tenant.repository";
import { parseMoneyInput } from "@/shared/money/money";

const createFinancialAccountSchema = z.object({
  tenantId: z.string().min(1),
  name: z.string().trim().min(1, "Informe o nome"),
  kind: z.enum(["BANCO", "CAIXA", "CARTAO", "APLICACAO"]),
  bankName: z.string().trim().optional(),
  openingBalance: z.string(),
  openingDate: z.string().min(1, "Informe a data"),
});

export interface CreateFinancialAccountState {
  error?: string;
}

export async function createFinancialAccountAction(
  _prevState: CreateFinancialAccountState,
  formData: FormData
): Promise<CreateFinancialAccountState> {
  const parsed = createFinancialAccountSchema.safeParse({
    tenantId: formData.get("tenantId"),
    name: formData.get("name"),
    kind: formData.get("kind"),
    bankName: formData.get("bankName") || undefined,
    openingBalance: formData.get("openingBalance"),
    openingDate: formData.get("openingDate"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  const company = await getDefaultCompany(parsed.data.tenantId);
  if (!company) {
    return { error: "Este cliente não possui uma empresa cadastrada." };
  }

  try {
    const userId = await requireCurrentUserId();
    const account = await prisma.financialAccount.create({
      data: {
        tenantId: parsed.data.tenantId,
        companyId: company.id,
        name: parsed.data.name,
        kind: parsed.data.kind,
        bankName: parsed.data.bankName,
        openingBalance: parseMoneyInput(parsed.data.openingBalance),
        openingDate: new Date(parsed.data.openingDate),
      },
    });
    await audit({
      tenantId: parsed.data.tenantId,
      userId,
      action: "FINANCIAL_ACCOUNT_CREATE",
      entity: "FinancialAccount",
      entityId: account.id,
      afterValue: parsed.data,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível criar a conta." };
  }

  revalidatePath(`/${parsed.data.tenantId}/financial-accounts`);
  return {};
}
