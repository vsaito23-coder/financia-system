import "dotenv/config";
import { prisma } from "@/shared/db/prisma";
import { createPayable, settlePayableInstallment } from "@/modules/payables/services/payable.service";
import { createReceivable, settleReceivableInstallment } from "@/modules/receivables/services/receivable.service";
import { cloneDefaultChartOfAccounts } from "@/modules/chart-of-accounts/services/chart-of-account.service";
import { createRepasseRule } from "@/modules/repasses/services/repasse.service";
import { answerQuestion, updateDiagnosticFicha } from "@/modules/diagnostics/services/diagnostic.service";
import { toDecimal } from "@/shared/money/money";

const BARROS_ID = "cmrqqh17l0000lchzt4btyxna";
const SILVA_ID = "cmrqsn85l001qlchzu2u6jxlt";

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function pick<T>(arr: T[]): T {
  return arr[randomInt(0, arr.length - 1)];
}
function monthsAgo(n: number, dayOfMonth: number) {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - n);
  d.setUTCDate(dayOfMonth);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

// ---------- Diagnóstico ----------

async function completeDiagnostic(tenantId: string, letters: string[], ficha: Record<string, unknown>) {
  const diagnostic = await prisma.diagnostic.findFirstOrThrow({ where: { tenantId } });
  for (let n = 1; n <= 20; n++) {
    await answerQuestion(diagnostic.id, n, letters[n - 1]);
  }
  await updateDiagnosticFicha(diagnostic.id, ficha as never);
  console.log(`Diagnóstico completo para tenant ${tenantId}: ${diagnostic.projectNumber}`);
}

// ---------- Barros & Associados: completar diagnóstico + repasses extras ----------

async function enrichBarros() {
  console.log("== Barros & Associados: completando diagnóstico ==");
  // Perfil crítico: predominância de C/D (mantém coerência com o maturityLevel já parcialmente calculado).
  const letters = [
    "C", "D", "C", "D", "C", "D", "C", "C", "D", "C",
    "B", "C", "D", "C", "C", "D", "C", "B", "D", "C",
  ];
  await completeDiagnostic(BARROS_ID, letters, {
    razaoSocial: "Barros & Associados Advocacia Ltda.",
    document: "12.345.678/0001-90",
    responsavel: "Dr. Ricardo Barros",
    segmento: "Direito Trabalhista e Cível",
    faturamentoMedioMensal: "48000",
    numeroFuncionarios: 8,
    tempoEmpresa: "6 anos",
    cidadeEstado: "São Paulo/SP",
    email: "contato@barrosassociados.adv.br",
    whatsapp: "(11) 98888-1234",
    consultor: "Analista Financeiro",
    phase: "ANALISE",
    paymentConfirmed: true,
    docsReceived: "SIM",
    analysisStatus: "CONCLUIDA",
  });

  console.log("== Barros & Associados: criando regras de repasse adicionais ==");
  const company = await prisma.company.findFirstOrThrow({ where: { tenantId: BARROS_ID } });
  const financialAccount = await prisma.financialAccount.findFirstOrThrow({ where: { tenantId: BARROS_ID } });
  const user = await prisma.user.findFirstOrThrow({ where: { email: "analista@evoluifinance.com.br" } });
  const correspondents = await prisma.supplier.findMany({
    where: { tenantId: BARROS_ID, name: { contains: "correspondente" } },
  });
  const customers = await prisma.customer.findMany({ where: { tenantId: BARROS_ID } });
  const revenueAccounts = await prisma.chartOfAccount.findMany({
    where: { tenantId: BARROS_ID, level: "ANALITICA", kind: "RECEITA" },
  });

  if (correspondents.length > 0) {
    for (let i = 0; i < 2; i++) {
      const receivable = await createReceivable({
        tenantId: BARROS_ID,
        companyId: company.id,
        customerId: pick(customers).id,
        description: "Honorários com repasse a correspondente",
        competenceDate: monthsAgo(1, 5),
        chartOfAccountId: pick(revenueAccounts).id,
        totalAmount: toDecimal(randomInt(2000, 6000)),
        installmentsCount: 1,
        firstDueDate: monthsAgo(0, randomInt(5, 20)),
        createdById: user.id,
      });
      await createRepasseRule({
        tenantId: BARROS_ID,
        receivableId: receivable.id,
        supplierId: pick(correspondents).id,
        basis: "PERCENT_RECEIVED",
        percent: "30",
      });
      const installment = await prisma.receivableInstallment.findFirstOrThrow({
        where: { receivableId: receivable.id },
      });
      await settleReceivableInstallment({
        installmentId: installment.id,
        amount: toDecimal(installment.netAmount),
        financialAccountId: financialAccount.id,
        paymentMethod: "PIX",
        receivedAt: new Date(),
        createdById: user.id,
      });
      console.log(`  Repasse rule + provisão gerada para receivable ${receivable.id}`);
    }
  }
}

