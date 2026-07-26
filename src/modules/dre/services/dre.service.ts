import { prisma } from "@/shared/db/prisma";
import { Prisma } from "@/generated/prisma/client";
import type { AccountKind } from "@/generated/prisma/enums";
import { stepDueDate } from "@/modules/payables/domain/rules";
import { yearMonthOf } from "@/modules/period-closing/domain/rules";
import { listClosedMonths, getClosing } from "@/modules/period-closing/repository/period-closing.repository";
import { getDefaultCompany } from "@/modules/tenants/repository/tenant.repository";
import { toDecimal } from "@/shared/money/money";

interface Titulo {
  chartOfAccountId: string;
  competenceDate: Date;
  launchType: string;
  recurrenceFrequency: string | null;
  installments: { number: number; netAmount: Prisma.Decimal }[];
}

interface AccountTotal {
  code: string;
  name: string;
  kind: AccountKind;
  amount: Prisma.Decimal;
}

/** Acumula, por conta do plano, o valor cuja competência efetiva cai no mês pedido (regra de competência). */
function accumulate(
  titulos: Titulo[],
  accountsById: Map<string, { code: string; name: string; kind: AccountKind }>,
  targetMonth: string,
  totals: Map<string, AccountTotal>
) {
  for (const titulo of titulos) {
    const account = accountsById.get(titulo.chartOfAccountId);
    if (!account) continue;

    if (titulo.launchType === "RECORRENTE") {
      for (const installment of titulo.installments) {
        const effDate = stepDueDate(
          titulo.competenceDate,
          installment.number - 1,
          (titulo.recurrenceFrequency as "MENSAL" | "QUINZENAL" | "ANUAL" | null) ?? "MENSAL"
        );
        if (yearMonthOf(effDate) !== targetMonth) continue;
        addTo(totals, titulo.chartOfAccountId, account, toDecimal(installment.netAmount));
      }
    } else {
      if (yearMonthOf(titulo.competenceDate) !== targetMonth) continue;
      const total = titulo.installments.reduce(
        (sum, i) => sum.plus(toDecimal(i.netAmount)),
        toDecimal(0)
      );
      addTo(totals, titulo.chartOfAccountId, account, total);
    }
  }
}

function addTo(
  totals: Map<string, AccountTotal>,
  accountId: string,
  account: { code: string; name: string; kind: AccountKind },
  amount: Prisma.Decimal
) {
  const existing = totals.get(accountId);
  if (existing) {
    existing.amount = existing.amount.plus(amount);
  } else {
    totals.set(accountId, { code: account.code, name: account.name, kind: account.kind, amount });
  }
}

export interface DREAccountLine {
  code: string;
  name: string;
  amount: string;
}

export interface DREGroup {
  kind: AccountKind;
  label: string;
  amount: string;
  accounts: DREAccountLine[];
}

export interface DREMonthResult {
  receita: DREGroup;
  custoDireto: DREGroup;
  resultadoBruto: string;
  pessoal: DREGroup;
  administrativas: DREGroup;
  comerciais: DREGroup;
  financeiras: DREGroup;
  despesasOperacionais: string;
  tributos: DREGroup;
  resultadoOperacional: string;
  investimentos: DREGroup;
}

const GROUP_LABELS: Record<AccountKind, string> = {
  RECEITA: "Receitas",
  CUSTO_DIRETO: "Custos Diretos",
  DESPESA_PESSOAL: "Despesas com Pessoal",
  DESPESA_ADMINISTRATIVA: "Despesas Administrativas",
  DESPESA_COMERCIAL: "Despesas Comerciais",
  DESPESA_FINANCEIRA: "Despesas Financeiras",
  TRIBUTO: "Tributos",
  INVESTIMENTO: "Investimentos (não entra no resultado)",
  TRANSFERENCIA: "Transferências (fora do DRE)",
};

function buildGroup(kind: AccountKind, totals: Map<string, AccountTotal>): DREGroup {
  const accounts = Array.from(totals.values())
    .filter((a) => a.kind === kind)
    .sort((a, b) => a.code.localeCompare(b.code));
  const amount = accounts.reduce((sum, a) => sum.plus(a.amount), toDecimal(0));
  return {
    kind,
    label: GROUP_LABELS[kind],
    amount: amount.toString(),
    accounts: accounts.map((a) => ({ code: a.code, name: a.name, amount: a.amount.toString() })),
  };
}

