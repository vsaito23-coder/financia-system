"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import {
  createAccount,
  cloneDefaultChartOfAccounts,
} from "@/modules/chart-of-accounts/services/chart-of-account.service";
import { requireCurrentUserId } from "@/shared/actor/current-user";
import { audit } from "@/shared/audit/log";

const createAccountSchema = z.object({
  tenantId: z.string().min(1),
  code: z.string().trim().min(1, "Informe o código"),
  name: z.string().trim().min(1, "Informe o nome"),
  kind: z.enum([
    "RECEITA",
    "CUSTO_DIRETO",
    "DESPESA_PESSOAL",
    "DESPESA_ADMINISTRATIVA",
    "DESPESA_COMERCIAL",
    "DESPESA_FINANCEIRA",
    "TRIBUTO",
    "INVESTIMENTO",
  ]),
  nature: z.enum(["DEVEDORA", "CREDORA"]),
  level: z.enum(["SINTETICA", "ANALITICA"]),
  parentId: z.string().trim().optional(),
});

export interface CreateAccountState {
  error?: string;
}

export async function createAccountAction(
  _prevState: CreateAccountState,
  formData: FormData
): Promise<CreateAccountState> {
  const parsed = createAccountSchema.safeParse({
    tenantId: formData.get("tenantId"),
    code: formData.get("code"),
    name: formData.get("name"),
    kind: formData.get("kind"),
    nature: formData.get("nature"),
    level: formData.get("level"),
    parentId: formData.get("parentId") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  try {
    const userId = await requireCurrentUserId();
    const account = await createAccount(parsed.data);
    await audit({
      tenantId: parsed.data.tenantId,
      userId,
      action: "CHART_OF_ACCOUNT_CREATE",
      entity: "ChartOfAccount",
      entityId: account.id,
      afterValue: parsed.data,
    });
  } catch (e) {
    if (e instanceof Error && e.message.includes("usuário selecionado")) {
      return { error: e.message };
    }
    return { error: "Já existe uma conta com esse código para este cliente." };
  }

  revalidatePath(`/${parsed.data.tenantId}/chart-of-accounts`);
  return {};
}

export async function cloneDefaultChartOfAccountsAction(
  tenantId: string
): Promise<{ error?: string }> {
  try {
    const userId = await requireCurrentUserId();
    await cloneDefaultChartOfAccounts(tenantId);
    await audit({
      tenantId,
      userId,
      action: "CHART_OF_ACCOUNT_CLONE_DEFAULT",
      entity: "ChartOfAccount",
      entityId: tenantId,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível clonar o plano padrão." };
  }
  revalidatePath(`/${tenantId}/chart-of-accounts`);
  return {};
}