// ---------- Silva & Costa Advogados: popular do zero ----------

async function setupSilva() {
  console.log("== Silva & Costa Advogados: clonando plano de contas ==");
  const existingAccounts = await prisma.chartOfAccount.count({ where: { tenantId: SILVA_ID } });
  if (existingAccounts === 0) {
    await cloneDefaultChartOfAccounts(SILVA_ID);
  } else {
    console.log("  já existe, pulando");
  }

  const company = await prisma.company.findFirstOrThrow({ where: { tenantId: SILVA_ID } });
  const user = await prisma.user.findFirstOrThrow({ where: { email: "analista@evoluifinance.com.br" } });

  console.log("== Silva & Costa Advogados: conta bancária ==");
  const financialAccount = await prisma.financialAccount.create({
    data: {
      tenantId: SILVA_ID,
      companyId: company.id,
      name: "Conta Corrente Principal",
      kind: "BANCO",
      bankName: "Banco do Brasil",
      agency: "1234-5",
      accountNumber: "98765-4",
      openingBalance: toDecimal(15000),
      openingDate: monthsAgo(8, 1),
    },
  });

  console.log("== Silva & Costa Advogados: clientes e fornecedores ==");
  const customersData = [
    { name: "Marcos Andrade", document: "222.333.444-55" },
    { name: "Juliana Prado", document: "333.444.555-66" },
    { name: "Construtora Horizonte Ltda.", document: "44.555.666/0001-77" },
  ];
  const suppliersData = [
    { name: "Imobiliária Central (locação)", document: "55.666.777/0001-88" },
    { name: "Dr. Paulo Nogueira (correspondente)", document: "666.777.888-99" },
    { name: "Contabilidade Silva & Cia", document: "77.888.999/0001-00" },
  ];
  const customers = [];
  for (const c of customersData) {
    customers.push(await prisma.customer.create({ data: { tenantId: SILVA_ID, personType: c.document.includes("/") ? "PJ" : "PF", name: c.name, document: c.document } }));
  }
  const suppliers = [];
  for (const s of suppliersData) {
    suppliers.push(await prisma.supplier.create({ data: { tenantId: SILVA_ID, name: s.name, document: s.document } }));
  }

  const accounts = await prisma.chartOfAccount.findMany({ where: { tenantId: SILVA_ID, level: "ANALITICA" } });
  const revenueAccounts = accounts.filter((a) => a.kind === "RECEITA");
  const expenseAccounts = accounts.filter((a) => a.kind !== "RECEITA");
  const correspondent = suppliers.find((s) => s.name.includes("correspondente"))!;

  console.log("== Silva & Costa Advogados: 16 contas a pagar ==");
  for (let i = 0; i < 16; i++) {
    const monthOffset = randomInt(0, 6);
    const competenceDate = monthsAgo(monthOffset, randomInt(1, 25));
    const installmentsCount = pick([1, 1, 1, 2, 3]);
    const totalAmount = toDecimal(randomInt(200, 4200));
    const firstDueDate = new Date(competenceDate);
    firstDueDate.setUTCDate(firstDueDate.getUTCDate() + randomInt(3, 10));

    const payable = await createPayable({
      tenantId: SILVA_ID,
      companyId: company.id,
      supplierId: pick(suppliers).id,
      description: pick([
        "Aluguel do escritório",
        "Sistema de gestão jurídica",
        "Material de escritório",
        "Marketing e divulgação",
        "Pró-labore dos sócios",
        "Impostos municipais",
        "Custas processuais",
        "Honorários de correspondente",
        "Conta de energia e internet",
        "Serviço de contabilidade",
      ]),
      competenceDate,
      chartOfAccountId: pick(expenseAccounts).id,
      totalAmount,
      installmentsCount,
      firstDueDate,
      createdById: user.id,
    });

    const outcome = Math.random();
    const installments = await prisma.payableInstallment.findMany({ where: { payableId: payable.id } });
    if (outcome < 0.5) {
      for (const inst of installments) {
        const paidAt = new Date(inst.dueDate);
        paidAt.setUTCDate(paidAt.getUTCDate() + randomInt(-2, 3));
        await settlePayableInstallment({
          installmentId: inst.id,
          amount: toDecimal(inst.netAmount),
          financialAccountId: financialAccount.id,
          paymentMethod: pick(["PIX", "TED", "BOLETO", "CARTAO"]),
          paidAt,
          createdById: user.id,
        });
      }
    } else if (outcome < 0.68) {
      const first = installments[0];
      await settlePayableInstallment({
        installmentId: first.id,
        amount: toDecimal(first.netAmount).mul(0.4),
        financialAccountId: financialAccount.id,
        paymentMethod: pick(["PIX", "TED"]),
        paidAt: new Date(),
        createdById: user.id,
      });
    }
  }

  console.log("== Silva & Costa Advogados: 16 contas a receber (+ 2 com repasse) ==");
  for (let i = 0; i < 16; i++) {
    const monthOffset = randomInt(0, 6);
    const competenceDate = monthsAgo(monthOffset, randomInt(1, 25));
    const installmentsCount = pick([1, 1, 2, 2, 3]);
    const totalAmount = toDecimal(randomInt(900, 8500));
    const firstDueDate = new Date(competenceDate);
    firstDueDate.setUTCDate(firstDueDate.getUTCDate() + randomInt(5, 15));
    const withRepasse = i < 2;

    const receivable = await createReceivable({
      tenantId: SILVA_ID,
      companyId: company.id,
      customerId: pick(customers).id,
      description: withRepasse
        ? "Honorários com repasse a correspondente"
        : pick([
            "Honorários contratuais",
            "Honorários de êxito",
            "Consultoria jurídica mensal",
            "Parcela de contrato de honorários",
            "Reembolso de despesas processuais",
          ]),
      competenceDate,
      chartOfAccountId: pick(revenueAccounts).id,
      totalAmount,
      installmentsCount: withRepasse ? 1 : installmentsCount,
      firstDueDate,
      createdById: user.id,
    });

    if (withRepasse) {
      await createRepasseRule({
        tenantId: SILVA_ID,
        receivableId: receivable.id,
        supplierId: correspondent.id,
        basis: "PERCENT_RECEIVED",
        percent: "25",
      });
    }

    const outcome = withRepasse ? 0 : Math.random();
    const installments = await prisma.receivableInstallment.findMany({ where: { receivableId: receivable.id } });
    if (outcome < 0.45) {
      for (const inst of installments) {
        const receivedAt = new Date(inst.dueDate);
        receivedAt.setUTCDate(receivedAt.getUTCDate() + randomInt(-2, 5));
        await settleReceivableInstallment({
          installmentId: inst.id,
          amount: toDecimal(inst.netAmount),
          financialAccountId: financialAccount.id,
          paymentMethod: pick(["PIX", "TED", "BOLETO"]),
          receivedAt,
          createdById: user.id,
        });
      }
    } else if (outcome < 0.62) {
      const first = installments[0];
      await settleReceivableInstallment({
        installmentId: first.id,
        amount: toDecimal(first.netAmount).mul(0.5),
        financialAccountId: financialAccount.id,
        paymentMethod: pick(["PIX", "TED"]),
        receivedAt: new Date(),
        createdById: user.id,
      });
    }
  }

  console.log("== Silva & Costa Advogados: completando diagnóstico (perfil saudável) ==");
  const letters = [
    "A", "B", "A", "A", "B", "A", "B", "A", "B", "A",
    "A", "B", "A", "B", "A", "A", "B", "A", "B", "A",
  ];
  await completeDiagnostic(SILVA_ID, letters, {
    razaoSocial: "Silva & Costa Advogados Associados",
    document: "98.765.432/0001-10",
    responsavel: "Dra. Beatriz Silva",
    segmento: "Direito Empresarial e Imobiliário",
    faturamentoMedioMensal: "72000",
    numeroFuncionarios: 12,
    tempoEmpresa: "11 anos",
    cidadeEstado: "Rio de Janeiro/RJ",
    email: "contato@silvacosta.adv.br",
    whatsapp: "(21) 97777-5678",
    consultor: "Analista Financeiro",
    phase: "ANALISE",
    paymentConfirmed: true,
    docsReceived: "SIM",
    analysisStatus: "CONCLUIDA",
  });
}

async function main() {
  await setupSilva();
  console.log("Concluído.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
