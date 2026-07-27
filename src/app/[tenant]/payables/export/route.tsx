import type { NextRequest } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { getPayablesPeriodView } from "@/modules/payables/services/payable-period.service";
import { requireExportAccess } from "@/shared/reports/export-guard";
import { formatBRL, subtractMoney } from "@/shared/money/money";
import { formatDateBR, monthLabelBR } from "@/shared/date/format";
import { GenericTableDocument } from "@/shared/reports/pdf/generic-table-document";
import { buildSimpleWorkbook } from "@/shared/reports/excel/build-workbook";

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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ tenant: string }> }
) {
  const { tenant: tenantId } = await params;
  const access = await requireExportAccess(tenantId);
  if (access instanceof Response) return access;

  const sp = request.nextUrl.searchParams;
  const format = sp.get("format") === "xlsx" ? "xlsx" : "pdf";
  const month = sp.get("month") ?? currentMonth();
  const search = sp.get("q") ?? "";

  const view = await getPayablesPeriodView(tenantId, { month, search, page: 1, pageSize: 100000 });

  const rows = view.rows.map((installment) => {
    const balance = subtractMoney(installment.netAmount, installment.paidAmount);
    const lastPayment = installment.payments[0];
    return {
      competencia: formatDateBR(installment.payable.competenceDate),
      vencimento: formatDateBR(installment.dueDate),
      pagamento: lastPayment ? formatDateBR(lastPayment.paidAt) : "—",
      fornecedor: installment.payable.supplier.name,
      descricao: installment.payable.description,
      parcela: installment.number,
      valor: formatBRL(installment.netAmount),
      emAberto: formatBRL(balance),
      situacao: INSTALLMENT_STATUS_LABELS[installment.status] ?? installment.status,
    };
  });

  const summaryCards = [
    { label: "Vencidos", value: formatBRL(view.summary.overdue) },
    { label: "Vencem hoje", value: formatBRL(view.summary.dueToday) },
    { label: "A vencer", value: formatBRL(view.summary.upcoming) },
    { label: "Pagos", value: formatBRL(view.summary.settled) },
    { label: "Total do período", value: formatBRL(view.summary.total) },
  ];

  if (format === "xlsx") {
    const buffer = await buildSimpleWorkbook({
      sheetName: "Contas a pagar",
      columns: [
        { header: "Competência", key: "competencia", width: 14 },
        { header: "Vencimento", key: "vencimento", width: 14 },
        { header: "Pagamento", key: "pagamento", width: 14 },
        { header: "Fornecedor", key: "fornecedor", width: 28 },
        { header: "Descrição", key: "descricao", width: 32 },
        { header: "Parcela", key: "parcela", width: 10 },
        { header: "Valor (R$)", key: "valor", width: 16 },
        { header: "Em aberto (R$)", key: "emAberto", width: 16 },
        { header: "Situação", key: "situacao", width: 16 },
      ],
      rows,
    });
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="contas-a-pagar-${month}.xlsx"`,
      },
    });
  }

  const buffer = await renderToBuffer(
    <GenericTableDocument
      title="Contas a pagar"
      subtitle={`Vencimento — ${monthLabelBR(month)}`}
      summaryCards={summaryCards}
      landscape
      columns={[
        { header: "Venc.", width: 8 },
        { header: "Pagto.", width: 8 },
        { header: "Fornecedor", width: 18 },
        { header: "Descrição", width: 24 },
        { header: "Parc.", width: 6 },
        { header: "Valor (R$)", width: 12, align: "right" },
        { header: "Em aberto (R$)", width: 12, align: "right" },
        { header: "Situação", width: 12 },
      ]}
      rows={rows.map((r) => [
        r.vencimento,
        r.pagamento,
        r.fornecedor,
        r.descricao,
        String(r.parcela),
        r.valor,
        r.emAberto,
        r.situacao,
      ])}
    />
  );
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="contas-a-pagar-${month}.pdf"`,
    },
  });
}
