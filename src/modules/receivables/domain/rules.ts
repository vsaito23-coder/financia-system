import { Prisma } from "@/generated/prisma/client";
import { toDecimal, isGreaterThan } from "@/shared/money/money";

/** Saldo em aberto = netAmount - receivedAmount (regra 12, docs/04-regras-financeiras.md). */
export function openBalance(installment: { netAmount: Prisma.Decimal; receivedAmount: Prisma.Decimal }) {
  return toDecimal(installment.netAmount).minus(toDecimal(installment.receivedAmount));
}

/** Regra 17: recebimento maior que o saldo em aberto é rejeitado — sem fluxo de desconto/perdão nesta leva. */
export function assertSettlementWithinBalance(
  installment: { netAmount: Prisma.Decimal; receivedAmount: Prisma.Decimal },
  amount: Prisma.Decimal
) {
  const balance = openBalance(installment);
  if (isGreaterThan(amount, balance)) {
    throw new Error(
      `Valor do recebimento (${amount.toFixed(2)}) é maior que o saldo em aberto da parcela (${balance.toFixed(2)}).`
    );
  }
}

/** Divide um valor total em N parcelas iguais, jogando o resto de arredondamento na última (Decimal, nunca float). */
export function splitIntoInstallments(total: Prisma.Decimal, count: number): Prisma.Decimal[] {
  const cents = total.mul(100).toDecimalPlaces(0);
  const baseCents = cents.dividedToIntegerBy(count);
  const remainderCents = cents.minus(baseCents.mul(count));
  return Array.from({ length: count }, (_, i) => {
    const isLast = i === count - 1;
    const shareCents = isLast ? baseCents.plus(remainderCents) : baseCents;
    return shareCents.dividedBy(100);
  });
}

/**
 * Calcula os valores das parcelas conforme o tipo de lançamento: PARCELADO/UNICO dividem um
 * total (`splitIntoInstallments`); RECORRENTE repete o mesmo valor a cada ocorrência (o valor
 * informado já é "por parcela", não um total a ratear).
 */
export function computeInstallmentShares(
  amount: Prisma.Decimal,
  count: number,
  launchType: "UNICO" | "PARCELADO" | "RECORRENTE"
): Prisma.Decimal[] {
  if (launchType === "RECORRENTE") {
    return Array.from({ length: count }, () => amount);
  }
  return splitIntoInstallments(amount, count);
}

/**
 * Avança a data-base conforme a frequência (mensal por padrão, igual ao parcelamento tradicional).
 * Usa métodos UTC — datas de calendário neste app são sempre UTC-midnight (ver shared/date/format.ts);
 * usar setMonth/getMonth (hora local) aqui desalinha o dia num servidor fora de UTC (ex.: America/Sao_Paulo).
 */
export function stepDueDate(
  base: Date,
  index: number,
  frequency?: "MENSAL" | "QUINZENAL" | "ANUAL"
): Date {
  const d = new Date(base);
  if (frequency === "QUINZENAL") {
    d.setUTCDate(d.getUTCDate() + 15 * index);
  } else if (frequency === "ANUAL") {
    d.setUTCFullYear(d.getUTCFullYear() + index);
  } else {
    d.setUTCMonth(d.getUTCMonth() + index);
  }
  return d;
}
