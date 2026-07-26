import Link from "next/link";
import { notFound } from "next/navigation";
import { getPayablesViewForSupplier } from "@/modules/payables/services/payable-period.service";
import { getSupplierById } from "@/modules/suppliers/repository/supplier.repository";
import { listFinancialAccounts } from "@/modules/financial-accounts/repository/financial-account.repository";
import { GenerateReimbursementButton } from "@/modules/payables/components/generate-reimbursement-button";
import { PayableRowActions } from "@/modules/payables/components/payable-row-actions";
import { DebouncedSearch } from "@/shared/components/debounced-search";
import { PaginationBar } from "@/shared/components/pagination-bar";
import { StatusBadge, payableInstallmentTone } from "@/shared/components/status-badge";
import { formatBRL, subtractMoney } from "@/shared/money/money";
import { formatDateBR } from "@/shared/date/format";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const INSTALLMENT_STATUS_LABELS: Record<string, string> = {
  PENDING: "Em aberto",
  PARTIALLY_PAID: "Pago parcial",
  PAID: "Pago",
  OVERDUE: "Vencido",
  CANCELED: "Cancelado",
};

export default async function PayablesBySupplierPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string; supplierId: string }>;
  searchParams: Promise<{ q?: string; page?: string; pageSize?: string }>;
}) {
  const { tenant: tenantId, supplierId } = await params;
  const sp = await searchParams;
  const search = sp.q ?? "";
  const page = Math.max(1, Number(sp.page) || 1);
  const pageSize = Number(sp.pageSize) || 10;

  const supplier = await getSupplierById(supplierId);
  if (!supplier || supplier.tenantId !== tenantId) notFound();

  const [view, financialAccounts] = await Promise.all([
    getPayablesViewForSupplier(tenantId, supplierId, { search, page, pageSize }),
    listFinancialAccounts(tenantId),
  ]);

  const financialAccountOptions = financialAccounts.map((a) => ({ id: a.id, label: a.name }));

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/${tenantId}/payables`}
          className="text-xs text-muted-foreground hover:underline"
        >
          ← Todas as contas a pagar
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">{supplier.name}</h1>
        <p className="text-sm text-muted-foreground">
          Todos os lançamentos deste fornecedor, sem recorte de período.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="ml-auto">
          <DebouncedSearch placeholder="Pesquisar por descrição ou valor" initialValue={search} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Vencidos (R$)</p>
          <p className="font-mono text-lg font-semibold text-[var(--chart-5)]">
            {formatBRL(view.summary.overdue)}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Vencem hoje (R$)</p>
          <p className="font-mono text-lg font-semibold">{formatBRL(view.summary.dueToday)}</p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">A vencer (R$)</p>
          <p className="font-mono text-lg font-semibold">{formatBRL(view.summary.upcoming)}</p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Pagos (R$)</p>
          <p className="font-mono text-lg font-semibold text-[var(--chart-3)]">
            {formatBRL(view.summary.settled)}
          </p>
        </div>
        <div className="rounded-lg border-2 border-primary bg-card p-3">
          <p className="text-xs text-muted-foreground">Total geral (R$)</p>
          <p className="font-mono text-lg font-semibold text-primary">
            {formatBRL(view.summary.total)}
          </p>
        </div>
      </div>

      {view.rows.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Nenhum lançamento encontrado para este fornecedor.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Competência</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead className="text-right">Parcela</TableHead>
                <TableHead className="text-right">Valor da parcela (R$)</TableHead>
                <TableHead className="text-right">Em aberto (R$)</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {view.rows.map((installment) => {
                const balance = subtractMoney(installment.netAmount, installment.paidAmount);
                const settled = installment.status === "PAID";
                const lastPayment = installment.payments[0];
                return (
                  <TableRow key={installment.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateBR(installment.payable.competenceDate)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDateBR(installment.dueDate)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {lastPayment ? formatDateBR(lastPayment.paidAt) : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div>
                          <p className="font-medium">{installment.payable.description}</p>
                          <p className="text-xs text-muted-foreground">
                            {installment.payable.chartOfAccount.name}
                          </p>
                        </div>
                        {installment.payable.isReimbursable &&
                          !installment.payable.reimbursedByReceivableId && (
                            <GenerateReimbursementButton
                              tenantId={tenantId}
                              payableId={installment.payable.id}
                            />
                          )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono">{installment.number}</TableCell>
                    <TableCell className="text-right font-mono">
                      {formatBRL(installment.netAmount)}
                    </TableCell>
                    <TableCell className="text-right font-mono">{formatBRL(balance)}</TableCell>
                    <TableCell>
                      <StatusBadge
                        label={INSTALLMENT_STATUS_LABELS[installment.status]}
                        tone={payableInstallmentTone(installment.status)}
                      />
                    </TableCell>
                    <TableCell>
                      <PayableRowActions
                        tenantId={tenantId}
                        payableId={installment.payable.id}
                        installmentId={installment.id}
                        isSettled={settled}
                        openBalanceLabel={formatBRL(balance)}
                        financialAccounts={financialAccountOptions}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <PaginationBar page={page} pageSize={pageSize} total={view.totalCount} />
    </div>
  );
}
