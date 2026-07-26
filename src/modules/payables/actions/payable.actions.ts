"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import {
  createPayable,
  settlePayableInstallment,
  cancelPayable,
  generateReimbursementReceivable,
} from "@/modules/payables/services/payable.service";
import { getDefaultCompany } from "@/modules/tenants/repository/tenant.repository";
import { requireCurrentUserId } from "@/shared/actor/current-user";
import { audit } from "@/shared/audit/log";
import { parseMoneyInput } from "@/shared/money/money";

const createPayableSchema = z.object({
  tenantId: z.string().min(1),
  supplierId: z.string().min(1, "Selecione o fornecedor"),
  description: z.string().trim().min(1, "Informe a descrição"),
  competenceDate: z.string().min(1, "Informe a competência"),
  chartOfAccountId: z.string().min(1, "Selecione a conta do plano"),
  totalAmount: z.string().min(1, "Informe o valor"),
  installmentsCount: z.coerce.number().int().min(1).max(60),
  firstDueDate: z.string().min(1, "Informe o vencimento"),
  isReimbursable: z.coerce.boolean().optional(),
  reimbursedByCustomerId: z.string().optional(),
  launchType: z.enum(["UNICO", "PARCELADO", "RECORRENTE"]).default("UNICO"),
  recurrenceFrequency: z.enum(["MENSAL", "QUINZENAL", "ANUAL"]).optional(),
  plannedPaymentMethod: z
    .enum(["PIX", "TED", "BOLETO", "CARTAO", "DINHEIRO", "OUTRO"])
    .optional(),
});

export interface CreatePayableState {
  error?: string;
}

export async function createPayableAction(
  _prevState: CreatePayableState,
  formData: FormData
): Promise<CreatePayableState> {
  const parsed = createPayableSchema.safeParse({
    tenantId: formData.get("tenantId"),
    supplierId: formData.get("supplierId"),
    description: formData.get("description"),
    competenceDate: formData.get("competenceDate"),
    chartOfAccountId: formData.get("chartOfAccountId"),
    totalAmount: formData.get("totalAmount"),
    installmentsCount: formData.get("installmentsCount") || "1",
    firstDueDate: formData.get("firstDueDate"),
    isReimbursable: formData.get("isReimbursable") === "on",
    reimbursedByCustomerId: formData.get("reimbursedByCustomerId") || undefined,
    launchType: formData.get("launchType") || "UNICO",
    recurrenceFrequency: formData.get("recurrenceFrequency") || undefined,
    plannedPaymentMethod: formData.get("plannedPaymentMethod") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  if (parsed.data.isReimbursable && !parsed.data.reimbursedByCustomerId) {
    return { error: "Selecione o cliente que vai reembolsar essa custa." };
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
    const payable = await createPayable({
      tenantId: parsed.data.tenantId,
      companyId: company.id,
      supplierId: parsed.data.supplierId,
      description: parsed.data.description,
      competenceDate: new Date(parsed.data.competenceDate),
      chartOfAccountId: parsed.data.chartOfAccountId,
      totalAmount: parseMoneyInput(parsed.data.totalAmount),
      installmentsCount: parsed.data.installmentsCount,
      firstDueDate: new Date(parsed.data.firstDueDate),
      createdById: userId,
      isReimbursable: parsed.data.isReimbursable,
      reimbursedByCustomerId: parsed.data.reimbursedByCustomerId,
      launchType: parsed.data.launchType,
      recurrenceFrequency: parsed.data.recurrenceFrequency,
      plannedPaymentMethod: parsed.data.plannedPaymentMethod,
    });
    await audit({
      tenantId: parsed.data.tenantId,
      userId,
      action: "PAYABLE_CREATE",
      entity: "Payable",
      entityId: payable.id,
      afterValue: parsed.data,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível criar o lançamento." };
  }

  revalidatePath(`/${parsed.data.tenantId}/payables`);
  return {};
}

const settleSchema = z.object({
  tenantId: z.string().min(1),
  installmentId: z.string().min(1),
  amount: z.string().min(1, "Informe o valor"),
  financialAccountId: z.string().min(1, "Selecione a conta"),
  paymentMethod: z.enum(["PIX", "TED", "BOLETO", "CARTAO", "DINHEIRO", "OUTRO"]),
  paidAt: z.string().min(1, "Informe a data"),
});

export interface SettlePayableState {
  error?: string;
}

export async function settlePayableInstallmentAction(
  _prevState: SettlePayableState,
  formData: FormData
): Promise<SettlePayableState> {
  const parsed = settleSchema.safeParse({
    tenantId: formData.get("tenantId"),
    installmentId: formData.get("installmentId"),
    amount: formData.get("amount"),
    financialAccountId: formData.get("financialAccountId"),
    paymentMethod: formData.get("paymentMethod"),
    paidAt: formData.get("paidAt"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  try {
    const userId = await requireCurrentUserId();
    const installment = await settlePayableInstallment({
      installmentId: parsed.data.installmentId,
      amount: parseMoneyInput(parsed.data.amount),
      financialAccountId: parsed.data.financialAccountId,
      paymentMethod: parsed.data.paymentMethod,
      paidAt: new Date(parsed.data.paidAt),
      createdById: userId,
    });
    await audit({
      tenantId: parsed.data.tenantId,
      userId,
      action: "PAYABLE_SETTLE",
      entity: "PayableInstallment",
      entityId: installment.id,
      afterValue: { amount: parsed.data.amount },
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível dar baixa." };
  }

  revalidatePath(`/${parsed.data.tenantId}/payables`);
  return {};
}

export async function cancelPayableAction(
  tenantId: string,
  payableId: string
): Promise<{ error?: string }> {
  try {
    const userId = await requireCurrentUserId();
    await cancelPayable(payableId);
    await audit({
      tenantId,
      userId,
      action: "PAYABLE_CANCEL",
      entity: "Payable",
      entityId: payableId,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível cancelar o lançamento." };
  }
  revalidatePath(`/${tenantId}/payables`);
  return {};
}

export async function generateReimbursementReceivableAction(
  tenantId: string,
  payableId: string
): Promise<{ error?: string }> {
  try {
    const userId = await requireCurrentUserId();
    const receivable = await generateReimbursementReceivable(payableId, userId);
    await audit({
      tenantId,
      userId,
      action: "PAYABLE_GENERATE_REIMBURSEMENT",
      entity: "Payable",
      entityId: payableId,
      afterValue: { receivableId: receivable.id },
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível gerar a cobrança." };
  }
  revalidatePath(`/${tenantId}/payables`);
  revalidatePath(`/${tenantId}/receivables`);
  return {};
}
