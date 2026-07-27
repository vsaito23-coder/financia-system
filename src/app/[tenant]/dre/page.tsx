import { getDREForMonth, type DREGroup } from "@/modules/dre/services/dre.service";
import { PeriodMonthNav } from "@/shared/components/period-month-nav";
import { PeriodClosingButton } from "@/modules/period-closing/components/period-closing-button";
import { ExportButtons } from "@/shared/components/export-buttons";
import { StatusBadge } from "@/shared/components/status-badge";
import { formatBRL } from "@/shared/money/money";
import { formatDateBR } from "@/shared/date/format";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";

function currentMonth() {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

function GroupRows({
  group,
  previousGroup,
  sign,
}: {
  group: DREGroup;
  previousGroup: DREGroup;
  sign: 1 | -1;
}) {
  const previousByCode = new Map(previousGroup.accounts.map((a) => [a.code, a.amount]));
  return (
    <>
      <TableRow className="bg-muted/40">
        <TableCell className="font-semibold">
          {sign === -1 ? "(-) " : ""}
          {group.label}
        </TableCell>
        <TableCell className="text-right font-mono font-semibold">{formatBRL(group.amount)}</TableCell>
        <TableCell className="text-right font-mono font-semibold text-muted-foreground">
          {formatBRL(previousGroup.amount)}
        </TableCell>
      </TableRow>
      {group.accounts.map((account) => (
        <TableRow key={account.code}>
          <TableCell className="pl-8 text-sm text-muted-foreground">
            {account.code} — {account.name}
          </TableCell>
          <TableCell className="text-right font-mono text-sm text-muted-foreground">
            {formatBRL(account.amount)}
          </TableCell>
          <TableCell className="text-right font-mono text-sm text-muted-foreground">
            {formatBRL(previousByCode.get(account.code) ?? "0")}
          </TableCell>
        </TableRow>
      ))}
    </>
  );
}

function ResultRow({
  label,
  amount,
  previousAmount,
}: {
  label: string;
  amount: string;
  previousAmount: string;
}) {
  return (
    <TableRow className="border-y-2 border-primary bg-primary/5">
      <TableCell className="font-bold">{label}</TableCell>
      <TableCell className="text-right font-mono font-bold">{formatBRL(amount)}</TableCell>
      <TableCell className="text-right font-mono font-bold text-muted-foreground">
        {formatBRL(previousAmount)}
      </TableCell>
    </TableRow>
  );
}

export default async function DREPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ month?: string }>;
}) {
  const { tenant: tenantId } = await params;
  const sp = await searchParams;
  const month = sp.month ?? currentMonth();

  const view = await getDREForMonth(tenantId, month);
  const { current, previous } = view;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">DRE Gerencial</h1>
          <p className="text-sm text-muted-foreground">
            Resultado por competência, agrupado pelo plano de contas — separado do fluxo de caixa.
          </p>
        </div>
        {view.companyId && (
          <PeriodClosingButton
            tenantId={tenantId}
            companyId={view.companyId}
            yearMonth={view.month}
            monthLabel={view.monthLabel}
            isClosed={view.isClosed}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <PeriodMonthNav month={month} />
        <ExportButtons baseHref={`/${tenantId}/dre/export`} params={{ month }} formats={["pdf"]} />
        <StatusBadge
          label={
            view.isClosed
              ? `Fechado${view.closedAt ? ` em ${formatDateBR(view.closedAt)}` : ""}${view.closedByName ? ` por ${view.closedByName}` : ""}`
              : "Aberto"
          }
          tone={view.isClosed ? "danger" : "success"}
        />
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableBody>
            <TableRow className="text-xs text-muted-foreground">
              <TableCell />
              <TableCell className="text-right">{view.monthLabel}</TableCell>
              <TableCell className="text-right">{view.previousMonthLabel}</TableCell>
            </TableRow>

            <GroupRows group={current.receita} previousGroup={previous.receita} sign={1} />
            <GroupRows group={current.custoDireto} previousGroup={previous.custoDireto} sign={-1} />
            <ResultRow
              label="(=) Resultado Bruto"
              amount={current.resultadoBruto}
              previousAmount={previous.resultadoBruto}
            />

            <GroupRows group={current.pessoal} previousGroup={previous.pessoal} sign={-1} />
            <GroupRows
              group={current.administrativas}
              previousGroup={previous.administrativas}
              sign={-1}
            />
            <GroupRows group={current.comerciais} previousGroup={previous.comerciais} sign={-1} />
            <GroupRows group={current.financeiras} previousGroup={previous.financeiras} sign={-1} />
            <TableRow className="bg-muted/70">
              <TableCell className="font-semibold">(-) Despesas Operacionais</TableCell>
              <TableCell className="text-right font-mono font-semibold">
                {formatBRL(current.despesasOperacionais)}
              </TableCell>
              <TableCell className="text-right font-mono font-semibold text-muted-foreground">
                {formatBRL(previous.despesasOperacionais)}
              </TableCell>
            </TableRow>

            <GroupRows group={current.tributos} previousGroup={previous.tributos} sign={-1} />

            <ResultRow
              label="(=) Resultado Operacional"
              amount={current.resultadoOperacional}
              previousAmount={previous.resultadoOperacional}
            />

            {current.investimentos.accounts.length > 0 && (
              <GroupRows
                group={current.investimentos}
                previousGroup={previous.investimentos}
                sign={-1}
              />
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
