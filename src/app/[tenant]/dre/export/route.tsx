import type { NextRequest } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { getDREForMonth, type DREGroup, type DREMonthResult } from "@/modules/dre/services/dre.service";
import { requireExportAccess } from "@/shared/reports/export-guard";
import { formatBRL } from "@/shared/money/money";
import { GenericTableDocument } from "@/shared/reports/pdf/generic-table-document";

function currentMonth() {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

function groupRows(group: DREGroup, previousGroup: DREGroup): string[][] {
  const rows: string[][] = [[group.label, formatBRL(group.amount), formatBRL(previousGroup.amount)]];
  for (const account of group.accounts) {
    const prevAccount = previousGroup.accounts.find((a) => a.code === account.code);
    rows.push([
      `   ${account.code} ${account.name}`,
      formatBRL(account.amount),
      formatBRL(prevAccount?.amount ?? "0"),
    ]);
  }
  return rows;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ tenant: string }> }
) {
  const { tenant: tenantId } = await params;
  const access = await requireExportAccess(tenantId);
  if (access instanceof Response) return access;

  const sp = request.nextUrl.searchParams;
  const month = sp.get("month") ?? currentMonth();

  const view = await getDREForMonth(tenantId, month);
  const c: DREMonthResult = view.current;
  const p: DREMonthResult = view.previous;

  const rows: string[][] = [
    ...groupRows(c.receita, p.receita),
    ...groupRows(c.custoDireto, p.custoDireto),
    ["= Resultado Bruto", formatBRL(c.resultadoBruto), formatBRL(p.resultadoBruto)],
    ...groupRows(c.pessoal, p.pessoal),
    ...groupRows(c.administrativas, p.administrativas),
    ...groupRows(c.comerciais, p.comerciais),
    ...groupRows(c.financeiras, p.financeiras),
    ["= Despesas Operacionais", formatBRL(c.despesasOperacionais), formatBRL(p.despesasOperacionais)],
    ...groupRows(c.tributos, p.tributos),
    ["= Resultado Operacional", formatBRL(c.resultadoOperacional), formatBRL(p.resultadoOperacional)],
    ...groupRows(c.investimentos, p.investimentos),
  ];

  const buffer = await renderToBuffer(
    <GenericTableDocument
      title="DRE Gerencial"
      subtitle={`${view.monthLabel} — comparativo com ${view.previousMonthLabel}${
        view.isClosed ? " · Mês fechado" : ""
      }`}
      columns={[
        { header: "Conta", width: 50 },
        { header: view.monthLabel, width: 25, align: "right" },
        { header: view.previousMonthLabel, width: 25, align: "right" },
      ]}
      rows={rows}
    />
  );
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="dre-${month}.pdf"`,
    },
  });
}
