import Link from "next/link";
import { listDiagnostics } from "@/modules/diagnostics/repository/diagnostic.repository";
import { NewDiagnosticButton } from "@/modules/diagnostics/components/new-diagnostic-button";
import { Badge } from "@/components/ui/badge";

const PHASE_LABELS: Record<string, string> = {
  ONBOARDING: "Onboarding",
  DIAGNOSTICO: "Diagnóstico",
  ANALISE: "Análise",
  PROPOSTA: "Proposta",
  FECHAMENTO: "Fechamento",
};

export default async function DiagnosticsPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: tenantId } = await params;
  const diagnostics = await listDiagnostics(tenantId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Diagnóstico financeiro</h1>
          <p className="text-sm text-muted-foreground">Raio-X Financeiro aplicado ao cliente.</p>
        </div>
        <NewDiagnosticButton tenantId={tenantId} />
      </div>

      {diagnostics.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Nenhum diagnóstico aplicado ainda.
        </div>
      ) : (
        <ul className="divide-y rounded-lg border">
          {diagnostics.map((d) => (
            <li key={d.id}>
              <Link
                href={`/${tenantId}/diagnostics/${d.id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-accent"
              >
                <div>
                  <p className="font-medium">{d.razaoSocial || "Diagnóstico sem nome"}</p>
                  <p className="text-xs text-muted-foreground">{d.projectNumber}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="outline">{PHASE_LABELS[d.phase]}</Badge>
                  <span className="font-mono text-sm">
                    {Number(d.overallIndex) > 0
                      ? `${Math.round(Number(d.overallIndex) * 100)}%`
                      : "—"}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
