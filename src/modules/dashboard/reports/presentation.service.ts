import PptxGenJS from "pptxgenjs";
import { getTenantById } from "@/modules/tenants/repository/tenant.repository";
import { getDREForMonth } from "@/modules/dre/services/dre.service";
import { getCashFlowView } from "@/modules/cash-flow/services/cash-flow.service";
import { getSummaryCards } from "@/modules/dashboard/services/dashboard.service";
import { formatBRL } from "@/shared/money/money";
import { toDecimal } from "@/shared/money/money";

const BRAND = "0F3D3E";
const BRAND_LIGHT = "E8F0EF";

/** Apresentação por período: capa, resumo do DRE, fluxo de caixa e indicadores do dashboard. */
export async function buildPresentationBuffer(tenantId: string, month: string): Promise<Buffer> {
  const [tenant, dre, cashFlow, summary] = await Promise.all([
    getTenantById(tenantId),
    getDREForMonth(tenantId, month),
    getCashFlowView(tenantId, { granularity: "semana", month, year: month.slice(0, 4) }),
    getSummaryCards(tenantId),
  ]);

  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: "EVOLUI", width: 10, height: 5.63 });
  pptx.layout = "EVOLUI";

  // Slide 1 — Capa
  const cover = pptx.addSlide();
  cover.background = { color: BRAND };
  cover.addText("Evolui Finance", {
    x: 0.6,
    y: 0.5,
    fontSize: 14,
    color: "FFFFFF",
    bold: true,
  });
  cover.addText(tenant?.name ?? "Cliente", {
    x: 0.6,
    y: 2.1,
    fontSize: 32,
    color: "FFFFFF",
    bold: true,
  });
  cover.addText("Apresentação financeira", {
    x: 0.6,
    y: 2.9,
    fontSize: 18,
    color: BRAND_LIGHT,
  });
  cover.addText(dre.monthLabel, {
    x: 0.6,
    y: 3.4,
    fontSize: 16,
    color: BRAND_LIGHT,
  });

  // Slide 2 — Resumo do DRE
  const dreSlide = pptx.addSlide();
  dreSlide.addText("Resumo do DRE Gerencial", { x: 0.4, y: 0.3, fontSize: 20, bold: true, color: BRAND });
  dreSlide.addText(`${dre.monthLabel} x ${dre.previousMonthLabel}`, {
    x: 0.4,
    y: 0.85,
    fontSize: 12,
    color: "666666",
  });

  const headerCellOpts = { bold: true, color: "FFFFFF", fill: { color: BRAND }, fontSize: 12 };
  const dreDataRows: [string, string, string][] = [
    ["Receitas", formatBRL(dre.current.receita.amount), formatBRL(dre.previous.receita.amount)],
    ["Custos diretos", formatBRL(dre.current.custoDireto.amount), formatBRL(dre.previous.custoDireto.amount)],
    ["Resultado bruto", formatBRL(dre.current.resultadoBruto), formatBRL(dre.previous.resultadoBruto)],
    [
      "Despesas operacionais",
      formatBRL(dre.current.despesasOperacionais),
      formatBRL(dre.previous.despesasOperacionais),
    ],
    [
      "Resultado operacional",
      formatBRL(dre.current.resultadoOperacional),
      formatBRL(dre.previous.resultadoOperacional),
    ],
  ];

  const dreRows: PptxGenJS.TableRow[] = [
    [
      { text: "Linha", options: { ...headerCellOpts, align: "left" } },
      { text: dre.monthLabel, options: { ...headerCellOpts, align: "right" } },
      { text: dre.previousMonthLabel, options: { ...headerCellOpts, align: "right" } },
    ],
    ...dreDataRows.map(
      ([label, current, previous]): PptxGenJS.TableRow => [
        { text: label, options: { align: "left", fontSize: 12 } },
        { text: current, options: { align: "right", fontSize: 12 } },
        { text: previous, options: { align: "right", fontSize: 12 } },
      ]
    ),
  ];

  dreSlide.addTable(dreRows, {
    x: 0.4,
    y: 1.3,
    w: 9.2,
    colW: [4.4, 2.4, 2.4],
    border: { type: "solid", color: "DDDDDD", pt: 0.5 },
    autoPage: false,
  });

  // Slide 3 — Fluxo de caixa (gráfico)
  const cashSlide = pptx.addSlide();
  cashSlide.addText("Fluxo de Caixa", { x: 0.4, y: 0.3, fontSize: 20, bold: true, color: BRAND });
  cashSlide.addText(`Semanas de ${dre.monthLabel}`, { x: 0.4, y: 0.85, fontSize: 12, color: "666666" });

  cashSlide.addChart(
    pptx.ChartType.bar,
    [
      {
        name: "Entradas realizadas",
        labels: cashFlow.rows.map((r) => r.label),
        values: cashFlow.rows.map((r) => toDecimal(r.entradaRealizada).toNumber()),
      },
      {
        name: "Saídas realizadas",
        labels: cashFlow.rows.map((r) => r.label),
        values: cashFlow.rows.map((r) => toDecimal(r.saidaRealizada).toNumber()),
      },
    ],
    {
      x: 0.4,
      y: 1.3,
      w: 9.2,
      h: 3.9,
      barGrouping: "clustered",
      showLegend: true,
      legendPos: "b",
      chartColors: ["1F8A70", "C0392B"],
      showValAxisTitle: false,
      catAxisLabelColor: "666666",
    }
  );

  // Slide 4 — Indicadores do dashboard
  const kpiSlide = pptx.addSlide();
  kpiSlide.addText("Indicadores", { x: 0.4, y: 0.3, fontSize: 20, bold: true, color: BRAND });
  kpiSlide.addText(dre.monthLabel, { x: 0.4, y: 0.85, fontSize: 12, color: "666666" });

  const kpis: { label: string; value: string }[] = [
    { label: "Em aberto a pagar", value: formatBRL(summary.openPayablesTotal) },
    { label: "Em aberto a receber", value: formatBRL(summary.openReceivablesTotal) },
    { label: "Saldo em contas", value: formatBRL(summary.accountsBalance) },
    { label: "Pago no mês", value: formatBRL(summary.paidThisMonth) },
    { label: "Recebido no mês", value: formatBRL(summary.receivedThisMonth) },
  ];

  kpis.forEach((kpi, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 0.4 + col * 3.1;
    const y = 1.4 + row * 1.6;
    kpiSlide.addShape(pptx.ShapeType.roundRect, {
      x,
      y,
      w: 2.8,
      h: 1.3,
      fill: { color: BRAND_LIGHT },
      line: { color: "DDDDDD", width: 0.5 },
      rectRadius: 0.08,
    });
    kpiSlide.addText(kpi.label, { x: x + 0.15, y: y + 0.12, w: 2.5, fontSize: 10, color: "555555" });
    kpiSlide.addText(kpi.value, {
      x: x + 0.15,
      y: y + 0.5,
      w: 2.5,
      fontSize: 16,
      bold: true,
      color: BRAND,
    });
  });

  const output = await pptx.write({ outputType: "nodebuffer" });
  return output as Buffer;
}
