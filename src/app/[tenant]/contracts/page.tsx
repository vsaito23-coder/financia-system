import Link from "next/link";
import { listContractsForTenant } from "@/modules/contracts/repository/contract.repository";
import { listCustomers } from "@/modules/customers/repository/customer.repository";
import { getAnaliticaAccounts } from "@/modules/chart-of-accounts/repository/chart-of-account.repository";
import { NewContractDialog } from "@/modules/contracts/components/new-contract-dialog";
import { StatusBadge } from "@/shared/components/status-badge";
import { formatBRL, subtractMoney, toDecimal } from "@/shared/money/money";
import { formatDateBR } from "@/shared/date/format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const LAUNCH_TYPE_LABELS: Record<string, string> = {
  UNICO: "Único",
  PARCELADO: "Parcelado",
  RECORRENTE: "Mensal recorrente",
};

export default async function ContractsPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: tenantId } = await params;

  const [contracts, customers, accounts] = await Promise.all([
    listContractsForTenant(tenantId),
    listCustomers(tenantId),
    getAnaliticaAccounts(tenantId),
  ]);

  const customerOptions = customers.map((c) => ({ id: c.id, label: c.name }));
  const accountOptions = accounts.map((a) => ({ id: a.id, label: `${a.code} — ${a.name}` }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Contratos</h1>
          <p className="text-sm text-muted-foreground">
            Contrato assinado gera automaticamente a conta a receber correspondente.
          </p>
        </div>
        <NewContractDialog tenantId={tenantId} customers={customerOptions} accounts={accountOptions} />
      </div>

      {(customers.length === 0 || accounts.length === 0) && (
        <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          Cadastre pelo menos um cliente e uma conta analítica do plano de contas antes de criar um
          contrato.
        </div>
      )}

      {contracts.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Nenhum contrato cadastrado ainda.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Número</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Valor (R$)</TableHead>
                <TableHead className="text-right">Em aberto (R$)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {contracts.map((contract) => {
                const installments = contract.receivable?.installments ?? [];
                const total = installments.reduce(
                  (sum, i) => sum.plus(toDecimal(i.netAmount)),
                  toDecimal(0)
                );
                const open = installments.reduce(
                  (sum, i) => sum.plus(subtractMoney(i.netAmount, i.receivedAmount)),
                  toDecimal(0)
                );
                return (
                  <TableRow key={contract.id}>
                    <TableCell className="whitespace-nowrap font-medium">
                      {contract.contractNumber}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{contract.customer.name}</TableCell>
                    <TableCell>{contract.description}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {LAUNCH_TYPE_LABELS[contract.launchType]}
                    </TableCell>
                    <TableCell className="text-right font-mono">{formatBRL(total)}</TableCell>
                    <TableCell className="text-right font-mono">{formatBRL(open)}</TableCell>
                    <TableCell>
                      <StatusBadge
                        label={contract.status === "ACTIVE" ? "Ativo" : "Cancelado"}
                        tone={contract.status === "ACTIVE" ? "success" : "neutral"}
                      />
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/${tenantId}/contracts/${contract.id}`}
                        className="text-sm text-primary hover:underline"
                      >
                        Ver
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
