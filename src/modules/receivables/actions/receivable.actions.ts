"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import {
  createReceivable,
  settleReceivableInstallment,
  cancelReceivable,
} from "@/modules/receivables/services/receivable.service";
import { getDefaultCompany } from "@/modules/tenants/repository/tenant.repository";
import { requireCurrentUserId } from "@/shared/actor/current-user";
import { audit } from "@/shared/audit/log";
import { parseMoneyInput } from "@/shared/money/money";

const createReceivableSchema = z.object({
  tenantId: z.string().min(1),
  customerId: z.string().min(1, "Selecione o cliente"),
  description: z.string().trim().min(1, "Informe a descrição"),
  competenceDate: z.string().min(1, "Informe a competência"),
  chartOfAccountId: z.string().min(1, "Selecione a conta do plano"),
  totalAmount: z.string().min(1, "Informe o valor"),
  installmentsCount: z.coerce.number().int().min(1).max(60),
  firstDueDate: z.string().min(1, "Informe o vencimento"),
  launchType: z.enum(["UNICO", "PARCELADO", "RECORRENTE"]).default("UNICO"),
  recurrenceFrequency: z.enum(["MENSAL", "QUINZENAL", "ANUAL"]).optional(),
  plannedPaymentMethod: z
    .enum(["PIX", "TED", "BOLETO", "CARTAO", "DINHEIRO", "OUTRO"])
    .optional(),
});

export interface CreateReceivableState {
  error?: string;
}

export async function createReceivableAction(
  _prevState: CreateReceivableState,
  formData: FormData
): Promise<CreateReceivableState> {
  const parsed = createReceivableSchema.safeParse({
    tenantId: formData.get("tenantId"),
    customerId: formData.get("customerId"),
    description: formData.get("description"),
    competenceDate: formData.get("competenceDate"),
    chartOfAccountId: formData.get("chartOfAccountId"),
    totalAmount: formData.get("totalAmount"),
    installmentsCount: formData.get("installmentsCount") || "1",
    firstDueDate: formData.get("firstDueDate"),
    launchType: formData.get("launchType") || "UNICO",
    recurrenceFrequency: formData.get("recurrenceFrequency") || undefined,
    plannedPaymentMethod: formData.get("plannedPaymentMethod") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  if (parsed.data.launchType === "PARCELADO" && parsed.data.installmentsCount < 2) {
    return { error: "Um contrato parcelado precisa de pelo menos 2 parcelas." };
  }
  if (parsed.data.launchType === "RECORRENTE" && parsed.data.installmentsCount < 2) {
    return { error: "Informe quantas ocorrências a recorrência terá (mínimo 2)." };
  }

  const company = await getDefaultCompany(parsed.data.tenantId);
  if (!company) return { error: "Este cliente não possui uma empresa cadastrada." };

  try {
    const userId = await requireCurrentUserId();
    const receivable = await createReceivable({
      tenantId: parsed.data.tenantId,
      companyId: company.id,
      customerId: parsed.data.customerId,
      description: parsed.data.description,
      competenceDate: new Date(parsed.data.competenceDate),
      chartOfAccountId: parsed.data.chartOfAccountId,
      totalAmount: parseMoneyInput(parsed.data.totalAmount),
      installmentsCount: parsed.data.installmentsCount,
      firstDueDate: new Date(parsed.data.firstDueDate),
      createdById: userId,
      launchType: parsed.data.launchType,
      recurrenceFrequency: parsed.data.recurrenceFrequency,
      plannedPaymentMethod: parsed.data.plannedPaymentMethod,
    });
    await audit({
      tenantId: parsed.data.tenantId,
      userId,
      action: "RECEIVABLE_CREATE",
      entity: "Receivable",
      entityId: receivable.id,
      afterValue: parsed.data,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível criar o lançamento." };
  }

  revalidatePath(`/${parsed.data.tenantId}/receivables`);
  return {};
}

const settleSchema = z.object({
  tenantId: z.string().min(1),
  installmentId: z.string().min(1),
  amount: z.string().min(1, "Informe o valor"),
  financialAccountId: z.string().min(1, "Selecione a conta"),
  paymentMethod: z.enum(["PIX", "TED", "BOLETO", "CARTAO", "DINHEIRO", "OUTRO"]),
  receivedAt: z.string().min(1, "Informe a data"),
});

export interface SettleReceivableState {
  error?: string;
}

export async function settleReceivableInstallmentAction(
  _prevState: SettleReceivableState,
  formData: FormData
): Promise<SettleReceivableState> {
  const parsed = settleSchema.safeParse({
    tenantId: formData.get("tenantId"),
    installmentId: formData.get("installmentId"),
    amount: formData.get("amount"),
    financialAccountId: formData.get("financialAccountId"),
    paymentMethod: formData.get("paymentMethod"),
    receivedAt: formData.get("receivedAt"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  try {
    const userId = await requireCurrentUserId();
    const receipt = await settleReceivableInstallment({
      installmentId: parsed.data.installmentId,
      amount: parseMoneyInput(parsed.data.amount),
      financialAccountId: parsed.data.financialAccountId,
      paymentMethod: parsed.data.paymentMethod,
      receivedAt: new Date(parsed.data.receivedAt),
      createdById: userId,
    });
    await audit({
      tenantId: parsed.data.tenantId,
      userId,
      action: "RECEIVABLE_SETTLE",
      entity: "Receipt",
      entityId: receipt.id,
      afterValue: { amount: parsed.data.amount },
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível registrar o recebimento." };
  }

  revalidatePath(`/${parsed.data.tenantId}/receivables`);
  return {};
}

export async function cancelReceivableAction(
  tenantId: string,
  receivableId: string
): Promise<{ error?: string }> {
  try {
    const userId = await requireCurrentUserId();
    await cancelReceivable(receivableId);
    await audit({
      tenantId,
      userId,
      action: "RECEIVABLE_CANCEL",
      entity: "Receivable",
      entityId: receivableId,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível cancelar o lançamento." };
  }
  revalidatePath(`/${tenantId}/receivables`);
  return {};
}
