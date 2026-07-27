import Link from "next/link";
import { getCashFlowView, type CashFlowGranularity } from "@/modules/cash-flow/services/cash-flow.service";
import { PeriodMonthNav } from "@/shared/components/period-month-nav";
import { PeriodYearNav } from "@/shared/components/period-year-nav";
import { GranularityTabs } from "@/modules/cash-flow/components/granularity-tabs";
import { DateJumpPicker } from "@/modules/cash-flow/components/date-jump-picker";
import { ExportButtons } from "@/shared/components/export-buttons";
import { formatBRL } from "@/shared/money/money";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function currentMonth() {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

function currentYear() {
  return String(new Date().getUTCFullYear());
}

const VALID_GRANULARITIES: CashFlowGranularity[] = ["dia", "semana", "mes", "ano"];

export default async function CashFlowPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ granularity?: string; month?: string; year?: string }>;
}) {
  const { tenant: tenantId } = await params;
  const sp = await searchParams;
  const granularity: CashFlowGranularity = VALID_GRANULARITIES.includes(sp.granularity as CashFlowGranularity)
    ? (sp.granularity as CashFlowGranularity)
    : "mes";
  const month = sp.month ?? currentMonth();
  const year = sp.year ?? currentYear();

  const view = await getCashFlowView(tenantId, { granularity, month, year });
  const detailHref = `/${tenantId}/cash-flow/detalhado?granularity=${granularity}&month=${month}&year=${year}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Fluxo de Caixa</h1>
          <p className="text-sm text-muted-foreground">
            Regime de caixa — realizado e previsto, complementar ao DRE (regime de competência).
          </p>
        </div>
        <Link href={detailHref} className="text-sm text-primary hover:underline">
          Ver lançamentos detalhados →
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <GranularityTabs granularity={granularity} />
        {(granularity === "dia" || granularity === "semana") && <PeriodMonthNav month={month} />}
        {granularity === "mes" && <PeriodYearNav year={year} />}
        <DateJumpPicker granularity={granularity} />
        <ExportButtons
          baseHref={`/${tenantId}/cash-flow/export`}
          params={{ granularity, month, year }}
          formats={["pdf"]}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Saldo inicial</p>
          <p className="font-mono text-lg font-semibold">{formatBRL(view.saldoInicialRealizado)}</p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Entradas realizado</p>
          <p className="font-mono text-lg font-semibold text-[var(--chart-3)]">
            {formatBRL(view.totalEntradaRealizada)}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Entradas previsto</p>
          <p className="font-mono text-lg font-semibold text-[var(--chart-3)]">
            {formatBRL(view.totalEntradaPrevista)}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Saídas realizado</p>
          <p className="font-mono text-lg font-semibold text-[var(--chart-5)]">
            {formatBRL(view.totalSaidaRealizada)}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Saídas previsto</p>
          <p className="font-mono text-lg font-semibold text-[var(--chart-5)]">
            {formatBRL(view.totalSaidaPrevista)}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Saldo final realizado</p>
          <p className="font-mono text-lg font-semibold">{formatBRL(view.saldoFinalRealizado)}</p>
        </div>
        <div className="rounded-lg border-2 border-primary bg-card p-3">
          <p className="text-xs text-muted-foreground">Saldo final previsto</p>
          <p className="font-mono text-lg font-semibold text-primary">
            {formatBRL(view.saldoFinalProjetado)}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead rowSpan={2} className="align-bottom">
                Período
              </TableHead>
              <TableHead colSpan={3} className="text-center">
                Realizado
              </TableHead>
              <TableHead colSpan={3} className="text-center">
                Previsto
              </TableHead>
            </TableRow>
            <TableRow>
              <TableHead className="text-right">Entrada</TableHead>
              <TableHead className="text-right">Saída</TableHead>
              <TableHead className="text-right">Saldo</TableHead>
              <TableHead className="text-right">Entrada</TableHead>
              <TableHead className="text-right">Saída</TableHead>
              <TableHead className="text-right">Saldo projetado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow className="bg-muted/40 text-sm text-muted-foreground">
              <TableCell className="font-medium">Saldo inicial</TableCell>
              <TableCell colSpan={2} />
              <TableCell className="text-right font-mono">{formatBRL(view.saldoInicialRealizado)}</TableCell>
              <TableCell colSpan={2} />
              <TableCell className="text-right font-mono">{formatBRL(view.saldoInicialProjetado)}</TableCell>
            </TableRow>
            {view.rows.map((row) => (
              <TableRow key={row.label}>
                <TableCell className="whitespace-nowrap">{row.label}</TableCell>
                <TableCell className="text-right font-mono">{formatBRL(row.entradaRealizada)}</TableCell>
                <TableCell className="text-right font-mono">{formatBRL(row.saidaRealizada)}</TableCell>
                <TableCell className="text-right font-mono font-medium">
                  {formatBRL(row.saldoRealizado)}
                </TableCell>
                <TableCell className="text-right font-mono text-muted-foreground">
                  {formatBRL(row.entradaPrevista)}
                </TableCell>
                <TableCell className="text-right font-mono text-muted-foreground">
                  {formatBRL(row.saidaPrevista)}
                </TableCell>
                <TableCell className="text-right font-mono font-medium">
                  {formatBRL(row.saldoProjetado)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
