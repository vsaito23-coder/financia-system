import { prisma } from "@/shared/db/prisma";
import { Prisma } from "@/generated/prisma/client";
import { toDecimal } from "@/shared/money/money";

/**
 * Regra 4 (briefing original / docs/02-modelo-de-dados.md §10): nenhuma provisão de repasse é
 * criada antes de existir um Receipt correspondente — nunca paga sobre valor ainda não recebido.
 * Chamado a partir de receivable.service.ts logo após um Receipt ser criado.
 */
export async function maybeGenerateRepasseProvision(receivableId: string, receiptId: string) {
  const rules = await prisma.repasseRule.findMany({
    where: { receivableId, status: "ACTIVE", triggerOnReceiptOnly: true },
  });
  if (rules.length === 0) return;

  const receipt = await prisma.receipt.findUniqueOrThrow({ where: { id: receiptId } });
  const baseAmount = toDecimal(receipt.amount);

  for (const rule of rules) {
    const calculatedAmount =
      rule.basis === "PERCENT_RECEIVED"
        ? baseAmount.mul(toDecimal(rule.percent ?? 0)).dividedBy(100)
        : toDecimal(rule.fixedAmount ?? 0);

    await prisma.repasseProvision.create({
      data: {
        tenantId: rule.tenantId,
        repasseRuleId: rule.id,
        receiptId: receipt.id,
        baseAmount,
        calculatedAmount,
      },
    });
  }
}

export interface CreateRepasseRuleInput {
  tenantId: string;
  receivableId: string;
  supplierId: string;
  basis: "PERCENT_RECEIVED" | "FIXED_AMOUNT";
  percent?: string;
  fixedAmount?: string;
}

export function createRepasseRule(input: CreateRepasseRuleInput) {
  return prisma.repasseRule.create({
    data: {
      tenantId: input.tenantId,
      receivableId: input.receivableId,
      supplierId: input.supplierId,
      basis: input.basis,
      percent: input.percent ? toDecimal(input.percent) : undefined,
      fixedAmount: input.fixedAmount ? toDecimal(input.fixedAmount) : undefined,
    },
  });
}

/** Gera a Payable de repasse a partir de uma provisão já calculada (ação explícita do usuário). */
export async function generatePayableFromProvision(provisionId: string, createdById: string) {
  const provision = await prisma.repasseProvision.findUniqueOrThrow({
    where: { id: provisionId },
    include: { repasseRule: { include: { receivable: true } } },
  });
  if (provision.payableId) return provision;

  return prisma.$transaction(async (tx) => {
    const payable = await tx.payable.create({
      data: {
        tenantId: provision.tenantId,
        companyId: provision.repasseRule.receivable.companyId,
        supplierId: provision.repasseRule.supplierId,
        description: "Repasse — provisão gerada automaticamente",
        competenceDate: new Date(),
        chartOfAccountId: await defaultRepasseChartOfAccountId(tx, provision.tenantId),
        createdById,
      },
    });
    await tx.payableInstallment.create({
      data: {
        tenantId: provision.tenantId,
        payableId: payable.id,
        number: 1,
        dueDate: new Date(),
        grossAmount: provision.calculatedAmount,
        netAmount: provision.calculatedAmount,
      },
    });
    await tx.repasseProvision.update({
      where: { id: provision.id },
      data: { payableId: payable.id, status: "PAYABLE_GENERATED" },
    });
    return payable;
  });
}

async function defaultRepasseChartOfAccountId(tx: Prisma.TransactionClient, tenantId: string) {
  const account = await tx.chartOfAccount.findFirst({
    where: { tenantId, level: "ANALITICA", name: { contains: "Repasse" } },
  });
  if (account) return account.id;
  const fallback = await tx.chartOfAccount.findFirstOrThrow({
    where: { tenantId, level: "ANALITICA" },
  });
  return fallback.id;
}
