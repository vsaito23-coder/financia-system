import { prisma } from "@/shared/db/prisma";
import { Prisma } from "@/generated/prisma/client";
import type { PaymentMethod, LaunchType, RecurrenceFrequency } from "@/generated/prisma/enums";
import { assertAnalitica } from "@/modules/chart-of-accounts/domain/rules";
import {
  assertSettlementWithinBalance,
  computeInstallmentShares,
  stepDueDate,
} from "@/modules/receivables/domain/rules";
import { assertPeriodOpen } from "@/modules/period-closing/domain/rules";
import { listClosedMonths } from "@/modules/period-closing/repository/period-closing.repository";
import { toDecimal } from "@/shared/money/money";
import { maybeGenerateRepasseProvision } from "@/modules/repasses/services/repasse.service";

export interface CreateReceivableInput {
  tenantId: string;
  companyId: string;
  customerId: string;
  description: string;
  competenceDate: Date;
  chartOfAccountId: string;
  totalAmount: Prisma.Decimal;
  installmentsCount: number;
  firstDueDate: Date;
  createdById: string;
  launchType?: LaunchType;
  recurrenceFrequency?: RecurrenceFrequency;
  plannedPaymentMethod?: PaymentMethod;
}

export async function createReceivable(input: CreateReceivableInput) {
  const account = await prisma.chartOfAccount.findUniqueOrThrow({
    where: { id: input.chartOfAccountId },
  });
  assertAnalitica(account);

  const closedMonths = await listClosedMonths(input.tenantId, input.companyId);
  assertPeriodOpen(closedMonths, input.competenceDate);

  const launchType = input.launchType ?? "UNICO";
  const count = launchType === "UNICO" ? 1 : input.installmentsCount;
  const frequency = launchType === "RECORRENTE" ? input.recurrenceFrequency ?? "MENSAL" : undefined;
  const shares = computeInstallmentShares(input.totalAmount, count, launchType);

  return prisma.$transaction(async (tx) => {
    const receivable = await tx.receivable.create({
      data: {
        tenantId: input.tenantId,
        companyId: input.companyId,
        customerId: input.customerId,
        description: input.description,
        competenceDate: input.competenceDate,
        chartOfAccountId: input.chartOfAccountId,
        launchType,
        recurrenceFrequency: launchType === "RECORRENTE" ? frequency : null,
        plannedPaymentMethod: input.plannedPaymentMethod,
        createdById: input.createdById,
      },
    });

    for (let i = 0; i < shares.length; i++) {
      const dueDate = stepDueDate(input.firstDueDate, i, frequency);
      await tx.receivableInstallment.create({
        data: {
          tenantId: input.tenantId,
          receivableId: receivable.id,
          number: i + 1,
          dueDate,
          grossAmount: shares[i],
          netAmount: shares[i],
        },
      });
    }

    return receivable;
  });
}

export interface SettleInstallmentInput {
  installmentId: string;
  amount: Prisma.Decimal;
  financialAccountId: string;
  paymentMethod: PaymentMethod;
  receivedAt: Date;
  createdById: string;
}

export async function settleReceivableInstallment(input: SettleInstallmentInput) {
  const installment = await prisma.receivableInstallment.findUniqueOrThrow({
    where: { id: input.installmentId },
  });
  assertSettlementWithinBalance(installment, input.amount);

  const receipt = await prisma.$transaction(async (tx) => {
    const receipt = await tx.receipt.create({
      data: {
        tenantId: installment.tenantId,
        receivableInstallmentId: installment.id,
        amount: input.amount,
        receivedAt: input.receivedAt,
        financialAccountId: input.financialAccountId,
        paymentMethod: input.paymentMethod,
        createdById: input.createdById,
      },
    });

    const newReceivedAmount = toDecimal(installment.receivedAmount).plus(input.amount);
    const isFullyReceived = newReceivedAmount.greaterThanOrEqualTo(toDecimal(installment.netAmount));
    const updatedInstallment = await tx.receivableInstallment.update({
      where: { id: installment.id },
      data: {
        receivedAmount: newReceivedAmount,
        status: isFullyReceived ? "RECEIVED" : "PARTIALLY_RECEIVED",
      },
    });

    const siblings = await tx.receivableInstallment.findMany({
      where: { receivableId: installment.receivableId },
    });
    const allSiblingsReceived = siblings.every((s) =>
      s.id === updatedInstallment.id ? isFullyReceived : s.status === "RECEIVED"
    );
    const anyReceived = siblings.some((s) =>
      s.id === updatedInstallment.id ? true : toDecimal(s.receivedAmount).greaterThan(0)
    );

    await tx.receivable.update({
      where: { id: installment.receivableId },
      data: {
        status: allSiblingsReceived ? "RECEIVED" : anyReceived ? "PARTIALLY_RECEIVED" : "PLANNED",
      },
    });

    return receipt;
  });

  // Regra do repasse: só provisiona depois que o recebimento existe (nunca antes) — Parte B.
  await maybeGenerateRepasseProvision(installment.receivableId, receipt.id);

  return receipt;
}

/** Regra 13: cancelamento nunca apaga a linha, só muda o status. */
export async function cancelReceivable(receivableId: string) {
  const receivable = await prisma.receivable.findUniqueOrThrow({ where: { id: receivableId } });
  const closedMonths = await listClosedMonths(receivable.tenantId, receivable.companyId);
  assertPeriodOpen(closedMonths, receivable.competenceDate);

  return prisma.receivable.update({ where: { id: receivableId }, data: { status: "CANCELED" } });
}
