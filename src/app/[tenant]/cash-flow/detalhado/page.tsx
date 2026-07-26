import Link from "next/link";
import {
  getCashFlowView,
  getCashFlowLedger,
  type CashFlowGranularity,
} from "@/modules/cash-flow/services/cash-flow.service";
import { PeriodMonthNav } from "@/shared/components/period-month-nav";
import { PeriodYearNav } from "@/shared/components/period-year-nav";
import { GranularityTabs } from "@/modules/cash-flow/components/granularity-tabs";
import { DateJumpPicker } from "@/modules/cash-flow/components/date-jump-picker";
import { StatusBadge } from "@/shared/components/status-badge";
import { formatBRL } from "@/shared/money/money";
import { formatDateBR } from "@/shared/date/format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function currentMonth() {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

function currentYear() {
  return String(new Date().getUTCFullYear());
}

const VALID_GRANULARITIES: CashFlowGranularity[] = ["dia", "semana", "mes", "ano"];

export default async function CashFlowDetalhadoPage({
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

  const [view, ledger] = await Promise.all([
    getCashFlowView(tenantId, { granularity, month, year }),
    getCashFlowLedger(tenantId, { granularity, month, year }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/${tenantId}/cash-flow?granularity=${granularity}&month=${month}&year=${year}`}
          className="text-xs text-muted-foreground hover:underline"
        >
          ← Voltar ao resumo
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Fluxo de Caixa — Lançamentos</h1>
        <p className="text-sm text-muted-foreground">
          Extrato do período: cada lançamento realizado ou previsto, com quem e o quê.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <GranularityTabs granularity={granularity} />
        {(granularity === "dia" || granularity === "semana") && <PeriodMonthNav month={month} />}
        {granularity === "mes" && <PeriodYearNav year={year} />}
        <DateJumpPicker granularity={granularity} />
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

      {ledger.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Nenhum lançamento neste período.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Cliente/Fornecedor</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead className="text-right">Entrada (R$)</TableHead>
                <TableHead className="text-right">Saída (R$)</TableHead>
                <TableHead>Situação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ledger.map((entry, i) => (
                <TableRow key={i}>
                  <TableCell className="whitespace-nowrap">{formatDateBR(entry.date)}</TableCell>
                  <TableCell className="whitespace-nowrap">{entry.counterparty}</TableCell>
                  <TableCell>{entry.description}</TableCell>
                  <TableCell className="text-right font-mono text-[var(--chart-3)]">
                    {entry.entrada ? formatBRL(entry.entrada) : "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-[var(--chart-5)]">
                    {entry.saida ? formatBRL(entry.saida) : "—"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      label={entry.status === "REALIZADO" ? "Realizado" : "Previsto"}
                      tone={entry.status === "REALIZADO" ? "success" : "warning"}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
