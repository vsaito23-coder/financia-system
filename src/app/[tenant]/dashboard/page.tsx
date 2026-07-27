import {
  getSummaryCards,
  getCashFlowLast6Months,
  getPayablesByStatus,
  getReceivablesAging,
  getRepasseProvisionsByStatus,
} from "@/modules/dashboard/services/dashboard.service";
import { CashFlowChart, SimpleBarChart } from "@/modules/dashboard/components/dashboard-charts";
import { ExportPresentationButton } from "@/modules/dashboard/components/export-presentation-button";
import { formatBRL } from "@/shared/money/money";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: tenantId } = await params;
  const [summary, cashFlow, payablesByStatus, aging, repasseProvisions] = await Promise.all([
    getSummaryCards(tenantId),
    getCashFlowLast6Months(tenantId),
    getPayablesByStatus(tenantId),
    getReceivablesAging(tenantId),
    getRepasseProvisionsByStatus(tenantId),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Visão geral</h1>
          <p className="text-sm text-muted-foreground">
            Indicadores calculados diretamente dos lançamentos — fluxo de caixa em regime de caixa,
            separado de competência (regra 1/2).
          </p>
        </div>
        <ExportPresentationButton tenantId={tenantId} />
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Em aberto a pagar</p>
          <p className="font-mono text-lg font-semibold">{formatBRL(summary.openPayablesTotal)}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Em aberto a receber</p>
          <p className="font-mono text-lg font-semibold">{formatBRL(summary.openReceivablesTotal)}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Saldo em contas</p>
          <p className="font-mono text-lg font-semibold">{formatBRL(summary.accountsBalance)}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Pago no mês</p>
          <p className="font-mono text-lg font-semibold">{formatBRL(summary.paidThisMonth)}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Recebido no mês</p>
          <p className="font-mono text-lg font-semibold">{formatBRL(summary.receivedThisMonth)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-lg border bg-card p-4">
          <h3 className="mb-2 text-sm font-semibold">Fluxo de caixa realizado — últimos 6 meses</h3>
          <CashFlowChart data={cashFlow} />
        </div>
        <div className="rounded-lg border bg-card p-4">
          <h3 className="mb-2 text-sm font-semibold">Contas a pagar por status</h3>
          <SimpleBarChart
            data={payablesByStatus}
            dataKey="quantidade"
            categoryKey="status"
            color="var(--chart-5)"
          />
        </div>
        <div className="rounded-lg border bg-card p-4">
          <h3 className="mb-2 text-sm font-semibold">Aging de contas a receber</h3>
          <SimpleBarChart data={aging} dataKey="valor" categoryKey="faixa" color="var(--chart-4)" />
        </div>
        <div className="rounded-lg border bg-card p-4">
          <h3 className="mb-2 text-sm font-semibold">Repasses provisionados x pagos</h3>
          {repasseProvisions.length === 0 ? (
            <p className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              Nenhum repasse provisionado ainda.
            </p>
          ) : (
            <SimpleBarChart
              data={repasseProvisions}
              dataKey="valor"
              categoryKey="status"
              color="var(--chart-3)"
            />
          )}
        </div>
      </div>
    </div>
  );
}
