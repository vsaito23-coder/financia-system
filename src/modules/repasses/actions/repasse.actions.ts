"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import {
  createRepasseRule,
  generatePayableFromProvision,
} from "@/modules/repasses/services/repasse.service";
import { requireCurrentUserId } from "@/shared/actor/current-user";
import { audit } from "@/shared/audit/log";

const createRuleSchema = z.object({
  tenantId: z.string().min(1),
  receivableId: z.string().min(1, "Selecione a conta a receber"),
  supplierId: z.string().min(1, "Selecione o parceiro/correspondente"),
  basis: z.enum(["PERCENT_RECEIVED", "FIXED_AMOUNT"]),
  percent: z.string().optional(),
  fixedAmount: z.string().optional(),
});

export interface CreateRepasseRuleState {
  error?: string;
}

export async function createRepasseRuleAction(
  _prevState: CreateRepasseRuleState,
  formData: FormData
): Promise<CreateRepasseRuleState> {
  const parsed = createRuleSchema.safeParse({
    tenantId: formData.get("tenantId"),
    receivableId: formData.get("receivableId"),
    supplierId: formData.get("supplierId"),
    basis: formData.get("basis"),
    percent: formData.get("percent") || undefined,
    fixedAmount: formData.get("fixedAmount") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  if (parsed.data.basis === "PERCENT_RECEIVED" && !parsed.data.percent) {
    return { error: "Informe o percentual." };
  }
  if (parsed.data.basis === "FIXED_AMOUNT" && !parsed.data.fixedAmount) {
    return { error: "Informe o valor fixo." };
  }

  try {
    const userId = await requireCurrentUserId();
    const rule = await createRepasseRule(parsed.data);
    await audit({
      tenantId: parsed.data.tenantId,
      userId,
      action: "REPASSE_RULE_CREATE",
      entity: "RepasseRule",
      entityId: rule.id,
      afterValue: parsed.data,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível criar a regra." };
  }

  revalidatePath(`/${parsed.data.tenantId}/repasses`);
  return {};
}

export async function generatePayableFromProvisionAction(
  tenantId: string,
  provisionId: string
): Promise<{ error?: string }> {
  try {
    const userId = await requireCurrentUserId();
    const payable = await generatePayableFromProvision(provisionId, userId);
    await audit({
      tenantId,
      userId,
      action: "REPASSE_PAYABLE_GENERATE",
      entity: "RepasseProvision",
      entityId: provisionId,
      afterValue: { payableId: "id" in payable ? payable.id : undefined },
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível gerar a conta a pagar." };
  }
  revalidatePath(`/${tenantId}/repasses`);
  return {};
}
