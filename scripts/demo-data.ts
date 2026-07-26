import "dotenv/config";
import { prisma } from "@/shared/db/prisma";
import { createPayable, settlePayableInstallment } from "@/modules/payables/services/payable.service";
import { createReceivable, settleReceivableInstallment } from "@/modules/receivables/services/receivable.service";
import { toDecimal } from "@/shared/money/money";

const TENANT_ID = "cmrqqh17l0000lchzt4btyxna"; // Barros & Associados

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

async function ensureExtraCustomers() {
  const names = [
    { name: "Carlos Mendes", document: "111.222.333-44" },
    { name: "Fernanda Oliveira", document: "555.666.777-88" },
  ];
  const created = [];
  for (const n of names) {
    const existing = await prisma.customer.findFirst({ where: { tenantId: TENANT_ID, document: n.document } });
    if (existing) {
      created.push(existing);
      continue;
    }
    created.push(
      await prisma.customer.create({
        data: { tenantId: TENANT_ID, personType: "PF", name: n.name, document: n.document },
      })
    );
  }
  return created;
}

async function ensureExtraSuppliers() {
  const names = [
    { name: "Escritório de Contabilidade ABC", document: "22.333.444/0001-55" },
    { name: "Dra. Camila Reis (correspondente)", document: "999.888.777-66" },
  ];
  const created = [];
  for (const n of names) {
    const existing = await prisma.supplier.findFirst({ where: { tenantId: TENANT_ID, document: n.document } });
    if (existing) {
      created.push(existing);
      continue;
    }
    created.push(
      await prisma.supplier.create({ data: { tenantId: TENANT_ID, name: n.name, document: n.document } })
    );
  }
  return created;
}

async function main() {
  const company = await prisma.company.findFirstOrThrow({ where: { tenantId: TENANT_ID } });
  const financialAccount = await prisma.financialAccount.findFirstOrThrow({ where: { tenantId: TENANT_ID } });
  const user = await prisma.user.findFirstOrThrow({ where: { email: "analista@evoluifinance.com.br" } });

  const existingCustomers = await prisma.customer.findMany({ where: { tenantId: TENANT_ID } });
  const existingSuppliers = await prisma.supplier.findMany({ where: { tenantId: TENANT_ID } });
  const customers = [...existingCustomers, ...(await ensureExtraCustomers())];
  const suppliers = [...existingSuppliers, ...(await ensureExtraSuppliers())];

  const accounts = await prisma.chartOfAccount.findMany({
    where: { tenantId: TENANT_ID, level: "ANALITICA" },
  });
  const revenueAccounts = accounts.filter((a) => a.kind === "RECEITA");
  const expenseAccounts = accounts.filter((a) => a.kind !== "RECEITA");

  console.log(`Gerando 20 contas a pagar para ${TENANT_ID}...`);
  for (let i = 0; i < 20; i++) {
    const monthOffset = randomInt(0, 5);
    const competenceDate = monthsAgo(monthOffset, randomInt(1, 25));
    const installmentsCount = pick([1, 1, 1, 2, 3]);
    const totalAmount = toDecimal(randomInt(150, 3200));
    const firstDueDate = new Date(competenceDate);
    firstDueDate.setUTCDate(firstDueDate.getUTCDate() + randomInt(3, 10));

    const payable = await createPayable({
      tenantId: TENANT_ID,
      companyId: company.id,
      supplierId: pick(suppliers).id,
      description: pick([
        "Aluguel do escritório",
        "Software de gestão jurídica",
        "Material de escritório",
        "Marketing e divulgação",
        "Pró-labore dos sócios",
        "Impostos municipais",
        "Custas processuais",
        "Honorários de correspondente",
        "Conta de energia",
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
    if (outcome < 0.45) {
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
    } else if (outcome < 0.65) {
      const first = installments[0];
      const partial = toDecimal(first.netAmount).mul(0.4);
      await settlePayableInstallment({
        installmentId: first.id,
        amount: partial,
        financialAccountId: financialAccount.id,
        paymentMethod: pick(["PIX", "TED"]),
        paidAt: new Date(),
        createdById: user.id,
      });
    }
  }

  console.log(`Gerando 20 contas a receber para ${TENANT_ID}...`);
  for (let i = 0; i < 20; i++) {
    const monthOffset = randomInt(0, 5);
    const competenceDate = monthsAgo(monthOffset, randomInt(1, 25));
    const installmentsCount = pick([1, 1, 2, 2, 3]);
    const totalAmount = toDecimal(randomInt(800, 9000));
    const firstDueDate = new Date(competenceDate);
    firstDueDate.setUTCDate(firstDueDate.getUTCDate() + randomInt(5, 15));

    const receivable = await createReceivable({
      tenantId: TENANT_ID,
      companyId: company.id,
      customerId: pick(customers).id,
      description: pick([
        "Honorários contratuais",
        "Honorários de êxito",
        "Consultoria jurídica mensal",
        "Parcela de contrato de honorários",
        "Reembolso de despesas processuais",
      ]),
      competenceDate,
      chartOfAccountId: pick(revenueAccounts).id,
      totalAmount,
      installmentsCount,
      firstDueDate,
      createdById: user.id,
    });

    const outcome = Math.random();
    const installments = await prisma.receivableInstallment.findMany({ where: { receivableId: receivable.id } });
    if (outcome < 0.4) {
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
    } else if (outcome < 0.6) {
      const first = installments[0];
      const partial = toDecimal(first.netAmount).mul(0.5);
      await settleReceivableInstallment({
        installmentId: first.id,
        amount: partial,
        financialAccountId: financialAccount.id,
        paymentMethod: pick(["PIX", "TED"]),
        receivedAt: new Date(),
        createdById: user.id,
      });
    }
  }

  console.log("Dados de demonstração gerados com sucesso.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
