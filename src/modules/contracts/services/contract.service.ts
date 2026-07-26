import { prisma } from "@/shared/db/prisma";
import { Prisma } from "@/generated/prisma/client";
import type { LaunchType, RecurrenceFrequency } from "@/generated/prisma/enums";
import { createReceivable, cancelReceivable } from "@/modules/receivables/services/receivable.service";

export interface CreateContractInput {
  tenantId: string;
  companyId: string;
  customerId: string;
  contractNumber: string;
  description: string;
  chartOfAccountId: string;
  launchType: LaunchType;
  recurrenceFrequency?: RecurrenceFrequency;
  totalAmount: Prisma.Decimal;
  installmentsCount: number;
  signedAt: Date;
  firstDueDate: Date;
  createdById: string;
}

/**
 * Automação contrato → conta a receber: gera o Receivable (reaproveitando 100% a lógica de
 * parcelamento/recorrência já existente) e liga o Contract a ele — nenhuma regra financeira
 * duplicada aqui.
 */
export async function createContract(input: CreateContractInput) {
  const receivable = await createReceivable({
    tenantId: input.tenantId,
    companyId: input.companyId,
    customerId: input.customerId,
    description: input.description,
    competenceDate: input.signedAt,
    chartOfAccountId: input.chartOfAccountId,
    totalAmount: input.totalAmount,
    installmentsCount: input.installmentsCount,
    firstDueDate: input.firstDueDate,
    createdById: input.createdById,
    launchType: input.launchType,
    recurrenceFrequency: input.recurrenceFrequency,
  });

  return prisma.contract.create({
    data: {
      tenantId: input.tenantId,
      companyId: input.companyId,
      customerId: input.customerId,
      contractNumber: input.contractNumber,
      description: input.description,
      chartOfAccountId: input.chartOfAccountId,
      launchType: input.launchType,
      recurrenceFrequency: input.launchType === "RECORRENTE" ? input.recurrenceFrequency : null,
      totalAmount: input.totalAmount,
      installmentsCount: input.launchType === "UNICO" ? 1 : input.installmentsCount,
      signedAt: input.signedAt,
      firstDueDate: input.firstDueDate,
      receivableId: receivable.id,
      createdById: input.createdById,
    },
  });
}

/** Cancelar o contrato cancela também a conta a receber gerada por ele (regra 13: nunca apaga, só muda status). */
export async function cancelContract(contractId: string) {
  const contract = await prisma.contract.findUniqueOrThrow({ where: { id: contractId } });
  if (contract.receivableId) {
    await cancelReceivable(contract.receivableId);
  }
  return prisma.contract.update({ where: { id: contractId }, data: { status: "CANCELED" } });
}
