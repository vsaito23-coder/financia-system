import Link from "next/link";
import { notFound } from "next/navigation";
import { getContractById } from "@/modules/contracts/repository/contract.repository";
import { CancelContractButton } from "@/modules/contracts/components/cancel-contract-button";
import { StatusBadge, receivableInstallmentTone } from "@/shared/components/status-badge";
import { formatBRL, subtractMoney } from "@/shared/money/money";
import { formatDateBR } from "@/shared/date/format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const LAUNCH_TYPE_LABELS: Record<string, string> = {
  UNICO: "Único",
  PARCELADO: "Parcelado",
  RECORRENTE: "Mensal recorrente",
};

const INSTALLMENT_STATUS_LABELS: Record<string, string> = {
  PENDING: "Em aberto",
  PARTIALLY_RECEIVED: "Recebido parcial",
  RECEIVED: "Recebido",
  OVERDUE: "Vencido",
  CANCELED: "Cancelado",
};

export default async function ContractDetailPage({
  params,
}: {
  params: Promise<{ tenant: string; contractId: string }>;
}) {
  const { tenant: tenantId, contractId } = await params;
  const contract = await getContractById(contractId);
  if (!contract || contract.tenantId !== tenantId) notFound();

  const installments = contract.receivable?.installments ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href={`/${tenantId}/contracts`}
            className="text-xs text-muted-foreground hover:underline"
          >
            ← Todos os contratos
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">
            Contrato {contract.contractNumber}
          </h1>
          <p className="text-sm text-muted-foreground">{contract.description}</p>
        </div>
        {contract.status === "ACTIVE" && (
          <CancelContractButton tenantId={tenantId} contractId={contract.id} />
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Cliente</p>
          <p className="text-sm font-semibold">{contract.customer.name}</p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Tipo de cobrança</p>
          <p className="text-sm font-semibold">{LAUNCH_TYPE_LABELS[contract.launchType]}</p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Assinatura</p>
          <p className="text-sm font-semibold">{formatDateBR(contract.signedAt)}</p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Status</p>
          <StatusBadge
            label={contract.status === "ACTIVE" ? "Ativo" : "Cancelado"}
            tone={contract.status === "ACTIVE" ? "success" : "neutral"}
          />
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-lg font-semibold tracking-tight">
          Conta a receber gerada automaticamente
        </h2>
        {installments.length === 0 ? (
          <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            Nenhuma parcela gerada.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Parcela</TableHead>
                  <TableHead>Vencimento</TableHead>
                  <TableHead className="text-right">Valor (R$)</TableHead>
                  <TableHead className="text-right">Em aberto (R$)</TableHead>
                  <TableHead>Situação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {installments.map((installment) => {
                  const balance = subtractMoney(installment.netAmount, installment.receivedAmount);
                  return (
                    <TableRow key={installment.id}>
                      <TableCell>{installment.number}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDateBR(installment.dueDate)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatBRL(installment.netAmount)}
                      </TableCell>
                      <TableCell className="text-right font-mono">{formatBRL(balance)}</TableCell>
                      <TableCell>
                        <StatusBadge
                          label={INSTALLMENT_STATUS_LABELS[installment.status]}
                          tone={receivableInstallmentTone(installment.status)}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
