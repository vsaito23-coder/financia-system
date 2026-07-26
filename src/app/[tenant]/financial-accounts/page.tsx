import { listFinancialAccounts } from "@/modules/financial-accounts/repository/financial-account.repository";
import { NewFinancialAccountDialog } from "@/modules/financial-accounts/components/new-financial-account-dialog";
import { formatBRL } from "@/shared/money/money";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const KIND_LABELS: Record<string, string> = {
  BANCO: "Banco",
  CAIXA: "Caixa",
  CARTAO: "Cartão",
  APLICACAO: "Aplicação",
};

export default async function FinancialAccountsPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: tenantId } = await params;
  const accounts = await listFinancialAccounts(tenantId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Contas bancárias</h1>
          <p className="text-sm text-muted-foreground">
            Usadas para dar baixa em contas a pagar e a receber.
          </p>
        </div>
        <NewFinancialAccountDialog tenantId={tenantId} />
      </div>

      {accounts.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Nenhuma conta cadastrada ainda.
        </div>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Banco</TableHead>
                <TableHead className="text-right">Saldo inicial</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((account) => (
                <TableRow key={account.id}>
                  <TableCell className="font-medium">{account.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {KIND_LABELS[account.kind]}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {account.bankName || "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {formatBRL(account.openingBalance)}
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
