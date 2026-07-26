import { listChartOfAccounts } from "@/modules/chart-of-accounts/repository/chart-of-account.repository";
import { NewAccountDialog } from "@/modules/chart-of-accounts/components/new-account-dialog";
import { CloneDefaultButton } from "@/modules/chart-of-accounts/components/clone-default-button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const KIND_LABELS: Record<string, string> = {
  RECEITA: "Receita",
  CUSTO_DIRETO: "Custo direto",
  DESPESA_PESSOAL: "Despesa com pessoal",
  DESPESA_ADMINISTRATIVA: "Despesa administrativa",
  DESPESA_COMERCIAL: "Despesa comercial",
  DESPESA_FINANCEIRA: "Despesa financeira",
  TRIBUTO: "Tributo",
  INVESTIMENTO: "Investimento",
};

export default async function ChartOfAccountsPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: tenantId } = await params;
  const accounts = await listChartOfAccounts(tenantId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Plano de contas</h1>
          <p className="text-sm text-muted-foreground">
            Estrutura hierárquica usada nos lançamentos de contas a pagar e a receber.
          </p>
        </div>
        <div className="flex gap-2">
          <CloneDefaultButton tenantId={tenantId} />
          <NewAccountDialog tenantId={tenantId} accounts={accounts} />
        </div>
      </div>

      {accounts.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Nenhuma conta cadastrada. Clone o plano padrão da Evolui ou crie contas manualmente.
        </div>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>Grupo</TableHead>
                <TableHead>Natureza</TableHead>
                <TableHead>Nível</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((account) => {
                const depth = account.code.split(".").length - 1;
                return (
                  <TableRow key={account.id}>
                    <TableCell className="font-mono text-xs">{account.code}</TableCell>
                    <TableCell style={{ paddingLeft: `${depth * 20 + 16}px` }}>
                      {account.level === "SINTETICA" ? (
                        <span className="font-semibold">{account.name}</span>
                      ) : (
                        account.name
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {KIND_LABELS[account.kind]}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{account.nature}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {account.level === "ANALITICA" ? "Analítica" : "Sintética"}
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
