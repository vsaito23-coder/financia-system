import type { NextRequest } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { getCashFlowView, type CashFlowGranularity } from "@/modules/cash-flow/services/cash-flow.service";
import { requireExportAccess } from "@/shared/reports/export-guard";
import { formatBRL } from "@/shared/money/money";
import { GenericTableDocument } from "@/shared/reports/pdf/generic-table-document";

function currentMonth() {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

function currentYear() {
  return String(new Date().getUTCFullYear());
}

const VALID_GRANULARITIES: CashFlowGranularity[] = ["dia", "semana", "mes", "ano"];
const GRANULARITY_LABELS: Record<CashFlowGranularity, string> = {
  dia: "Diário",
  semana: "Semanal",
  mes: "Mensal",
  ano: "Anual",
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ tenant: string }> }
) {
  const { tenant: tenantId } = await params;
  const access = await requireExportAccess(tenantId);
  if (access instanceof Response) return access;

  const sp = request.nextUrl.searchParams;
  const granularity: CashFlowGranularity = VALID_GRANULARITIES.includes(
    sp.get("granularity") as CashFlowGranularity
  )
    ? (sp.get("granularity") as CashFlowGranularity)
    : "mes";
  const month = sp.get("month") ?? currentMonth();
  const year = sp.get("year") ?? currentYear();

  const view = await getCashFlowView(tenantId, { granularity, month, year });

  const summaryCards = [
    { label: "Saldo inicial", value: formatBRL(view.saldoInicialRealizado) },
    { label: "Entradas realizado", value: formatBRL(view.totalEntradaRealizada) },
    { label: "Saídas realizado", value: formatBRL(view.totalSaidaRealizada) },
    { label: "Saldo final realizado", value: formatBRL(view.saldoFinalRealizado) },
    { label: "Saldo final previsto", value: formatBRL(view.saldoFinalProjetado) },
  ];

  const rows: string[][] = [
    [
      "Saldo inicial",
      "—",
      "—",
      formatBRL(view.saldoInicialRealizado),
      "—",
      "—",
      formatBRL(view.saldoInicialProjetado),
    ],
    ...view.rows.map((r) => [
      r.label,
      formatBRL(r.entradaRealizada),
      formatBRL(r.saidaRealizada),
      formatBRL(r.saldoRealizado),
      formatBRL(r.entradaPrevista),
      formatBRL(r.saidaPrevista),
      formatBRL(r.saldoProjetado),
    ]),
  ];

  const periodLabel = granularity === "mes" || granularity === "ano" ? year : month;

  const buffer = await renderToBuffer(
    <GenericTableDocument
      title="Fluxo de Caixa"
      subtitle={`${GRANULARITY_LABELS[granularity]} — ${periodLabel}`}
      summaryCards={summaryCards}
      landscape
      columns={[
        { header: "Período", width: 18 },
        { header: "Entrada real.", width: 13, align: "right" },
        { header: "Saída real.", width: 13, align: "right" },
        { header: "Saldo real.", width: 14, align: "right" },
        { header: "Entrada prev.", width: 13, align: "right" },
        { header: "Saída prev.", width: 13, align: "right" },
        { header: "Saldo projetado", width: 16, align: "right" },
      ]}
      rows={rows}
    />
  );
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="fluxo-de-caixa-${periodLabel}.pdf"`,
    },
  });
}
