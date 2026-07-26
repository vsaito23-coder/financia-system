import { Prisma } from "@/generated/prisma/client";

export type MoneyInput = string | number | Prisma.Decimal;

/**
 * Nunca usar `number` bruto para valores monetários (docs/01-arquitetura.md §3).
 * Estas funções são a única porta de entrada/saída entre Decimal (banco/domain)
 * e string (formulários/exibição).
 */
export function toDecimal(value: MoneyInput): Prisma.Decimal {
  return new Prisma.Decimal(value);
}

export function addMoney(a: MoneyInput, b: MoneyInput): Prisma.Decimal {
  return toDecimal(a).plus(toDecimal(b));
}

export function subtractMoney(a: MoneyInput, b: MoneyInput): Prisma.Decimal {
  return toDecimal(a).minus(toDecimal(b));
}

export function isGreaterThan(a: MoneyInput, b: MoneyInput): boolean {
  return toDecimal(a).greaterThan(toDecimal(b));
}

export function formatBRL(value: MoneyInput): string {
  const num = toDecimal(value).toNumber();
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(num);
}

/** Converte a entrada de um <input> (ex.: "1.234,56" ou "1234.56") para Decimal. */
export function parseMoneyInput(raw: string): Prisma.Decimal {
  const normalized = raw
    .trim()
    .replace(/\./g, "")
    .replace(",", ".")
    .replace(/[^\d.-]/g, "");
  if (normalized === "" || Number.isNaN(Number(normalized))) {
    return new Prisma.Decimal(0);
  }
  return new Prisma.Decimal(normalized);
}
