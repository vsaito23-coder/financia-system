import { listRepasseRules, listReceivablesWithoutRule } from "@/modules/repasses/repository/repasse.repository";
import { listSuppliers } from "@/modules/suppliers/repository/supplier.repository";
import { NewRepasseRuleDialog } from "@/modules/repasses/components/new-repasse-rule-dialog";
import { GeneratePayableButton } from "@/modules/repasses/components/generate-payable-button";
import { formatBRL } from "@/shared/money/money";
import { Badge } from "@/components/ui/badge";

const PROVISION_STATUS_LABELS: Record<string, string> = {
  PROVISIONED: "Provisionado",
  PAYABLE_GENERATED: "Conta a pagar gerada",
  PAID: "Pago",
};

export default async function RepassesPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: tenantId } = await params;
  const [rules, receivables, suppliers] = await Promise.all([
    listRepasseRules(tenantId),
    listReceivablesWithoutRule(tenantId),
    listSuppliers(tenantId),
  ]);

  const receivableOptions = receivables.map((r) => ({
    id: r.id,
    label: `${r.description} — ${r.customer.name}`,
  }));
  const supplierOptions = suppliers.map((s) => ({ id: s.id, label: s.name }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Repasses</h1>
          <p className="text-sm text-muted-foreground">
            Regras de repasse a advogados parceiros/correspondentes e provisões geradas a partir
            de recebimentos.
          </p>
        </div>
        <NewRepasseRuleDialog
          tenantId={tenantId}
          receivables={receivableOptions}
          suppliers={supplierOptions}
        />
      </div>

      {rules.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Nenhuma regra de repasse cadastrada ainda.
        </div>
      ) : (
        <div className="space-y-4">
          {rules.map((rule) => (
            <div key={rule.id} className="rounded-lg border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
                <div>
                  <p className="font-medium">{rule.supplier.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {rule.receivable.description} ·{" "}
                    {rule.basis === "PERCENT_RECEIVED"
                      ? `${rule.percent}% do valor recebido`
                      : `${formatBRL(rule.fixedAmount ?? 0)} fixo`}
                  </p>
                </div>
              </div>
              {rule.provisions.length === 0 ? (
                <p className="px-4 py-3 text-sm text-muted-foreground">
                  Nenhuma provisão ainda — será gerada automaticamente no próximo recebimento
                  dessa conta.
                </p>
              ) : (
                <div className="divide-y">
                  {rule.provisions.map((provision) => (
                    <div
                      key={provision.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm"
                    >
                      <span className="text-muted-foreground">
                        Base: {formatBRL(provision.baseAmount)}
                      </span>
                      <span className="font-mono">{formatBRL(provision.calculatedAmount)}</span>
                      <Badge variant="outline">{PROVISION_STATUS_LABELS[provision.status]}</Badge>
                      {provision.status === "PROVISIONED" && (
                        <GeneratePayableButton tenantId={tenantId} provisionId={provision.id} />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
