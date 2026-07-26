import { prisma } from "@/shared/db/prisma";
import { Prisma } from "@/generated/prisma/client";
import type { PaymentMethod, LaunchType, RecurrenceFrequency } from "@/generated/prisma/enums";
import { assertAnalitica } from "@/modules/chart-of-accounts/domain/rules";
import {
  assertSettlementWithinBalance,
  computeInstallmentShares,
  stepDueDate,
} from "@/modules/payables/domain/rules";
import { assertPeriodOpen } from "@/modules/period-closing/domain/rules";
import { listClosedMonths } from "@/modules/period-closing/repository/period-closing.repository";
import { toDecimal } from "@/shared/money/money";

export interface CreatePayableInput {
  tenantId: string;
  companyId: string;
  supplierId: string;
  description: string;
  competenceDate: Date;
  chartOfAccountId: string;
  totalAmount: Prisma.Decimal;
  installmentsCount: number;
  firstDueDate: Date;
  createdById: string;
  isReimbursable?: boolean;
  reimbursedByCustomerId?: string;
  launchType?: LaunchType;
  recurrenceFrequency?: RecurrenceFrequency;
  plannedPaymentMethod?: PaymentMethod;
}

export async function createPayable(input: CreatePayableInput) {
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
    const payable = await tx.payable.create({
      data: {
        tenantId: input.tenantId,
        companyId: input.companyId,
        supplierId: input.supplierId,
        description: input.description,
        competenceDate: input.competenceDate,
        chartOfAccountId: input.chartOfAccountId,
        launchType,
        recurrenceFrequency: launchType === "RECORRENTE" ? frequency : null,
        plannedPaymentMethod: input.plannedPaymentMethod,
        isReimbursable: input.isReimbursable ?? false,
        reimbursedByCustomerId: input.reimbursedByCustomerId,
        createdById: input.createdById,
      },
    });

    for (let i = 0; i < shares.length; i++) {
      const dueDate = stepDueDate(input.firstDueDate, i, frequency);
      await tx.payableInstallment.create({
        data: {
          tenantId: input.tenantId,
          payableId: payable.id,
          number: i + 1,
          dueDate,
          grossAmount: shares[i],
          netAmount: shares[i],
        },
      });
    }

    return payable;
  });
}

export interface SettleInstallmentInput {
  installmentId: string;
  amount: Prisma.Decimal;
  financialAccountId: string;
  paymentMethod: PaymentMethod;
  paidAt: Date;
  createdById: string;
}

export async function settlePayableInstallment(input: SettleInstallmentInput) {
  const installment = await prisma.payableInstallment.findUniqueOrThrow({
    where: { id: input.installmentId },
  });
  assertSettlementWithinBalance(installment, input.amount);

  return prisma.$transaction(async (tx) => {
    await tx.payment.create({
      data: {
        tenantId: installment.tenantId,
        payableInstallmentId: installment.id,
        amount: input.amount,
        paidAt: input.paidAt,
        financialAccountId: input.financialAccountId,
        paymentMethod: input.paymentMethod,
        createdById: input.createdById,
      },
    });

    const newPaidAmount = toDecimal(installment.paidAmount).plus(input.amount);
    const isFullyPaid = newPaidAmount.greaterThanOrEqualTo(toDecimal(installment.netAmount));
    const updatedInstallment = await tx.payableInstallment.update({
      where: { id: installment.id },
      data: {
        paidAmount: newPaidAmount,
        status: isFullyPaid ? "PAID" : "PARTIALLY_PAID",
      },
    });

    const siblings = await tx.payableInstallment.findMany({
      where: { payableId: installment.payableId },
    });
    const allSiblingsPaid = siblings.every((s) =>
      s.id === updatedInstallment.id ? isFullyPaid : s.status === "PAID"
    );
    const anyPaid = siblings.some((s) =>
      s.id === updatedInstallment.id ? true : toDecimal(s.paidAmount).greaterThan(0)
    );

    await tx.payable.update({
      where: { id: installment.payableId },
      data: { status: allSiblingsPaid ? "PAID" : anyPaid ? "PARTIALLY_PAID" : "PENDING" },
    });

    return updatedInstallment;
  });
}

/** Regra 13: cancelamento nunca apaga a linha, só muda o status. */
export async function cancelPayable(payableId: string) {
  const payable = await prisma.payable.findUniqueOrThrow({ where: { id: payableId } });
  const closedMonths = await listClosedMonths(payable.tenantId, payable.companyId);
  assertPeriodOpen(closedMonths, payable.competenceDate);

  return prisma.payable.update({ where: { id: payableId }, data: { status: "CANCELED" } });
}

/** Gera a Receivable de cobrança ao cliente a partir de uma Payable marcada como custa reembolsável. */
export async function generateReimbursementReceivable(payableId: string, createdById: string) {
  const payable = await prisma.payable.findUniqueOrThrow({
    where: { id: payableId },
    include: { installments: true },
  });
  if (!payable.isReimbursable || !payable.reimbursedByCustomerId) {
    throw new Error("Este lançamento não está marcado como custa reembolsável.");
  }
  if (payable.reimbursedByReceivableId) {
    throw new Error("Já existe uma cobrança gerada para esta custa.");
  }

  const totalAmount = payable.installments.reduce(
    (sum, i) => sum.plus(toDecimal(i.netAmount)),
    toDecimal(0)
  );

  return prisma.$transaction(async (tx) => {
    const chartOfAccount = await tx.chartOfAccount.findFirst({
      where: { tenantId: payable.tenantId, level: "ANALITICA", name: { contains: "Reembolso" } },
    });
    const chartOfAccountId =
      chartOfAccount?.id ??
      (
        await tx.chartOfAccount.findFirstOrThrow({
          where: { tenantId: payable.tenantId, level: "ANALITICA" },
        })
      ).id;

    const receivable = await tx.receivable.create({
      data: {
        tenantId: payable.tenantId,
        companyId: payable.companyId,
        customerId: payable.reimbursedByCustomerId!,
        description: `Reembolso — ${payable.description}`,
        competenceDate: payable.competenceDate,
        chartOfAccountId,
        createdById,
      },
    });
    await tx.receivableInstallment.create({
      data: {
        tenantId: payable.tenantId,
        receivableId: receivable.id,
        number: 1,
        dueDate: payable.installments[0]?.dueDate ?? new Date(),
        grossAmount: totalAmount,
        netAmount: totalAmount,
      },
    });
    await tx.payable.update({
      where: { id: payable.id },
      data: { reimbursedByReceivableId: receivable.id },
    });
    return receivable;
  });
}
