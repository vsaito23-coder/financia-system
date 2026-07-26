"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createContract, cancelContract } from "@/modules/contracts/services/contract.service";
import { getDefaultCompany } from "@/modules/tenants/repository/tenant.repository";
import { requireCurrentUserId } from "@/shared/actor/current-user";
import { audit } from "@/shared/audit/log";
import { parseMoneyInput } from "@/shared/money/money";

const createContractSchema = z.object({
  tenantId: z.string().min(1),
  customerId: z.string().min(1, "Selecione o cliente"),
  contractNumber: z.string().trim().min(1, "Informe o número do contrato"),
  description: z.string().trim().min(1, "Informe a descrição"),
  chartOfAccountId: z.string().min(1, "Selecione a conta do plano"),
  launchType: z.enum(["UNICO", "PARCELADO", "RECORRENTE"]),
  recurrenceFrequency: z.enum(["MENSAL", "QUINZENAL", "ANUAL"]).optional(),
  totalAmount: z.string().min(1, "Informe o valor"),
  installmentsCount: z.coerce.number().int().min(1).max(60),
  signedAt: z.string().min(1, "Informe a data de assinatura"),
  firstDueDate: z.string().min(1, "Informe o 1º vencimento"),
});

export interface CreateContractState {
  error?: string;
}

export async function createContractAction(
  _prevState: CreateContractState,
  formData: FormData
): Promise<CreateContractState> {
  const parsed = createContractSchema.safeParse({
    tenantId: formData.get("tenantId"),
    customerId: formData.get("customerId"),
    contractNumber: formData.get("contractNumber"),
    description: formData.get("description"),
    chartOfAccountId: formData.get("chartOfAccountId"),
    launchType: formData.get("launchType") || "UNICO",
    recurrenceFrequency: formData.get("recurrenceFrequency") || undefined,
    totalAmount: formData.get("totalAmount"),
    installmentsCount: formData.get("installmentsCount") || "1",
    signedAt: formData.get("signedAt"),
    firstDueDate: formData.get("firstDueDate"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  if (parsed.data.launchType !== "UNICO" && parsed.data.installmentsCount < 2) {
    return { error: "Informe pelo menos 2 parcelas/ocorrências." };
  }

  const company = await getDefaultCompany(parsed.data.tenantId);
  if (!company) return { error: "Este cliente não possui uma empresa cadastrada." };

  try {
    const userId = await requireCurrentUserId();
    const contract = await createContract({
      tenantId: parsed.data.tenantId,
      companyId: company.id,
      customerId: parsed.data.customerId,
      contractNumber: parsed.data.contractNumber,
      description: parsed.data.description,
      chartOfAccountId: parsed.data.chartOfAccountId,
      launchType: parsed.data.launchType,
      recurrenceFrequency: parsed.data.recurrenceFrequency,
      totalAmount: parseMoneyInput(parsed.data.totalAmount),
      installmentsCount: parsed.data.installmentsCount,
      signedAt: new Date(parsed.data.signedAt),
      firstDueDate: new Date(parsed.data.firstDueDate),
      createdById: userId,
    });
    await audit({
      tenantId: parsed.data.tenantId,
      userId,
      action: "CONTRACT_CREATE",
      entity: "Contract",
      entityId: contract.id,
      afterValue: parsed.data,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível criar o contrato." };
  }

  revalidatePath(`/${parsed.data.tenantId}/contracts`);
  revalidatePath(`/${parsed.data.tenantId}/receivables`);
  return {};
}

export async function cancelContractAction(
  tenantId: string,
  contractId: string
): Promise<{ error?: string }> {
  try {
    const userId = await requireCurrentUserId();
    await cancelContract(contractId);
    await audit({
      tenantId,
      userId,
      action: "CONTRACT_CANCEL",
      entity: "Contract",
      entityId: contractId,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível cancelar o contrato." };
  }
  revalidatePath(`/${tenantId}/contracts`);
  revalidatePath(`/${tenantId}/contracts/${contractId}`);
  revalidatePath(`/${tenantId}/receivables`);
  return {};
}