async function computeMonth(tenantId: string, month: string): Promise<DREMonthResult> {
  const [payables, receivables, accounts] = await Promise.all([
    prisma.payable.findMany({
      where: { tenantId, deletedAt: null, status: { not: "CANCELED" } },
      select: {
        chartOfAccountId: true,
        competenceDate: true,
        launchType: true,
        recurrenceFrequency: true,
        installments: { select: { number: true, netAmount: true } },
      },
    }),
    prisma.receivable.findMany({
      where: { tenantId, deletedAt: null, status: { not: "CANCELED" } },
      select: {
        chartOfAccountId: true,
        competenceDate: true,
        launchType: true,
        recurrenceFrequency: true,
        installments: { select: { number: true, netAmount: true } },
      },
    }),
    prisma.chartOfAccount.findMany({
      where: { tenantId, deletedAt: null },
      select: { id: true, code: true, name: true, kind: true },
    }),
  ]);

  const accountsById = new Map(accounts.map((a) => [a.id, a]));
  const totals = new Map<string, AccountTotal>();

  accumulate(receivables, accountsById, month, totals);
  accumulate(payables, accountsById, month, totals);

  const receita = buildGroup("RECEITA", totals);
  const custoDireto = buildGroup("CUSTO_DIRETO", totals);
  const resultadoBruto = toDecimal(receita.amount).minus(toDecimal(custoDireto.amount));

  const pessoal = buildGroup("DESPESA_PESSOAL", totals);
  const administrativas = buildGroup("DESPESA_ADMINISTRATIVA", totals);
  const comerciais = buildGroup("DESPESA_COMERCIAL", totals);
  const financeiras = buildGroup("DESPESA_FINANCEIRA", totals);
  const despesasOperacionais = [pessoal, administrativas, comerciais, financeiras].reduce(
    (sum, g) => sum.plus(toDecimal(g.amount)),
    toDecimal(0)
  );

  const tributos = buildGroup("TRIBUTO", totals);
  const resultadoOperacional = resultadoBruto.minus(despesasOperacionais).minus(toDecimal(tributos.amount));

  const investimentos = buildGroup("INVESTIMENTO", totals);

  return {
    receita,
    custoDireto,
    resultadoBruto: resultadoBruto.toString(),
    pessoal,
    administrativas,
    comerciais,
    financeiras,
    despesasOperacionais: despesasOperacionais.toString(),
    tributos,
    resultadoOperacional: resultadoOperacional.toString(),
    investimentos,
  };
}

function monthLabel(month: string) {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, m - 1, 1));
  const raw = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function previousMonth(month: string) {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, m - 1, 1));
  date.setUTCMonth(date.getUTCMonth() - 1);
  return yearMonthOf(date);
}

export interface DREView {
  month: string;
  monthLabel: string;
  current: DREMonthResult;
  previous: DREMonthResult;
  previousMonthLabel: string;
  companyId: string | null;
  isClosed: boolean;
  closedAt: Date | null;
  closedByName: string | null;
}

export async function getDREForMonth(tenantId: string, month: string): Promise<DREView> {
  const prevMonth = previousMonth(month);
  const company = await getDefaultCompany(tenantId);

  const [current, previous, closing] = await Promise.all([
    computeMonth(tenantId, month),
    computeMonth(tenantId, prevMonth),
    company ? getClosing(tenantId, company.id, month) : Promise.resolve(null),
  ]);

  let closedByName: string | null = null;
  if (closing) {
    const user = await prisma.user.findUnique({ where: { id: closing.closedById }, select: { name: true } });
    closedByName = user?.name ?? null;
  }

  return {
    month,
    monthLabel: monthLabel(month),
    current,
    previous,
    previousMonthLabel: monthLabel(prevMonth),
    companyId: company?.id ?? null,
    isClosed: !!closing,
    closedAt: closing?.closedAt ?? null,
    closedByName,
  };
}

export async function getClosedMonthsSet(tenantId: string, companyId: string) {
  return listClosedMonths(tenantId, companyId);
}
