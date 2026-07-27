import { getPayablesPeriodView } from "@/modules/payables/services/payable-period.service";
import { listSuppliers } from "@/modules/suppliers/repository/supplier.repository";
import { listCustomers } from "@/modules/customers/repository/customer.repository";
import { getAnaliticaAccounts } from "@/modules/chart-of-accounts/repository/chart-of-account.repository";
import { listFinancialAccounts } from "@/modules/financial-accounts/repository/financial-account.repository";
import { NewPayableDialog } from "@/modules/payables/components/new-payable-dialog";
import { GenerateReimbursementButton } from "@/modules/payables/components/generate-reimbursement-button";
import { PayableRowActions } from "@/modules/payables/components/payable-row-actions";
import { PeriodMonthNav } from "@/shared/components/period-month-nav";
import { DebouncedSearch } from "@/shared/components/debounced-search";
import { PaginationBar } from "@/shared/components/pagination-bar";
import { ExportButtons } from "@/shared/components/export-buttons";
import { StatusBadge, payableInstallmentTone } from "@/shared/components/status-badge";
import { formatBRL, subtractMoney } from "@/shared/money/money";
import { formatDateBR } from "@/shared/date/format";
import Link from "next/link";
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

function currentMonth() {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function PayablesPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ month?: string; q?: string; page?: string; pageSize?: string }>;
}) {
  const { tenant: tenantId } = await params;
  const sp = await searchParams;
  const month = sp.month ?? currentMonth();
  const search = sp.q ?? "";
  const page = Math.max(1, Number(sp.page) || 1);
  const pageSize = Number(sp.pageSize) || 10;

  const [view, suppliers, customers, accounts, financialAccounts] = await Promise.all([
    getPayablesPeriodView(tenantId, { month, search, page, pageSize }),
    listSuppliers(tenantId),
    listCustomers(tenantId),
    getAnaliticaAccounts(tenantId),
    listFinancialAccounts(tenantId),
  ]);

  const supplierOptions = suppliers.map((s) => ({ id: s.id, label: s.name }));
  const customerOptions = customers.map((c) => ({ id: c.id, label: c.name }));
  const accountOptions = accounts.map((a) => ({ id: a.id, label: `${a.code} — ${a.name}` }));
  const financialAccountOptions = financialAccounts.map((a) => ({ id: a.id, label: a.name }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Contas a pagar</h1>
          <p className="text-sm text-muted-foreground">
            Lançamentos, parcelamento e baixa (total ou parcial).
          </p>
        </div>
        <NewPayableDialog
          tenantId={tenantId}
          suppliers={supplierOptions}
          accounts={accountOptions}
          customers={customerOptions}
        />
      </div>

      {(suppliers.length === 0 || accounts.length === 0 || financialAccounts.length === 0) && (
        <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          Cadastre pelo menos um fornecedor, uma conta analítica do plano de contas e uma conta
          bancária antes de lançar uma conta a pagar.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-muted-foreground">Vencimento</span>
        <PeriodMonthNav month={month} />
        <ExportButtons
          baseHref={`/${tenantId}/payables/export`}
          params={{ month, q: search }}
          formats={["pdf", "xlsx"]}
        />
        <div className="ml-auto">
          <DebouncedSearch
            placeholder="Pesquisar por fornecedor, descrição ou valor"
            initialValue={search}
          />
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
          <p className="text-xs text-muted-foreground">Total do período (R$)</p>
          <p className="font-mono text-lg font-semibold text-primary">
            {formatBRL(view.summary.total)}
          </p>
        </div>
      </div>

      {view.rows.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Nenhuma conta a pagar com vencimento neste período.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Competência</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead>Fornecedor</TableHead>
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
                    <TableCell className="whitespace-nowrap">
                      <Link
                        href={`/${tenantId}/payables/supplier/${installment.payable.supplierId}`}
                        className="hover:underline"
                      >
                        {installment.payable.supplier.name}
                      </Link>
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
